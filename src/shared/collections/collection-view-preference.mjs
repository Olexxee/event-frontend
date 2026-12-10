export const COLLECTION_VIEW_MODES = ["grid", "list", "table"];

export function collectionViewStorageKey(scope) {
  return `events:collection-view:${scope}`;
}

export function readCollectionViewPreference(
  storage,
  key,
  availableViews = COLLECTION_VIEW_MODES,
  fallback = "grid",
) {
  try {
    const stored = storage.getItem(key);
    return availableViews.includes(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
}

export function writeCollectionViewPreference(storage, key, view) {
  try {
    storage.setItem(key, view);
    return true;
  } catch {
    return false;
  }
}
