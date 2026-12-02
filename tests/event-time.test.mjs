import test from "node:test";
import assert from "node:assert/strict";
import {
  getSupportedTimeZones,
  isValidTimeZone,
  isoToLocalDateTime,
  localDateTimeToIso,
} from "../src/modules/organizer/event-time.mjs";

test("converts Africa/Lagos wall time to the correct UTC instant", () => {
  assert.equal(localDateTimeToIso("2026-06-01T09:30", "Africa/Lagos"), "2026-06-01T08:30:00.000Z");
});

test("round trips an instant through its event timezone", () => {
  const iso = "2026-06-01T08:30:00.000Z";
  assert.equal(isoToLocalDateTime(iso, "Africa/Lagos"), "2026-06-01T09:30");
  assert.equal(localDateTimeToIso(isoToLocalDateTime(iso, "Africa/Lagos"), "Africa/Lagos"), iso);
});

test("rejects nonexistent local times during a daylight-saving gap", () => {
  assert.throws(
    () => localDateTimeToIso("2026-03-08T02:30", "America/New_York"),
    /does not exist/,
  );
});

test("rejects ambiguous local times instead of silently choosing an occurrence", () => {
  assert.throws(
    () => localDateTimeToIso("2026-11-01T01:30", "America/New_York"),
    /occurs twice/,
  );
});

test("rejects invalid dates and unknown timezones", () => {
  assert.throws(() => localDateTimeToIso("2026-02-30T09:30", "Africa/Lagos"), /does not exist/);
  assert.throws(() => localDateTimeToIso("2026-06-01T09:30", "Not/A_Timezone"), /valid IANA timezone/);
});

test("validates timezone identifiers and exposes a supported selection list", () => {
  assert.equal(isValidTimeZone("Africa/Lagos"), true);
  assert.equal(isValidTimeZone("Not/A_Timezone"), false);
  assert.equal(getSupportedTimeZones().includes("UTC"), true);
  assert.equal(getSupportedTimeZones().includes("Africa/Lagos"), true);
});
