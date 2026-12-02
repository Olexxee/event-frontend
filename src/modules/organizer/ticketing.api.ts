import { apiRequest } from "../../shared/api/api-client";

type ApiEnvelope<T> = { success: true; data: T };

export type TicketTypeStatus = "ACTIVE" | "PAUSED" | "ARCHIVED";
export type TicketHoldStatus = "ACTIVE" | "RELEASED" | "EXPIRED" | "CONSUMED";

export type TicketBenefit = {
  code: string;
  name: string;
  quantity: number;
  validForMinutes?: number;
};

export type TicketTypeVersion = {
  version: number;
  name: string;
  description: string | null;
  admissionClass: string | null;
  unitPriceMinor: string;
  currency: "NGN";
  benefits: TicketBenefit[];
  transferable: boolean;
};

export type ManagedTicketType = {
  id: string;
  eventId: string;
  name: string;
  description: string | null;
  admissionClass: string | null;
  status: TicketTypeStatus;
  capacity: number;
  issuedQuantity: number;
  heldQuantity: number;
  availableQuantity: number;
  minPerOrder: number;
  maxPerOrder: number;
  salesStartsAt: string | null;
  salesEndsAt: string | null;
  currentVersion: TicketTypeVersion | null;
  createdAt: string;
  updatedAt: string;
};

export type TicketTypeMutationResult = Omit<
  ManagedTicketType,
  "heldQuantity" | "availableQuantity"
> & { createdByUserId?: string };

export type CreateTicketTypeInput = {
  name: string;
  description?: string;
  admissionClass?: string;
  priceMinor: string;
  currency: "NGN";
  benefits: TicketBenefit[];
  capacity: number;
  salesStartsAt?: string;
  salesEndsAt?: string;
  minPerOrder: number;
  maxPerOrder: number;
  transferable: boolean;
};

export type CreateTicketTypeVersionInput = {
  expectedCurrentVersion: number;
  name: string;
  description?: string | null;
  admissionClass?: string | null;
  priceMinor: string;
  currency: "NGN";
  benefits?: TicketBenefit[];
  transferable?: boolean;
};

export type TicketSalesRulesInput = {
  salesStartsAt: string | null;
  salesEndsAt: string | null;
  minPerOrder: number;
  maxPerOrder: number;
};

export type TicketCapacityAdjustmentInput = {
  expectedCapacity: number;
  newCapacity: number;
  reason: string;
};

export type ManagedTicketHoldLine = {
  ticketTypeId: string;
  ticketTypeName: string;
  quantity: number;
  typeVersion: number;
  unitPriceMinor: string;
  currency: "NGN";
};

export type ManagedTicketHold = {
  id: string;
  status: TicketHoldStatus;
  createdAt: string;
  expiresAt: string;
  lines: ManagedTicketHoldLine[];
};

export type TicketHoldPage = {
  items: ManagedTicketHold[];
  pageInfo: { hasMore: boolean; nextCursor: string | null };
};

function eventPath(eventId: string) {
  return `/managed/events/${encodeURIComponent(eventId)}`;
}

function ticketTypePath(eventId: string, ticketTypeId: string) {
  return `${eventPath(eventId)}/ticket-types/${encodeURIComponent(ticketTypeId)}`;
}

export async function getManagedTicketTypes(
  accessToken: string,
  eventId: string,
) {
  const response = await apiRequest<
    ApiEnvelope<{ ticketTypes: ManagedTicketType[] }>
  >(`${eventPath(eventId)}/ticket-types`, { accessToken });
  return response.data.ticketTypes;
}

export async function createManagedTicketType(
  accessToken: string,
  eventId: string,
  input: CreateTicketTypeInput,
) {
  const response = await apiRequest<
    ApiEnvelope<{ ticketType: TicketTypeMutationResult }>
  >(`${eventPath(eventId)}/ticket-types`, {
    method: "POST",
    accessToken,
    body: input,
  });
  return response.data.ticketType;
}

export async function createTicketTypeVersion(
  accessToken: string,
  eventId: string,
  ticketTypeId: string,
  input: CreateTicketTypeVersionInput,
) {
  const response = await apiRequest<
    ApiEnvelope<{ ticketType: { id: string; currentVersion: TicketTypeVersion } }>
  >(`${ticketTypePath(eventId, ticketTypeId)}/versions`, {
    method: "POST",
    accessToken,
    body: input,
  });
  return response.data.ticketType;
}

export async function updateTicketTypeSalesRules(
  accessToken: string,
  eventId: string,
  ticketTypeId: string,
  input: TicketSalesRulesInput,
) {
  const response = await apiRequest<
    ApiEnvelope<{ ticketType: TicketTypeMutationResult }>
  >(`${ticketTypePath(eventId, ticketTypeId)}/sales-rules`, {
    method: "PATCH",
    accessToken,
    body: input,
  });
  return response.data.ticketType;
}

export async function changeTicketTypeStatus(
  accessToken: string,
  eventId: string,
  ticketTypeId: string,
  status: TicketTypeStatus,
) {
  const response = await apiRequest<
    ApiEnvelope<{ ticketType: TicketTypeMutationResult }>
  >(`${ticketTypePath(eventId, ticketTypeId)}/status`, {
    method: "PATCH",
    accessToken,
    body: { status },
  });
  return response.data.ticketType;
}

export async function adjustTicketTypeCapacity(
  accessToken: string,
  eventId: string,
  ticketTypeId: string,
  input: TicketCapacityAdjustmentInput,
) {
  const response = await apiRequest<
    ApiEnvelope<{ ticketType: TicketTypeMutationResult }>
  >(`${ticketTypePath(eventId, ticketTypeId)}/capacity-adjustments`, {
    method: "POST",
    accessToken,
    body: input,
  });
  return response.data.ticketType;
}

export async function getManagedTicketHolds(
  accessToken: string,
  eventId: string,
  input: {
    status?: TicketHoldStatus;
    cursor?: string;
    limit?: number;
  } = {},
) {
  const params = new URLSearchParams({
    limit: String(input.limit ?? 25),
  });
  if (input.status) params.set("status", input.status);
  if (input.cursor) params.set("cursor", input.cursor);
  const response = await apiRequest<ApiEnvelope<{ holds: TicketHoldPage }>>(
    `${eventPath(eventId)}/ticket-holds?${params.toString()}`,
    { accessToken },
  );
  return response.data.holds;
}
