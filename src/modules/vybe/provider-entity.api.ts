import { apiRequest } from "../../shared/api/api-client";

type Envelope<T> = { success: true; data: T };

export type ProviderEntityOwnershipType = "INDIVIDUAL" | "BUSINESS";
export type ProviderEntityStatus = "DRAFT" | "SUBMITTED" | "ACTIVE" | "SUSPENDED" | "CLOSED";

export type ProviderEntity = {
  id: string;
  ownershipType: ProviderEntityOwnershipType;
  displayName: string;
  businessLegalName: string | null;
  businessJurisdiction: string | null;
  businessRegistrationIdentifier: string | null;
  status: ProviderEntityStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  profile: { id: string } | null;
};

export type CreateProviderEntityInput =
  | { ownershipType: "INDIVIDUAL"; displayName: string }
  | {
      ownershipType: "BUSINESS";
      displayName: string;
      businessLegalName: string;
      businessJurisdiction: string;
      businessRegistrationIdentifier?: string;
    };

export type UpdateProviderEntityInput = {
  expectedVersion: number;
  displayName?: string;
  businessLegalName?: string;
  businessJurisdiction?: string;
  businessRegistrationIdentifier?: string | null;
};

export async function listMyProviderEntities(accessToken: string) {
  const response = await apiRequest<Envelope<{ entities: ProviderEntity[] }>>(
    "/vybe/provider-entities/mine",
    { accessToken },
  );
  return response.data.entities;
}

export async function createProviderEntityDraft(
  accessToken: string,
  input: CreateProviderEntityInput,
) {
  const response = await apiRequest<Envelope<{ entity: ProviderEntity }>>(
    "/vybe/provider-entities",
    { method: "POST", accessToken, body: input },
  );
  return response.data.entity;
}

export async function updateProviderEntityDraft(
  accessToken: string,
  providerEntityId: string,
  input: UpdateProviderEntityInput,
) {
  const response = await apiRequest<Envelope<{ entity: ProviderEntity }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}`,
    { method: "PATCH", accessToken, body: input },
  );
  return response.data.entity;
}

export async function getMyProviderEntity(
  accessToken: string,
  providerEntityId: string,
) {
  const response = await apiRequest<Envelope<{ entity: ProviderEntity }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}`,
    { accessToken },
  );
  return response.data.entity;
}
