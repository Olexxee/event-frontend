import { apiRequest } from "../../shared/api/api-client";

type ApiEnvelope<T> = { success: true; data: T };
export type PageInfo = { hasMore: boolean; nextCursor: string | null };
export type AccessPerson = {
  id: string;
  email: string;
  profile: { displayName: string | null } | null;
};
export type AccessRequest = {
  id: string;
  status: "SUBMITTED";
  message: string | null;
  createdAt: string;
  requester: AccessPerson;
};
export type AccessInvitation = {
  id: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED" | "REVOKED";
  expiresAt: string;
  acceptedAt: string | null;
  declinedAt: string | null;
  revokedAt: string | null;
  deliveryStatus: "QUEUED" | "SENT" | "FAILED";
  deliverySentAt: string | null;
  deliveryErrorCode: string | null;
  createdAt: string;
  recipient: AccessPerson;
  issuer: AccessPerson;
};
export type AccessGrant = {
  id: string;
  status: "ACTIVE" | "REVOKED" | "EXPIRED";
  source: "INVITATION" | "ACCESS_REQUEST" | "PLATFORM";
  sourceId: string;
  canViewDetails: boolean;
  canCheckout: boolean;
  expiresAt: string;
  revokedAt: string | null;
  revokeReason: string | null;
  createdAt: string;
  user: AccessPerson;
};

function queryString(input: { cursor?: string; limit?: number }) {
  const params = new URLSearchParams({ limit: String(input.limit ?? 25) });
  if (input.cursor) params.set("cursor", input.cursor);
  return `?${params.toString()}`;
}
function base(organizationId: string, eventId: string) {
  return `/organizations/${encodeURIComponent(organizationId)}/events/${encodeURIComponent(eventId)}`;
}
export async function getAccessRequests(accessToken: string, organizationId: string, eventId: string, cursor?: string) {
  const response = await apiRequest<ApiEnvelope<{ requests: AccessRequest[]; pageInfo: PageInfo }>>(
    `${base(organizationId, eventId)}/access-requests${queryString({ cursor })}`, { accessToken },
  );
  return response.data;
}
export async function getAccessInvitations(accessToken: string, organizationId: string, eventId: string, cursor?: string) {
  const response = await apiRequest<ApiEnvelope<{ invitations: AccessInvitation[]; pageInfo: PageInfo }>>(
    `${base(organizationId, eventId)}/invitations${queryString({ cursor })}`, { accessToken },
  );
  return response.data;
}
export async function getAccessGrants(accessToken: string, organizationId: string, eventId: string, cursor?: string) {
  const response = await apiRequest<ApiEnvelope<{ grants: AccessGrant[]; pageInfo: PageInfo }>>(
    `${base(organizationId, eventId)}/access-grants${queryString({ cursor })}`, { accessToken },
  );
  return response.data;
}
export async function decideAccessRequest(accessToken: string, organizationId: string, eventId: string, requestId: string, decision: "APPROVED" | "REJECTED", reason: string) {
  const response = await apiRequest<ApiEnvelope<{ decision: { id: string; status: string } }>>(
    `${base(organizationId, eventId)}/access-requests/${encodeURIComponent(requestId)}/decision`,
    { method: "POST", body: { decision, reason }, accessToken },
  );
  return response.data.decision;
}
export type InvitationDeliveryResult = {
  id: string;
  status: "PENDING";
  expiresAt: string;
  deliveryStatus: "QUEUED" | "SENT" | "FAILED";
  deliverySentAt: string | null;
  deliveryErrorCode: string | null;
};
export async function issueAccessInvitation(accessToken: string, organizationId: string, eventId: string, recipientEmail: string) {
  const response = await apiRequest<ApiEnvelope<{ invitation: InvitationDeliveryResult; deliveryStatus: string }>>(
    `${base(organizationId, eventId)}/invitations`,
    { method: "POST", body: { recipientEmail }, accessToken },
  );
  return response.data;
}
export async function resendAccessInvitation(accessToken: string, organizationId: string, eventId: string, invitationId: string) {
  const response = await apiRequest<ApiEnvelope<{ invitation: InvitationDeliveryResult }>>(
    `${base(organizationId, eventId)}/invitations/${encodeURIComponent(invitationId)}/resend`,
    { method: "POST", body: {}, accessToken },
  );
  return response.data.invitation;
}
export async function revokeAccessInvitation(accessToken: string, organizationId: string, eventId: string, invitationId: string, reason: string) {
  const response = await apiRequest<ApiEnvelope<{ invitation: { id: string; status: string } }>>(
    `${base(organizationId, eventId)}/invitations/${encodeURIComponent(invitationId)}/revoke`,
    { method: "POST", body: { reason }, accessToken },
  );
  return response.data.invitation;
}
export async function revokeAccessGrant(accessToken: string, organizationId: string, eventId: string, grantId: string, reason: string) {
  const response = await apiRequest<ApiEnvelope<{ grant: { id: string; status: string } }>>(
    `${base(organizationId, eventId)}/access-grants/${encodeURIComponent(grantId)}/revoke`,
    { method: "POST", body: { reason }, accessToken },
  );
  return response.data.grant;
}
