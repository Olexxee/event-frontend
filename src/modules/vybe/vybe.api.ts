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
  mediaRefs?: unknown[];
  inclusions?: unknown[];
  exclusions?: unknown[];
  location?: { city?: string; state?: string; country?: string; address?: string };
  price?: VybePrice;
  cancellationTerms?: string;
  fulfilmentTerms?: string;
  attributes?: unknown;
};

export type VybeOffering = {
  id: string;
  category: VybeCategory;
  providerName: string;
  version: number;
  content: VybeOfferingContent;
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
