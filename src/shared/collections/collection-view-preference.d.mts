export const COLLECTION_VIEW_MODES: readonly ["grid", "list", "table"];

export function collectionViewStorageKey(scope: string): string;

export function readCollectionViewPreference(
  storage: Pick<Storage, "getItem"> | null,
  key: string,
  availableViews?: readonly string[],
  fallback?: string,
): string;

export function writeCollectionViewPreference(
  storage: Pick<Storage, "setItem"> | null,
  key: string,
  view: string,
): boolean;
