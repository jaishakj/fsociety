import assert from "node:assert/strict";
import test from "node:test";

import { extractApiErrorMessage } from "./apiError.ts";

test("surfaces string API error detail verbatim", () => {
  const err = {
    response: {
      status: 409,
      data: { detail: "Only 2 left in stock for Scarlet Coral Embroidered Tiered Mini Dress." },
    },
  };
  assert.equal(
    extractApiErrorMessage(err, "Fallback"),
    "Only 2 left in stock for Scarlet Coral Embroidered Tiered Mini Dress.",
  );
});

test("formats Pydantic v2 validation error array cleanly", () => {
  const err = {
    response: {
      status: 422,
      data: {
        detail: [
          {
            type: "value_error",
            loc: ["body", "postal_code"],
            msg: "Value error, Enter a valid 6-digit Indian pincode.",
          },
        ],
      },
    },
  };
  assert.equal(
    extractApiErrorMessage(err, "Fallback"),
    "PIN code: Enter a valid 6-digit Indian pincode.",
  );
});

test("surfaces HTTP 5xx status when server response is non-JSON and handles network outage", () => {
  const raw500 = {
    response: {
      status: 500,
      data: "Internal Server Error",
    },
  };
  assert.match(extractApiErrorMessage(raw500, "Fallback"), /HTTP 500/);

  const networkErr = { message: "Network Error" };
  assert.match(extractApiErrorMessage(networkErr, "Fallback"), /Could not reach the checkout server/);
});
