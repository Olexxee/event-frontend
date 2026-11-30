import test from "node:test";
import assert from "node:assert/strict";
import { isInvalidSessionError } from "../src/shared/auth/session-errors.mjs";

test("treats an unauthorized refresh response as an invalid session", () => {
  assert.equal(isInvalidSessionError({ status: 401 }), true);
});

test("does not treat network failures as an invalid session", () => {
  assert.equal(isInvalidSessionError({ status: 0 }), false);
  assert.equal(isInvalidSessionError(new TypeError("Failed to fetch")), false);
});

test("does not treat server failures as an invalid session", () => {
  assert.equal(isInvalidSessionError({ status: 500 }), false);
  assert.equal(isInvalidSessionError({ status: 503 }), false);
});

test("does not infer session expiry from malformed errors", () => {
  assert.equal(isInvalidSessionError(null), false);
  assert.equal(isInvalidSessionError("unauthorized"), false);
});
