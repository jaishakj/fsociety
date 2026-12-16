from decimal import Decimal

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.ensure_schema import ensure_schema, reset_schema_cache
from app.modules.auth.models import User
from app.modules.products.models import Category, Product, ProductImage, ProductStatus


def test_ensure_schema_repairs_unmigrated_database_idempotently() -> None:
    reset_schema_cache()
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    # Create only pre-0007 tables (missing orders, order_items, product_slug_aliases)
    Base.metadata.create_all(
        engine,
        tables=[
            User.__table__,
            Category.__table__,
            Product.__table__,
            ProductImage.__table__,
        ],
    )
    session_local = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with session_local() as db:
        cat = Category(name="Dress", slug="dress")
        db.add(cat)
        db.flush()
        db.add(
            Product(
                name="Scarlet Coral Embroidered Tiered Mini Dress",
                slug="Scarlet Coral Embroidered Tiered Mini Dress",
                price=Decimal("779.00"),
                currency="INR",
                category_id=cat.id,
                stock=10,
                status=ProductStatus.PUBLISHED,
            )
        )
        db.add(
            Product(
                name="Camilla dress",
                slug="camilla-dress",
                price=Decimal("1.00"),
                currency="INR",
                category_id=cat.id,
                stock=1,
                status=ProductStatus.PUBLISHED,
            )
        )
        db.commit()

    ensure_schema(engine)

    tables = set(inspect(engine).get_table_names())
    assert {"orders", "order_items", "product_slug_aliases"}.issubset(tables)

    with engine.connect() as conn:
        rows = conn.execute(
            text("SELECT name, slug, status FROM products ORDER BY name ASC")
        ).fetchall()
        by_name = {name: (slug, status) for name, slug, status in rows}
        assert by_name["Scarlet Coral Embroidered Tiered Mini Dress"][0] == (
            "scarlet-coral-embroidered-tiered-mini-dress"
        )
        assert by_name["Camilla dress"][1] == "draft"
        alias_count = conn.execute(
            text(
                "SELECT COUNT(*) FROM product_slug_aliases "
                "WHERE old_slug = 'Scarlet Coral Embroidered Tiered Mini Dress'"
            )
        ).scalar()
        assert alias_count == 1

    # Calling ensure_schema again (after cache reset) must remain idempotent
    reset_schema_cache()
    ensure_schema(engine)
