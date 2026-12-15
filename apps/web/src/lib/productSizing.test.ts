import assert from "node:assert/strict";
import test from "node:test";

import { productSizesForCategory, productUsesApparelSizes, resolveCategoryKind } from "./productSizing.ts";

test("correctly classifies legacy category slugs by display name", () => {
  assert.equal(resolveCategoryKind("dresses", "Inner Wears", "Lace Brief"), "innerwear");
  assert.equal(resolveCategoryKind("electronics", "Foot Wears", "Panda Charm Sneakers"), "footwear");
  assert.equal(resolveCategoryKind("dress", "Dress", "Emerald Maxi Dress"), "dress");
  assert.equal(resolveCategoryKind("saree", "Saree", "Katan Silk Saree"), "saree");
});

test("returns free-size empty picker for saree and UK sizes for footwear", () => {
  assert.equal(productUsesApparelSizes("saree", "Saree", "Banarasi Saree"), false);
  assert.deepEqual(productSizesForCategory("saree", "Saree"), []);
  assert.equal(productUsesApparelSizes("electronics", "Foot Wears"), true);
  assert.deepEqual(productSizesForCategory("electronics", "Foot Wears"), ["UK 5", "UK 6", "UK 7", "UK 8", "UK 9"]);
});
