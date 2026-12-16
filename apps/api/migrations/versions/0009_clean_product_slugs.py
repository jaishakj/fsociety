"""normalize product slugs to hyphenated lowercase and record aliases

Revision ID: 0009
Revises: 0008
"""

import re
import uuid

import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def _slugify(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", value.lower().strip()).strip("-")
    return cleaned or "item"


def upgrade() -> None:
    conn = op.get_bind()
    tables = set(sa.inspect(conn).get_table_names())
    if "product_slug_aliases" not in tables:
        op.create_table(
            "product_slug_aliases",
            sa.Column("id", sa.Uuid(), primary_key=True),
            sa.Column("old_slug", sa.String(length=255), nullable=False, unique=True),
            sa.Column(
                "product_id",
                sa.Uuid(),
                sa.ForeignKey("products.id", ondelete="CASCADE"),
                nullable=False,
            ),
        )
        op.create_index(
            "ix_product_slug_aliases_old_slug", "product_slug_aliases", ["old_slug"], unique=True
        )
        op.create_index(
            "ix_product_slug_aliases_product_id", "product_slug_aliases", ["product_id"]
        )

    existing_aliases = {
        row[0]
        for row in conn.execute(sa.text("SELECT old_slug FROM product_slug_aliases")).fetchall()
    }
    rows = conn.execute(
        sa.text("SELECT id, name, slug FROM products ORDER BY created_at ASC, id ASC")
    ).fetchall()

    used_slugs: set[str] = set()
    for product_id, name, old_slug in rows:
        base = _slugify(name or old_slug)
        candidate = base
        suffix = 2
        while candidate in used_slugs:
            candidate = f"{base}-{suffix}"
            suffix += 1
        used_slugs.add(candidate)

        if old_slug != candidate:
            if old_slug not in existing_aliases:
                conn.execute(
                    sa.text(
                        "INSERT INTO product_slug_aliases (id, old_slug, product_id) "
                        "VALUES (:id, :old_slug, :product_id)"
                    ),
                    {"id": uuid.uuid4(), "old_slug": old_slug, "product_id": product_id},
                )
                existing_aliases.add(old_slug)
            conn.execute(
                sa.text("UPDATE products SET slug = :new_slug WHERE id = :id"),
                {"new_slug": candidate, "id": product_id},
            )


def downgrade() -> None:
    conn = op.get_bind()
    aliases = conn.execute(
        sa.text("SELECT old_slug, product_id FROM product_slug_aliases")
    ).fetchall()
    for old_slug, product_id in aliases:
        conn.execute(
            sa.text("UPDATE products SET slug = :old_slug WHERE id = :id"),
            {"old_slug": old_slug, "id": product_id},
        )
    op.drop_index("ix_product_slug_aliases_product_id", table_name="product_slug_aliases")
    op.drop_index("ix_product_slug_aliases_old_slug", table_name="product_slug_aliases")
    op.drop_table("product_slug_aliases")
