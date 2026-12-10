export function filterVybeOfferings(offerings, search, category, status) {
  const query = search.trim().toLocaleLowerCase();
  return offerings.filter((offering) => {
    if (category !== "ALL" && offering.category !== category) return false;
    const effectiveStatus = offering.draftVersion
      ? "DRAFT"
      : offering.publishedVersion
        ? "PUBLISHED"
        : "OTHER";
    if (status !== "ALL" && effectiveStatus !== status) return false;
    if (!query) return true;
    const version = offering.draftVersion ?? offering.publishedVersion;
    const location = version?.content?.location;
    const locationText = location && typeof location === "object"
      ? [location.city, location.state, location.country].filter((value) => typeof value === "string").join(" ")
      : "";
    const searchable = [
      version?.content?.title,
      version?.content?.description,
      offering.category,
      locationText,
    ].filter((value) => typeof value === "string").join(" ").toLocaleLowerCase();
    return searchable.includes(query);
  });
}
