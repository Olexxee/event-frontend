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

function offsetMinutes(timestamp, timeZone) {
  const parts = partsAt(timestamp, timeZone);
  const representedAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return Math.round((representedAsUtc - timestamp) / 60_000);
}

export function localDateTimeToIso(value, timeZone) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new RangeError("Enter a valid local date and time.");
  const [, year, month, day, hour, minute] = match.map(Number);
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const firstOffset = offsetMinutes(localAsUtc, timeZone);
  let utcTimestamp = localAsUtc - firstOffset * 60_000;
  const adjustedOffset = offsetMinutes(utcTimestamp, timeZone);
  if (adjustedOffset !== firstOffset) utcTimestamp = localAsUtc - adjustedOffset * 60_000;

  const roundTrip = partsAt(utcTimestamp, timeZone);
  if (
    roundTrip.year !== year ||
    roundTrip.month !== month ||
    roundTrip.day !== day ||
    roundTrip.hour !== hour ||
    roundTrip.minute !== minute
  ) {
    throw new RangeError("This local time does not exist in the selected timezone because of a clock change. Choose another time.");
  }
  return new Date(utcTimestamp).toISOString();
}

export function isoToLocalDateTime(value, timeZone) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) throw new RangeError("The saved schedule date is invalid.");
  const parts = partsAt(timestamp, timeZone);
  const pad = (part) => String(part).padStart(2, "0");
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}
