import type { MediaAttachment } from "../media/media.api";
import { apiRequest } from "../../shared/api/api-client";

type ApiEnvelope<T> = { success: true; data: T };

export const managedEventsPickerKey = (userId: string, organizationId: string) =>
  ["managed-events-picker", userId, organizationId] as const;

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

export type OrganizationOrganizerApplication = {
  id: string;
  organizationId: string;
  status: OrganizerApplicationStatus;
  submittedAt: string;
  reviewedAt: string | null;
  decisionReason: string | null;
};

export async function getOrganizationOrganizerApplications(
  accessToken: string,
  organizationId: string,
) {
  const response = await apiRequest<
    ApiEnvelope<{ applications: OrganizationOrganizerApplication[] }>
  >(
    "/organizations/" + encodeURIComponent(organizationId) + "/organizer-applications",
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

export type ManagedEventStatus =
  | "DRAFT" | "PUBLISHED" | "SALES_PAUSED" | "ONGOING"
  | "COMPLETED" | "POSTPONED" | "CANCELLED";

export type ManagedEvent = {
  id: string;
  organizationId: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  format: "IN_PERSON" | "ONLINE" | "HYBRID";
  visibility: "PUBLIC" | "UNLISTED" | "INVITATION_ONLY";
  accessPolicy: "OPEN" | "APPROVAL_REQUIRED" | "INVITATION_ONLY";
  experienceLevel: "STANDARD" | "PREMIUM" | null;
  timezone: string;
  status: ManagedEventStatus;
  moderationStatus: string;
  publishedAt: string | null;
  category: { id: string; slug: string; name: string };
  schedules: { id: string; startsAt: string; endsAt: string; label: string | null; sortOrder: number }[];
  venue: {
    displayName: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    exactAddress: string | null;
    accessInstructions: string | null;
    privateUrl: string | null;
  } | null;
  organization: { id: string; name: string; slug: string; status: string };
  mediaAttachments: MediaAttachment[];
  createdAt: string;
  updatedAt: string;
};

export type ManagedEventsPage = {
  events: ManagedEvent[];
  nextCursor: string | null;
};

export async function getManagedEventsPage(
  accessToken: string,
  organizationId: string,
  cursor?: string,
): Promise<ManagedEventsPage> {
  const query = new URLSearchParams({ limit: "50" });
  if (cursor) query.set("cursor", cursor);
  const response = await apiRequest<ApiEnvelope<ManagedEventsPage>>(
    `/organizations/${encodeURIComponent(organizationId)}/events?${query.toString()}`,
    { accessToken },
  );
  return response.data;
}

export async function getManagedEvents(
  accessToken: string,
  organizationId: string,
): Promise<ManagedEvent[]> {
  const query = new URLSearchParams({ limit: "100" });
  const response = await apiRequest<ApiEnvelope<ManagedEventsPage>>(
    `/organizations/${encodeURIComponent(organizationId)}/events?${query.toString()}`,
    { accessToken },
  );
  return response.data.events;
}

export async function getManagedEvent(accessToken: string, eventId: string) {
  const response = await apiRequest<ApiEnvelope<{ event: ManagedEvent }>>(
    `/managed/events/${encodeURIComponent(eventId)}`,
    { accessToken },
  );
  return response.data.event;
}

export async function publishManagedEvent(accessToken: string, eventId: string) {
  const response = await apiRequest<ApiEnvelope<{ event: ManagedEvent }>>(
    `/managed/events/${encodeURIComponent(eventId)}/publish`,
    { method: "POST", accessToken },
  );
  return response.data.event;
}

export type EventCategory = { id: string; slug: string; name: string };

export type EventDraftInput = {
  categoryId: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  format: "IN_PERSON" | "ONLINE" | "HYBRID";
  visibility: "PUBLIC" | "UNLISTED" | "INVITATION_ONLY";
  accessPolicy: "OPEN" | "APPROVAL_REQUIRED" | "INVITATION_ONLY";
  experienceLevel: "STANDARD" | "PREMIUM" | null;
  timezone: string;
  schedules: { startsAt: string; endsAt: string; label?: string }[];
  venue?: {
    displayName?: string;
    city?: string;
    state?: string;
    country?: string;
    exactAddress?: string;
    accessInstructions?: string;
    privateUrl?: string;
  };
};

export async function getEventCategories() {
  const response = await apiRequest<ApiEnvelope<{ categories: EventCategory[] }>>("/event-categories");
  return response.data.categories;
}

export async function createEventDraft(accessToken: string, organizationId: string, input: EventDraftInput) {
  const response = await apiRequest<ApiEnvelope<{ event: ManagedEvent }>>(
    "/events",
    { method: "POST", accessToken, body: { organizationId, ...input } },
  );
  return response.data.event;
}

export async function updateEventDraft(accessToken: string, eventId: string, input: EventDraftInput) {
  const response = await apiRequest<ApiEnvelope<{ event: ManagedEvent }>>(
    `/managed/events/${encodeURIComponent(eventId)}`,
    { method: "PUT", accessToken, body: input },
  );
  return response.data.event;
}


export type OrganizationDashboard = {
  organization: {
    id: string;
    name: string;
    role: OrganizationRole;
    status: string;
  };
  account: {
    emailVerified: boolean;
  };
  organizer: {
    applicationStatus: OrganizerApplicationStatus | null;
    publishingEligible: boolean;
    blockingReasons: { code: string; message: string }[];
  };
  events: {
    draft: number;
    published: number;
    upcoming: number;
  };
  generatedAt: string;
};

export async function getOrganizationDashboard(
  accessToken: string,
  organizationId: string,
) {
  const response = await apiRequest<ApiEnvelope<{ dashboard: OrganizationDashboard }>>(
    `/organizations/${encodeURIComponent(organizationId)}/dashboard`,
    { accessToken },
  );
  return response.data.dashboard;
}


export type EventPublishReadinessCheck = {
  code: string;
  ready: boolean;
  message: string;
};

export type EventPublishReadiness = {
  eventId: string;
  canPublish: boolean;
  checks: EventPublishReadinessCheck[];
  generatedAt: string;
};

export async function getEventPublishReadiness(
  accessToken: string,
  eventId: string,
) {
  const response = await apiRequest<
    ApiEnvelope<{ readiness: EventPublishReadiness }>
  >(
    `/managed/events/${encodeURIComponent(eventId)}/publish-readiness`,
    { accessToken },
  );
  return response.data.readiness;
}
