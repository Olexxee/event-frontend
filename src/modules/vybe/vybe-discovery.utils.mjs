export const VYBE_CATEGORY_LABELS = Object.freeze({
  ACCOMMODATION: "Stays",
  DINING: "Dining",
  DRINKS: "Drinks",
  TABLES_LOUNGES: "Tables & lounges",
  VIP_EXPERIENCES: "VIP experiences",
  OTHER_SERVICES: "Other experiences",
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
  if (!price || typeof price.amountMinor !== "number" || !Number.isFinite(price.amountMinor) || price.amountMinor < 0) return null;
  if (typeof price.currency !== "string" || !/^[A-Z]{3}$/.test(price.currency)) return null;
  try {
    const digits = new Intl.NumberFormat("en-NG", { style: "currency", currency: price.currency }).resolvedOptions().maximumFractionDigits;
    const amount = price.amountMinor / (10 ** digits);
    const formatted = new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: price.currency,
      maximumFractionDigits: digits,
    }).format(amount);
    const unit = typeof price.unit === "string" && price.unit.trim() ? " / " + price.unit.trim() : "";
    return { amount: formatted, unit };
  } catch {
    return null;
  }
}
