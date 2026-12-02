function partsAt(timestamp, timeZone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(timestamp));
  const values = Object.fromEntries(parts.filter((part) => part.type !== "literal").map((part) => [part.type, Number(part.value)]));
  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

function matchesLocalParts(timestamp, expected, timeZone) {
  const actual = partsAt(timestamp, timeZone);
  return Object.keys(expected).every((key) => actual[key] === expected[key]);
}

export function isValidTimeZone(timeZone) {
  if (typeof timeZone !== "string" || !timeZone.trim()) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: timeZone.trim() });
    return true;
  } catch {
    return false;
  }
}

export function getSupportedTimeZones() {
  const intl = Intl;
  const supportedValuesOf = intl.supportedValuesOf;
  const zones = typeof supportedValuesOf === "function"
    ? supportedValuesOf.call(intl, "timeZone")
    : [
        "Africa/Abidjan", "Africa/Cairo", "Africa/Johannesburg", "Africa/Lagos",
        "America/Chicago", "America/Denver", "America/Los_Angeles", "America/New_York",
        "America/Sao_Paulo", "Asia/Dubai", "Asia/Hong_Kong", "Asia/Kolkata",
        "Asia/Singapore", "Asia/Tokyo", "Australia/Melbourne", "Australia/Sydney",
        "Europe/Amsterdam", "Europe/Berlin", "Europe/London", "Europe/Paris",
        "Pacific/Auckland", "Pacific/Honolulu",
      ];
  return ["UTC", ...zones.filter((zone) => zone !== "UTC")];
}

export function localDateTimeToIso(value, timeZone) {
  const match = /^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2})$/.exec(value);
  if (!match) throw new RangeError("Enter a valid local date and time.");
  if (!isValidTimeZone(timeZone)) throw new RangeError("Choose a valid IANA timezone.");

  const [, year, month, day, hour, minute] = match.map(Number);
  const expected = { year, month, day, hour, minute, second: 0 };
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const offsets = new Set();

  // Sample both sides of the requested wall time. This captures the offsets
  // around modern DST transitions without assuming a one-hour clock change.
  for (let hours = -36; hours <= 36; hours += 6) {
    const sample = localAsUtc + hours * 60 * 60 * 1000;
    const represented = partsAt(sample, timeZone);
    const representedAsUtc = Date.UTC(
      represented.year,
      represented.month - 1,
      represented.day,
      represented.hour,
      represented.minute,
      represented.second,
    );
    offsets.add(Math.round((representedAsUtc - sample) / 60_000));
  }

  const candidates = [...offsets]
    .map((offset) => localAsUtc - offset * 60_000)
    .filter((timestamp) => matchesLocalParts(timestamp, expected, timeZone))
    .sort((a, b) => a - b);

  if (candidates.length === 0) {
    throw new RangeError("This local time does not exist in the selected timezone because of a clock change. Choose another time.");
  }
  if (candidates.length > 1) {
    throw new RangeError("This local time occurs twice in the selected timezone because clocks move back. Choose a time outside the repeated hour.");
  }
  return new Date(candidates[0]).toISOString();
}

export function isoToLocalDateTime(value, timeZone) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) throw new RangeError("The saved schedule date is invalid.");
  if (!isValidTimeZone(timeZone)) throw new RangeError("The saved event timezone is invalid.");
  const parts = partsAt(timestamp, timeZone);
  const pad = (part) => String(part).padStart(2, "0");
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}
