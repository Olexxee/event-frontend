import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { getManagedEvents, type Organization } from "./organizer.api";
import {
  decideAccessRequest, getAccessGrants, getAccessInvitations, getAccessRequests,
  issueAccessInvitation, resendAccessInvitation, revokeAccessGrant, revokeAccessInvitation,
  type AccessGrant, type AccessInvitation, type AccessRequest,
} from "./event-access.api";

type Tab = "requests" | "invitations" | "grants";
type Context = { organization: Organization };
function message(error: unknown) {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : "The action could not be completed. Try again.";
}
function date(value: string) {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(value));
}
function personName(person: { email: string; profile: { displayName: string | null } | null }) {
  return person.profile?.displayName || person.email;
}
function statusLabel(value: string) { return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (part) => part.toUpperCase()); }

export function GuestAccessPage() {
  const { organization } = useOutletContext<Context>();
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";
  const queryClient = useQueryClient();
  const [eventId, setEventId] = useState("");
  const [tab, setTab] = useState<Tab>("requests");
  const [cursor, setCursor] = useState<string | undefined>();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [actionTarget, setActionTarget] = useState<{ id: string; kind: "request" | "invitation" | "grant"; decision?: "APPROVED" | "REJECTED" } | null>(null);
  const [reason, setReason] = useState("");

  const events = useQuery({
    queryKey: ["managed-events", userId, organization.id],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to manage guest access.");
      return getManagedEvents(accessToken, organization.id);
    },
    enabled: Boolean(accessToken),
  });
  const eventOptions = (events.data ?? []).filter((event) => ["PUBLISHED", "SALES_PAUSED", "ONGOING"].includes(event.status));
  const selectedEvent = eventOptions.find((event) => event.id === eventId) ?? null;

  const requests = useQuery({
    queryKey: ["event-access", "requests", userId, organization.id, eventId, cursor],
    queryFn: () => getAccessRequests(accessToken!, organization.id, eventId, cursor),
    enabled: Boolean(accessToken && eventId && tab === "requests"),
  });
  const invitations = useQuery({
    queryKey: ["event-access", "invitations", userId, organization.id, eventId, cursor],
    queryFn: () => getAccessInvitations(accessToken!, organization.id, eventId, cursor),
    enabled: Boolean(accessToken && eventId && tab === "invitations"),
  });
  const grants = useQuery({
    queryKey: ["event-access", "grants", userId, organization.id, eventId, cursor],
    queryFn: () => getAccessGrants(accessToken!, organization.id, eventId, cursor),
    enabled: Boolean(accessToken && eventId && tab === "grants"),
  });

  const refreshAccess = async () => {
    await queryClient.invalidateQueries({ queryKey: ["event-access", userId, organization.id, eventId] });
    setActionTarget(null);
    setReason("");
  };
  const decisionMutation = useMutation({
    mutationFn: async (input: { id: string; decision: "APPROVED" | "REJECTED"; reason: string }) => {
      if (!accessToken) throw new Error("Sign in to review requests.");
      return decideAccessRequest(accessToken, organization.id, eventId, input.id, input.decision, input.reason);
    },
    onSuccess: refreshAccess,
  });
  const inviteMutation = useMutation({
    mutationFn: async (email: string) => {
      if (!accessToken) throw new Error("Sign in to issue invitations.");
      return issueAccessInvitation(accessToken, organization.id, eventId, email);
    },
    onSuccess: async () => {
      setInviteOpen(false); setRecipientEmail(""); setCursor(undefined);
      await queryClient.invalidateQueries({ queryKey: ["event-access", userId, organization.id, eventId] });
    },
  });
  const resendMutation = useMutation({
    mutationFn: async (invitationId: string) => {
      if (!accessToken) throw new Error("Sign in to resend invitations.");
      return resendAccessInvitation(accessToken, organization.id, eventId, invitationId);
    },
    onSuccess: refreshAccess,
  });
  const revokeMutation = useMutation({
    mutationFn: async (input: { id: string; kind: "invitation" | "grant"; reason: string }) => {
      if (!accessToken) throw new Error("Sign in to revoke access.");
      return input.kind === "invitation"
        ? revokeAccessInvitation(accessToken, organization.id, eventId, input.id, input.reason)
        : revokeAccessGrant(accessToken, organization.id, eventId, input.id, input.reason);
    },
    onSuccess: refreshAccess,
  });

  function changeTab(next: Tab) { setTab(next); setCursor(undefined); setActionTarget(null); setReason(""); }
  function submitInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (recipientEmail.trim()) inviteMutation.mutate(recipientEmail.trim());
  }
  function submitReason(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!actionTarget || reason.trim().length < 5) return;
    if (actionTarget.kind === "request" && actionTarget.decision) {
      decisionMutation.mutate({ id: actionTarget.id, decision: actionTarget.decision, reason: reason.trim() });
    } else if (actionTarget.kind !== "request") {
      revokeMutation.mutate({ id: actionTarget.id, kind: actionTarget.kind, reason: reason.trim() });
    }
  }

  const currentError = tab === "requests" ? requests.error : tab === "invitations" ? invitations.error : grants.error;
  const currentPending = tab === "requests" ? requests.isPending : tab === "invitations" ? invitations.isPending : grants.isPending;
  const pageInfo = tab === "requests" ? requests.data?.pageInfo : tab === "invitations" ? invitations.data?.pageInfo : grants.data?.pageInfo;
  const mutationError = decisionMutation.error ?? inviteMutation.error ?? resendMutation.error ?? revokeMutation.error;
  const isMutating = decisionMutation.isPending || inviteMutation.isPending || resendMutation.isPending || revokeMutation.isPending;

  return (
    <section className="guest-access-page">
      <header className="guest-access-heading">
        <div>
          <p className="eyebrow">GUESTS & ACCESS</p>
          <h2>Manage event access.</h2>
          <p>Review requests, issue invitations and inspect access grants. These controls do not issue tickets or confirm admission.</p>
        </div>
      </header>

      {events.isPending && <div className="workspace-state" role="status"><span className="loading-orbit" /><p>Loading your events…</p></div>}
      {events.isError && <div className="state-panel"><p className="eyebrow">EVENTS UNAVAILABLE</p><h3>We couldn't load your events.</h3><p>{message(events.error)}</p><button type="button" onClick={() => void events.refetch()}>Retry</button></div>}
      {events.isSuccess && eventOptions.length === 0 && (
        <div className="state-panel"><p className="eyebrow">NO MANAGEABLE EVENTS</p><h3>Publish an event before managing access.</h3><p>Draft events are intentionally excluded because the backend only exposes access management for live events.</p></div>
      )}

      {eventOptions.length > 0 && (
        <>
          <div className="guest-access-event-picker">
            <label htmlFor="guest-access-event">Select event</label>
            <select id="guest-access-event" value={eventId} onChange={(event) => { setEventId(event.target.value); setCursor(undefined); setActionTarget(null); }}>
              <option value="">Choose an event…</option>
              {eventOptions.map((event) => <option key={event.id} value={event.id}>{event.title} · {statusLabel(event.status)}</option>)}
            </select>
            <span>{eventOptions.length} live or scheduled event{eventOptions.length === 1 ? "" : "s"}</span>
          </div>

          {selectedEvent && (
            <>
              <div className="guest-access-event-summary">
                <div><span>Event</span><strong>{selectedEvent.title}</strong></div>
                <div><span>Access policy</span><strong>{statusLabel(selectedEvent.accessPolicy)}</strong></div>
                <div><span>Visibility</span><strong>{statusLabel(selectedEvent.visibility)}</strong></div>
              </div>
              <nav className="guest-access-tabs" aria-label="Guest access sections">
                <button type="button" aria-pressed={tab === "requests"} onClick={() => changeTab("requests")}>Requests</button>
                <button type="button" aria-pressed={tab === "invitations"} onClick={() => changeTab("invitations")}>Invitations</button>
                <button type="button" aria-pressed={tab === "grants"} onClick={() => changeTab("grants")}>Access grants</button>
              </nav>

              {tab === "invitations" && <div className="guest-access-toolbar"><p>Invitations can only be sent to an existing, active account with a verified email address.</p><button type="button" onClick={() => setInviteOpen((value) => !value)}>{inviteOpen ? "Close form" : "＋ Invite guest"}</button></div>}
              {inviteOpen && tab === "invitations" && (
                <form className="guest-access-form" onSubmit={submitInvite}>
                  <label>Verified account email<input type="email" required maxLength={320} value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} placeholder="guest@example.com" /></label>
                  <p>New accounts cannot be created by this action. The invitation expires within seven days or when the event access window ends.</p>
                  <div className="guest-access-actions"><button type="submit" disabled={inviteMutation.isPending || !recipientEmail.trim()}>{inviteMutation.isPending ? "Sending…" : "Send invitation"}</button><button className="button-secondary" type="button" onClick={() => setInviteOpen(false)}>Cancel</button></div>
                </form>
              )}

              {mutationError && <p className="auth-error" role="alert">{message(mutationError)}</p>}
              {currentPending && <div className="workspace-state" role="status"><span className="loading-orbit" /><p>Loading {tab}…</p></div>}
              {currentError && <div className="state-panel"><p className="eyebrow">COULDN'T LOAD {tab.toUpperCase()}</p><h3>Access records are unavailable.</h3><p>{message(currentError)}</p><button type="button" onClick={() => { if (tab === "requests") void requests.refetch(); else if (tab === "invitations") void invitations.refetch(); else void grants.refetch(); }}>Retry</button></div>}

              {tab === "requests" && requests.data && (
                <div className="guest-access-record-list">
                  {requests.data.requests.length === 0 ? <div className="guest-access-empty"><h3>No pending requests.</h3><p>New requests requiring organizer review will appear here.</p></div> : requests.data.requests.map((item: AccessRequest) => (
                    <article className="guest-access-record" key={item.id}>
                      <div className="guest-access-record-main"><div><span className="guest-access-record-label">REQUESTER</span><h3>{personName(item.requester)}</h3><p>{item.requester.email}</p></div><span className="guest-access-status is-pending">Pending review</span></div>
                      {item.message && <p className="guest-access-message">{item.message}</p>}
                      <div className="guest-access-record-meta"><span>Submitted {date(item.createdAt)}</span></div>
                      {actionTarget?.id === item.id && <form className="guest-access-inline-form" onSubmit={submitReason}><label>{actionTarget.decision === "APPROVED" ? "Approval note" : "Rejection reason"}<textarea required minLength={5} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label><div className="guest-access-actions"><button type="submit" disabled={isMutating || reason.trim().length < 5}>Confirm {actionTarget.decision === "APPROVED" ? "approval" : "rejection"}</button><button className="button-secondary" type="button" onClick={() => setActionTarget(null)}>Cancel</button></div></form>}
                      {!actionTarget && <div className="guest-access-actions"><button type="button" onClick={() => { setActionTarget({ id: item.id, kind: "request", decision: "APPROVED" }); setReason(""); }}>Approve</button><button className="button-secondary" type="button" onClick={() => { setActionTarget({ id: item.id, kind: "request", decision: "REJECTED" }); setReason(""); }}>Reject</button></div>}
                    </article>
                  ))}
                </div>
              )}

              {tab === "invitations" && invitations.data && (
                <div className="guest-access-record-list">
                  {invitations.data.invitations.length === 0 ? <div className="guest-access-empty"><h3>No invitations yet.</h3><p>Invitations issued for this event will appear here.</p></div> : invitations.data.invitations.map((item: AccessInvitation) => (
                    <article className="guest-access-record" key={item.id}>
                      <div className="guest-access-record-main"><div><span className="guest-access-record-label">INVITATION RECIPIENT</span><h3>{personName(item.recipient)}</h3><p>{item.recipient.email}</p></div><span className={"guest-access-status " + (item.status === "PENDING" ? "is-pending" : "")}>{statusLabel(item.status)}</span></div>
                      <div className="guest-access-record-meta"><span>Delivery: {statusLabel(item.deliveryStatus)}</span><span>Expires {date(item.expiresAt)}</span>{item.deliverySentAt && <span>Provider accepted {date(item.deliverySentAt)}</span>}</div>
                      {item.deliveryErrorCode && <p className="guest-access-warning">Delivery issue: {statusLabel(item.deliveryErrorCode)}</p>}
                      {actionTarget?.id === item.id && <form className="guest-access-inline-form" onSubmit={submitReason}><label>Reason for revoking this invitation<textarea required minLength={5} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label><div className="guest-access-actions"><button type="submit" disabled={isMutating || reason.trim().length < 5}>Confirm revocation</button><button className="button-secondary" type="button" onClick={() => setActionTarget(null)}>Cancel</button></div></form>}
                      {item.status === "PENDING" && !actionTarget && <div className="guest-access-actions">{item.deliveryStatus === "FAILED" && <button className="button-secondary" type="button" disabled={isMutating} onClick={() => resendMutation.mutate(item.id)}>Resend email</button>}<button className="button-secondary" type="button" onClick={() => { setActionTarget({ id: item.id, kind: "invitation" }); setReason(""); }}>Revoke invitation</button></div>}
                    </article>
                  ))}
                </div>
              )}

              {tab === "grants" && grants.data && (
                <div className="guest-access-record-list">
                  {grants.data.grants.length === 0 ? <div className="guest-access-empty"><h3>No access grants recorded.</h3><p>Accepted invitations and approved requests create access grants.</p></div> : grants.data.grants.map((item: AccessGrant) => (
                    <article className="guest-access-record" key={item.id}>
                      <div className="guest-access-record-main"><div><span className="guest-access-record-label">ACCOUNT</span><h3>{personName(item.user)}</h3><p>{item.user.email}</p></div><span className={"guest-access-status " + (item.status === "ACTIVE" ? "is-active" : "")}>{statusLabel(item.status)}</span></div>
                      <div className="guest-access-permissions"><span>Details: {item.canViewDetails ? "Allowed" : "Not allowed"}</span><span>Checkout: {item.canCheckout ? "Eligible" : "Not eligible"}</span><span>Source: {statusLabel(item.source)}</span><span>Expires {date(item.expiresAt)}</span></div>
                      {item.revokeReason && <p className="guest-access-message">Revocation reason: {item.revokeReason}</p>}
                      {actionTarget?.id === item.id && <form className="guest-access-inline-form" onSubmit={submitReason}><label>Reason for revoking this grant<textarea required minLength={5} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label><div className="guest-access-actions"><button type="submit" disabled={isMutating || reason.trim().length < 5}>Confirm revocation</button><button className="button-secondary" type="button" onClick={() => setActionTarget(null)}>Cancel</button></div></form>}
                      {item.status === "ACTIVE" && item.source !== "PLATFORM" && !actionTarget && <div className="guest-access-actions"><button className="button-secondary" type="button" onClick={() => { setActionTarget({ id: item.id, kind: "grant" }); setReason(""); }}>Revoke access grant</button></div>}{item.status === "ACTIVE" && item.source === "PLATFORM" && <p className="guest-access-warning">Platform-issued grants can only be changed by platform staff.</p>}
                    </article>
                  ))}
                </div>
              )}

              {pageInfo && (pageInfo.hasMore || cursor) && <div className="guest-access-pagination"><span>{pageInfo.hasMore ? "More records available" : "End of records"}</span><button type="button" disabled={!pageInfo.hasMore || currentPending} onClick={() => setCursor(pageInfo.nextCursor ?? undefined)}>Load next page</button></div>}
              <p className="guest-access-disclaimer">An access grant controls event-detail visibility and, where permitted, checkout eligibility. It is not a ticket, payment record or admission credential. Email provider acceptance does not prove inbox delivery.</p>
            </>
          )}
        </>
      )}
    </section>
  );
}
