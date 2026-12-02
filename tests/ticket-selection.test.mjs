import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateTicketSelectionTotal,
  selectableTicketMaximum,
} from "../src/modules/events/ticket-selection.mjs";

test("calculates mixed ticket selections exactly in minor units", () => {
  assert.equal(
    calculateTicketSelectionTotal([
      { unitPriceMinor: "250000", quantity: 2 },
      { unitPriceMinor: "125050", quantity: 1 },
    ]),
    "625050",
  );
  assert.equal(calculateTicketSelectionTotal([]), "0");
});

test("caps selectable quantities at both inventory and per-order limits", () => {
  assert.equal(
    selectableTicketMaximum({ availableQuantity: 3, maxPerOrder: 10 }),
    3,
  );
  assert.equal(
    selectableTicketMaximum({ availableQuantity: 30, maxPerOrder: 10 }),
    10,
  );
  assert.equal(
    selectableTicketMaximum({ availableQuantity: 0, maxPerOrder: 10 }),
    0,
  );
});

test("rejects invalid price snapshots and quantities", () => {
  assert.throws(
    () => calculateTicketSelectionTotal([{ unitPriceMinor: "2.50", quantity: 1 }]),
    RangeError,
  );
  assert.throws(
    () => calculateTicketSelectionTotal([{ unitPriceMinor: "250", quantity: -1 }]),
    RangeError,
  );
});
