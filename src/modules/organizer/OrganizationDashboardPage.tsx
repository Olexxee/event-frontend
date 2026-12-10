import { useQuery } from "@tanstack/react-query";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { getOrganizationDashboard, type Organization, type OrganizerApplicationStatus } from "./organizer.api";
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

  const data = dashboard.data;
  const blockers = data?.organizer.blockingReasons ?? [];

  return (
    <section className="organization-dashboard">
      <header className="organization-dashboard-hero">
        <div>
          <p className="eyebrow">ORGANIZATION OVERVIEW</p>
          <h2>Make the next event happen.</h2>
          <p>Track your organization’s publishing access and event workload from one place.</p>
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

            <article className="organization-dashboard-panel organization-dashboard-shortcuts">
              <p className="eyebrow">WORKSPACE</p>
              <h3>Keep operations moving</h3>
              <Link to={`/organizer/${organizationId}/events`}><span><strong>Manage events</strong><small>Open drafts and published events</small></span><b aria-hidden="true">↗</b></Link>
              <Link to={`/organizer/${organizationId}/access`}><span><strong>Guests & access</strong><small>Review event requests and invitations</small></span><b aria-hidden="true">↗</b></Link>
              <Link to={`/organizer/${organizationId}/ticketing`}><span><strong>Ticketing</strong><small>Manage event ticket catalogues</small></span><b aria-hidden="true">↗</b></Link>
              <Link to={`/organizer/${organizationId}/settings`}><span><strong>Organization settings</strong><small>Manage branding and organization details</small></span><b aria-hidden="true">↗</b></Link>
            </article>
          </section>

          <footer className="organization-dashboard-footer">
            <span>{organization.name} · {data.organization.role}</span>
            <span>Updated {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(data.generatedAt))}</span>
          </footer>
        </>
      )}
    </section>
  );
}
