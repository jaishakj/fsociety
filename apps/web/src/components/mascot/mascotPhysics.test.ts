import assert from "node:assert/strict";
import test from "node:test";

import {
  clampDt,
  createBlinkState,
  sampleAsymmetricBreath,
  stepBlinkState,
  stepCriticalSpring,
  stepDampedSpring,
} from "./mascotPhysics.ts";

test("clampDt caps frame stalls to 50ms and clamps non-positive values", () => {
  assert.equal(clampDt(-10), 0);
  assert.equal(clampDt(16.6667), 16.6667 / 1000);
  assert.equal(clampDt(250), 0.05);
});

test("critically-damped and substepped springs produce identical motion at 60Hz vs 120Hz", () => {
  const s60 = { value: 0, velocity: 0 };
  const s120 = { value: 0, velocity: 0 };
  for (let i = 0; i < 60; i++) stepCriticalSpring(s60, 12, 18, 1 / 60);
  for (let i = 0; i < 120; i++) stepCriticalSpring(s120, 12, 18, 1 / 120);
  assert.ok(Math.abs(s60.value - s120.value) < 1e-6);

  // Mid-flight at 0.25s should also agree cleanly across 60Hz vs 120Hz
  const c60 = { value: 0, velocity: 0 };
  const c120 = { value: 0, velocity: 0 };
  for (let i = 0; i < 15; i++) stepCriticalSpring(c60, 10, 11, 1 / 60);
  for (let i = 0; i < 30; i++) stepCriticalSpring(c120, 10, 11, 1 / 120);
  assert.ok(Math.abs(c60.value - c120.value) < 1e-6);

  const d60 = { value: 0, velocity: 0 };
  const d120 = { value: 0, velocity: 0 };
  for (let i = 0; i < 15; i++) stepDampedSpring(d60, 10, 9, 0.45, 1 / 60);
  for (let i = 0; i < 30; i++) stepDampedSpring(d120, 10, 9, 0.45, 1 / 120);
  assert.ok(Math.abs(d60.value - d120.value) < 1e-3);
});

test("asymmetric breath inhales faster than it exhales", () => {
  assert.ok(sampleAsymmetricBreath(0) < 0.01);
  // Peak occurs around 36% of 2.6s cycle (~0.936s)
  const nearPeak = sampleAsymmetricBreath(0.936, 2.6);
  assert.ok(nearPeak > 0.99);
  // Halfway through cycle (1.3s) exhale has barely started vs symmetric 50%
  assert.ok(sampleAsymmetricBreath(1.3, 2.6) > 0.8);
});

test("eased blink transitions smoothly through closing, hold, opening", () => {
  const blink = createBlinkState(() => 0); // waits 1.6s, no double blink (> 0.22 needed later)
  stepBlinkState(blink, 1.6, () => 0.9);
  const midClose = stepBlinkState(blink, 0.03, () => 0.9);
  assert.ok(midClose > 0 && midClose < 1);
  const atHold = stepBlinkState(blink, 0.04, () => 0.9);
  assert.equal(atHold, 1);
  const midOpen = stepBlinkState(blink, 0.1, () => 0.9);
  assert.ok(midOpen > 0 && midOpen < 1);
  const finished = stepBlinkState(blink, 0.12, () => 0.9);
  assert.equal(finished, 0);
});
