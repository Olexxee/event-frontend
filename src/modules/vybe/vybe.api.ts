import { apiRequest } from "../../shared/api/api-client";
import { buildVybeCataloguePath } from "./vybe-discovery.utils.mjs";

export type VybeCategory =
  | "ACCOMMODATION"
  | "DINING"
  | "DRINKS"
  | "TABLES_LOUNGES"
  | "VIP_EXPERIENCES"
  | "OTHER_SERVICES";

export type VybePrice = {
  amountMinor?: string;
  currency?: "NGN";
  unit?: "PER_PERSON" | "PER_ITEM" | "PER_PACKAGE" | "PER_NIGHT" | "PER_SESSION" | "PER_TABLE";
};

export type VybeOfferingContent = {
  title?: string;
  description?: string;
  inclusions?: unknown[];
  exclusions?: unknown[];
  location?: { city?: string; state?: string; country?: string; address?: string };
  price?: VybePrice;
  cancellationTerms?: string;
  fulfilmentTerms?: string;
  attributes?: unknown;
};

export type VybeMedia = {
  id: string;
  role: "GALLERY";
  sortOrder: number;
  resourceType: "IMAGE" | "VIDEO";
  url: string | null;
  format: string | null;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
};

export type VybeOffering = {
  id: string;
  category: VybeCategory;
  providerName: string;
  version: number;
  content: VybeOfferingContent;
  media: VybeMedia[];
  publishedAt: string;
};

type ApiEnvelope<T> = { success: true; data: T };

export type VybeCatalogueFilters = {
  city?: string;
  state?: string;
  category?: VybeCategory;
};

export async function getVybeOffering(id: string) {
  const response = await apiRequest<ApiEnvelope<{ offering: VybeOffering }>>(
    "/vybe/catalogue/" + encodeURIComponent(id),
  );
  return response.data.offering;
}

export type VybeInventoryAvailability = {
  offeringId: string;
  category: VybeCategory;
  allocatedQuantity?: number;
  heldQuantity?: number;
  committedQuantity?: number;
  availableQuantity: number;
  inventoryEnabled: boolean;
};

export async function getVybeInventoryAvailability(offeringId: string) {
  const response = await apiRequest<ApiEnvelope<{ availability: VybeInventoryAvailability }>>(
    "/vybe/offerings/" + encodeURIComponent(offeringId) + "/availability",
  );
  return response.data.availability;
}

export async function getVybeCatalogue(filters: VybeCatalogueFilters = {}) {
  const response = await apiRequest<ApiEnvelope<{ offerings: VybeOffering[] }>>(
    buildVybeCataloguePath(filters),
  );
  return response.data.offerings;
}


export type VybeTimeSlotOccurrence = {
  id: string;
  inventoryMode: "CAPACITY" | "EXCLUSIVE";
  timezone: string;
  serviceStartsAt: string;
  serviceEndsAt: string;
};

export type VybeTimeSlotAvailability =
  | { occurrenceId: string; inventoryMode: "CAPACITY"; capacity: number; committedQuantity: number; heldQuantity: number; availableQuantity: number; asOf: string }
  | { occurrenceId: string; inventoryMode: "EXCLUSIVE"; eligibleResourceCount: number; availableResourceCount: number; asOf: string };

export async function getVybeTimeSlotOccurrences(
  offeringId: string,
  window: { from: string; to: string },
  limit = 50,
) {
  const params = new URLSearchParams({ from: window.from, to: window.to, limit: String(limit) });
  const response = await apiRequest<ApiEnvelope<{
    occurrences: VybeTimeSlotOccurrence[];
    window: { from: string; to: string };
    limit: number;
  }>>(
    "/vybe/offerings/" + encodeURIComponent(offeringId) + "/time-slots?" + params.toString(),
  );
  return response.data.occurrences;
}

export async function getVybeTimeSlotAvailability(occurrence: VybeTimeSlotOccurrence) {
  const endpoint = occurrence.inventoryMode === "CAPACITY"
    ? "/vybe/time-slots/" + encodeURIComponent(occurrence.id) + "/availability"
    : "/vybe/time-slots/" + encodeURIComponent(occurrence.id) + "/resource-availability";
  const response = await apiRequest<ApiEnvelope<{ availability: VybeTimeSlotAvailability }>>(endpoint);
  return response.data.availability;
}


export type VybeAccommodationRoomCategory = {
  id: string;
  name: string;
  description?: string | null;
  maxOccupancy: number;
  property: {
    name: string;
    city: string;
    state: string;
    country: string;
    timezone: string;
  };
};

export type VybeAccommodationAvailability = {
  roomCategoryId: string;
  checkInDate: string;
  checkOutDate: string;
  nights: Array<{ stayDate: string; availableQuantity: number }>;
  minimumAvailableQuantity: number;
  requestedRoomQuantity: number;
  isAvailable: boolean;
  asOf: string;
};

export async function getVybeAccommodationRoomCategory(offeringId: string) {
  const response = await apiRequest<ApiEnvelope<{
    roomCategory: VybeAccommodationRoomCategory;
  }>>(
    "/vybe/accommodation/offerings/" + encodeURIComponent(offeringId) + "/room-category",
  );
  return response.data.roomCategory;
}

export async function getVybeAccommodationAvailability(input: {
  roomCategoryId: string;
  checkInDate: string;
  checkOutDate: string;
  roomQuantity: number;
}) {
  const params = new URLSearchParams({
    checkInDate: input.checkInDate,
    checkOutDate: input.checkOutDate,
    roomQuantity: String(input.roomQuantity),
  });
  const response = await apiRequest<ApiEnvelope<{
    availability: VybeAccommodationAvailability;
  }>>(
    "/vybe/accommodation/room-categories/" +
      encodeURIComponent(input.roomCategoryId) +
      "/availability?" +
      params.toString(),
  );
  return response.data.availability;
}
