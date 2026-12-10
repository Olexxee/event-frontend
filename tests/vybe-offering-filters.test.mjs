import test from "node:test";
import assert from "node:assert/strict";
import { filterVybeOfferings } from "../src/modules/vybe/vybe-offering-filters.mjs";

const offerings = [
  { id: "1", category: "ACCOMMODATION", status: "PUBLISHED", draftVersion: { version: 2, content: { title: "Deluxe Room", description: "City hotel stay", location: { city: "Ibadan", state: "Oyo", country: "Nigeria" } } }, publishedVersion: { version: 1, content: { title: "Room", description: "Old copy", location: { city: "Ibadan" } } } },
  { id: "2", category: "DINING", status: "PUBLISHED", draftVersion: null, publishedVersion: { version: 3, content: { title: "Chef Table", description: "Private dining", location: { city: "Lagos", state: "Lagos" } } } },
  { id: "3", category: "DRINKS", status: "DRAFT", draftVersion: null, publishedVersion: null },
];

test("filters Vybe offerings by category and effective version status", () => {
  assert.deepEqual(filterVybeOfferings(offerings, "", "ACCOMMODATION", "DRAFT").map((item) => item.id), ["1"]);
  assert.deepEqual(filterVybeOfferings(offerings, "", "ALL", "PUBLISHED").map((item) => item.id), ["2"]);
  assert.deepEqual(filterVybeOfferings(offerings, "", "ALL", "OTHER").map((item) => item.id), ["3"]);
});

test("searches the effective version title, description and location", () => {
  assert.deepEqual(filterVybeOfferings(offerings, "ibadan", "ALL", "ALL").map((item) => item.id), ["1"]);
  assert.deepEqual(filterVybeOfferings(offerings, "private dining", "ALL", "ALL").map((item) => item.id), ["2"]);
  assert.deepEqual(filterVybeOfferings(offerings, "deluxe", "ACCOMMODATION", "DRAFT").map((item) => item.id), ["1"]);
});

test("combines filters without mutating source data", () => {
  assert.deepEqual(filterVybeOfferings(offerings, "ibadan", "DINING", "ALL"), []);
  assert.equal(offerings.length, 3);
});
