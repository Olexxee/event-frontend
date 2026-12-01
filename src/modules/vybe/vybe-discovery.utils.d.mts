export const VYBE_CATEGORY_LABELS: Readonly<Record<string, string>>;
export function buildVybeCataloguePath(filters?: { city?: string; state?: string; category?: string }): string;
export function getRepresentedCategories(offerings?: Array<{ category?: string }>): Array<{ value: string; label: string }>;
export function formatVybePrice(price?: { amountMinor?: string; currency?: string; unit?: string } | null): { amount: string; unit: string } | null;
export function getVybeAttributeEntries(attributes: unknown): Array<{ label: string; value: string }>;

export function getVybeAvailabilityState(availability?: { inventoryEnabled?: boolean; availableQuantity?: number } | null): "unknown" | "not-exposed" | "available" | "sold-out";
