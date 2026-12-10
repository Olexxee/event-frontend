import type { CollectionViewMode } from "./useCollectionViewPreference";
import "./collection-view.css";

type CollectionViewOption = {
  value: CollectionViewMode;
  label: string;
};

const defaultOptions: CollectionViewOption[] = [
  { value: "grid", label: "Grid" },
  { value: "list", label: "List" },
  { value: "table", label: "Table" },
];

export function CollectionViewSwitcher({
  value,
  onChange,
  availableViews = defaultOptions,
  label = "Collection view",
}: {
  value: CollectionViewMode;
  onChange: (view: CollectionViewMode) => void;
  availableViews?: CollectionViewOption[];
  label?: string;
}) {
  return (
    <div className="collection-view-switcher" role="group" aria-label={label}>
      {availableViews.map((option) => (
        <button
          key={option.value}
          type="button"
          className="collection-view-option"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
