import hashlib
import hmac
import json
import logging
import uuid
from datetime import UTC, datetime
from decimal import Decimal
from uuid import UUID

import httpx
from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.core.email import send_email
from app.modules.orders.models import Order, OrderItem
from app.modules.orders.pricing import (
    compute_order_totals,
    estimate_delivery_window,
    is_cod_available_for_pincode,
)
from app.modules.orders.schemas import (
    OrderCreateRequest,
    RazorpayCheckoutPayload,
    VerifyPaymentRequest,
)
from app.modules.products.constants import MIN_PRODUCT_PRICE_INR
from app.modules.products.models import Product, ProductStatus

RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders"
logger = logging.getLogger(__name__)


def _send_order_confirmation_email(order: Order) -> None:
    lines = [
        f"Hi {order.recipient_name},",
        "",
        f"Your FSOCIETY order {order.order_number} is confirmed.",
        f"Payment method: {'Cash on Delivery' if order.payment_method == 'cod' else 'Prepaid'}",
        f"Total {'due on delivery' if order.payment_method == 'cod' else 'paid'}: ₹{order.total_inr}",
        f"Estimated delivery: {order.estimated_delivery_window}",
        "",
        "Items:",
    ]
    for item in order.items:
        size_part = f" (Size {item.size})" if item.size else ""
        lines.append(f"- {item.product_name}{size_part} × {item.quantity}: ₹{item.line_total_inr}")
    lines.extend(
        [
            "",
            f"Shipping to: {order.address_line_1}"
            + (f", {order.address_line_2}" if order.address_line_2 else "")
            + f", {order.city}, {order.state_or_region} {order.postal_code}",
            "",
            "Keep your order ID for tracking or support inquiries.",
        ]
    )
    send_email(
        to_email=order.customer_email,
        subject=f"FSOCIETY Order Confirmed — {order.order_number}",
        text_body="\n".join(lines),
    )


def _generate_order_number() -> str:
    date_part = datetime.now(UTC).strftime("%Y%m%d")
    suffix = uuid.uuid4().hex[:6].upper()
    return f"FS-{date_part}-{suffix}"


def _test_mode_secret() -> str:
    return f"test-mode::{settings.jwt_secret_key}"


def compute_razorpay_signature(razorpay_order_id: str, razorpay_payment_id: str, secret: str) -> str:
    payload = f"{razorpay_order_id}|{razorpay_payment_id}".encode()
    return hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()


def _create_razorpay_order(order_number: str, amount_paise: int) -> str:
    if not settings.razorpay_key_id or not settings.razorpay_key_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Payment gateway credentials are not configured.",
        )
    try:
        response = httpx.post(
            RAZORPAY_ORDERS_URL,
            auth=(settings.razorpay_key_id, settings.razorpay_key_secret),
            json={
                "amount": amount_paise,
                "currency": "INR",
                "receipt": order_number,
                "payment_capture": 1,
            },
            timeout=15.0,
        )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not reach Razorpay to initiate checkout.",
        ) from exc

    if not response.is_success:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Razorpay rejected order initialization.",
        )
    data = response.json()
    rzp_order_id = data.get("id")
    if not rzp_order_id:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Razorpay response missing order id.",
        )
    return str(rzp_order_id)


def _deduct_stock_atomically(db: Session, order: Order) -> None:
    if order.stock_deducted:
        return
    qty_by_product: dict[UUID, int] = {}
    for item in order.items:
        if item.product_id is not None:
            qty_by_product[item.product_id] = qty_by_product.get(item.product_id, 0) + item.quantity

    for product_id, qty in qty_by_product.items():
        res = db.execute(
            update(Product)
            .where(Product.id == product_id, Product.stock >= qty)
            .values(stock=Product.stock - qty)
        )
        if res.rowcount != 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="One or more items in your bag just went out of stock.",
            )
    order.stock_deducted = True


def get_order_by_id(db: Session, order_id: UUID) -> Order | None:
    return db.scalar(
        select(Order).options(selectinload(Order.items)).where(Order.id == order_id)
    )


def get_order_by_number(db: Session, order_number: str) -> Order | None:
    return db.scalar(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.order_number == order_number.strip().upper())
    )


def _build_razorpay_payload(order: Order) -> RazorpayCheckoutPayload | None:
    if order.payment_method != "prepaid" or not order.razorpay_order_id:
        return None
    if order.gateway_mode not in {"razorpay", "test_simulated"}:
        return None
    return RazorpayCheckoutPayload(
        key_id=settings.razorpay_key_id if order.gateway_mode == "razorpay" else None,
        razorpay_order_id=order.razorpay_order_id,
        amount_paise=int((order.total_inr * 100).to_integral_value()),
        currency="INR",
        gateway_mode=order.gateway_mode,  # type: ignore[arg-type]
    )


def create_order(
    db: Session,
    payload: OrderCreateRequest,
    *,
    user_id: UUID | None = None,
) -> tuple[Order, RazorpayCheckoutPayload | None]:
    if payload.idempotency_key:
        existing = db.scalar(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.idempotency_key == payload.idempotency_key)
        )
        if existing:
            return existing, (
                _build_razorpay_payload(existing)
                if existing.payment_status == "pending"
                else None
            )

    product_ids = list({item.product_id for item in payload.items})
    products = list(
        db.scalars(
            select(Product)
            .options(selectinload(Product.images))
            .where(Product.id.in_(product_ids))
        )
    )
    product_map = {p.id: p for p in products}

    requested_qty_by_product: dict[UUID, int] = {}
    for item in payload.items:
        requested_qty_by_product[item.product_id] = (
            requested_qty_by_product.get(item.product_id, 0) + item.quantity
        )

    order_items: list[OrderItem] = []
    subtotal = Decimal("0.00")

    for product_id, total_qty in requested_qty_by_product.items():
        product = product_map.get(product_id)
        if (
            not product
            or product.status != ProductStatus.PUBLISHED
            or product.price < MIN_PRODUCT_PRICE_INR
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more products in your bag are no longer available.",
            )
        if product.stock < total_qty:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Only {product.stock} left in stock for {product.name}.",
            )

    for item in payload.items:
        product = product_map[item.product_id]
        unit_price = Decimal(product.price).quantize(Decimal("0.01"))
        line_total = (unit_price * item.quantity).quantize(Decimal("0.01"))
        subtotal += line_total
        first_image = min(product.images, key=lambda img: img.position).url if product.images else None
        order_items.append(
            OrderItem(
                product_id=product.id,
                product_name=product.name,
                product_slug=product.slug,
                size=item.size,
                quantity=item.quantity,
                unit_price_inr=unit_price,
                line_total_inr=line_total,
                image_url=first_image,
            )
        )

    cod_available = is_cod_available_for_pincode(payload.postal_code)
    try:
        totals = compute_order_totals(
            subtotal_inr=subtotal,
            payment_method=payload.payment_method,
            promo_code=payload.promo_code,
            cod_available=cod_available,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)) from exc

    order_number = _generate_order_number()
    delivery_window = estimate_delivery_window(payload.postal_code)

    if payload.payment_method == "cod":
        gateway_mode = "cod"
        payment_status = "cod_pending"
        order_status = "confirmed"
        razorpay_order_id = None
    else:
        has_razorpay_keys = bool(settings.razorpay_key_id and settings.razorpay_key_secret)
        if has_razorpay_keys:
            amount_paise = int((totals.total_inr * 100).to_integral_value())
            razorpay_order_id = _create_razorpay_order(order_number, amount_paise)
            gateway_mode = "razorpay"
        elif settings.payment_mode.lower() == "test" or settings.is_development:
            razorpay_order_id = f"order_test_{uuid.uuid4().hex[:14]}"
            gateway_mode = "test_simulated"
        else:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Online payment gateway is not configured.",
            )
        payment_status = "pending"
        order_status = "pending_payment"

    order = Order(
        order_number=order_number,
        user_id=user_id,
        idempotency_key=payload.idempotency_key,
        customer_email=str(payload.customer_email).strip().lower(),
        recipient_name=payload.recipient_name,
        phone_number=payload.phone_number,
        address_line_1=payload.address_line_1,
        address_line_2=payload.address_line_2,
        city=payload.city,
        state_or_region=payload.state_or_region,
        postal_code=payload.postal_code,
        country=payload.country,
        payment_method=payload.payment_method,
        payment_status=payment_status,
        order_status=order_status,
        promo_code=totals.promo_code,
        subtotal_inr=totals.subtotal_inr,
        discount_inr=totals.discount_inr,
        shipping_fee_inr=totals.shipping_fee_inr,
        cod_fee_inr=totals.cod_fee_inr,
        total_inr=totals.total_inr,
        currency="INR",
        gateway_mode=gateway_mode,
        razorpay_order_id=razorpay_order_id,
        estimated_delivery_window=delivery_window,
        items=order_items,
    )

    try:
        db.add(order)
        db.flush()

        if payload.payment_method == "cod":
            _deduct_stock_atomically(db, order)

        db.commit()
    except IntegrityError:
        db.rollback()
        if payload.idempotency_key:
            existing = db.scalar(
                select(Order)
                .options(selectinload(Order.items))
                .where(Order.idempotency_key == payload.idempotency_key)
            )
            if existing:
                logger.info(
                    "Idempotent order replay (race recovered) order=%s key=%s",
                    existing.order_number,
                    payload.idempotency_key,
                )
                return existing, (
                    _build_razorpay_payload(existing)
                    if existing.payment_status == "pending"
                    else None
                )
        raise

    db.refresh(order)
    if order.order_status == "confirmed":
        _send_order_confirmation_email(order)
    logger.info(
        "Order created order=%s method=%s status=%s total=%s key=%s",
        order.order_number,
        order.payment_method,
        order.order_status,
        order.total_inr,
        order.idempotency_key,
    )
    return order, _build_razorpay_payload(order)


def verify_prepaid_payment(
    db: Session,
    order: Order,
    payload: VerifyPaymentRequest,
) -> Order:
    if order.payment_method != "prepaid":
        raise HTTPException(status_code=400, detail="Order is not a prepaid order.")
    if order.razorpay_order_id != payload.razorpay_order_id:
        raise HTTPException(status_code=400, detail="Mismatched Razorpay order id.")

    if order.payment_status == "paid":
        if order.razorpay_payment_id == payload.razorpay_payment_id:
            return order
        raise HTTPException(status_code=409, detail="Order has already been paid.")

    if order.gateway_mode == "razorpay":
        if not settings.razorpay_key_secret:
            raise HTTPException(status_code=503, detail="Razorpay secret is not configured.")
        secret = settings.razorpay_key_secret
    elif order.gateway_mode == "test_simulated" and (
        settings.payment_mode.lower() == "test" or settings.is_development
    ):
        secret = _test_mode_secret()
    else:
        raise HTTPException(status_code=400, detail="Unsupported gateway mode for verification.")

    expected_signature = compute_razorpay_signature(
        payload.razorpay_order_id,
        payload.razorpay_payment_id,
        secret,
    )
    if not hmac.compare_digest(expected_signature, payload.razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid payment signature.")

    _deduct_stock_atomically(db, order)
    order.razorpay_payment_id = payload.razorpay_payment_id
    order.razorpay_signature = payload.razorpay_signature
    order.payment_status = "paid"
    order.order_status = "confirmed"
    order.failure_reason = None
    order.paid_at = datetime.now(UTC)

    db.commit()
    db.refresh(order)
    _send_order_confirmation_email(order)
    return order


def simulate_test_prepaid_payment(db: Session, order: Order) -> Order:
    if order.gateway_mode != "test_simulated":
        raise HTTPException(
            status_code=400,
            detail="Test simulation is only available when gateway is in test simulated mode.",
        )
    if not (settings.payment_mode.lower() == "test" or settings.is_development):
        raise HTTPException(status_code=403, detail="Test simulation is disabled in live mode.")
    if not order.razorpay_order_id:
        raise HTTPException(status_code=400, detail="Order missing test gateway reference.")

    payment_id = f"pay_test_{uuid.uuid4().hex[:14]}"
    signature = compute_razorpay_signature(
        order.razorpay_order_id,
        payment_id,
        _test_mode_secret(),
    )
    return verify_prepaid_payment(
        db,
        order,
        VerifyPaymentRequest(
            razorpay_order_id=order.razorpay_order_id,
            razorpay_payment_id=payment_id,
            razorpay_signature=signature,
        ),
    )


def mark_payment_failed(db: Session, order: Order, reason: str | None = None) -> Order:
    if order.payment_status == "paid":
        return order
    if order.payment_method == "prepaid" and order.payment_status == "pending":
        order.payment_status = "failed"
        order.order_status = "failed"
        order.failure_reason = reason or "Payment cancelled or did not complete."
        db.commit()
        db.refresh(order)
    return order


def retry_prepaid_order(db: Session, order: Order) -> tuple[Order, RazorpayCheckoutPayload]:
    if order.payment_method != "prepaid":
        raise HTTPException(status_code=400, detail="Only prepaid orders can retry payment.")
    if order.payment_status == "paid":
        raise HTTPException(status_code=409, detail="Order is already paid.")

    # Verify stock is still sufficient before reopening payment.
    for item in order.items:
        if item.product_id is not None:
            product = db.get(Product, item.product_id)
            if not product or product.stock < item.quantity:
                raise HTTPException(
                    status_code=409,
                    detail=f"Insufficient stock for {item.product_name}.",
                )

    if order.payment_status == "failed":
        order.payment_status = "pending"
        order.order_status = "pending_payment"
        order.failure_reason = None
        db.commit()
        db.refresh(order)

    payload = _build_razorpay_payload(order)
    if not payload:
        raise HTTPException(status_code=400, detail="Could not initialize payment payload.")
    return order, payload


def handle_razorpay_webhook(db: Session, raw_body: bytes, signature: str | None) -> dict[str, str]:
    webhook_secret = settings.razorpay_webhook_secret
    if not webhook_secret:
        raise HTTPException(status_code=503, detail="Razorpay webhook secret is not configured.")
    if not signature:
        raise HTTPException(status_code=400, detail="Missing X-Razorpay-Signature header.")

    expected = hmac.new(
        webhook_secret.encode("utf-8"), raw_body, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature.")

    event = json.loads(raw_body.decode("utf-8"))
    event_name = event.get("event")
    payment_entity = (event.get("payload") or {}).get("payment", {}).get("entity") or {}
    rzp_order_id = payment_entity.get("order_id")
    rzp_payment_id = payment_entity.get("id")

    if not rzp_order_id:
        return {"status": "ignored"}

    order = db.scalar(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.razorpay_order_id == rzp_order_id)
    )
    if not order:
        return {"status": "order_not_found"}

    if event_name in {"payment.captured", "order.paid"} and order.payment_status != "paid":
        _deduct_stock_atomically(db, order)
        order.payment_status = "paid"
        order.order_status = "confirmed"
        order.razorpay_payment_id = rzp_payment_id or order.razorpay_payment_id
        order.failure_reason = None
        order.paid_at = datetime.now(UTC)
        db.commit()
        return {"status": "paid"}

    if event_name == "payment.failed" and order.payment_status == "pending":
        order.payment_status = "failed"
        order.order_status = "failed"
        order.failure_reason = payment_entity.get("error_description") or "Payment failed at gateway."
        db.commit()
        return {"status": "failed"}

    return {"status": "ok"}
