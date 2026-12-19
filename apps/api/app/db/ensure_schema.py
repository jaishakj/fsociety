import logging
import re
import threading
import uuid

from sqlalchemy import Engine, inspect, text

from app.db.base import Base

logger = logging.getLogger(__name__)

_schema_lock = threading.Lock()
_verified_engines: set[str] = set()


def _slugify(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", value.lower().strip()).strip("-")
    return cleaned or "item"


def reset_schema_cache() -> None:
    """Clear the per-process schema verification cache (primarily for tests)."""
    with _schema_lock:
        _verified_engines.clear()


def ensure_schema(bind: Engine) -> None:
    """Idempotently ensure production tables, constraints, and slug normalizations exist.

    Vercel deploys the API without running ``alembic upgrade head`` automatically.
    Running this once per worker process (guarded by a PostgreSQL transaction
    advisory lock) ensures ``0007``–``0009`` schema additions exist cleanly even
    if a deployment skipped the manual migration step.
    """
    cache_key = str(bind.url)
    if cache_key in _verified_engines:
        return

    # Import models inside the bootstrap call so Base.metadata includes their tables
    # without creating circular imports at module load time.
    from app.modules.auth.models import PasswordResetToken
    from app.modules.orders.models import Order, OrderItem
    from app.modules.products.models import ProductSlugAlias, StockNotification

    with _schema_lock:
        if cache_key in _verified_engines:
            return

        with bind.begin() as conn:
            if conn.dialect.name == "postgresql":
                conn.execute(text("SELECT pg_advisory_xact_lock(73290184)"))

            inspector = inspect(conn)
            tables = set(inspector.get_table_names())

            if "products" in tables:
                conn.execute(
                    text(
                        "UPDATE products SET status = 'draft' "
                        "WHERE price < 99.00 AND status = 'published'"
                    )
                )
                if conn.dialect.name == "postgresql":
                    checks = {
                        c.get("name") for c in inspector.get_check_constraints("products")
                    }
                    if "ck_products_published_min_price" not in checks:
                        conn.execute(
                            text(
                                "ALTER TABLE products "
                                "ADD CONSTRAINT ck_products_published_min_price "
                                "CHECK (status <> 'published' OR price >= 99.00)"
                            )
                        )

            missing_extra_tables = [
                t
                for t in (
                    Order.__table__,
                    OrderItem.__table__,
                    PasswordResetToken.__table__,
                    StockNotification.__table__,
                )
                if t.name not in tables
            ]
            if missing_extra_tables:
                Base.metadata.create_all(conn, tables=missing_extra_tables, checkfirst=True)
                logger.info(
                    "Created missing tables: %s",
                    [t.name for t in missing_extra_tables],
                )

            if "products" in tables:
                existing_cols = {
                    col["name"] for col in inspector.get_columns("products")
                }
                for col_name, col_len in (
                    ("fabric", 255),
                    ("care", 255),
                    ("length", 120),
                    ("blouse", 120),
                ):
                    if col_name not in existing_cols:
                        conn.execute(
                            text(
                                f"ALTER TABLE products ADD COLUMN {col_name} VARCHAR({col_len})"
                            )
                        )

                if "categories" in tables:
                    cat_slugs = {
                        row[0]
                        for row in conn.execute(text("SELECT slug FROM categories")).fetchall()
                    }
                    for old_cat, new_cat in (
                        ("electronics", "footwear"),
                        ("dresses", "innerwear"),
                    ):
                        if old_cat in cat_slugs and new_cat not in cat_slugs:
                            conn.execute(
                                text("UPDATE categories SET slug = :new_slug WHERE slug = :old_slug"),
                                {"new_slug": new_cat, "old_slug": old_cat},
                            )
                            cat_slugs.discard(old_cat)
                            cat_slugs.add(new_cat)

                if "product_slug_aliases" not in tables:
                    Base.metadata.create_all(
                        conn,
                        tables=[ProductSlugAlias.__table__],
                        checkfirst=True,
                    )
                    logger.info("Created missing product_slug_aliases table")

                existing_aliases = {
                    row[0]
                    for row in conn.execute(
                        text("SELECT old_slug FROM product_slug_aliases")
                    ).fetchall()
                }
                rows = conn.execute(
                    text("SELECT id, name, slug FROM products ORDER BY created_at ASC, id ASC")
                ).fetchall()

                used_slugs: set[str] = set()
                pending_updates: list[tuple[object, str, str]] = []
                for product_id, name, old_slug in rows:
                    base = _slugify(name or old_slug)
                    candidate = base
                    suffix = 2
                    while candidate in used_slugs:
                        candidate = f"{base}-{suffix}"
                        suffix += 1
                    used_slugs.add(candidate)

                    if old_slug != candidate:
                        pending_updates.append((product_id, old_slug, candidate))

                if pending_updates:
                    target_slugs = {candidate for _, _, candidate in pending_updates}
                    for product_id, old_slug, _ in pending_updates:
                        if old_slug in target_slugs:
                            conn.execute(
                                text("UPDATE products SET slug = :tmp WHERE id = :id"),
                                {"tmp": f"__migrating_{uuid.uuid4().hex}", "id": product_id},
                            )
                    for product_id, old_slug, candidate in pending_updates:
                        if old_slug not in existing_aliases:
                            conn.execute(
                                text(
                                    "INSERT INTO product_slug_aliases (id, old_slug, product_id) "
                                    "VALUES (:id, :old_slug, :product_id)"
                                ),
                                {
                                    "id": str(uuid.uuid4())
                                    if conn.dialect.name != "postgresql"
                                    else uuid.uuid4(),
                                    "old_slug": old_slug,
                                    "product_id": product_id,
                                },
                            )
                            existing_aliases.add(old_slug)
                        conn.execute(
                            text("UPDATE products SET slug = :new_slug WHERE id = :id"),
                            {"new_slug": candidate, "id": product_id},
                        )

            if "alembic_version" in tables:
                current_rev = conn.execute(
                    text("SELECT version_num FROM alembic_version LIMIT 1")
                ).scalar()
                if current_rev in {"0006", "0007", "0008"}:
                    conn.execute(
                        text(
                            "UPDATE alembic_version SET version_num = '0009' "
                            "WHERE version_num = :rev"
                        ),
                        {"rev": current_rev},
                    )

        _verified_engines.add(cache_key)
