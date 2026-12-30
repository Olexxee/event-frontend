import { apiRequest } from "../../shared/api/api-client";

type Envelope<T> = { success: true; data: T };
export type AdminQueuePage<T> = { applications: T[]; nextCursor: string | null };

export type AdminOrganizerApplication = {
  id: string;
  organizationId: string;
  applicantUserId: string;
  status: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFORMATION";
  applicationMessage: string;
  websiteUrl: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  decisionReason: string | null;
  organization: { name: string; slug: string };
  applicant: { id: string; email: string; profile: { displayName: string | null } | null };
};

export type AdminVybeApplication = {
  id: string;
  organizationId: string;
  applicantUserId: string;
  category: string;
  serviceDescription: string;
  supplyAuthorityStatement: string;
  status: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFORMATION";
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
  reviews: Array<{ reviewerUserId: string; action: string; reason: string; createdAt: string }>;
};

export async function getAdminOrganizerApplications(
  accessToken: string,
  input: { limit?: number; cursor?: string } = {},
) {
  const query = new URLSearchParams({ limit: String(input.limit ?? 50) });
  if (input.cursor) query.set("cursor", input.cursor);
  const response = await apiRequest<Envelope<AdminQueuePage<AdminOrganizerApplication>>>(
    `/organizer-applications?${query.toString()}`, { accessToken },
  );
  return response.data;
}

export async function reviewAdminOrganizerApplication(
  accessToken: string,
  id: string,
  input: { decision: "APPROVED" | "REJECTED"; reason: string },
) {
  const response = await apiRequest<Envelope<{ application: unknown }>>(
    `/organizer-applications/${encodeURIComponent(id)}/decision`,
    { method: "PATCH", accessToken, body: input },
  );
  return response.data.application;
}

export async function getAdminVybeApplications(
  accessToken: string,
  input: { limit?: number; cursor?: string } = {},
) {
  const query = new URLSearchParams({ limit: String(input.limit ?? 50) });
  if (input.cursor) query.set("cursor", input.cursor);
  const response = await apiRequest<Envelope<AdminQueuePage<AdminVybeApplication>>>(
    `/vybe/provider-applications?${query.toString()}`, { accessToken },
  );
  return response.data;
}

export async function reviewAdminVybeApplication(
  accessToken: string,
  id: string,
  input: {
    decision: "UNDER_REVIEW" | "NEEDS_INFORMATION" | "APPROVED" | "REJECTED";
    reason: string;
    conditions?: string[];
    evidenceDecisions?: Array<{ evidenceId: string; status: "ACCEPTED" | "REJECTED"; reason: string }>;
  },
) {
  const response = await apiRequest<Envelope<{ application: unknown }>>(
    `/vybe/provider-applications/${encodeURIComponent(id)}/review`,
    { method: "PATCH", accessToken, body: input },
  );
  return response.data.application;
}

export async function downloadAdminVybeEvidence(
  accessToken: string,
  applicationId: string,
  evidenceId: string,
) {
  const base = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/$/, "");
  const response = await fetch(
    `${base}/vybe/provider-applications/${encodeURIComponent(applicationId)}/evidence/${encodeURIComponent(evidenceId)}/content`,
    { credentials: "include", headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!response.ok) throw new Error(`Evidence download failed (HTTP ${response.status})`);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `provider-evidence-${evidenceId}`;
  link.click();
  URL.revokeObjectURL(url);
}


export type ProviderPortfolioModerationStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED";

export type AdminProviderPortfolioMedia = {
  id: string;
  providerEntityId: string;
  category: string | null;
  caption: string | null;
  altText: string | null;
  moderationStatus: ProviderPortfolioModerationStatus;
  publicationStatus: "UNPUBLISHED" | "PUBLISHED" | "UNPUBLISHED_BY_PROVIDER" | "TAKEN_DOWN";
  createdAt: string;
  rightsAttestedBy: {
    id: string;
    profile: { displayName: string | null } | null;
  };
  providerEntity: { id: string; displayName: string; status: string };
  mediaAsset: {
    id: string;
    status: string;
    resourceType: "IMAGE";
    format: string;
    bytes: number | null;
    width: number | null;
    height: number | null;
    scanStatus: string;
    uploadedAt: string;
  };
};

export async function getAdminProviderPortfolioQueue(
  accessToken: string,
  input: { moderationStatus?: ProviderPortfolioModerationStatus; limit?: number } = {},
) {
  const query = new URLSearchParams({ limit: String(input.limit ?? 50) });
  if (input.moderationStatus) query.set("moderationStatus", input.moderationStatus);
  const response = await apiRequest<Envelope<{ portfolio: AdminProviderPortfolioMedia[] }>>(
    `/vybe/provider-portfolio/moderation-queue?${query.toString()}`,
    { accessToken },
  );
  return response.data.portfolio;
}

export async function reviewAdminProviderPortfolioMedia(
  accessToken: string,
  portfolioMediaId: string,
  input: { decision: "APPROVE" | "REJECT" | "TAKE_DOWN"; reason?: string },
) {
  const response = await apiRequest<Envelope<{ portfolioMedia: AdminProviderPortfolioMedia }>>(
    `/vybe/provider-portfolio/${encodeURIComponent(portfolioMediaId)}/moderation`,
    { method: "PATCH", accessToken, body: input },
  );
  return response.data.portfolioMedia;
}

export async function getAdminProviderPortfolioMediaPreview(
  accessToken: string,
  portfolioMediaId: string,
) {
  const base = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/$/, "");
  const response = await fetch(
    `${base}/vybe/provider-portfolio/${encodeURIComponent(portfolioMediaId)}/reviewer-content`,
    { credentials: "include", headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!response.ok) throw new Error(`Showcase preview failed (HTTP ${response.status})`);
  return response.blob();
}
