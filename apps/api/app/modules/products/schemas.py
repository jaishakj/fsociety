from decimal import Decimal
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

from app.modules.products.constants import MIN_PRODUCT_PRICE_INR


class ProductImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    url: str
    alt: str | None = None
    position: int


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str


class CategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    slug: str | None = None


class CategoryUpdate(BaseModel):
    name: Annotated[str, StringConstraints(min_length=2, max_length=100, strip_whitespace=True)]


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    slug: str | None = None
    description: str | None = None
    price: Decimal = Field(ge=MIN_PRODUCT_PRICE_INR)
    currency: str = "INR"
    category_id: UUID
    stock: int = Field(default=0, ge=0)
    status: str = "draft"
    images: list[str] = []


class ProductUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    price: Decimal | None = Field(default=None, ge=MIN_PRODUCT_PRICE_INR)
    category_id: UUID | None = None
    stock: int | None = Field(default=None, ge=0)
    status: str | None = None


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str
    description: str | None
    price: Decimal
    currency: str
    stock: int
    status: str
    fabric: str | None = None
    care: str | None = None
    length: str | None = None
    blouse: str | None = None
    category: CategoryOut
    images: list[ProductImageOut]


class StockNotifyRequest(BaseModel):
    email: EmailStr


class StockNotifyResponse(BaseModel):
    message: str


class ProductListOut(BaseModel):
    items: list[ProductOut]
    total: int
    page: int
    page_size: int


class ImportRowError(BaseModel):
    row: int
    error: str


class ImportResult(BaseModel):
    created: int
    skipped: int
    errors: list[ImportRowError]
