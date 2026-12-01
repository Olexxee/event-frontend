import { apiRequest } from "../../shared/api/api-client";

export type VybeCategory =
  | "ACCOMMODATION"
  | "DINING"
  | "DRINKS"
  | "TABLES_LOUNGES"
  | "VIP_EXPERIENCES"
  | "OTHER_SERVICES";

export type VybePrice = {
  amountMinor?: number;
  currency?: string;
  unit?: string;
};

export type VybeOfferingContent = {
  title?: string;
  description?: string;
  mediaRefs?: unknown[];
  inclusions?: unknown[];
  exclusions?: unknown[];
  location?: { city?: string; state?: string; country?: string };
  price?: VybePrice;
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

export async function getVybeCatalogue(filters: VybeCatalogueFilters = {}) {
  const params = new URLSearchParams();
  if (filters.city) params.set("city", filters.city);
  if (filters.state) params.set("state", filters.state);
  if (filters.category) params.set("category", filters.category);
  const query = params.toString();
  const response = await apiRequest<ApiEnvelope<{ offerings: VybeOffering[] }>>(
    "/vybe/catalogue" + (query ? "?" + query : ""),
  );
  return response.data.offerings;
}
