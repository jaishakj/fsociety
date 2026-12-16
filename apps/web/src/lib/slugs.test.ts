import assert from "node:assert/strict";
import test from "node:test";

import { humanizeProductSlug, toCleanSlug } from "./slugs.ts";

test("normalizes spaced and bracketed product slugs into lowercase hyphenated slugs", () => {
  assert.equal(toCleanSlug("Rosewood Bandhani Print Saree"), "rosewood-bandhani-print-saree");
  assert.equal(toCleanSlug("Rati Red [Saree blouse combo set]"), "rati-red-saree-blouse-combo-set");
  assert.equal(toCleanSlug("White-Monalisa-Graphic-Oversized_T-Shirt"), "white-monalisa-graphic-oversized-t-shirt");
});

test("humanizes slug into readable title for instant first-paint page title", () => {
  assert.equal(humanizeProductSlug("rosewood-bandhani-print-saree"), "Rosewood Bandhani Print Saree");
  assert.equal(humanizeProductSlug("Rosewood%20Bandhani%20Print%20Saree"), "Rosewood Bandhani Print Saree");
});
