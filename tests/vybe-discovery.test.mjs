import test from "node:test";
import assert from "node:assert/strict";
import {
  buildVybeCataloguePath,
  formatVybePrice,
  getRepresentedCategories,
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

test("price formatter respects currency minor-unit digits and unit", () => {
  assert.deepEqual(formatVybePrice({ amountMinor: 125000, currency: "NGN", unit: "per person" }), {
    amount: new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(1250),
    unit: " / per person",
  });
  assert.equal(formatVybePrice({ amountMinor: 500, currency: "JPY" })?.amount,
    new Intl.NumberFormat("en-NG", { style: "currency", currency: "JPY" }).format(500));
});

test("invalid price data is not rendered", () => {
  assert.equal(formatVybePrice({ amountMinor: -1, currency: "NGN" }), null);
  assert.equal(formatVybePrice({ amountMinor: 100, currency: "bad" }), null);
  assert.equal(formatVybePrice({ amountMinor: "100", currency: "NGN" }), null);
});
