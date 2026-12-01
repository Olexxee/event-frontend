import test from "node:test";
import assert from "node:assert/strict";
import {
  buildVybeCataloguePath,
  formatVybePrice,
  getRepresentedCategories,
  getVybeAttributeEntries,
  getVybeAvailabilityState,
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
