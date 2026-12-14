import assert from "node:assert/strict";
import test from "node:test";

import { MIN_PASSWORD_LENGTH, passwordValidationRules } from "./passwordValidation.ts";

test("password validation enforces minimum length and confirmation match", () => {
  const short = passwordValidationRules("abc", "abc");
  assert.equal(short.find((rule) => rule.id === "length")?.met, false);
  assert.equal(short.find((rule) => rule.id === "match")?.met, true);

  const valid = passwordValidationRules("a".repeat(MIN_PASSWORD_LENGTH), "a".repeat(MIN_PASSWORD_LENGTH));
  assert.equal(valid.every((rule) => rule.met), true);

  const mismatch = passwordValidationRules("a".repeat(MIN_PASSWORD_LENGTH), "b".repeat(MIN_PASSWORD_LENGTH));
  assert.equal(mismatch.find((rule) => rule.id === "length")?.met, true);
  assert.equal(mismatch.find((rule) => rule.id === "match")?.met, false);
});
