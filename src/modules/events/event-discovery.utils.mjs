export function getEventFiltersFromSearchParams(params) {
  const read = (key) => {
    const value = params instanceof URLSearchParams ? params.get(key) : null;
    const normalized = typeof value === "string" ? value.trim() : "";
    return normalized || undefined;
  };

  return {
    search: read("search"),
    city: read("city"),
    state: read("state"),
    category: read("category"),
  };
}

export function buildEventSearchParams(values = {}) {
  const params = new URLSearchParams();
  for (const key of ["search", "city", "state", "category"]) {
    const value = typeof values[key] === "string" ? values[key].trim() : "";
    if (value) params.set(key, value);
  }
  return params;
}
