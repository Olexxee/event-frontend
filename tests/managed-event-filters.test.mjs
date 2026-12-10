import test from "node:test";
import assert from "node:assert/strict";
import { filterManagedEvents } from "../src/modules/organizer/managed-event-filters.mjs";

const events = [
  { id: "1", title: "Night Market", summary: "Food and music", status: "DRAFT", category: { name: "Food" }, venue: { city: "Lagos" } },
  { id: "2", title: "Design Meetup", summary: "Talks", status: "PUBLISHED", category: { name: "Community" }, venue: { displayName: "Civic Hall" } },
  { id: "3", title: "Summer Session", summary: "Live music", status: "CANCELLED", category: { name: "Music" }, venue: null },
];

test("filters managed events by status", () => {
  assert.deepEqual(filterManagedEvents(events, "", "DRAFT").map((event) => event.id), ["1"]);
  assert.deepEqual(filterManagedEvents(events, "", "OTHER").map((event) => event.id), ["3"]);
});

test("searches title, summary, category and venue fields without mutating input", () => {
  assert.deepEqual(filterManagedEvents(events, "civic", "ALL").map((event) => event.id), ["2"]);
  assert.deepEqual(filterManagedEvents(events, "FOOD", "ALL").map((event) => event.id), ["1"]);
  assert.equal(events.length, 3);
});

test("combines search and status filters", () => {
  assert.deepEqual(filterManagedEvents(events, "live music", "DRAFT"), []);
  assert.deepEqual(filterManagedEvents(events, "live music", "OTHER").map((event) => event.id), ["3"]);
});
