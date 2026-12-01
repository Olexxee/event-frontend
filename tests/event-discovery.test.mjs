import test from "node:test";
import assert from "node:assert/strict";
import {
  buildEventSearchParams,
  getEventFiltersFromSearchParams,
} from "../src/modules/events/event-discovery.utils.mjs";

test("URL filters are read from the current location and whitespace is normalized", () => {
  const params = new URLSearchParams("search=%20Afrobeats%20&city=%20Ibadan&category=music");
  assert.deepEqual(getEventFiltersFromSearchParams(params), {
    search: "Afrobeats",
    city: "Ibadan",
    category: "music",
  });
});

test("missing and blank URL filters resolve to undefined", () => {
  assert.deepEqual(
    getEventFiltersFromSearchParams(new URLSearchParams("search=%20&city=&unrelated=value")),
    { search: undefined, city: undefined, category: undefined },
  );
});

test("form values serialize in stable order and omit blank filters", () => {
  assert.equal(
    buildEventSearchParams({ search: "  Afrobeats ", city: " Ibadan ", category: "" }).toString(),
    "search=Afrobeats&city=Ibadan",
  );
});

test("all supported filters round-trip through the URL", () => {
  const submitted = buildEventSearchParams({
    search: "Live music",
    city: "Lagos",
    category: "music",
  });
  assert.deepEqual(getEventFiltersFromSearchParams(submitted), {
    search: "Live music",
    city: "Lagos",
    category: "music",
  });
});

test("unsupported form fields never leak into the discovery URL", () => {
  assert.equal(
    buildEventSearchParams({ search: "Jazz", city: "Abuja", category: "music", cursor: "secret", limit: "100" }).toString(),
    "search=Jazz&city=Abuja&category=music",
  );
});
