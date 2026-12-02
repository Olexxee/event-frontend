import test from "node:test";
import assert from "node:assert/strict";
import { getManagedEventCoverUrl } from "../src/modules/organizer/managed-event-presentation.mjs";

test("selects the cover image attachment", () => {
  assert.equal(
    getManagedEventCoverUrl([
      { role: "GALLERY", sortOrder: 0, mediaAsset: { resourceType: "IMAGE", secureUrl: "https://cdn.example/gallery.jpg" } },
      { role: "COVER", sortOrder: 1, mediaAsset: { resourceType: "IMAGE", secureUrl: "https://cdn.example/cover.jpg" } },
    ]),
    "https://cdn.example/cover.jpg",
  );
});

test("selects the earliest cover when more than one is returned", () => {
  assert.equal(
    getManagedEventCoverUrl([
      { role: "COVER", sortOrder: 2, mediaAsset: { resourceType: "IMAGE", secureUrl: "https://cdn.example/later.jpg" } },
      { role: "COVER", sortOrder: 0, mediaAsset: { resourceType: "IMAGE", secureUrl: "https://cdn.example/first.jpg" } },
    ]),
    "https://cdn.example/first.jpg",
  );
});

test("ignores video attachments and covers without a usable URL", () => {
  assert.equal(
    getManagedEventCoverUrl([
      { role: "COVER", sortOrder: 0, mediaAsset: { resourceType: "VIDEO", secureUrl: "https://cdn.example/video.mp4" } },
      { role: "COVER", sortOrder: 1, mediaAsset: { resourceType: "IMAGE", secureUrl: "  " } },
    ]),
    null,
  );
});

test("returns null when no cover exists", () => {
  assert.equal(getManagedEventCoverUrl([]), null);
});
