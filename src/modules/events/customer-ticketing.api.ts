import { apiRequest } from "../../shared/api/api-client";

type ApiEnvelope<T> = { success: true; data: T };

export type CustomerTicket = {
  id: string;
  publicReference: string;
  eventId: string;
  eventTitle: string;
  eventStartsAt: string | null;
  ticketName: string;
  admissionClass: string | null;
  status: string;
  issuedAt: string;
};

export type CustomerTicketPage = {
  items: CustomerTicket[];
  pageInfo: {
    hasMore: boolean;
    nextCursor: string | null;
  };
};

export async function listCustomerTickets(
  accessToken: string,
  options: { limit?: number; cursor?: string } = {},
) {
  const query = new URLSearchParams();
  if (options.limit !== undefined) query.set("limit", String(options.limit));
  if (options.cursor) query.set("cursor", options.cursor);
  const suffix = query.size > 0 ? `?${query.toString()}` : "";
  const response = await apiRequest<ApiEnvelope<{ tickets: CustomerTicketPage }>>(
    `/me/tickets${suffix}`,
    { accessToken },
  );
  return response.data.tickets;
}

export async function getCustomerTicketCredential(accessToken: string, ticketId: string) {
  const response = await apiRequest<
    ApiEnvelope<{ ticket: { ticketId: string; publicReference: string; credential: string } }>
  >(`/me/tickets/${encodeURIComponent(ticketId)}/credential`, { accessToken });
  return response.data.ticket;
}
