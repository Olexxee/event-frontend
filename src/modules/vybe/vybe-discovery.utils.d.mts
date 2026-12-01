export const VYBE_CATEGORY_LABELS: Readonly<Record<string, string>>;
export function buildVybeCataloguePath(filters?: { city?: string; state?: string; category?: string }): string;
export function getRepresentedCategories(offerings?: Array<{ category?: string }>): Array<{ value: string; label: string }>;
export function formatVybePrice(price?: { amountMinor?: string; currency?: string; unit?: string } | null): { amount: string; unit: string } | null;
export function getVybeAttributeEntries(attributes: unknown): Array<{ label: string; value: string }>;

export function getVybeAvailabilityState(availability?: { inventoryEnabled?: boolean; availableQuantity?: number } | null): "unknown" | "not-exposed" | "available" | "sold-out";

export function buildVybeTimeSlotWindow(days?: number, now?: Date): { from: string; to: string; days: number };
export function formatVybeOccurrenceDateTime(value: string, timezone: string): string | null;
export function getVybeTimeSlotAvailabilityState(occurrence: { id: string; inventoryMode: "CAPACITY" | "EXCLUSIVE" }, availability: { occurrenceId: string; inventoryMode: "CAPACITY"; availableQuantity: number } | { occurrenceId: string; inventoryMode: "EXCLUSIVE"; availableResourceCount: number } | null | undefined): "unknown" | "available" | "sold-out";
