from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.modules.products.constants import MIN_PRODUCT_PRICE_INR
from app.modules.products.models import (
    Category,
    Product,
    ProductSlugAlias,
    ProductStatus,
)

CATEGORY_SLUG_ALIASES: dict[str, str] = {
    "electronics": "footwear",
    "foot-wears": "footwear",
    "dresses": "innerwear",
    "inner-wears": "innerwear",
    "sarees": "saree",
}


def escape_like_query(search: str) -> str:
    return search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def get_category_by_slug(db: Session, slug: str) -> Category | None:
    return db.scalar(select(Category).where(Category.slug == slug))


def get_category_by_id(db: Session, category_id: UUID) -> Category | None:
    return db.get(Category, category_id)


def category_has_products(db: Session, category_id: UUID) -> bool:
    return db.scalar(
        select(Product.id).where(Product.category_id == category_id).limit(1)
    ) is not None


def list_categories(db: Session, *, non_empty_only: bool = False) -> list[Category]:
    if not non_empty_only:
        return list(db.scalars(select(Category).order_by(Category.name)))
    stmt = (
        select(Category)
        .join(Product, Product.category_id == Category.id)
        .where(
            Product.status == ProductStatus.PUBLISHED,
            Product.price >= MIN_PRODUCT_PRICE_INR,
        )
        .group_by(Category.id)
        .order_by(Category.name)
    )
    return list(db.scalars(stmt))


def get_product_by_slug(db: Session, slug: str) -> Product | None:
    stmt = (
        select(Product)
        .options(selectinload(Product.images), selectinload(Product.category))
        .where(Product.slug == slug)
    )
    return db.scalar(stmt)


def get_product_by_alias(db: Session, old_slug: str) -> Product | None:
    stmt = (
        select(Product)
        .join(ProductSlugAlias, ProductSlugAlias.product_id == Product.id)
        .options(selectinload(Product.images), selectinload(Product.category))
        .where(ProductSlugAlias.old_slug == old_slug)
    )
    return db.scalar(stmt)


def get_product_by_id(db: Session, product_id: UUID) -> Product | None:
    stmt = (
        select(Product)
        .options(selectinload(Product.images), selectinload(Product.category))
        .where(Product.id == product_id)
    )
    return db.scalar(stmt)


def list_products(
    db: Session,
    *,
    page: int = 1,
    page_size: int = 20,
    category_slug: str | None = None,
    search: str | None = None,
    status: ProductStatus | None = ProductStatus.PUBLISHED,
    min_price: float | None = None,
    max_price: float | None = None,
    in_stock: bool | None = None,
    sort: str = "newest",
) -> tuple[list[Product], int]:
    stmt = select(Product).options(
        selectinload(Product.images), selectinload(Product.category)
    )

    if status is not None:
        stmt = stmt.where(Product.status == status)
        if status == ProductStatus.PUBLISHED:
            stmt = stmt.where(Product.price >= MIN_PRODUCT_PRICE_INR)
    if category_slug:
        canonical = CATEGORY_SLUG_ALIASES.get(category_slug.lower(), category_slug)
        stmt = stmt.join(Category).where(
            or_(Category.slug == category_slug, Category.slug == canonical)
        )
    if search:
        escaped = escape_like_query(search)
        like = f"%{escaped}%"
        stmt = stmt.where(
            or_(
                Product.name.ilike(like, escape="\\"),
                Product.description.ilike(like, escape="\\"),
            )
        )
    if min_price is not None:
        stmt = stmt.where(Product.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.price <= max_price)
    if in_stock is True:
        stmt = stmt.where(Product.stock > 0)
    elif in_stock is False:
        stmt = stmt.where(Product.stock <= 0)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0

    if sort == "price_asc":
        stmt = stmt.order_by(Product.price.asc())
    elif sort == "price_desc":
        stmt = stmt.order_by(Product.price.desc())
    else:
        stmt = stmt.order_by(Product.created_at.desc())

    stmt = stmt.offset((page - 1) * page_size).limit(page_size)

    items = list(db.scalars(stmt))
    return items, total
