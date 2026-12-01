export const VYBE_CATEGORY_LABELS: Readonly<Record<string, string>>;
export function buildVybeCataloguePath(filters?: { city?: string; state?: string; category?: string }): string;
export function getRepresentedCategories(offerings?: Array<{ category?: string }>): Array<{ value: string; label: string }>;
export function formatVybePrice(price?: { amountMinor?: string; currency?: string; unit?: string } | null): { amount: string; unit: string } | null;
export function getVybeAttributeEntries(attributes: unknown): Array<{ label: string; value: string }>;

export function getVybeAvailabilityState(availability?: { inventoryEnabled?: boolean; availableQuantity?: number } | null): "unknown" | "not-exposed" | "available" | "sold-out";

export function buildVybeTimeSlotWindow(days?: number, now?: Date): { from: string; to: string; days: number };
export function formatVybeOccurrenceDateTime(value: string, timezone: string): string | null;
export function getVybeTimeSlotAvailabilityState(occurrence: { id: string; inventoryMode: "CAPACITY" | "EXCLUSIVE" }, availability: { occurrenceId: string; inventoryMode: "CAPACITY"; availableQuantity: number } | { occurrenceId: string; inventoryMode: "EXCLUSIVE"; availableResourceCount: number } | null | undefined): "unknown" | "available" | "sold-out";

export type VybeStayAvailabilityState = "unknown" | "available" | "sold-out" | "insufficient";
export function getVybePropertyLocalDate(timezone: string, now?: Date): string | null;
export function addVybeCalendarDays(value: string, days: number): string | null;
export function isValidVybeStayDateRange(checkInDate: string, checkOutDate: string): boolean;
export function formatVybeStayDate(value: string): string | null;
export function getVybeAccommodationAvailabilityState(availability: { roomCategoryId: string; checkInDate: string; checkOutDate: string; nights: Array<{ stayDate: string; availableQuantity: number }>; minimumAvailableQuantity: number; requestedRoomQuantity: number; isAvailable: boolean } | null | undefined, expected: { roomCategoryId: string; checkInDate: string; checkOutDate: string; roomQuantity: number }): VybeStayAvailabilityState;
