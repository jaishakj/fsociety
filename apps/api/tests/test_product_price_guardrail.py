from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.modules.products import repository, service
from app.modules.products.constants import MIN_PRODUCT_PRICE_INR
from app.modules.products.importers import import_products
from app.modules.products.models import (
    Category,
    Product,
    ProductImage,
    ProductSlugAlias,
    ProductStatus,
)
from app.modules.products.schemas import ProductCreate, ProductUpdate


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


def test_schemas_reject_price_below_floor() -> None:
    cat_id = "00000000-0000-0000-0000-000000000001"
    with pytest.raises(ValidationError):
        ProductCreate(
            name="Test Dress",
            price=Decimal("1.00"),
            category_id=cat_id,
            stock=10,
            status="published",
        )
    with pytest.raises(ValidationError):
        ProductCreate(
            name="Zero Dress",
            price=Decimal("0.00"),
            category_id=cat_id,
            stock=10,
            status="published",
        )
    with pytest.raises(ValidationError):
        ProductUpdate(price=Decimal("50.00"))


def test_importer_rejects_subfloor_price() -> None:
    db = make_db()
    cat = Category(name="Dress", slug="dress")
    db.add(cat)
    db.commit()

    csv_bytes = (
        b"name,price,category_slug,stock,status\n"
        b"Bad Camilla,1.00,dress,30,published\n"
        b"Good Dress,799.00,dress,10,published\n"
    )

    result = import_products(db, "products.csv", csv_bytes)
    assert result.created == 1
    assert len(result.errors) == 1
    assert result.errors[0].row == 1
    assert str(MIN_PRODUCT_PRICE_INR) in result.errors[0].error


def test_storefront_excludes_subfloor_products_even_if_present_in_db() -> None:
    db = make_db()
    cat = Category(name="Dress", slug="dress")
    db.add(cat)
    db.flush()

    bad = Product(
        name="Camilla Heritage Print Ruffle Sleeve Tiered Mini Dress",
        slug="camilla-heritage-print-ruffle-sleeve-tiered-mini-dress",
        price=Decimal("1.00"),
        currency="INR",
        category_id=cat.id,
        stock=30,
        status=ProductStatus.PUBLISHED,
    )
    good = Product(
        name="Scarlet Coral Embroidered Tiered Mini Dress",
        slug="scarlet-coral-embroidered-tiered-mini-dress",
        price=Decimal("779.00"),
        currency="INR",
        category_id=cat.id,
        stock=30,
        status=ProductStatus.PUBLISHED,
    )
    db.add_all([bad, good])
    db.commit()

    items, total = repository.list_products(db, status=ProductStatus.PUBLISHED)
    assert total == 1
    assert [p.name for p in items] == ["Scarlet Coral Embroidered Tiered Mini Dress"]

    app.dependency_overrides[get_db] = lambda: db
    try:
        client = TestClient(app)
        resp = client.get("/api/v1/products")
        assert resp.status_code == 200
        body = resp.json()
        assert body["total"] == 1
        assert [p["name"] for p in body["items"]] == [
            "Scarlet Coral Embroidered Tiered Mini Dress"
        ]

        detail_resp = client.get(f"/api/v1/products/{bad.slug}")
        assert detail_resp.status_code == 404
    finally:
        app.dependency_overrides.clear()


def test_cannot_publish_subfloor_product_on_update() -> None:
    db = make_db()
    cat = Category(name="Dress", slug="dress")
    db.add(cat)
    db.flush()

    legacy = Product(
        name="Legacy Draft",
        slug="legacy-draft",
        price=Decimal("1.00"),
        currency="INR",
        category_id=cat.id,
        stock=5,
        status=ProductStatus.DRAFT,
    )
    db.add(legacy)
    db.commit()

    with pytest.raises(ValueError, match="at least INR"):
        service.update_product(db, legacy, ProductUpdate(status="published"))

    refreshed = db.scalar(select(Product).where(Product.id == legacy.id))
    assert refreshed is not None
    assert refreshed.status == ProductStatus.DRAFT
