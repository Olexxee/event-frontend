import { apiRequest } from "../../shared/api/api-client";

type ApiEnvelope<T> = { success: true; data: T };

export type CommerceStageCapability = {
  enabled: boolean;
  reasonCode: string;
};

export type CommerceCapabilities = {
  orderIntents: { enabled: boolean; domains: Array<"TICKETING" | "VYBE"> };
  reservations: CommerceStageCapability;
  fulfilment: CommerceStageCapability;
  payments: CommerceStageCapability;
};

export type TicketingOrderLine = {
  domain: "TICKETING";
  eventId: string;
  ticketTypeId: string;
  quantity: number;
};

export type CreateOrderIntentRequest = {
  items: TicketingOrderLine[];
};

export type CommerceOrderStatus =
  | "CREATED"
  | "RESERVING"
  | "RESERVED"
  | "FULFILMENT_PENDING"
  | "CONFIRMED"
  | "COMPENSATING"
  | "PARTIALLY_FULFILLED"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED";

export type CommerceOrderItemStatus =
  | "PENDING_RESERVATION"
  | "RESERVED"
  | "FULFILMENT_PENDING"
  | "FULFILLED"
  | "RELEASED"
  | "FAILED";

export type CommerceOrderItem = {
  id: string;
  lineNumber: number;
  domain: "TICKETING" | "VYBE";
  sellableType: string;
  sourceReference: string;
  eventId: string | null;
  title: string;
  description: string | null;
  quantity: number;
  pricingUnit: "TICKET" | "ITEM" | "SESSION" | "RESOURCE";
  cataloguePreview: {
    unitAmountMinor: string;
    currency: "NGN";
    sourceVersion: number;
  } | null;
  unitAmountMinor: string | null;
  lineAmountMinor: string | null;
  currency: "NGN";
  status: CommerceOrderItemStatus;
};

export type CommerceReservationGroup = {
  id: string;
  domain: "TICKETING" | "VYBE";
  sourceType: "EVENT" | "QUANTITY_POOL" | "CAPACITY_SESSION" | "EXCLUSIVE_RESOURCE";
  status: string;
  expiresAt: string | null;
};

export type CommerceOrderTransition = {
  fromStatus: CommerceOrderStatus | null;
  toStatus: CommerceOrderStatus;
  reasonCode: string;
  occurredAt: string;
};

export type CommerceOrder = {
  id: string;
  reference: string;
  status: CommerceOrderStatus;
  currency: "NGN";
  pricing: {
    status: "PENDING_RESERVATION" | "LOCKED";
    subtotalMinor: string | null;
    totalMinor: string | null;
  };
  items: CommerceOrderItem[];
  reservationGroups?: CommerceReservationGroup[];
  history?: CommerceOrderTransition[];
  createdAt: string;
  updatedAt: string;
};

export type PendingOrderAttempt = {
  idempotencyKey: string;
  request: CreateOrderIntentRequest;
};

export async function getCommerceCapabilities(accessToken: string) {
  const response = await apiRequest<ApiEnvelope<CommerceCapabilities>>(
    "/commerce/capabilities",
    { accessToken },
  );
  return response.data;
}

export async function createOrderIntent(
  accessToken: string,
  idempotencyKey: string,
  request: CreateOrderIntentRequest,
) {
  const response = await apiRequest<
    ApiEnvelope<{ order: CommerceOrder; replayed: boolean }>
  >("/orders", {
    method: "POST",
    accessToken,
    headers: { "Idempotency-Key": idempotencyKey },
    body: request,
  });
  return response.data;
}

export async function initiateOrderReservations(accessToken: string, orderId: string) {
  const response = await apiRequest<ApiEnvelope<{ order: CommerceOrder }>>(
    `/orders/${encodeURIComponent(orderId)}/reservations`,
    { method: "POST", accessToken, body: {} },
  );
  return response.data.order;
}

export async function acceptZeroValueOrder(accessToken: string, orderId: string) {
  const response = await apiRequest<ApiEnvelope<{ order: CommerceOrder }>>(
    `/orders/${encodeURIComponent(orderId)}/accept-zero-value`,
    { method: "POST", accessToken, body: {} },
  );
  return response.data.order;
}

export async function listCustomerOrders(
  accessToken: string,
  options: { limit?: number; cursor?: string } = {},
) {
  const query = new URLSearchParams();
  if (options.limit !== undefined) query.set("limit", String(options.limit));
  if (options.cursor) query.set("cursor", options.cursor);
  const suffix = query.size > 0 ? `?${query.toString()}` : "";
  const response = await apiRequest<
    ApiEnvelope<{
      orders: CommerceOrder[];
      page: { limit: number; nextCursor: string | null; hasMore: boolean };
    }>
  >(`/orders${suffix}`, { accessToken });
  return response.data;
}

export async function getCustomerOrder(accessToken: string, orderId: string) {
  const response = await apiRequest<ApiEnvelope<{ order: CommerceOrder }>>(
    `/orders/${encodeURIComponent(orderId)}`,
    { accessToken },
  );
  return response.data.order;
}

export function orderAttemptStorageKey(customerId: string, eventId: string) {
  return `commerce-order-attempt:v1:${encodeURIComponent(customerId)}:${encodeURIComponent(eventId)}`;
}

export function readPendingOrderAttempt(storageKey: string): PendingOrderAttempt | null {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PendingOrderAttempt>;
    if (
      typeof value.idempotencyKey !== "string" ||
      !Array.isArray(value.request?.items) ||
      value.request.items.length === 0 ||
      !value.request.items.every((item) =>
        item &&
        item.domain === "TICKETING" &&
        typeof item.eventId === "string" &&
        typeof item.ticketTypeId === "string" &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
      )
    ) {
      return null;
    }
    return value as PendingOrderAttempt;
  } catch {
    return null;
  }
}

export function savePendingOrderAttempt(
  storageKey: string,
  request: CreateOrderIntentRequest,
): PendingOrderAttempt {
  const attempt = { idempotencyKey: crypto.randomUUID(), request };
  window.sessionStorage.setItem(storageKey, JSON.stringify(attempt));
  return attempt;
}

export function clearPendingOrderAttempt(storageKey: string, idempotencyKey: string) {
  const current = readPendingOrderAttempt(storageKey);
  if (current?.idempotencyKey === idempotencyKey) {
    window.sessionStorage.removeItem(storageKey);
  }
}
