import type { ReactNode } from "react";
import { CollectionViewSwitcher } from "./CollectionViewSwitcher";
import type { CollectionViewMode } from "./useCollectionViewPreference";

type CollectionViewOption = {
  value: CollectionViewMode;
  label: string;
};

export function CollectionToolbar({
  children,
  view,
  onViewChange,
  availableViews,
  viewLabel,
}: {
  children?: ReactNode;
  view: CollectionViewMode;
  onViewChange: (view: CollectionViewMode) => void;
  availableViews?: CollectionViewOption[];
  viewLabel?: string;
}) {
  return (
    <div className="collection-toolbar">
      <div className="collection-toolbar-controls">{children}</div>
      <CollectionViewSwitcher
        value={view}
        onChange={onViewChange}
        availableViews={availableViews}
        label={viewLabel}
      />
    </div>
  );
}
