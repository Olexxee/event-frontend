import { apiRequest, apiUpload } from "../../shared/api/api-client";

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


export type VybeProviderCategory =
  | "ACCOMMODATION"
  | "DINING"
  | "DRINKS"
  | "TABLES_LOUNGES"
  | "VIP_EXPERIENCES"
  | "OTHER_SERVICES";

export type ProviderApplicationStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "NEEDS_INFORMATION"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN";

export type ProviderApplicationEvidence = {
  id: string;
  evidenceType: string;
  requirementReason: string;
  mediaAssetId: string;
  status: string;
  reviewedAt: string | null;
  reviewReason: string | null;
  createdAt: string;
};

export type ProviderEntityApplication = {
  id: string;
  providerEntityId: string;
  category: VybeProviderCategory;
  status: ProviderApplicationStatus;
  serviceDescription: string;
  supplyAuthorityStatement: string;
  submittedAt: string;
  reviewedAt: string | null;
  decisionReason: string | null;
  locations: { id: string; city: string; state: string; country: string }[];
  evidence: ProviderApplicationEvidence[];
  reviews: { reviewerUserId: string; action: string; reason: string; createdAt: string }[];
  responses: { id: string; authorUserId: string; message: string; createdAt: string }[];
};

export type SubmitProviderEntityApplicationsInput = {
  categories: {
    category: VybeProviderCategory;
    serviceDescription: string;
    supplyAuthorityStatement: string;
    locations: { city: string; state: string; country: string }[];
    evidence?: { evidenceType: string; requirementReason: string; mediaAssetId: string }[];
  }[];
  supplyAuthorityAttested: true;
  termsAccepted: true;
};

export async function listProviderEntityApplications(
  accessToken: string,
  providerEntityId: string,
) {
  const response = await apiRequest<Envelope<{ applications: ProviderEntityApplication[] }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}/applications`,
    { accessToken },
  );
  return response.data.applications;
}

export async function submitProviderEntityApplications(
  accessToken: string,
  providerEntityId: string,
  input: SubmitProviderEntityApplicationsInput,
) {
  const response = await apiRequest<Envelope<{
    applicationGroupId: string;
    applications: ProviderEntityApplication[];
  }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}/applications`,
    { method: "POST", accessToken, body: input },
  );
  return response.data;
}

export async function respondToProviderEntityApplication(
  accessToken: string,
  applicationId: string,
  message: string,
) {
  const response = await apiRequest<Envelope<{
    response: { id: string; applicationId: string; authorUserId: string; message: string; createdAt: string };
  }>>(
    `/vybe/provider-entity-applications/${encodeURIComponent(applicationId)}/responses`,
    { method: "POST", accessToken, body: { message } },
  );
  return response.data.response;
}

export async function uploadProviderVerificationMaterial(
  accessToken: string,
  providerProfileId: string,
  file: File,
) {
  const body = new FormData();
  body.append("providerProfileId", providerProfileId);
  body.append("file", file);
  const response = await apiUpload<Envelope<{
    verificationMaterial: {
      id: string;
      status: "ACTIVE";
      resourceType: "IMAGE" | "DOCUMENT";
      format: string;
      bytes: number;
      scanStatus: "CLEAN";
      uploadedAt: string;
    };
  }>>("/media/verification-materials/upload", body, { accessToken });
  return response.data.verificationMaterial;
}


export type ProviderPortfolioModerationStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "WITHDRAWN";
export type ProviderPortfolioPublicationStatus = "UNPUBLISHED" | "PUBLISHED" | "UNPUBLISHED_BY_PROVIDER" | "TAKEN_DOWN";

export type ProviderPortfolioMedia = {
  id: string;
  providerEntityId: string;
  mediaAssetId: string;
  category: VybeProviderCategory | null;
  caption: string | null;
  altText: string | null;
  moderationStatus: ProviderPortfolioModerationStatus;
  publicationStatus: ProviderPortfolioPublicationStatus;
  createdAt: string;
  displayOrder: number;
  isCover: boolean;
  media: { id: string; resourceType: "IMAGE"; format: string; bytes: number; width: number | null; height: number | null; uploadedAt: string } | null;
};

export async function listMyProviderPortfolio(accessToken: string, providerEntityId: string) {
  const response = await apiRequest<Envelope<{ portfolio: ProviderPortfolioMedia[] }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}/portfolio`, { accessToken },
  );
  return response.data.portfolio;
}

export async function uploadProviderPortfolioMedia(accessToken: string, providerEntityId: string, input: { file: File; category?: VybeProviderCategory; caption?: string; altText?: string; rightsAttested: true }) {
  const body = new FormData();
  body.append("file", input.file);
  if (input.category) body.append("category", input.category);
  if (input.caption?.trim()) body.append("caption", input.caption.trim());
  if (input.altText?.trim()) body.append("altText", input.altText.trim());
  body.append("rightsAttested", String(input.rightsAttested));
  const response = await apiUpload<Envelope<{ portfolioMedia: ProviderPortfolioMedia }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}/portfolio-media`, body, { accessToken },
  );
  return response.data.portfolioMedia;
}

export async function setProviderPortfolioPublication(accessToken: string, providerEntityId: string, portfolioMediaId: string, action: "PUBLISH" | "UNPUBLISH") {
  const response = await apiRequest<Envelope<{ portfolioMedia: ProviderPortfolioMedia }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}/portfolio/${encodeURIComponent(portfolioMediaId)}/publication`,
    { method: "PATCH", accessToken, body: { action } },
  );
  return response.data.portfolioMedia;
}

export async function withdrawProviderPortfolioMedia(accessToken: string, providerEntityId: string, portfolioMediaId: string) {
  const response = await apiRequest<Envelope<{ portfolioMedia: ProviderPortfolioMedia }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}/portfolio/${encodeURIComponent(portfolioMediaId)}`,
    { method: "DELETE", accessToken },
  );
  return response.data.portfolioMedia;
}

export async function reorderProviderPortfolio(
  accessToken: string,
  providerEntityId: string,
  orderedPortfolioMediaIds: string[],
) {
  const response = await apiRequest<Envelope<{ portfolio: ProviderPortfolioMedia[] }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}/portfolio/order`,
    { method: "PUT", accessToken, body: { orderedPortfolioMediaIds } },
  );
  return response.data.portfolio;
}

export async function setProviderPortfolioCover(
  accessToken: string,
  providerEntityId: string,
  portfolioMediaId: string,
  action: "SET" | "CLEAR",
) {
  const response = await apiRequest<Envelope<{ portfolioMedia: ProviderPortfolioMedia }>>(
    `/vybe/provider-entities/${encodeURIComponent(providerEntityId)}/portfolio/${encodeURIComponent(portfolioMediaId)}/cover`,
    { method: "PATCH", accessToken, body: { action } },
  );
  return response.data.portfolioMedia;
}
