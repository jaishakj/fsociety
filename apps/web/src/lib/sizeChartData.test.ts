import assert from "node:assert/strict";
import test from "node:test";

import {
  buildProductSizeProfile,
  cmToInches,
  recommendSizeForMeasurements,
} from "./sizeChartData.ts";

test("generates distinct anatomy profiles and recommends measurements accurately", () => {
  const miniDress = buildProductSizeProfile({
    name: "Scarlet Coral Embroidered Tiered Mini Dress",
    description: "Smocked bodice with tiered silhouette",
    stock: 10,
    category: { id: "1", name: "Dress", slug: "dress" },
  });
  assert.equal(miniDress.kind, "dress");
  assert.match(miniDress.silhouetteLabel, /Mini/i);
  assert.match(miniDress.fabricStretch, /stretch/i);

  const rec = recommendSizeForMeasurements(miniDress, {
    bustCm: 85,
    waistCm: 68,
    hipCm: 93,
  });
  assert.ok(rec);
  assert.equal(rec.size, "S");

  const saree = buildProductSizeProfile({
    name: "Red Pure Katan Silk Banarasi Handloom Saree",
    description: "Handloom pure katan silk",
    stock: 4,
    category: { id: "2", name: "Saree", slug: "saree" },
  });
  assert.equal(saree.kind, "saree");
  assert.equal(saree.isLengthInMeters, true);
  assert.equal(recommendSizeForMeasurements(saree, { bustCm: 90 })?.size, "Free Size");

  const sneakers = buildProductSizeProfile({
    name: "Panda Charm Black & White High-Top Sneakers",
    description: null,
    stock: 5,
    category: { id: "3", name: "Foot Wears", slug: "electronics" },
  });
  assert.equal(sneakers.kind, "footwear");
  assert.equal(recommendSizeForMeasurements(sneakers, { footCm: 25.0 })?.size, "UK 7");

  assert.equal(cmToInches(25.4), 10);
});
