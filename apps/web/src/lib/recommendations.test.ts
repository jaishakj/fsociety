import assert from "node:assert/strict";
import test from "node:test";

import { rankPersonalizedProducts, pickCompleteTheLook } from "./recommendations.ts";

const makeProduct = (id: string, name: string, catSlug: string, price: string, stock = 5) => ({
  id,
  name,
  slug: id,
  description: null,
  price,
  currency: "INR",
  stock,
  status: "published",
  category: { id: catSlug, name: catSlug, slug: catSlug },
  images: [],
});

test("ranks matching categories, colors, and within-budget items higher", () => {
  const catalog = [
    makeProduct("p1", "Emerald Maxi Dress", "dress", "1800", 5),
    makeProduct("p2", "Red Lace Mini Dress", "dress", "1600", 5),
    makeProduct("p3", "Silk Saree", "saree", "5500", 5),
  ];

  const ranked = rankPersonalizedProducts(
    catalog,
    {
      recentProducts: [{ id: "r1", categorySlug: "dress", name: "Red Tiered Dress", price: "1700" }],
      wishlistItems: [],
      styleProfile: { categories: ["dress"], sizes: [], colors: ["red"], fit: null, maxBudget: 2000 },
    },
  );
  assert.equal(ranked[0].id, "p2");

  const look = pickCompleteTheLook(catalog[0], catalog, 2);
  assert.equal(look[0].id, "p2");

  // Mini dress at ₹779 should pair with ₹499-₹699 tops/skirts rather than ₹2,799 sarees
  const miniDress = makeProduct("d1", "Scarlet Mini Dress", "dress", "779", 10);
  const richCatalog = [
    miniDress,
    makeProduct("s1", "Banarasi Silk Saree", "saree", "2799", 5),
    makeProduct("t1", "Lavender Camisole", "tops", "599", 10),
    makeProduct("sk1", "Midnight Lace Skirt", "skirts", "499", 10),
  ];
  const sensibleLook = pickCompleteTheLook(miniDress, richCatalog, 2);
  assert.ok(sensibleLook.every((item) => item.category.slug !== "saree"));
});
