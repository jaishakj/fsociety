import assert from "node:assert/strict";
import test from "node:test";

import { formatCategoryLabel, resolveCategorySlugAlias } from "./categoryLabels.ts";

test("normalizes category display labels cleanly", () => {
  assert.equal(formatCategoryLabel("Dress"), "Dresses");
  assert.equal(formatCategoryLabel("Foot Wears"), "Footwear");
  assert.equal(formatCategoryLabel("Inner Wears"), "Innerwear");
  assert.equal(formatCategoryLabel("Saree"), "Sarees");
  assert.equal(formatCategoryLabel("Skirts"), "Skirts");
  assert.equal(formatCategoryLabel("T-Shirts"), "T-Shirts");
  assert.equal(formatCategoryLabel("Tops"), "Tops");
});

test("keeps existing category slugs working and maps new label aliases", () => {
  const categories = [
    { id: "1", name: "Dress", slug: "dress" },
    { id: "2", name: "Foot Wears", slug: "electronics" },
    { id: "3", name: "Inner Wears", slug: "dresses" },
    { id: "4", name: "Saree", slug: "saree" },
  ];

  assert.equal(resolveCategorySlugAlias("dress", categories), "dress");
  assert.equal(resolveCategorySlugAlias("electronics", categories), "electronics");
  assert.equal(resolveCategorySlugAlias("dresses", categories), "dresses");
  assert.equal(resolveCategorySlugAlias("footwear", categories), "electronics");
  assert.equal(resolveCategorySlugAlias("innerwear", categories), "dresses");
  assert.equal(resolveCategorySlugAlias("sarees", categories), "saree");
});
