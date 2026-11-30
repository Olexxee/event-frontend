import test from "node:test";
import assert from "node:assert/strict";
import { isoToLocalDateTime, localDateTimeToIso } from "../src/modules/organizer/event-time.mjs";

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

test("chooses the first occurrence of an ambiguous daylight-saving time", () => {
  assert.equal(localDateTimeToIso("2026-11-01T01:30", "America/New_York"), "2026-11-01T05:30:00.000Z");
});

test("rejects invalid dates and unknown timezones", () => {
  assert.throws(() => localDateTimeToIso("2026-02-30T09:30", "Africa/Lagos"), /does not exist/);
  assert.throws(() => localDateTimeToIso("2026-06-01T09:30", "Not/A_Timezone"));
});
