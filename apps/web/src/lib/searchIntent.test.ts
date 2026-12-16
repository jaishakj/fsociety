import assert from "node:assert/strict";
import test from "node:test";

import { matchesProductAttributes, parseSearchIntent } from "./searchIntent.ts";

test("extracts category, budget, and dark colour hints from natural-language query", () => {
  const categories = [
    { id: "1", name: "Dress", slug: "dress" },
    { id: "2", name: "Saree", slug: "saree" },
  ];
  const parsed = parseSearchIntent("Show me dark dresses under ₹2,000 for evening", categories);
  assert.equal(parsed.categorySlug, "dress");
  assert.equal(parsed.maxPrice, 2000);
  assert.ok(parsed.colorTokens.includes("black"));
  assert.ok(parsed.colorTokens.includes("midnight"));
  const singular = parseSearchIntent("dark dress under 2000");
  assert.equal(singular.categorySlug, "dress");
  assert.equal(singular.categoryLabel, "Dress");
  assert.equal(singular.maxPrice, 2000);
  assert.ok(singular.tags.includes("Dress"));
  assert.ok(singular.tags.includes("Dark"));
});

test("filters products by available size and excludes out-of-stock or unsized categories", () => {
  const dress = {
    id: "d1",
    name: "Scarlet Mini Dress",
    slug: "scarlet-mini-dress",
    description: null,
    price: "799.00",
    currency: "INR",
    stock: 5,
    status: "published",
    category: { id: "c1", name: "Dress", slug: "dress" },
    images: [],
  };
  const skirt = {
    id: "sk1",
    name: "Midnight Flow Skirt",
    slug: "midnight-flow-skirt",
    description: null,
    price: "499.00",
    currency: "INR",
    stock: 5,
    status: "published",
    category: { id: "c2", name: "Skirts", slug: "skirts" },
    images: [],
  };
  const saree = {
    id: "sa1",
    name: "Rosewood Saree",
    slug: "rosewood-saree",
    description: null,
    price: "899.00",
    currency: "INR",
    stock: 5,
    status: "published",
    category: { id: "c3", name: "Saree", slug: "saree" },
    images: [],
  };
  const outOfStockDress = { ...dress, id: "d2", stock: 0 };

  assert.equal(matchesProductAttributes(dress, { size: "XS" }), true);
  assert.equal(matchesProductAttributes(skirt, { size: "XS" }), false);
  assert.equal(matchesProductAttributes(skirt, { size: "M" }), true);
  assert.equal(matchesProductAttributes(saree, { size: "M" }), false);
  assert.equal(matchesProductAttributes(outOfStockDress, { size: "M" }), false);
});
