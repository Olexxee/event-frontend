import test from "node:test";
import assert from "node:assert/strict";
import {
  buildVybeCataloguePath,
  formatVybePrice,
  getRepresentedCategories,
  getVybeAttributeEntries,
  getVybeAvailabilityState,
  buildVybeTimeSlotWindow,
  formatVybeOccurrenceDateTime,
  getVybeTimeSlotAvailabilityState,
} from "../src/modules/vybe/vybe-discovery.utils.mjs";

test("catalogue path includes only supported, trimmed filters", () => {
  assert.equal(
    buildVybeCataloguePath({ city: " Ibadan ", state: " Oyo ", category: "DINING", search: "not-supported" }),
    "/vybe/catalogue?city=Ibadan&state=Oyo&category=DINING",
  );
});

test("catalogue path omits empty filters", () => {
  assert.equal(buildVybeCataloguePath({ city: "  ", state: "", category: undefined }), "/vybe/catalogue");
});

test("represented categories are unique and preserve API order", () => {
  assert.deepEqual(
    getRepresentedCategories([
      { category: "DINING" },
      { category: "DINING" },
      { category: "ACCOMMODATION" },
      { category: null },
    ]),
    [{ value: "DINING", label: "Dining" }, { value: "ACCOMMODATION", label: "Stays" }],
  );
});

test("price formatter handles the backend string minor-unit contract", () => {
  const decimal = new Intl.NumberFormat("en-NG", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    .formatToParts(1.1).find((part) => part.type === "decimal").value;
  const whole = new Intl.NumberFormat("en-NG", {
    style: "currency", currency: "NGN", minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(1250);
  assert.deepEqual(formatVybePrice({ amountMinor: "125000", currency: "NGN", unit: "PER_PERSON" }), {
    amount: whole + decimal + "00",
    unit: " / person",
  });
});

test("price formatter supports zero minor values and large integer amounts", () => {
  assert.equal(formatVybePrice({ amountMinor: "500", currency: "NGN" })?.amount.endsWith(decimalZero()), true);
  assert.ok(formatVybePrice({ amountMinor: "999999999999999999", currency: "NGN" })?.amount);
});

function decimalZero() {
  return new Intl.NumberFormat("en-NG", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    .formatToParts(1.1).find((part) => part.type === "decimal").value + "00";
}

test("invalid price data is not rendered", () => {
  assert.equal(formatVybePrice({ amountMinor: "-1", currency: "NGN" }), null);
  assert.equal(formatVybePrice({ amountMinor: "100", currency: "USD" }), null);
  assert.equal(formatVybePrice({ amountMinor: 100, currency: "NGN" }), null);
  assert.equal(formatVybePrice({ amountMinor: "1.25", currency: "NGN" }), null);
});

test("category attributes are rendered as safe scalar labels only", () => {
  assert.deepEqual(getVybeAttributeEntries({
    category: "DINING",
    cuisine: "Nigerian",
    minPartySize: 2,
    acceptsGroups: true,
    privateData: { hidden: true },
  }), [
    { label: "cuisine", value: "Nigerian" },
    { label: "min Party Size", value: "2" },
    { label: "accepts Groups", value: "Yes" },
  ]);
});

test("availability classifier never confuses unsupported inventory with sold out", () => {
  assert.equal(getVybeAvailabilityState({ inventoryEnabled: false, availableQuantity: 0 }), "not-exposed");
  assert.equal(getVybeAvailabilityState({ inventoryEnabled: true, availableQuantity: 0 }), "sold-out");
  assert.equal(getVybeAvailabilityState({ inventoryEnabled: true, availableQuantity: 4 }), "available");
  assert.equal(getVybeAvailabilityState({ inventoryEnabled: true, availableQuantity: -1 }), "unknown");
  assert.equal(getVybeAvailabilityState(null), "unknown");
});


test("time-slot window is bounded to the supported 31-day maximum", () => {
  const now = new Date("2026-11-30T12:00:00.000Z");
  const window = buildVybeTimeSlotWindow(14, now);
  assert.equal(window.from, "2026-11-30T12:00:00.000Z");
  assert.equal(window.to, "2026-12-14T12:00:00.000Z");
  assert.equal(window.days, 14);
  assert.equal(buildVybeTimeSlotWindow(90, now).days, 14);
});

test("occurrence times are formatted in the occurrence IANA timezone", () => {
  const value = "2026-12-01T18:00:00.000Z";
  assert.match(formatVybeOccurrenceDateTime(value, "Africa/Lagos"), /7:00/);
  assert.equal(formatVybeOccurrenceDateTime(value, "Not/A_Timezone"), null);
  assert.equal(formatVybeOccurrenceDateTime("invalid", "Africa/Lagos"), null);
});

test("time-slot availability respects CAPACITY and EXCLUSIVE response contracts", () => {
  const capacity = { id: "capacity-1", inventoryMode: "CAPACITY" };
  const exclusive = { id: "exclusive-1", inventoryMode: "EXCLUSIVE" };
  assert.equal(getVybeTimeSlotAvailabilityState(capacity, {
    occurrenceId: "capacity-1", inventoryMode: "CAPACITY", availableQuantity: 3,
  }), "available");
  assert.equal(getVybeTimeSlotAvailabilityState(capacity, {
    occurrenceId: "capacity-1", inventoryMode: "CAPACITY", availableQuantity: 0,
  }), "sold-out");
  assert.equal(getVybeTimeSlotAvailabilityState(exclusive, {
    occurrenceId: "exclusive-1", inventoryMode: "EXCLUSIVE", availableResourceCount: 2,
  }), "available");
  assert.equal(getVybeTimeSlotAvailabilityState(exclusive, {
    occurrenceId: "exclusive-1", inventoryMode: "EXCLUSIVE", availableResourceCount: 0,
  }), "sold-out");
  assert.equal(getVybeTimeSlotAvailabilityState(capacity, {
    occurrenceId: "capacity-1", inventoryMode: "EXCLUSIVE", availableResourceCount: 1,
  }), "unknown");
  assert.equal(getVybeTimeSlotAvailabilityState(capacity, {
    occurrenceId: "wrong-id", inventoryMode: "CAPACITY", availableQuantity: 1,
  }), "unknown");
});
