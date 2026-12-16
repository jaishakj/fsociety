from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from decimal import Decimal

PROMO_CODE_SEIICHI69 = "SEIICHI69"
PROMO_MIN_SUBTOTAL_INR = Decimal("699.00")
PROMO_DISCOUNT_INR = Decimal("69.00")

FREE_SHIPPING_THRESHOLD_INR = Decimal("1999.00")
STANDARD_SHIPPING_FEE_INR = Decimal("149.00")
COD_FEE_INR = Decimal("49.00")

_LOCAL_PREFIXES = ("600", "601", "602", "603")
_SOUTH_METRO_PREFIXES = ("560", "500", "641", "682")
_TIER1_METRO_PREFIXES = ("400", "401", "411", "110", "122", "201", "700", "380")
_COD_ALLOWED_FIRST_DIGITS = {"1", "2", "3", "4", "5", "6", "7", "8"}


@dataclass(frozen=True)
class OrderTotals:
    subtotal_inr: Decimal
    promo_code: str | None
    discount_inr: Decimal
    shipping_fee_inr: Decimal
    cod_fee_inr: Decimal
    total_inr: Decimal


def is_cod_available_for_pincode(pincode: str) -> bool:
    cleaned = pincode.strip()
    return len(cleaned) == 6 and cleaned[0] in _COD_ALLOWED_FIRST_DIGITS


def estimate_delivery_window(pincode: str, now: datetime | None = None) -> str:
    cleaned = pincode.strip()
    ref = now or datetime.now(UTC)
    if cleaned.startswith(_LOCAL_PREFIXES):
        min_days, max_days = 1, 2
    elif cleaned.startswith(_SOUTH_METRO_PREFIXES):
        min_days, max_days = 2, 3
    elif cleaned.startswith(_TIER1_METRO_PREFIXES):
        min_days, max_days = 3, 4
    elif cleaned.startswith(("6", "5")):
        min_days, max_days = 3, 5
    elif cleaned.startswith(("4", "3", "1", "2", "7", "8")):
        min_days, max_days = 4, 6
    else:
        min_days, max_days = 5, 8

    start = (ref + timedelta(days=min_days)).strftime("%d %b").lstrip("0")
    end = (ref + timedelta(days=max_days)).strftime("%d %b").lstrip("0")
    return f"Est. {start} – {end}"


def validate_promo_code(raw_code: str | None, subtotal_inr: Decimal) -> tuple[str | None, Decimal]:
    if not raw_code or not raw_code.strip():
        return None, Decimal("0.00")

    normalized = raw_code.strip().upper()
    if normalized != PROMO_CODE_SEIICHI69:
        raise ValueError("Invalid promo code. Currently active code: SEIICHI69 (₹69 off ₹699+).")

    if subtotal_inr < PROMO_MIN_SUBTOTAL_INR:
        raise ValueError("SEIICHI69 is valid on orders of ₹699 or more.")

    return PROMO_CODE_SEIICHI69, PROMO_DISCOUNT_INR


def compute_order_totals(
    *,
    subtotal_inr: Decimal,
    payment_method: str,
    promo_code: str | None,
    cod_available: bool,
) -> OrderTotals:
    if subtotal_inr <= 0:
        raise ValueError("Order subtotal must be positive.")

    applied_code, discount_inr = validate_promo_code(promo_code, subtotal_inr)
    discounted_subtotal = max(Decimal("0.00"), subtotal_inr - discount_inr)

    shipping_fee_inr = (
        Decimal("0.00")
        if discounted_subtotal >= FREE_SHIPPING_THRESHOLD_INR
        else STANDARD_SHIPPING_FEE_INR
    )

    if payment_method == "cod":
        if not cod_available:
            raise ValueError("Cash on Delivery is not available for this pincode.")
        cod_fee_inr = COD_FEE_INR
    elif payment_method == "prepaid":
        cod_fee_inr = Decimal("0.00")
    else:
        raise ValueError("Unsupported payment method.")

    total_inr = discounted_subtotal + shipping_fee_inr + cod_fee_inr
    return OrderTotals(
        subtotal_inr=subtotal_inr.quantize(Decimal("0.01")),
        promo_code=applied_code,
        discount_inr=discount_inr.quantize(Decimal("0.01")),
        shipping_fee_inr=shipping_fee_inr.quantize(Decimal("0.01")),
        cod_fee_inr=cod_fee_inr.quantize(Decimal("0.01")),
        total_inr=total_inr.quantize(Decimal("0.01")),
    )
