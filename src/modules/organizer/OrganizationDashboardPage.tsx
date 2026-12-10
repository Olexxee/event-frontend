import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import {
  getManagedEventsPage,
  getOrganizationDashboard,
  type ManagedEvent,
  type Organization,
  type OrganizerApplicationStatus,
} from "./organizer.api";
import {
  getOrganizationManagedVybeOfferings,
  getOrganizationVybeProviderApplications,
  getOrganizationVybeProviderApprovals,
} from "../vybe/vybe-provider.api";
import "./organization-dashboard.css";

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "The organization dashboard could not be loaded. Check your connection and try again.";
}

function applicationLabel(status: OrganizerApplicationStatus | null) {
  if (!status) return "Not submitted";
  const labels: Record<OrganizerApplicationStatus, string> = {
    SUBMITTED: "Submitted",
    UNDER_REVIEW: "Under review",
    NEEDS_INFORMATION: "More information needed",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    WITHDRAWN: "Withdrawn",
    SUSPENDED: "Suspended",
    REVOKED: "Revoked",
  };
  return labels[status];
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Date not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function nextEventDate(event: ManagedEvent, now: number) {
  return event.schedules
    .map((schedule) => schedule.startsAt)
    .filter((value) => {
      const timestamp = new Date(value).getTime();
      return !Number.isNaN(timestamp) && timestamp >= now;
    })
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0] ?? null;
}

function ModuleStatus({ state }: { state: "loading" | "ready" | "error" }) {
  const label = state === "loading" ? "Loading" : state === "ready" ? "Connected" : "Unavailable";
  return <span className={`dashboard-module-status is-${state}`}>{label}</span>;
}

export function OrganizationDashboardPage() {
  const { organization } = useOutletContext<{ organization: Organization }>();
  const { organizationId = "" } = useParams();
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";

  const dashboard = useQuery({
    queryKey: ["organization-dashboard", userId, organizationId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view this dashboard.");
      return getOrganizationDashboard(accessToken, organizationId);
    },
    enabled: Boolean(accessToken && organizationId),
  });

  const events = useQuery({
    queryKey: ["organization-dashboard-events", userId, organizationId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view events.");
      return getManagedEventsPage(accessToken, organizationId);
    },
    enabled: Boolean(accessToken && organizationId),
  });

  const providerApplications = useQuery({
    queryKey: ["organization-dashboard-vybe-applications", userId, organizationId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view provider applications.");
      return getOrganizationVybeProviderApplications(accessToken, organizationId);
    },
    enabled: Boolean(accessToken && organizationId),
  });

  const providerApprovals = useQuery({
    queryKey: ["organization-dashboard-vybe-approvals", userId, organizationId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view provider approvals.");
      return getOrganizationVybeProviderApprovals(accessToken, organizationId);
    },
    enabled: Boolean(accessToken && organizationId),
  });

  const offerings = useQuery({
    queryKey: ["organization-dashboard-vybe-offerings", userId, organizationId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view Vybe offerings.");
      return getOrganizationManagedVybeOfferings(accessToken, organizationId, { limit: 10 });
    },
    enabled: Boolean(accessToken && organizationId),
  });

  const data = dashboard.data;
  const blockers = data?.organizer.blockingReasons ?? [];
  const eventItems = events.data?.events ?? [];
  const eventSummary = useMemo(() => {
    const now = Date.now();
    const drafts = eventItems
      .filter((event) => event.status === "DRAFT")
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 4);
    const upcoming = eventItems
      .filter((event) => event.status === "PUBLISHED")
      .map((event) => ({ event, startsAt: nextEventDate(event, now) }))
      .filter((item): item is { event: ManagedEvent; startsAt: string } =>
        Boolean(item.startsAt && new Date(item.startsAt).getTime() >= now),
      )
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
      .slice(0, 4);
    return { drafts, upcoming };
  }, [eventItems]);

  const pendingProviderApplications = (providerApplications.data ?? []).filter((application) =>
    ["SUBMITTED", "UNDER_REVIEW", "NEEDS_INFORMATION"].includes(application.status),
  );
  const activeProviderCategories = (providerApprovals.data ?? []).filter(
    (approval) => approval.effectiveStatus === "ACTIVE",
  );
  const draftOfferings = (offerings.data?.offerings ?? []).filter((offering) => offering.draftVersion);
  const vybeLoading = providerApplications.isPending || providerApprovals.isPending || offerings.isPending;
  const vybeError = providerApplications.isError || providerApprovals.isError || offerings.isError;

  return (
    <section className="organization-dashboard">
      <header className="organization-dashboard-hero">
        <div>
          <p className="eyebrow">ORGANIZATION OVERVIEW</p>
          <h2>Make the next event happen.</h2>
          <p>See what needs attention, check your event pipeline and move directly into the right workspace.</p>
        </div>
        <div className="organization-dashboard-hero-actions">
          <Link className="organization-dashboard-primary-action" to={`/organizer/${organizationId}/events/new`}>＋ Create event</Link>
          <Link className="organization-dashboard-secondary-action" to={`/organizer/${organizationId}/events`}>View events</Link>
        </div>
      </header>

      {dashboard.isPending && <div className="organization-dashboard-state" role="status"><span className="loading-orbit" /><p>Loading organization overview…</p></div>}

      {dashboard.isError && (
        <section className="organization-dashboard-error" role="alert">
          <p className="eyebrow">DASHBOARD UNAVAILABLE</p>
          <h3>We couldn’t load this organization’s overview.</h3>
          <p>{errorMessage(dashboard.error)}</p>
          <button type="button" onClick={() => void dashboard.refetch()}>Retry</button>
        </section>
      )}

      {data && (
        <>
          <section className="organization-dashboard-metrics" aria-label="Organization event totals">
            <article><span>Draft events</span><strong>{data.events.draft}</strong><small>Saved and not yet published</small></article>
            <article><span>Published events</span><strong>{data.events.published}</strong><small>Currently published</small></article>
            <article><span>Upcoming events</span><strong>{data.events.upcoming}</strong><small>Published with a future schedule</small></article>
          </section>

          <section className="organization-dashboard-attention" aria-labelledby="dashboard-attention-title">
            <div className="organization-dashboard-section-heading">
              <div><p className="eyebrow">ACTION QUEUE</p><h3 id="dashboard-attention-title">What needs attention</h3></div>
              <span>Based on available workspace records</span>
            </div>
            <div className="organization-dashboard-attention-grid">
              {!data.organizer.publishingEligible && (
                <article className="dashboard-attention-card is-warning">
                  <span className="dashboard-attention-kicker">ORGANIZER ACCESS</span>
                  <strong>Publishing access is blocked</strong>
                  <p>{blockers.length ? blockers[0].message : "Review your organizer eligibility."}</p>
                  <Link to={data.account.emailVerified ? "/organizer/applications" : "/verify-email"}>{data.account.emailVerified ? "Review application" : "Verify email"} ↗</Link>
                </article>
              )}
              {data.events.draft > 0 && (
                <article className="dashboard-attention-card">
                  <span className="dashboard-attention-kicker">EVENTS</span>
                  <strong>{data.events.draft} draft event{data.events.draft === 1 ? "" : "s"}</strong>
                  <p>Review event details and complete the publish readiness checks.</p>
                  <Link to={`/organizer/${organizationId}/events`}>Review drafts ↗</Link>
                </article>
              )}
              {providerApplications.isSuccess && pendingProviderApplications.length > 0 && (
                <article className="dashboard-attention-card">
                  <span className="dashboard-attention-kicker">VYBE PROVIDERS</span>
                  <strong>{pendingProviderApplications.length} application{pendingProviderApplications.length === 1 ? "" : "s"} awaiting follow-up</strong>
                  <p>Check review status or provide additional evidence if requested.</p>
                  <Link to={`/organizer/${organizationId}/vybe`}>Open provider workspace ↗</Link>
                </article>
              )}
              {offerings.isSuccess && draftOfferings.length > 0 && (
                <article className="dashboard-attention-card">
                  <span className="dashboard-attention-kicker">VYBE OFFERINGS</span>
                  <strong>{draftOfferings.length} draft offering{draftOfferings.length === 1 ? "" : "s"} in latest loaded set</strong>
                  <p>Review draft versions, readiness and category activation before publishing. Older offerings may not be included.</p>
                  <Link to={`/organizer/${organizationId}/vybe`}>Review offerings ↗</Link>
                </article>
              )}
              {data.organizer.publishingEligible && data.events.draft === 0 &&
                events.isSuccess && providerApplications.isSuccess && providerApprovals.isSuccess &&
                pendingProviderApplications.length === 0 && offerings.isSuccess && draftOfferings.length === 0 && (
                <article className="dashboard-attention-card is-clear">
                  <span className="dashboard-attention-kicker">CURRENT WORKLOAD</span>
                  <strong>No pending actions detected</strong>
                  <p>This reflects the records currently available to this overview, not every operational workflow.</p>
                  <Link to={`/organizer/${organizationId}/events/new`}>Create an event ↗</Link>
                </article>
              )}
              {(events.isError || vybeError) && (
                <article className="dashboard-attention-card is-muted">
                  <span className="dashboard-attention-kicker">PARTIAL OVERVIEW</span>
                  <strong>Some workspace data is unavailable</strong>
                  <p>Retry the affected section below. Missing data is not treated as zero.</p>
                  {events.isError && <button type="button" onClick={() => void events.refetch()}>Retry events</button>}
                  {vybeError && <button type="button" onClick={() => { void providerApplications.refetch(); void providerApprovals.refetch(); void offerings.refetch(); }}>Retry Vybe</button>}
                </article>
              )}
            </div>
          </section>

          <section className="organization-dashboard-workload">
            <article className="organization-dashboard-panel">
              <div className="organization-dashboard-panel-heading">
                <div><p className="eyebrow">EVENT PIPELINE</p><h3>Recent drafts</h3></div>
                <Link to={`/organizer/${organizationId}/events`}>All events ↗</Link>
              </div>
              {events.isPending && <p className="dashboard-inline-state">Loading event records…</p>}
              {events.isError && <p className="dashboard-inline-state" role="alert">Event records could not be loaded. <button type="button" onClick={() => void events.refetch()}>Retry</button></p>}
              {events.isSuccess && eventSummary.drafts.length === 0 && <p className="dashboard-inline-state">No drafts in the first loaded page.</p>}
              {eventSummary.drafts.map((event) => (
                <Link className="dashboard-event-row" key={event.id} to={`/organizer/${organizationId}/events/${event.id}/edit`}>
                  <span><strong>{event.title}</strong><small>Updated {formatDate(event.updatedAt)}</small></span>
                  <b>Draft · Edit ↗</b>
                </Link>
              ))}
            </article>
            <article className="organization-dashboard-panel">
              <div className="organization-dashboard-panel-heading">
                <div><p className="eyebrow">SCHEDULE</p><h3>Upcoming events</h3></div>
                <Link to={`/organizer/${organizationId}/events`}>All events ↗</Link>
              </div>
              {events.isPending && <p className="dashboard-inline-state">Loading schedule…</p>}
              {events.isSuccess && eventSummary.upcoming.length === 0 && <p className="dashboard-inline-state">No upcoming published events in the first loaded page.</p>}
              {eventSummary.upcoming.map(({ event, startsAt }) => (
                <Link className="dashboard-event-row" key={event.id} to={`/organizer/${organizationId}/events/${event.id}/preview`}>
                  <span><strong>{event.title}</strong><small>{event.venue?.city || event.venue?.displayName || "Location not listed"}</small></span>
                  <b>{formatDate(startsAt)}</b>
                </Link>
              ))}
            </article>
          </section>

          <section className="organization-dashboard-grid">
            <article className="organization-dashboard-panel organization-dashboard-eligibility">
              <div className="organization-dashboard-panel-heading">
                <div><p className="eyebrow">PUBLISHING ACCESS</p><h3>Organizer eligibility</h3></div>
                <span className={data.organizer.publishingEligible ? "dashboard-status is-ready" : "dashboard-status is-blocked"}>
                  {data.organizer.publishingEligible ? "Eligible" : "Action required"}
                </span>
              </div>
              <div className="dashboard-eligibility-facts">
                <div><span>Account email</span><strong>{data.account.emailVerified ? "Verified" : "Not verified"}</strong></div>
                <div><span>Application</span><strong>{applicationLabel(data.organizer.applicationStatus)}</strong></div>
                <div><span>Organization role</span><strong>{data.organization.role}</strong></div>
              </div>
              {!data.organizer.publishingEligible && (
                <div className="dashboard-blockers">
                  <h4>What needs attention</h4>
                  <ul>{blockers.map((item) => <li key={item.code}>{item.message}</li>)}</ul>
                  <div className="dashboard-blocker-actions">
                    {!data.account.emailVerified && <Link to="/verify-email">Verify email</Link>}
                    {data.organizer.applicationStatus !== "APPROVED" && <Link to="/organizer/applications">View application</Link>}
                  </div>
                </div>
              )}
              {data.organizer.publishingEligible && <p className="dashboard-eligibility-note">Your account and organizer application meet the organization-level publishing requirements. Each event is still checked for moderation, schedule and venue requirements when you publish.</p>}
            </article>

            <article className="organization-dashboard-panel organization-dashboard-modules">
              <p className="eyebrow">WORKSPACE MODULES</p>
              <h3>Operational workspaces</h3>
              <Link to={`/organizer/${organizationId}/events`}><span><strong>Events</strong><small>Draft and published event records</small></span><ModuleStatus state={events.isPending ? "loading" : events.isError ? "error" : "ready"} /></Link>
              <Link to={`/organizer/${organizationId}/vybe`}><span><strong>Vybe</strong><small>{providerApprovals.isSuccess ? `${activeProviderCategories.length} active provider categories` : "Provider applications and offerings"}</small></span><ModuleStatus state={vybeLoading ? "loading" : vybeError ? "error" : "ready"} /></Link>
              <Link to={`/organizer/${organizationId}/access`}><span><strong>Guests & access</strong><small>Requests, invitations and access grants</small></span><span className="dashboard-module-status is-neutral">Open module</span></Link>
              <Link to={`/organizer/${organizationId}/ticketing`}><span><strong>Ticketing</strong><small>Ticket catalogues, capacity and holds</small></span><span className="dashboard-module-status is-neutral">Open module</span></Link>
              <Link to={`/organizer/${organizationId}/settings`}><span><strong>Organization settings</strong><small>Branding and organization details</small></span><span className="dashboard-module-status is-neutral">Open module</span></Link>
              <p className="dashboard-module-footnote">Module availability indicates whether its overview data loaded; it does not certify that every workflow is complete.</p>
            </article>
          </section>

          <footer className="organization-dashboard-footer">
            <span>{organization.name} · {data.organization.role}</span>
            <span>Updated {formatDate(data.generatedAt)}</span>
          </footer>
        </>
      )}
    </section>
  );
}
