from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDMixin


class Order(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "orders"

    order_number: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    user_id: Mapped[UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True
    )
    idempotency_key: Mapped[str | None] = mapped_column(
        String(128), unique=True, index=True, nullable=True
    )

    customer_email: Mapped[str] = mapped_column(String(255), index=True)
    recipient_name: Mapped[str] = mapped_column(String(120))
    phone_number: Mapped[str] = mapped_column(String(32))
    address_line_1: Mapped[str] = mapped_column(String(200))
    address_line_2: Mapped[str | None] = mapped_column(String(200), nullable=True)
    city: Mapped[str] = mapped_column(String(100))
    state_or_region: Mapped[str] = mapped_column(String(100))
    postal_code: Mapped[str] = mapped_column(String(24))
    country: Mapped[str] = mapped_column(String(100), default="India")

    payment_method: Mapped[str] = mapped_column(String(16))  # "prepaid" | "cod"
    payment_status: Mapped[str] = mapped_column(
        String(24), default="pending"
    )  # "pending" | "paid" | "failed" | "cod_pending"
    order_status: Mapped[str] = mapped_column(
        String(24), default="pending_payment"
    )  # "pending_payment" | "confirmed" | "failed" | "cancelled"

    promo_code: Mapped[str | None] = mapped_column(String(32), nullable=True)
    subtotal_inr: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    discount_inr: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"))
    shipping_fee_inr: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"))
    cod_fee_inr: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"))
    total_inr: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    currency: Mapped[str] = mapped_column(String(3), default="INR")

    gateway_mode: Mapped[str] = mapped_column(
        String(24), default="cod"
    )  # "razorpay" | "test_simulated" | "cod"
    razorpay_order_id: Mapped[str | None] = mapped_column(String(128), index=True, nullable=True)
    razorpay_payment_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    razorpay_signature: Mapped[str | None] = mapped_column(String(256), nullable=True)

    estimated_delivery_window: Mapped[str] = mapped_column(String(64))
    failure_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    stock_deducted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
    )


class OrderItem(UUIDMixin, Base):
    __tablename__ = "order_items"

    order_id: Mapped[UUID] = mapped_column(
        Uuid, ForeignKey("orders.id", ondelete="CASCADE"), index=True
    )
    product_id: Mapped[UUID | None] = mapped_column(
        Uuid, ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    product_name: Mapped[str] = mapped_column(String(255))
    product_slug: Mapped[str] = mapped_column(String(255))
    size: Mapped[str | None] = mapped_column(String(24), nullable=True)
    quantity: Mapped[int] = mapped_column(Integer)
    unit_price_inr: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    line_total_inr: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)

    order: Mapped["Order"] = relationship(back_populates="items")
