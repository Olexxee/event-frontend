import assert from "node:assert/strict";
import test from "node:test";
import {
  formatMinorToNaira,
  minorToNairaInput,
  parseNairaToMinor,
} from "../src/modules/organizer/ticketing-money.mjs";

test("parses Naira values into exact minor units without floating point", () => {
  assert.equal(parseNairaToMinor("2500"), "250000");
  assert.equal(parseNairaToMinor("2500.5"), "250050");
  assert.equal(parseNairaToMinor("2500.05"), "250005");
  assert.equal(parseNairaToMinor("0.01"), "1");
  assert.equal(parseNairaToMinor("0"), "0");
});

test("rejects ambiguous or unsupported monetary input", () => {
  for (const value of ["", "-1", "+1", "1,000", "1.001", "1e3", ".50", "01.00"]) {
    assert.throws(() => parseNairaToMinor(value), RangeError);
  }
  assert.throws(() => parseNairaToMinor("999999999999999999.99"), RangeError);
});

test("formats minor units without unsafe Number conversion", () => {
  assert.equal(formatMinorToNaira("250000"), "₦2,500.00");
  assert.equal(formatMinorToNaira("1"), "₦0.01");
  assert.equal(minorToNairaInput("250005"), "2500.05");
  assert.equal(minorToNairaInput("0"), "0.00");
  assert.equal(
    formatMinorToNaira("999999999999999999"),
    "₦9,999,999,999,999,999.99",
  );
});
