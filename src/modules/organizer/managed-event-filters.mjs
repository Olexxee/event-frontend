export const MANAGED_EVENT_FILTER_STATUSES = ["ALL", "DRAFT", "PUBLISHED", "OTHER"];

export function filterManagedEvents(events, search, status) {
  const normalizedSearch = search.trim().toLocaleLowerCase();
  return events.filter((event) => {
    const matchesStatus = status === "ALL"
      || (status === "OTHER" && event.status !== "DRAFT" && event.status !== "PUBLISHED")
      || event.status === status;
    if (!matchesStatus) return false;
    if (!normalizedSearch) return true;
    const searchable = [
      event.title,
      event.summary,
      event.category?.name,
      event.venue?.displayName,
      event.venue?.city,
      event.venue?.state,
    ].filter(Boolean).join(" ").toLocaleLowerCase();
    return searchable.includes(normalizedSearch);
  });
}
