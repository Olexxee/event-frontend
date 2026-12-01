export const VYBE_CATEGORY_LABELS = Object.freeze({
  ACCOMMODATION: "Stays",
  DINING: "Dining",
  DRINKS: "Drinks",
  TABLES_LOUNGES: "Tables & lounges",
  VIP_EXPERIENCES: "VIP experiences",
  OTHER_SERVICES: "Other experiences",
});

const PRICE_UNITS = Object.freeze({
  PER_PERSON: "person",
  PER_ITEM: "item",
  PER_PACKAGE: "package",
  PER_NIGHT: "night",
  PER_SESSION: "session",
  PER_TABLE: "table",
});

export function buildVybeCataloguePath(filters = {}) {
  const params = new URLSearchParams();
  for (const key of ["city", "state", "category"]) {
    const value = typeof filters[key] === "string" ? filters[key].trim() : "";
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return "/vybe/catalogue" + (query ? "?" + query : "");
}

export function getRepresentedCategories(offerings = []) {
  const seen = new Set();
  return offerings
    .map((offering) => offering?.category)
    .filter((category) => {
      if (typeof category !== "string" || seen.has(category)) return false;
      seen.add(category);
      return true;
    })
    .map((value) => ({ value, label: VYBE_CATEGORY_LABELS[value] ?? value.replaceAll("_", " ").toLowerCase() }));
}

export function formatVybePrice(price) {
  if (
    !price ||
    typeof price.amountMinor !== "string" ||
    !/^\d{1,18}$/.test(price.amountMinor) ||
    price.currency !== "NGN"
  ) return null;

  try {
    const minor = BigInt(price.amountMinor);
    const whole = minor / 100n;
    const fraction = (minor % 100n).toString().padStart(2, "0");
    const currency = new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(whole);
    const decimal = new Intl.NumberFormat("en-NG", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).formatToParts(1.1).find((part) => part.type === "decimal")?.value ?? ".";
    const unitName = PRICE_UNITS[price.unit] ?? null;
    return { amount: currency + decimal + fraction, unit: unitName ? " / " + unitName : "" };
  } catch {
    return null;
  }
}

export function getVybeAttributeEntries(attributes) {
  if (!attributes || typeof attributes !== "object" || Array.isArray(attributes)) return [];
  return Object.entries(attributes)
    .filter(([key, value]) => key !== "category" && value !== null && ["string", "number", "boolean"].includes(typeof value))
    .map(([key, value]) => ({
      label: key.replace(/([A-Z])/g, " $1").replaceAll("_", " ").trim(),
      value: typeof value === "boolean" ? (value ? "Yes" : "No") : String(value),
    }));
}

export function getVybeAvailabilityState(availability) {
  if (!availability || typeof availability !== "object" || typeof availability.inventoryEnabled !== "boolean") {
    return "unknown";
  }
  if (!availability.inventoryEnabled) return "not-exposed";
  if (!Number.isSafeInteger(availability.availableQuantity) || availability.availableQuantity < 0) {
    return "unknown";
  }
  return availability.availableQuantity > 0 ? "available" : "sold-out";
}


export function buildVybeTimeSlotWindow(days = 14, now = new Date()) {
  const safeDays = Number.isInteger(days) && days >= 1 && days <= 31 ? days : 14;
  const start = new Date(now);
  const end = new Date(start.getTime() + safeDays * 24 * 60 * 60 * 1000);
  return { from: start.toISOString(), to: end.toISOString(), days: safeDays };
}

export function formatVybeOccurrenceDateTime(value, timezone) {
  if (typeof value !== "string" || typeof timezone !== "string" || !timezone.trim()) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("en-NG", {
      timeZone: timezone,
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  } catch {
    return null;
  }
}

export function getVybeTimeSlotAvailabilityState(occurrence, availability) {
  if (!occurrence || !availability || availability.occurrenceId !== occurrence.id) return "unknown";
  if (occurrence.inventoryMode === "CAPACITY") {
    if (availability.inventoryMode !== "CAPACITY" ||
        !Number.isSafeInteger(availability.availableQuantity) ||
        availability.availableQuantity < 0) return "unknown";
    return availability.availableQuantity > 0 ? "available" : "sold-out";
  }
  if (occurrence.inventoryMode === "EXCLUSIVE") {
    if (availability.inventoryMode !== "EXCLUSIVE" ||
        !Number.isSafeInteger(availability.availableResourceCount) ||
        availability.availableResourceCount < 0) return "unknown";
    return availability.availableResourceCount > 0 ? "available" : "sold-out";
  }
  return "unknown";
}


function parseVybeDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
    ? date
    : null;
}

export function getVybePropertyLocalDate(timezone, now = new Date()) {
  if (typeof timezone !== "string" || !timezone.trim() || !(now instanceof Date) || !Number.isFinite(now.getTime())) return null;
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(now).map((part) => [part.type, part.value]),
    );
    return parts.year && parts.month && parts.day
      ? parts.year + "-" + parts.month + "-" + parts.day
      : null;
  } catch {
    return null;
  }
}

export function addVybeCalendarDays(value, days) {
  const date = parseVybeDateOnly(value);
  if (!date || !Number.isInteger(days) || Math.abs(days) > 366) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function isValidVybeStayDateRange(checkInDate, checkOutDate) {
  const start = parseVybeDateOnly(checkInDate);
  const end = parseVybeDateOnly(checkOutDate);
  if (!start || !end || start.getTime() >= end.getTime()) return false;
  const nights = (end.getTime() - start.getTime()) / 86_400_000;
  return Number.isInteger(nights) && nights <= 366;
}

export function formatVybeStayDate(value) {
  const date = parseVybeDateOnly(value);
  if (!date) return null;
  return new Intl.DateTimeFormat("en-NG", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

export function getVybeAccommodationAvailabilityState(
  availability,
  expected,
) {
  if (
    !availability ||
    !expected ||
    availability.roomCategoryId !== expected.roomCategoryId ||
    availability.checkInDate !== expected.checkInDate ||
    availability.checkOutDate !== expected.checkOutDate ||
    availability.requestedRoomQuantity !== expected.roomQuantity ||
    !Number.isInteger(expected.roomQuantity) ||
    expected.roomQuantity < 1 ||
    typeof availability.isAvailable !== "boolean" ||
    !Number.isSafeInteger(availability.minimumAvailableQuantity) ||
    availability.minimumAvailableQuantity < 0 ||
    !Array.isArray(availability.nights) ||
    !isValidVybeStayDateRange(expected.checkInDate, expected.checkOutDate)
  ) return "unknown";

  const expectedDates = [];
  const numberOfNights =
    (parseVybeDateOnly(expected.checkOutDate).getTime() -
      parseVybeDateOnly(expected.checkInDate).getTime()) / 86_400_000;
  for (let index = 0; index < numberOfNights; index += 1) {
    expectedDates.push(addVybeCalendarDays(expected.checkInDate, index));
  }
  if (
    availability.nights.length !== expectedDates.length ||
    availability.nights.some((night, index) =>
      !night ||
      night.stayDate !== expectedDates[index] ||
      !Number.isSafeInteger(night.availableQuantity) ||
      night.availableQuantity < 0
    )
  ) return "unknown";

  const calculatedMinimum = Math.min(
    ...availability.nights.map((night) => night.availableQuantity),
  );
  if (
    calculatedMinimum !== availability.minimumAvailableQuantity ||
    availability.isAvailable !== (calculatedMinimum >= expected.roomQuantity)
  ) return "unknown";
  if (calculatedMinimum === 0) return "sold-out";
  if (calculatedMinimum >= expected.roomQuantity) return "available";
  return "insufficient";
}
