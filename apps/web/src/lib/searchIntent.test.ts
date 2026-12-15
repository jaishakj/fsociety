import assert from "node:assert/strict";
import test from "node:test";

import { parseSearchIntent } from "./searchIntent.ts";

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
