import { useEffect, useState } from "react";
import {
  COLLECTION_VIEW_MODES,
  collectionViewStorageKey,
  readCollectionViewPreference,
  writeCollectionViewPreference,
} from "./collection-view-preference.mjs";

export type CollectionViewMode = (typeof COLLECTION_VIEW_MODES)[number];

export const DEFAULT_COLLECTION_VIEWS: CollectionViewMode[] = [
  "grid",
  "list",
  "table",
];

type PreferenceState = {
  key: string;
  value: CollectionViewMode;
  hydrated: boolean;
};

export function useCollectionViewPreference({
  scope,
  defaultView = "grid",
  availableViews = DEFAULT_COLLECTION_VIEWS,
}: {
  /** Include organization, module and collection, e.g. organizer:org_123:events. */
  scope: string;
  defaultView?: CollectionViewMode;
  availableViews?: CollectionViewMode[];
}) {
  const storageKey = collectionViewStorageKey(scope);
  const [preference, setPreference] = useState<PreferenceState>({
    key: storageKey,
    value: defaultView,
    hydrated: false,
  });

  useEffect(() => {
    const value = readCollectionViewPreference(
      window.localStorage,
      storageKey,
      availableViews,
      defaultView,
    ) as CollectionViewMode;
    setPreference({ key: storageKey, value, hydrated: true });
  }, [storageKey, defaultView, availableViews]);

  useEffect(() => {
    if (!preference.hydrated || preference.key !== storageKey) return;
    writeCollectionViewPreference(window.localStorage, storageKey, preference.value);
  }, [preference, storageKey]);

  const value = preference.key === storageKey ? preference.value : defaultView;

  return {
    view: value,
    setView: (nextView: CollectionViewMode) => {
      if (availableViews.includes(nextView)) {
        setPreference({ key: storageKey, value: nextView, hydrated: true });
      }
    },
  };
}
