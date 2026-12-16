from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.modules.products import service
from app.modules.products.models import (
    Category,
    Product,
    ProductImage,
    ProductSlugAlias,
    ProductStatus,
)


def make_db():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(
        engine,
        tables=[
            Category.__table__,
            Product.__table__,
            ProductImage.__table__,
            ProductSlugAlias.__table__,
        ],
    )
    session_local = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    return session_local()


def test_old_spaced_slug_returns_301_redirect_to_clean_slug() -> None:
    db = make_db()
    cat = Category(name="Saree", slug="saree")
    db.add(cat)
    db.flush()

    clean_slug = service.slugify("Rosewood Bandhani Print Saree")
    product = Product(
        name="Rosewood Bandhani Print Saree",
        slug=clean_slug,
        price=Decimal("899.00"),
        currency="INR",
        category_id=cat.id,
        stock=6,
        status=ProductStatus.PUBLISHED,
    )
    db.add(product)
    db.flush()
    db.add(ProductSlugAlias(old_slug="Rosewood Bandhani Print Saree", product_id=product.id))
    db.commit()

    app.dependency_overrides[get_db] = lambda: db
    try:
        client = TestClient(app)
        resp = client.get(
            "/api/v1/products/Rosewood%20Bandhani%20Print%20Saree",
            follow_redirects=False,
        )
        assert resp.status_code == 301
        assert resp.headers["location"] == "/api/v1/products/rosewood-bandhani-print-saree"

        followed = client.get("/api/v1/products/Rosewood%20Bandhani%20Print%20Saree")
        assert followed.status_code == 200
        assert followed.json()["slug"] == "rosewood-bandhani-print-saree"
    finally:
        app.dependency_overrides.clear()
        db.close()


def test_unique_slug_generator_avoids_collisions() -> None:
    db = make_db()
    cat = Category(name="Dress", slug="dress")
    db.add(cat)
    db.flush()

    first = service.ensure_unique_product_slug(db, "Velvet Mini Dress")
    assert first == "velvet-mini-dress"
    db.add(
        Product(
            name="Velvet Mini Dress",
            slug=first,
            price=Decimal("1299.00"),
            currency="INR",
            category_id=cat.id,
            stock=5,
            status=ProductStatus.PUBLISHED,
        )
    )
    db.commit()

    second = service.ensure_unique_product_slug(db, "Velvet Mini Dress")
    assert second == "velvet-mini-dress-2"
    db.close()
