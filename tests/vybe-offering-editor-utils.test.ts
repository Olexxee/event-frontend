import { describe, expect, it } from "vitest";
import {
  defaultVybeAttributes,
  joinLines,
  minorUnitsToNaira,
  nairaToMinorUnits,
  splitLines
} from "../src/modules/vybe/vybe-offering-editor.utils.mjs";

describe("Vybe offering editor utilities", () => {
  it.each([
    ["0", "0"],
    ["10", "1000"],
    ["10.5", "1050"],
    ["10.05", "1005"],
    ["123456.78", "12345678"]
  ])("converts NGN %s to minor units", (input, expected) => {
    expect(nairaToMinorUnits(input)).toBe(expected);
  });

  it.each(["-1", "1.234", "1,000", "1e3", "01.00", ""])(
    "rejects invalid NGN amount %s",
    (input) => {
      expect(() => nairaToMinorUnits(input)).toThrow();
    }
  );

  it("formats minor units back to a fixed two-decimal NGN amount", () => {
    expect(minorUnitsToNaira("0")).toBe("0.00");
    expect(minorUnitsToNaira("1050")).toBe("10.50");
    expect(minorUnitsToNaira("1005")).toBe("10.05");
  });

  it("splits and joins line-based inclusion and exclusion fields", () => {
    const lines = splitLines("  Parking included\n\nWi-Fi included  ");
    expect(lines).toEqual(["Parking included", "Wi-Fi included"]);
    expect(joinLines(lines)).toBe("Parking included\nWi-Fi included");
  });

  it("provides category-specific defaults with the category discriminator", () => {
    for (const category of [
      "ACCOMMODATION",
      "DINING",
      "DRINKS",
      "TABLES_LOUNGES",
      "VIP_EXPERIENCES",
      "OTHER_SERVICES"
    ] as const) {
      expect(defaultVybeAttributes(category).category).toBe(category);
    }
  });
});
