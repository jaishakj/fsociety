import re

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.modules.products.constants import MIN_PRODUCT_PRICE_INR
from app.modules.products.models import (
    Category,
    Product,
    ProductImage,
    ProductSlugAlias,
    ProductStatus,
)
from app.modules.products.schemas import (
    CategoryCreate,
    CategoryUpdate,
    ProductCreate,
    ProductUpdate,
)


def slugify(value: str) -> str:
    value = value.lower().strip()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-") or "item"


def ensure_unique_product_slug(db: Session, raw: str, *, exclude_id=None) -> str:
    base = slugify(raw)
    candidate = base
    suffix = 2
    while True:
        existing = db.scalar(select(Product).where(Product.slug == candidate))
        alias = db.scalar(select(ProductSlugAlias).where(ProductSlugAlias.old_slug == candidate))
        conflict = (existing and existing.id != exclude_id) or (
            alias and alias.product_id != exclude_id
        )
        if not conflict:
            return candidate
        candidate = f"{base}-{suffix}"
        suffix += 1


def create_category(db: Session, data: CategoryCreate) -> Category:
    category = Category(
        name=data.name,
        slug=data.slug or slugify(data.name),
    )

    db.add(category)
    db.commit()
    db.refresh(category)
    return category


def update_category(db: Session, category: Category, data: CategoryUpdate) -> Category:
    category.name = data.name.strip()
    db.commit()
    db.refresh(category)
    return category


def delete_category(db: Session, category: Category) -> bool:
    db.delete(category)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return False
    return True


def create_product(db: Session, data: ProductCreate) -> Product:
    if data.price < MIN_PRODUCT_PRICE_INR:
        raise ValueError(f"Price must be at least INR {MIN_PRODUCT_PRICE_INR}")

    product = Product(
        name=data.name,
        slug=ensure_unique_product_slug(db, data.slug or data.name),
        description=data.description,
        price=data.price,
        currency=data.currency,
        category_id=data.category_id,
        stock=data.stock,
        status=ProductStatus(data.status),
    )
    for position, url in enumerate(data.images):
        product.images.append(ProductImage(url=url, position=position))

    db.add(product)
    db.commit()
    db.refresh(product)
    return product


def update_product(db: Session, product: Product, data: ProductUpdate) -> Product:
    updates = data.model_dump(exclude_unset=True)
    if updates.get("status") is not None:
        updates["status"] = ProductStatus(updates["status"])

    effective_price = updates.get("price", product.price)
    effective_status = updates.get("status", product.status)
    if effective_price < MIN_PRODUCT_PRICE_INR:
        raise ValueError(f"Price must be at least INR {MIN_PRODUCT_PRICE_INR}")
    if effective_status == ProductStatus.PUBLISHED and effective_price < MIN_PRODUCT_PRICE_INR:
        raise ValueError(f"Cannot publish a product priced below INR {MIN_PRODUCT_PRICE_INR}")

    for field, value in updates.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return product


def archive_product(db: Session, product: Product) -> Product:
    product.status = ProductStatus.ARCHIVED
    db.commit()
    db.refresh(product)
    return product


def add_image(db: Session, product: Product, url: str, alt: str | None = None) -> ProductImage:
    position = len(product.images)
    image = ProductImage(product_id=product.id, url=url, alt=alt, position=position)
    db.add(image)
    db.commit()
    db.refresh(image)
    return image
