import { apiRequest } from "../../shared/api/api-client";
import type { MediaAttachment } from "../media/media.api";
import type { VybeCategory } from "./vybe.api";

type ApiEnvelope<T> = { success: true; data: T };

export type VybePriceUnit =
  | "PER_PERSON"
  | "PER_ITEM"
  | "PER_PACKAGE"
  | "PER_NIGHT"
  | "PER_SESSION"
  | "PER_TABLE";

export type VybeOfferingAttributes =
  | {
      category: "ACCOMMODATION";
      propertyType: "HOTEL" | "APARTMENT" | "GUESTHOUSE" | "HOSTEL" | "VILLA";
      roomCategory: string;
      maxOccupancy: number;
      checkInTime: string;
      checkOutTime: string;
    }
  | {
      category: "DINING";
      cuisine: string;
      servicePeriods: string[];
      minPartySize: number;
      maxPartySize: number;
      reservationDurationMinutes: number;
    }
  | {
      category: "DRINKS";
      packageType: string;
      quantity: number;
      serviceWindow: string;
      ageRestricted: boolean;
    }
  | {
      category: "TABLES_LOUNGES";
      resourceType: string;
      minOccupancy: number;
      maxOccupancy: number;
      durationMinutes: number;
    }
  | {
      category: "VIP_EXPERIENCES";
      experienceType: string;
      capacity: number;
      eligibility: string;
    }
  | {
      category: "OTHER_SERVICES";
      serviceType: string;
      scarceResource: string;
      fulfilmentEvidence: string;
    };

export type VybeCancellationPolicy = {
  policyVersion: string;
  customerCancellation: {
    allowed: boolean;
    cutoffMinutesBeforeService: number | null;
    timezone: string;
    displayText: string;
  };
};

export type VybeOfferingContent = {
  title: string;
  description: string;
  mediaRefs: [];
  inclusions: string[];
  exclusions: string[];
  location: { city: string; state: string; country: string; address?: string };
  eventAssociation: "PROVIDER_WIDE";
  price: { amountMinor: string; currency: "NGN"; unit: VybePriceUnit };
  cancellationTerms: string;
  cancellationPolicy?: VybeCancellationPolicy;
  fulfilmentTerms: string;
  attributes: VybeOfferingAttributes;
};

export type VybeCategoryActivation = {
  category: VybeCategory;
  isActive: boolean;
  activatedAt: string | null;
};

export type VybeManagedOfferingContent = Omit<VybeOfferingContent, "eventAssociation"> & {
  eventAssociation: "PROVIDER_WIDE" | "EVENT_SPECIFIC" | "EVENT_ASSOCIATED";
  eventId?: string;
};

export type VybeManagedOfferingVersionDetail = {
  id: string;
  version: number;
  status: "DRAFT" | "PUBLISHED";
  content: VybeManagedOfferingContent;
  createdAt: string;
  publishedAt: string | null;
  mediaAttachments: MediaAttachment[];
};

export type VybeManagedOfferingDetail = {
  offering: {
    id: string;
    category: VybeCategory;
    status: string;
    currentPublishedVersion: number | null;
    createdAt: string;
    updatedAt: string;
  };
  draftVersion: VybeManagedOfferingVersionDetail | null;
  publishedVersion: VybeManagedOfferingVersionDetail | null;
};

export async function getVybeCategoryActivations() {
  const response = await apiRequest<
    ApiEnvelope<{ categories: VybeCategoryActivation[] }>
  >("/vybe/catalogue/categories/activation");
  return response.data.categories;
}

export async function getOrganizationManagedVybeOffering(
  accessToken: string,
  organizationId: string,
  offeringId: string,
) {
  const response = await apiRequest<ApiEnvelope<VybeManagedOfferingDetail>>(
    `/organizations/${encodeURIComponent(organizationId)}/vybe/offerings/${encodeURIComponent(offeringId)}`,
    { accessToken },
  );
  return response.data;
}

export async function createVybeOffering(
  accessToken: string,
  organizationId: string,
  category: VybeCategory,
  content: VybeOfferingContent,
) {
  const response = await apiRequest<ApiEnvelope<{ offering: { id: string } }>>(
    "/vybe/offerings",
    {
      method: "POST",
      accessToken,
      body: { organizationId, category, content },
    },
  );
  return response.data.offering;
}

export async function updateVybeOfferingDraft(
  accessToken: string,
  offeringId: string,
  content: VybeOfferingContent,
) {
  const response = await apiRequest<
    ApiEnvelope<{ offeringId: string; version: { id: string; version: number } }>
  >(
    `/vybe/offerings/${encodeURIComponent(offeringId)}/draft`,
    { method: "PATCH", accessToken, body: { content } },
  );
  return response.data;
}
