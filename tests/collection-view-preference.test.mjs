import test from "node:test";
import assert from "node:assert/strict";
import {
  COLLECTION_VIEW_MODES,
  collectionViewStorageKey,
  readCollectionViewPreference,
  writeCollectionViewPreference,
} from "../src/shared/collections/collection-view-preference.mjs";

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("collection view preferences use a collection-scoped key", () => {
  assert.equal(
    collectionViewStorageKey("organizer:org_1:events"),
    "events:collection-view:organizer:org_1:events",
  );
  assert.notEqual(
    collectionViewStorageKey("organizer:org_1:events"),
    collectionViewStorageKey("organizer:org_1:vybe-offerings"),
  );
});

test("reads a stored view only when the collection supports it", () => {
  const storage = createStorage({ events: "table", unsupported: "map" });
  assert.equal(readCollectionViewPreference(storage, "events"), "table");
  assert.equal(readCollectionViewPreference(storage, "unsupported"), "grid");
  assert.equal(readCollectionViewPreference(storage, "events", ["grid", "list"]), "grid");
});

test("writes the selected view and handles unavailable storage", () => {
  const storage = createStorage();
  assert.equal(writeCollectionViewPreference(storage, "events", "list"), true);
  assert.equal(readCollectionViewPreference(storage, "events"), "list");
  assert.equal(
    writeCollectionViewPreference({ setItem() { throw new Error("blocked"); } }, "events", "grid"),
    false,
  );
  assert.deepEqual(COLLECTION_VIEW_MODES, ["grid", "list", "table"]);
});
