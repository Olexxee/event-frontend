import test from "node:test";
import assert from "node:assert/strict";
import { evaluateEventPublishReadiness } from "../src/modules/organizer/event-publish-readiness.mjs";

const validSchedule = [
  { startsAt: "2027-03-10T18:00:00.000Z", endsAt: "2027-03-10T20:00:00.000Z" },
];

function evaluate(overrides = {}) {
  return evaluateEventPublishReadiness({
    applicationStatus: "APPROVED",
    applicationPending: false,
    applicationError: false,
    moderationStatus: "CLEAR",
    format: "IN_PERSON",
    schedules: validSchedule,
    hasVenue: true,
    ...overrides,
  });
}

test("marks a draft ready only when every backend publish rule passes", () => {
  assert.deepEqual(evaluate(), {
    approvalReady: true,
    approvalUnavailable: false,
    scheduleReady: true,
    venueReady: true,
    moderationReady: true,
    allReady: true,
  });
});

test("keeps organizer approval blocked until the application is approved", () => {
  const result = evaluate({ applicationStatus: "UNDER_REVIEW" });
  assert.equal(result.approvalReady, false);
  assert.equal(result.allReady, false);
});

test("distinguishes an unavailable approval check from a negative decision", () => {
  assert.equal(evaluate({ applicationPending: true, applicationStatus: null }).approvalUnavailable, false);
  assert.equal(evaluate({ applicationError: true, applicationStatus: null }).approvalUnavailable, true);
  assert.equal(evaluate({ applicationStatus: null }).approvalUnavailable, true);
});

test("requires at least one valid schedule and an end after each start", () => {
  assert.equal(evaluate({ schedules: [] }).scheduleReady, false);
  assert.equal(evaluate({ schedules: [{ startsAt: "bad", endsAt: "also-bad" }] }).scheduleReady, false);
  assert.equal(evaluate({ schedules: [{ startsAt: validSchedule[0].startsAt, endsAt: validSchedule[0].startsAt }] }).scheduleReady, false);
});

test("requires a venue for in-person and hybrid events but not online events", () => {
  assert.equal(evaluate({ format: "IN_PERSON", hasVenue: false }).venueReady, false);
  assert.equal(evaluate({ format: "HYBRID", hasVenue: false }).venueReady, false);
  assert.equal(evaluate({ format: "ONLINE", hasVenue: false }).venueReady, true);
});

test("blocks publishing unless moderation is clear", () => {
  const result = evaluate({ moderationStatus: "UNDER_REVIEW" });
  assert.equal(result.moderationReady, false);
  assert.equal(result.allReady, false);
});
