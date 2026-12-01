export function nairaToMinorUnits(value) {
  const normalized = String(value ?? "").trim();
  if (!/^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,2})?$/.test(normalized)) {
    throw new Error("Enter a valid NGN amount with no more than two decimal places.");
  }
  const [whole, fraction = ""] = normalized.split(".");
  const minor = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0") || "0");
  if (minor.toString().length > 18) {
    throw new Error("The amount is too large.");
  }
  return minor.toString();
}

export function minorUnitsToNaira(value) {
  const normalized = String(value ?? "");
  if (!/^[0-9]{1,18}$/.test(normalized)) return "";
  const minor = BigInt(normalized);
  const whole = minor / 100n;
  const fraction = String(minor % 100n).padStart(2, "0");
  return `${whole}.${fraction}`;
}

export function splitLines(value) {
  return String(value ?? "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function joinLines(value) {
  return Array.isArray(value) ? value.join("\n") : "";
}

export function defaultVybeAttributes(category) {
  switch (category) {
    case "ACCOMMODATION":
      return {
        category,
        propertyType: "HOTEL",
        roomCategory: "",
        maxOccupancy: "2",
        checkInTime: "14:00",
        checkOutTime: "11:00",
      };
    case "DINING":
      return {
        category,
        cuisine: "",
        servicePeriods: "LUNCH\nDINNER",
        minPartySize: "1",
        maxPartySize: "20",
        reservationDurationMinutes: "90",
      };
    case "DRINKS":
      return {
        category,
        packageType: "",
        quantity: "1",
        serviceWindow: "",
        ageRestricted: false,
      };
    case "TABLES_LOUNGES":
      return {
        category,
        resourceType: "",
        minOccupancy: "2",
        maxOccupancy: "8",
        durationMinutes: "120",
      };
    case "VIP_EXPERIENCES":
      return {
        category,
        experienceType: "",
        capacity: "1",
        eligibility: "",
      };
    case "OTHER_SERVICES":
      return {
        category,
        serviceType: "",
        scarceResource: "",
        fulfilmentEvidence: "",
      };
    default:
      return { category };
  }
}
