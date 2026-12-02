import type { PublicTicketType } from "./public-ticketing.api";

export function selectableTicketMaximum(ticketType: Pick<PublicTicketType, "availableQuantity" | "maxPerOrder">): number;
export function calculateTicketSelectionTotal(lines: Array<{ unitPriceMinor: string; quantity: number }>): string;
