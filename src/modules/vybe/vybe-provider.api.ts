import { apiRequest } from "../../shared/api/api-client";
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

export type VybeProviderApplicationInput = {
  organizationId: string;
  category: VybeCategory;
  serviceDescription: string;
  supplyAuthorityStatement: string;
  supplyAuthorityAttested: true;
  termsAccepted: true;
  locations: Array<{ city: string; state: string; country: string }>;
};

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
