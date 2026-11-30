import { apiRequest } from "../../shared/api/api-client";

type ApiEnvelope<T> = { success: true; data: T };

export type OrganizationRole = "OWNER" | "ADMIN" | "MEMBER";
export type CreatedOrganization = { id: string; name: string; slug: string; status: string; createdAt: string };

export type Organization = {
  id: string;
  name: string;
  slug: string;
  memberships: { role: OrganizationRole }[];
};

export type OrganizerApplicationStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "NEEDS_INFORMATION"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN"
  | "SUSPENDED"
  | "REVOKED";

export type OrganizerApplication = {
  id: string;
  organizationId: string;
  status: OrganizerApplicationStatus;
  applicationMessage: string;
  websiteUrl: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  decisionReason: string | null;
  organization: { name: string; slug: string };
};

export async function getMyOrganizations(accessToken: string) {
  const response = await apiRequest<ApiEnvelope<{ organizations: Organization[] }>>(
    "/organizations",
    { accessToken },
  );
  return response.data.organizations;
}

export async function createOrganization(accessToken: string, name: string) {
  const response = await apiRequest<ApiEnvelope<{ organization: CreatedOrganization }>>(
    "/organizations",
    { method: "POST", body: { name }, accessToken },
  );
  return response.data.organization;
}

export async function getMyOrganizerApplications(accessToken: string) {
  const response = await apiRequest<ApiEnvelope<{ applications: OrganizerApplication[] }>>(
    "/organizer-applications/mine",
    { accessToken },
  );
  return response.data.applications;
}

export async function submitOrganizerApplication(
  accessToken: string,
  input: { organizationId: string; applicationMessage: string; websiteUrl?: string },
) {
  const response = await apiRequest<ApiEnvelope<{ application: OrganizerApplication }>>(
    "/organizer-applications",
    { method: "POST", body: input, accessToken },
  );
  return response.data.application;
}
