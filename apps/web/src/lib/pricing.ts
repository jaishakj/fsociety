import {
  calculateShippingFee,
  COD_VERIFICATION_FEE_INR,
  FREE_SHIPPING_THRESHOLD_INR,
} from "./pincodeServiceability.ts";

export const PROMO_CODE_SEIICHI69 = "SEIICHI69";
export const PROMO_MIN_SUBTOTAL_INR = 699;
export const PROMO_DISCOUNT_INR = 69;

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/**
 * Formats an amount in Indian Rupees with Indian digit grouping (e.g. ₹1,299, ₹1,00,000).
 * Whole-rupee prices omit ".00".
 */
export function formatINR(amount: number | string): string {
  const numeric = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(numeric)) return "₹0";
  const rounded = Math.round(numeric * 100) / 100;
  if (Number.isInteger(rounded)) {
    return `₹${inrWholeFormatter.format(rounded)}`;
  }
  return `₹${inrDecimalFormatter.format(rounded)}`;
}

export function validatePromoLocally(
  rawCode: string | null | undefined,
  subtotalInr: number,
): { valid: boolean; code: string | null; discountInr: number; message: string } {
  const normalized = (rawCode ?? "").trim().toUpperCase();
  if (!normalized) {
    return { valid: false, code: null, discountInr: 0, message: "Enter a promo code." };
  }
  if (normalized !== PROMO_CODE_SEIICHI69) {
    return {
      valid: false,
      code: null,
      discountInr: 0,
      message: "Invalid promo code. Use SEIICHI69 for ₹69 off orders ₹699+.",
    };
  }
  if (subtotalInr < PROMO_MIN_SUBTOTAL_INR) {
    return {
      valid: false,
      code: null,
      discountInr: 0,
      message: `SEIICHI69 applies to orders of ₹${PROMO_MIN_SUBTOTAL_INR} or more.`,
    };
  }
  return {
    valid: true,
    code: PROMO_CODE_SEIICHI69,
    discountInr: PROMO_DISCOUNT_INR,
    message: `Code ${PROMO_CODE_SEIICHI69} applied (₹${PROMO_DISCOUNT_INR} off).`,
  };
}

export interface ComputedCheckoutTotals {
  subtotal: number;
  appliedPromoCode: string | null;
  discount: number;
  discountedSubtotal: number;
  shippingFee: number;
  codFee: number;
  grandTotal: number;
  remainingForFreeShipping: number;
  freeShippingProgress: number;
}

export function computeCheckoutTotals({
  subtotal,
  paymentMethod = "prepaid",
  promoCode = null,
  codAvailable = true,
}: {
  subtotal: number;
  paymentMethod?: "prepaid" | "cod";
  promoCode?: string | null;
  codAvailable?: boolean;
}): ComputedCheckoutTotals {
  const promoCheck = promoCode ? validatePromoLocally(promoCode, subtotal) : null;
  const appliedPromoCode = promoCheck?.valid ? promoCheck.code : null;
  const discount = promoCheck?.valid ? promoCheck.discountInr : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingFee = calculateShippingFee(discountedSubtotal);
  const codFee = paymentMethod === "cod" && codAvailable && subtotal > 0 ? COD_VERIFICATION_FEE_INR : 0;
  const grandTotal = discountedSubtotal + shippingFee + codFee;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_INR - discountedSubtotal);
  const freeShippingProgress = Math.min(1, discountedSubtotal / FREE_SHIPPING_THRESHOLD_INR);

  return {
    subtotal,
    appliedPromoCode,
    discount,
    discountedSubtotal,
    shippingFee,
    codFee,
    grandTotal,
    remainingForFreeShipping,
    freeShippingProgress,
  };
}
