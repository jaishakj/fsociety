import re
from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

_PINCODE_RE = re.compile(r"^[1-9][0-9]{5}$")
_MOBILE_RE = re.compile(r"^[6-9][0-9]{9}$")


def normalize_indian_mobile(value: str) -> str:
    digits = re.sub(r"\D", "", value.strip())
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    if not _MOBILE_RE.match(digits):
        raise ValueError("Enter a valid 10-digit Indian mobile number.")
    return f"+91{digits}"


class OrderItemInput(BaseModel):
    product_id: UUID
    quantity: int = Field(ge=1, le=20)
    size: str | None = Field(default=None, max_length=24)

    @field_validator("size")
    @classmethod
    def strip_size(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class PromoValidateRequest(BaseModel):
    code: str = Field(min_length=1, max_length=32)
    subtotal_inr: Decimal = Field(ge=0)
    payment_method: Literal["prepaid", "cod"] = "prepaid"


class PromoValidateResponse(BaseModel):
    valid: bool
    code: str | None = None
    discount_inr: Decimal = Decimal("0.00")
    shipping_fee_inr: Decimal = Decimal("0.00")
    cod_fee_inr: Decimal = Decimal("0.00")
    total_inr: Decimal = Decimal("0.00")
    message: str


class OrderCreateRequest(BaseModel):
    items: list[OrderItemInput] = Field(min_length=1, max_length=50)
    customer_email: EmailStr
    recipient_name: str = Field(min_length=2, max_length=120)
    phone_number: str = Field(min_length=10, max_length=32)
    address_line_1: str = Field(min_length=5, max_length=200)
    address_line_2: str | None = Field(default=None, max_length=200)
    city: str = Field(min_length=2, max_length=100)
    state_or_region: str = Field(min_length=2, max_length=100)
    postal_code: str = Field(min_length=6, max_length=6)
    country: str = Field(default="India", min_length=2, max_length=100)
    payment_method: Literal["prepaid", "cod"]
    promo_code: str | None = Field(default=None, max_length=32)
    idempotency_key: str | None = Field(default=None, max_length=128)

    @field_validator("recipient_name", "address_line_1", "city", "state_or_region", "country")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("address_line_2", "promo_code", "idempotency_key")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        return normalize_indian_mobile(value)

    @field_validator("postal_code")
    @classmethod
    def validate_pincode(cls, value: str) -> str:
        cleaned = value.strip()
        if not _PINCODE_RE.match(cleaned):
            raise ValueError("Enter a valid 6-digit Indian pincode.")
        return cleaned


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    product_id: UUID | None
    product_name: str
    product_slug: str
    size: str | None
    quantity: int
    unit_price_inr: Decimal
    line_total_inr: Decimal
    image_url: str | None


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_number: str
    customer_email: str
    recipient_name: str
    phone_number: str
    address_line_1: str
    address_line_2: str | None
    city: str
    state_or_region: str
    postal_code: str
    country: str
    payment_method: str
    payment_status: str
    order_status: str
    promo_code: str | None
    subtotal_inr: Decimal
    discount_inr: Decimal
    shipping_fee_inr: Decimal
    cod_fee_inr: Decimal
    total_inr: Decimal
    currency: str
    gateway_mode: str
    razorpay_order_id: str | None
    razorpay_payment_id: str | None
    estimated_delivery_window: str
    failure_reason: str | None
    paid_at: datetime | None
    created_at: datetime
    items: list[OrderItemOut]


class RazorpayCheckoutPayload(BaseModel):
    key_id: str | None = None
    razorpay_order_id: str
    amount_paise: int
    currency: str = "INR"
    gateway_mode: Literal["razorpay", "test_simulated"]


class OrderCreateResponse(BaseModel):
    order: OrderOut
    razorpay: RazorpayCheckoutPayload | None = None


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str = Field(min_length=4, max_length=128)
    razorpay_payment_id: str = Field(min_length=4, max_length=128)
    razorpay_signature: str = Field(min_length=8, max_length=256)


class FailPaymentRequest(BaseModel):
    reason: str | None = Field(default=None, max_length=300)
