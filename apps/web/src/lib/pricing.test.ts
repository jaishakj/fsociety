import assert from "node:assert/strict";
import test from "node:test";

import { computeCheckoutTotals, formatINR, validatePromoLocally } from "./pricing.ts";

test("formats INR with Indian digit grouping and no trailing .00", () => {
  assert.equal(formatINR("1299.00"), "₹1,299");
  assert.equal(formatINR(100000), "₹1,00,000");
  assert.equal(formatINR(899), "₹899");
});

test("enforces SEIICHI69 promo rules and recalculates shipping threshold after discount", () => {
  assert.equal(validatePromoLocally("seiichi69", 698).valid, false);
  assert.equal(validatePromoLocally("seiichi69", 699).valid, true);
  assert.equal(validatePromoLocally("OTHER", 1200).valid, false);

  // ₹899 + ₹149 shipping = ₹1,048 without promo
  const baseline = computeCheckoutTotals({ subtotal: 899, paymentMethod: "prepaid" });
  assert.equal(baseline.shippingFee, 149);
  assert.equal(baseline.grandTotal, 1048);

  // ₹1,827 + ₹49 COD = ₹1,876
  const codExample = computeCheckoutTotals({ subtotal: 1827, paymentMethod: "cod" });
  assert.equal(codExample.shippingFee, 149);
  assert.equal(codExample.codFee, 49);
  assert.equal(codExample.grandTotal, 1827 + 149 + 49);

  // ₹2,020 - ₹69 = ₹1,951 (< ₹1,999 threshold), so ₹149 shipping applies
  const edgeThreshold = computeCheckoutTotals({
    subtotal: 2020,
    paymentMethod: "prepaid",
    promoCode: "SEIICHI69",
  });
  assert.equal(edgeThreshold.discount, 69);
  assert.equal(edgeThreshold.shippingFee, 149);
  assert.equal(edgeThreshold.grandTotal, 2100);
});
