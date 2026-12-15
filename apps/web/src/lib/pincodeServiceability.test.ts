import assert from "node:assert/strict";
import test from "node:test";

import { estimatePincodeDelivery, calculateShippingFee } from "./pincodeServiceability.ts";

test("validates Indian pincodes and computes upfront shipping thresholds", () => {
  assert.equal(estimatePincodeDelivery("012345"), null);
  assert.equal(estimatePincodeDelivery("60000"), null);

  const chennai = estimatePincodeDelivery("600001", 1200);
  assert.ok(chennai);
  assert.equal(chennai.serviceable, true);
  assert.equal(chennai.shippingFeeInr, 149);
  assert.equal(chennai.estimatedDaysMin, 1);

  assert.equal(calculateShippingFee(2500), 0);
  assert.equal(calculateShippingFee(1998), 149);
});
