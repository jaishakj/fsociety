import assert from "node:assert/strict";
import test from "node:test";

import {
  CHRISTMAS_END_ISO,
  CHRISTMAS_OFFER,
  formatChristmasPageTitle,
  isChristmasActive,
} from "./christmasTheme.ts";

test("Christmas theme is active before 1 Jan 2027 00:00 IST", () => {
  const beforeEnd = new Date("2026-12-25T10:00:00+05:30");
  assert.equal(isChristmasActive(beforeEnd), true);
  assert.equal(
    formatChristmasPageTitle("FSOCIETY | Dresses built to stand out", beforeEnd),
    "FSOCIETY | Dresses built to stand out · Christmas Edit",
  );
});

test("Christmas theme auto-disables at and after 1 Jan 2027 00:00 IST", () => {
  const atEnd = new Date(CHRISTMAS_END_ISO);
  const afterEnd = new Date("2027-01-01T00:00:01+05:30");
  assert.equal(isChristmasActive(atEnd), false);
  assert.equal(isChristmasActive(afterEnd), false);
  assert.equal(
    formatChristmasPageTitle("FSOCIETY | Dresses built to stand out", afterEnd),
    "FSOCIETY | Dresses built to stand out",
  );
});

test("Christmas offer terms match the existing store promo exactly", () => {
  assert.equal(CHRISTMAS_OFFER.code, "SEIICHI69");
  assert.equal(CHRISTMAS_OFFER.discountINR, 69);
  assert.equal(CHRISTMAS_OFFER.minOrderINR, 699);
  assert.equal(CHRISTMAS_OFFER.freeShippingINR, 1999);
});
