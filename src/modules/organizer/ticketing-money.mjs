const minorUnitPattern = /^\d{1,18}$/;
const inputPattern = /^(?:0|[1-9]\d*)(?:\.(\d{1,2}))?$/;

function assertMinorUnits(value) {
  if (typeof value !== "string" || !minorUnitPattern.test(value)) {
    throw new RangeError("Price must be a digit-only minor-unit string.");
  }
}

export function parseNairaToMinor(value) {
  if (typeof value !== "string") {
    throw new TypeError("Enter a price as text.");
  }
  const normalized = value.trim();
  const match = inputPattern.exec(normalized);
  if (!match) {
    throw new RangeError("Enter a valid Naira amount with no more than two decimal places.");
  }
  const [wholeText, fractionText = ""] = normalized.split(".");
  const whole = BigInt(wholeText);
  const fraction = BigInt(fractionText.padEnd(2, "0") || "0");
  const minor = whole * 100n + fraction;
  const result = minor.toString();
  if (!minorUnitPattern.test(result)) {
    throw new RangeError("The amount exceeds the supported ticket price limit.");
  }
  return result;
}

export function formatMinorToNaira(value) {
  assertMinorUnits(value);
  const minor = BigInt(value);
  const whole = minor / 100n;
  const fraction = String(minor % 100n).padStart(2, "0");
  return `₦${new Intl.NumberFormat("en-NG").format(whole)}.${fraction}`;
}

export function minorToNairaInput(value) {
  assertMinorUnits(value);
  const minor = BigInt(value);
  const whole = minor / 100n;
  const fraction = String(minor % 100n).padStart(2, "0");
  return `${whole}.${fraction}`;
}
