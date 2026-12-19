import xml.etree.ElementTree as ET
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.modules.products.models import Category, Product, ProductStatus


def test_dynamic_sitemap_uses_absolute_urls_and_only_published_products(monkeypatch) -> None:
    monkeypatch.setattr(settings, "public_site_url", "https://fsociety-63.vercel.app")
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine, tables=[Category.__table__, Product.__table__])
    session_local = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    db = session_local()

    c_dress = Category(name="Dresses", slug="dress")
    c_empty = Category(name="EmptyCat", slug="empty-cat")
    db.add_all([c_dress, c_empty])
    db.flush()

    p_pub = Product(
        name="Scarlet Coral Dress",
        slug="scarlet-coral-dress",
        price=Decimal("779.00"),
        currency="INR",
        category_id=c_dress.id,
        stock=5,
        status=ProductStatus.PUBLISHED,
    )
    p_draft = Product(
        name="Camilla Dress",
        slug="camilla-dress",
        price=Decimal("1.00"),
        currency="INR",
        category_id=c_dress.id,
        stock=1,
        status=ProductStatus.DRAFT,
    )
    db.add_all([p_pub, p_draft])
    db.commit()

    app.dependency_overrides[get_db] = lambda: db
    try:
        client = TestClient(app)
        resp = client.get("/sitemap.xml")
        assert resp.status_code == 200
        assert "application/xml" in resp.headers["content-type"]

        root = ET.fromstring(resp.text)
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [el.text for el in root.findall("sm:url/sm:loc", ns)]

        assert all(loc and loc.startswith("https://fsociety-63.vercel.app/") for loc in locs)
        assert "https://fsociety-63.vercel.app/wishlist" not in locs
        assert "https://fsociety-63.vercel.app/shop?category=dress" in locs
        assert "https://fsociety-63.vercel.app/shop?category=empty-cat" not in locs
        assert "https://fsociety-63.vercel.app/product/scarlet-coral-dress" in locs
        assert "https://fsociety-63.vercel.app/product/camilla-dress" not in locs
    finally:
        app.dependency_overrides.clear()
        db.close()
