import { apiRequest, apiUpload } from "../../shared/api/api-client";
import type { VybeCategory } from "./vybe.api";

type ApiEnvelope<T> = { success: true; data: T };

export type VybeProviderApplicationStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "NEEDS_INFORMATION"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN";

export type VybeProviderApplication = {
  id: string;
  organizationId: string;
  applicantUserId: string;
  applicationGroupId: string | null;
  category: VybeCategory;
  serviceDescription: string;
  supplyAuthorityStatement: string;
  supplyAuthorityAttested: boolean;
  termsVersion: string;
  termsAcceptedAt: string;
  status: VybeProviderApplicationStatus;
  submittedAt: string;
  reviewedAt: string | null;
  decisionReason: string | null;
  locations: Array<{ id: string; city: string; state: string; country: string }>;
  evidence: Array<{
    id: string;
    evidenceType: string;
    requirementReason: string;
    status: string;
    reviewReason: string | null;
    createdAt: string;
  }>;
  reviews: Array<{ action: string; reason: string; createdAt: string }>;
};

export type VybeProviderApplicationCreated = Omit<
  VybeProviderApplication,
  "evidence" | "reviews"
> & {
  evidence: Array<Omit<VybeProviderApplication["evidence"][number], "reviewReason">>;
};

export type VybeProviderApprovalStatus =
  | "ACTIVE"
  | "EXPIRED"
  | "SUSPENDED"
  | "REVOKED";

export type VybeProviderApproval = {
  id: string;
  applicationId: string;
  category: VybeCategory;
  status: VybeProviderApprovalStatus;
  effectiveStatus: VybeProviderApprovalStatus;
  locations: unknown;
  conditions: unknown;
  approvedAt: string;
  expiresAt: string | null;
  suspendedAt: string | null;
  suspensionReason: string | null;
  revokedAt: string | null;
  revocationReason: string | null;
};

export type VybeManagedVersionSummary = {
  version: number;
  status: "DRAFT" | "PUBLISHED";
  createdAt: string;
  publishedAt: string | null;
  content: Record<string, unknown>;
};

export type VybeManagedOffering = {
  id: string;
  category: VybeCategory;
  status: string;
  currentPublishedVersion: number | null;
  createdAt: string;
  updatedAt: string;
  draftVersion: VybeManagedVersionSummary | null;
  publishedVersion: VybeManagedVersionSummary | null;
};

export type VybeProviderCategoryApplicationInput = {
  category: VybeCategory;
  serviceDescription: string;
  supplyAuthorityStatement: string;
  evidence?: VybeProviderEvidenceInput[];
};

export type VybeProviderApplicationsInput = {
  organizationId: string;
  categories: VybeProviderCategoryApplicationInput[];
  supplyAuthorityAttested: true;
  termsAccepted: true;
  locations: Array<{ city: string; state: string; country: string }>;
};

export type VybeProviderEvidenceInput = {
  evidenceType: string;
  requirementReason: string;
  mediaAssetId: string;
};

export type PrivateEvidenceUpload = {
  id: string;
  status: string;
  resourceType: "IMAGE" | "DOCUMENT";
  purpose: string;
  format: string;
  bytes: number;
  scanStatus: string;
  uploadedAt: string;
};

export async function uploadVybeProviderEvidenceFile(
  accessToken: string,
  organizationId: string,
  file: File,
  onProgress?: (progress: number) => void,
) {
  const form = new FormData();
  form.append("file", file);
  form.append("organizationId", organizationId);
  const response = await apiUpload<ApiEnvelope<{ asset: PrivateEvidenceUpload }>>(
    "/media/private-evidence/upload",
    form,
    { accessToken, onProgress },
  );
  return response.data.asset;
}

export async function submitAdditionalVybeProviderEvidence(
  accessToken: string,
  applicationId: string,
  evidence: VybeProviderEvidenceInput[],
) {
  const response = await apiRequest<ApiEnvelope<{ evidence: unknown[] }>>(
    `/vybe/provider-applications/${encodeURIComponent(applicationId)}/evidence`,
    { method: "POST", accessToken, body: { evidence } },
  );
  return response.data.evidence;
}

export async function getOrganizationVybeProviderApplications(
  accessToken: string,
  organizationId: string,
) {
  const response = await apiRequest<
    ApiEnvelope<{ applications: VybeProviderApplication[] }>
  >(
    `/organizations/${encodeURIComponent(organizationId)}/vybe/provider-applications`,
    { accessToken },
  );
  return response.data.applications;
}

export async function getOrganizationVybeProviderApprovals(
  accessToken: string,
  organizationId: string,
) {
  const response = await apiRequest<
    ApiEnvelope<{ approvals: VybeProviderApproval[] }>
  >(
    `/organizations/${encodeURIComponent(organizationId)}/vybe/provider-approvals`,
    { accessToken },
  );
  return response.data.approvals;
}

export async function getOrganizationManagedVybeOfferings(
  accessToken: string,
  organizationId: string,
  input: { limit?: number; cursor?: string } = {},
) {
  const params = new URLSearchParams({
    limit: String(input.limit ?? 20),
  });
  if (input.cursor) params.set("cursor", input.cursor);

  const response = await apiRequest<
    ApiEnvelope<{ offerings: VybeManagedOffering[]; nextCursor: string | null }>
  >(
    `/organizations/${encodeURIComponent(organizationId)}/vybe/offerings?${params.toString()}`,
    { accessToken },
  );
  return response.data;
}

export async function submitVybeProviderApplications(
  accessToken: string,
  input: VybeProviderApplicationsInput,
) {
  const response = await apiRequest<
    ApiEnvelope<{
      applicationGroupId: string;
      applications: VybeProviderApplicationCreated[];
    }>
  >(
    "/vybe/provider-applications",
    { method: "POST", accessToken, body: input },
  );
  return response.data;
}
export async function submitVybeProviderApplication(
  accessToken: string,
  input: VybeProviderApplicationInput,
) {
  const response = await apiRequest<
    ApiEnvelope<{ application: VybeProviderApplicationCreated }>
  >(
    "/vybe/provider-applications",
    { method: "POST", accessToken, body: input },
  );
  return response.data.application;
}

export type VybeOfferingDraftContent = {
  title: string;
  description: string;
  mediaRefs: string[];
  inclusions: string[];
  exclusions: string[];
  location: { city: string; state: string; country: string; address?: string };
  eventAssociation: "PROVIDER_WIDE";
  price: {
    amountMinor: string;
    currency: "NGN";
    unit: "PER_PERSON" | "PER_ITEM" | "PER_PACKAGE" | "PER_NIGHT" | "PER_SESSION" | "PER_TABLE";
  };
  cancellationTerms: string;
  fulfilmentTerms: string;
  attributes: Record<string, unknown> & { category: VybeCategory };
};

export type VybeCategoryActivation = {
  category: VybeCategory;
  isActive: boolean;
  activatedAt: string | null;
};

export async function getVybeCategoryActivations() {
  const response = await apiRequest<ApiEnvelope<{ categories: VybeCategoryActivation[] }>>(
    "/vybe/catalogue/categories/activation",
  );
  return response.data.categories;
}

export async function createVybeOfferingDraft(
  accessToken: string,
  input: { organizationId: string; category: VybeCategory; content: VybeOfferingDraftContent },
) {
  const response = await apiRequest<ApiEnvelope<{ offering: VybeManagedOffering }>>(
    "/vybe/offerings",
    { method: "POST", accessToken, body: input },
  );
  return response.data.offering;
}

export async function updateVybeOfferingDraft(
  accessToken: string,
  offeringId: string,
  content: VybeOfferingDraftContent,
) {
  return apiRequest<ApiEnvelope<{ offering: VybeManagedOffering }>>(
    `/vybe/offerings/${encodeURIComponent(offeringId)}/draft`,
    { method: "PATCH", accessToken, body: { content } },
  );
}

export async function publishVybeOffering(
  accessToken: string,
  offeringId: string,
) {
  return apiRequest<ApiEnvelope<{ offering: VybeManagedOffering }>>(
    `/vybe/offerings/${encodeURIComponent(offeringId)}/publish`,
    { method: "POST", accessToken, body: {} },
  );
}

export async function getManagedVybeOffering(
  accessToken: string,
  organizationId: string,
  offeringId: string,
) {
  return apiRequest<ApiEnvelope<{
    offering: VybeManagedOffering;
    draftVersion: VybeManagedVersionSummary | null;
    publishedVersion: VybeManagedVersionSummary | null;
  }>>(
    `/organizations/${encodeURIComponent(organizationId)}/vybe/offerings/${encodeURIComponent(offeringId)}`,
    { accessToken },
  );
}

export type VybeOfferingSupplyReadiness = {
  offeringId: string;
  category: VybeCategory;
  ready: boolean;
  blockers: string[];
  checkedAt: string;
};

export async function getManagedVybeOfferingReadiness(
  accessToken: string,
  organizationId: string,
  offeringId: string,
) {
  const response = await apiRequest<
    ApiEnvelope<{ readiness: VybeOfferingSupplyReadiness }>
  >(
    `/organizations/${encodeURIComponent(organizationId)}/vybe/offerings/${encodeURIComponent(offeringId)}/readiness`,
    { accessToken },
  );
  return response.data.readiness;
}
