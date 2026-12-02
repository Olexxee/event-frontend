import { apiRequest } from "../../shared/api/api-client";

type ApiEnvelope<T> = { success: true; data: T };

export type PublicTicketBenefit = {
  code: string;
  name: string;
  quantity: number;
  validForMinutes?: number;
};

export type PublicTicketType = {
  id: string;
  name: string;
  description: string | null;
  admissionClass: string | null;
  capacity: number;
  availableQuantity: number;
  minPerOrder: number;
  maxPerOrder: number;
  salesStartsAt: string | null;
  salesEndsAt: string | null;
  currentVersion: {
    version: number;
    name: string;
    description: string | null;
    admissionClass: string | null;
    unitPriceMinor: string;
    currency: "NGN";
    benefits: PublicTicketBenefit[];
    transferable: boolean;
  };
};

export async function getPublicTicketTypes(
  eventId: string,
  accessToken?: string,
) {
  const response = await apiRequest<
    ApiEnvelope<{ ticketTypes: PublicTicketType[] }>
  >(`/events/${encodeURIComponent(eventId)}/ticket-types`, {
    ...(accessToken ? { accessToken } : {}),
  });
  return response.data.ticketTypes;
}
