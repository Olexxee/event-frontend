export const VYBE_CATEGORY_LABELS: Readonly<Record<string, string>>;
export function buildVybeCataloguePath(filters?: { city?: string; state?: string; category?: string }): string;
export function getRepresentedCategories(offerings?: Array<{ category?: string }>): Array<{ value: string; label: string }>;
export function formatVybePrice(price?: { amountMinor?: number; currency?: string; unit?: string } | null): { amount: string; unit: string } | null;
