import re
from urllib.parse import quote

from fastapi import APIRouter, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from sqlalchemy import select

from app.api.deps import DbSession
from app.modules.products import repository
from app.modules.products.constants import MIN_PRODUCT_PRICE_INR
from app.modules.products.models import ProductStatus, StockNotification
from app.modules.products.schemas import (
    CategoryOut,
    ProductListOut,
    ProductOut,
    StockNotifyRequest,
    StockNotifyResponse,
)

router = APIRouter()

_PINCODE_RE = re.compile(r"^[1-9][0-9]{5}$")
_METRO_PREFIXES = ("600", "601", "602", "603", "560", "500", "400", "110", "700", "411")


@router.get("", response_model=ProductListOut)
def list_products(
    db: DbSession,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: str | None = None,
    q: str | None = Query(None, min_length=2, max_length=100),
    min_price: float | None = None,
    max_price: float | None = None,
    in_stock: bool | None = None,
    sort: str = Query("newest", pattern="^(newest|price_asc|price_desc)$"),
):
    items, total = repository.list_products(
        db,
        page=page,
        page_size=page_size,
        category_slug=category,
        search=q,
        status=ProductStatus.PUBLISHED,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        sort=sort,
    )
    return ProductListOut(items=items, total=total, page=page, page_size=page_size)


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: DbSession, non_empty: bool = Query(False)):
    return repository.list_categories(db, non_empty_only=non_empty)


@router.post(
    "/{slug}/notify-me",
    response_model=StockNotifyResponse,
    status_code=status.HTTP_201_CREATED,
)
def notify_me_back_in_stock(slug: str, payload: StockNotifyRequest, db: DbSession):
    product = repository.get_product_by_slug(db, slug) or repository.get_product_by_alias(db, slug)
    if (
        not product
        or product.status != ProductStatus.PUBLISHED
        or product.price < MIN_PRODUCT_PRICE_INR
    ):
        raise HTTPException(status_code=404, detail="Product not found")

    email_norm = str(payload.email).strip().lower()
    existing = db.scalar(
        select(StockNotification).where(
            StockNotification.product_id == product.id,
            StockNotification.email == email_norm,
        )
    )
    if not existing:
        db.add(StockNotification(product_id=product.id, email=email_norm))
        db.commit()
    return StockNotifyResponse(
        message="You're on the list — we'll email you when this piece is back in stock."
    )


@router.get("/serviceability/{pincode}")
def check_pincode_serviceability(pincode: str):
    cleaned = pincode.strip()
    if not _PINCODE_RE.match(cleaned):
        raise HTTPException(status_code=422, detail="Enter a valid 6-digit Indian pincode.")
    is_local = cleaned.startswith(("600", "601", "602", "603"))
    is_metro = cleaned.startswith(_METRO_PREFIXES)
    return {
        "pincode": cleaned,
        "serviceable": True,
        "cod_available": cleaned[0] in {"1", "2", "3", "4", "5", "6", "7", "8"},
        "estimated_days_min": 1 if is_local else 2 if is_metro else 4,
        "estimated_days_max": 2 if is_local else 4 if is_metro else 6,
        "free_shipping_threshold_inr": 1999,
        "standard_shipping_fee_inr": 149,
        "cod_fee_inr": 49,
    }


@router.get("/{slug}", response_model=ProductOut)
def get_product(slug: str, db: DbSession):
    product = repository.get_product_by_slug(db, slug)
    if product:
        if (
            product.status != ProductStatus.PUBLISHED
            or product.price < MIN_PRODUCT_PRICE_INR
        ):
            raise HTTPException(status_code=404, detail="Product not found")
        return product

    aliased = repository.get_product_by_alias(db, slug)
    if (
        not aliased
        or aliased.status != ProductStatus.PUBLISHED
        or aliased.price < MIN_PRODUCT_PRICE_INR
    ):
        raise HTTPException(status_code=404, detail="Product not found")

    return RedirectResponse(
        url=f"/api/v1/products/{quote(aliased.slug, safe='')}",
        status_code=301,
    )
