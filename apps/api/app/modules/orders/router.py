from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Header, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.deps import AdminUser, DbSession, OptionalCurrentUser
from app.modules.orders import service
from app.modules.orders.models import Order
from app.modules.orders.pricing import compute_order_totals
from app.modules.orders.schemas import (
    FailPaymentRequest,
    OrderCreateRequest,
    OrderCreateResponse,
    OrderOut,
    PromoValidateRequest,
    PromoValidateResponse,
    VerifyPaymentRequest,
)

router = APIRouter()


@router.post("/promo/validate", response_model=PromoValidateResponse)
def validate_promo_endpoint(payload: PromoValidateRequest):
    try:
        totals = compute_order_totals(
            subtotal_inr=payload.subtotal_inr,
            payment_method=payload.payment_method,
            promo_code=payload.code,
            cod_available=True,
        )
    except ValueError as exc:
        return PromoValidateResponse(
            valid=False,
            message=str(exc),
        )
    return PromoValidateResponse(
        valid=True,
        code=totals.promo_code,
        discount_inr=totals.discount_inr,
        shipping_fee_inr=totals.shipping_fee_inr,
        cod_fee_inr=totals.cod_fee_inr,
        total_inr=totals.total_inr,
        message=f"Code {totals.promo_code} applied: ₹{int(totals.discount_inr)} off.",
    )


@router.post("", response_model=OrderCreateResponse, status_code=status.HTTP_201_CREATED)
def create_order_endpoint(
    payload: OrderCreateRequest,
    db: DbSession,
    current_user: OptionalCurrentUser,
):
    order, razorpay = service.create_order(
        db,
        payload,
        user_id=current_user.id if current_user else None,
    )
    return OrderCreateResponse(order=order, razorpay=razorpay)


@router.post("/{order_id}/verify-payment", response_model=OrderOut)
def verify_payment_endpoint(
    order_id: UUID,
    payload: VerifyPaymentRequest,
    db: DbSession,
):
    order = service.get_order_by_id(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return service.verify_prepaid_payment(db, order, payload)


@router.post("/{order_id}/simulate-test-payment", response_model=OrderOut)
def simulate_test_payment_endpoint(order_id: UUID, db: DbSession):
    order = service.get_order_by_id(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return service.simulate_test_prepaid_payment(db, order)


@router.post("/{order_id}/fail-payment", response_model=OrderOut)
def fail_payment_endpoint(
    order_id: UUID,
    payload: FailPaymentRequest,
    db: DbSession,
):
    order = service.get_order_by_id(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return service.mark_payment_failed(db, order, reason=payload.reason)


@router.post("/{order_id}/retry-payment", response_model=OrderCreateResponse)
def retry_payment_endpoint(order_id: UUID, db: DbSession):
    order = service.get_order_by_id(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    updated, razorpay = service.retry_prepaid_order(db, order)
    return OrderCreateResponse(order=updated, razorpay=razorpay)


@router.post("/webhook/razorpay")
async def razorpay_webhook_endpoint(
    request: Request,
    db: DbSession,
    x_razorpay_signature: Annotated[str | None, Header(alias="X-Razorpay-Signature")] = None,
):
    raw_body = await request.body()
    return service.handle_razorpay_webhook(db, raw_body, x_razorpay_signature)


@router.get("/admin/list", response_model=list[OrderOut])
def admin_list_orders(
    db: DbSession,
    _admin: AdminUser,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    return list(
        db.scalars(
            select(Order)
            .options(selectinload(Order.items))
            .order_by(Order.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
    )


@router.get("/{order_number}", response_model=OrderOut)
def get_order_endpoint(
    order_number: str,
    db: DbSession,
    current_user: OptionalCurrentUser,
    email: str | None = Query(None),
):
    order = service.get_order_by_number(db, order_number)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    email_matches = bool(email and email.strip().lower() == order.customer_email.lower())
    user_matches = bool(current_user and order.user_id and current_user.id == order.user_id)
    if not (email_matches or user_matches):
        raise HTTPException(status_code=403, detail="Verification email required to view this order.")
    return order
