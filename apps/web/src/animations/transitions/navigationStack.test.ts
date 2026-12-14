import assert from "node:assert/strict";
import test from "node:test";

import { advanceNavigationStack, createNavigationStack } from "./navigationStack.ts";

test("tracks forward push and browser back/forward pop direction", () => {
  let stack = createNavigationStack("/");

  let step = advanceNavigationStack(stack, "/shop", "PUSH");
  assert.equal(step.direction, 1);
  stack = step.stack;

  step = advanceNavigationStack(stack, "/product/tee", "PUSH");
  assert.equal(step.direction, 1);
  stack = step.stack;

  step = advanceNavigationStack(stack, "/shop", "POP");
  assert.equal(step.direction, -1);
  stack = step.stack;

  step = advanceNavigationStack(stack, "/product/tee", "POP");
  assert.equal(step.direction, 1);
  stack = step.stack;

  step = advanceNavigationStack(stack, "/wishlist", "REPLACE");
  assert.equal(step.direction, 0);
  assert.deepEqual(step.stack.entries, ["/", "/shop", "/wishlist"]);
});

test("unknown POP falls back cleanly without guessing direction", () => {
  const stack = createNavigationStack("/shop");
  const step = advanceNavigationStack(stack, "/unknown", "POP");
  assert.equal(step.direction, 0);
  assert.deepEqual(step.stack, stack);
});
