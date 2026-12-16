import assert from "node:assert/strict";
import test from "node:test";

import { filterStorefrontProductList, isValidStorefrontProduct } from "./productGuards.ts";

test("rejects sub-floor and invalid prices on storefront", () => {
  assert.equal(isValidStorefrontProduct({ price: "1.00" }), false);
  assert.equal(isValidStorefrontProduct({ price: "0.00" }), false);
  assert.equal(isValidStorefrontProduct({ price: "-50" }), false);
  assert.equal(isValidStorefrontProduct({ price: "98.99" }), false);
  assert.equal(isValidStorefrontProduct({ price: "99.00" }), true);
  assert.equal(isValidStorefrontProduct({ price: "799.00" }), true);
});

test("filters sub-floor items from list response and adjusts total", () => {
  const result = filterStorefrontProductList({
    items: [
      { id: "1", name: "Camilla", slug: "camilla", description: null, price: "1.00", currency: "INR", stock: 30, status: "published", category: { id: "c1", name: "Dress", slug: "dress" }, images: [] },
      { id: "2", name: "Scarlet", slug: "scarlet", description: null, price: "779.00", currency: "INR", stock: 30, status: "published", category: { id: "c1", name: "Dress", slug: "dress" }, images: [] },
    ],
    total: 46,
    page: 1,
    page_size: 20,
  });

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].id, "2");
  assert.equal(result.total, 45);
});
