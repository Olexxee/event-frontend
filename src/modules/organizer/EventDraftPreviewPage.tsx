import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { PublicEventPresentation } from "../events/PublicEventPresentation";
import type { PublicEventDetails } from "../events/events.api";
import { getOrganizationOrganizerApplications, getManagedEvent } from "./organizer.api";
import { evaluateEventPublishReadiness } from "./event-publish-readiness.mjs";

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : "The request could not be completed. Try again.";
}

function toPublicPreview(event: Awaited<ReturnType<typeof getManagedEvent>>): PublicEventDetails {
  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    summary: event.summary,
    description: event.description,
    format: event.format,
    visibility: event.visibility,
    accessPolicy: event.accessPolicy,
    experienceLevel: event.experienceLevel,
    timezone: event.timezone,
    publishedAt: event.publishedAt ?? event.updatedAt,
    category: { slug: event.category.slug, name: event.category.name },
    schedules: event.schedules.map((schedule) => ({
      startsAt: schedule.startsAt,
      endsAt: schedule.endsAt,
      label: schedule.label,
    })),
    venue: event.venue ? {
      displayName: event.venue.displayName,
      city: event.venue.city,
      state: event.venue.state,
      country: event.venue.country,
    } : null,
    organization: { name: event.organization.name, slug: event.organization.slug },
    mediaAttachments: event.mediaAttachments.filter((attachment) => Boolean(attachment.mediaAsset.secureUrl)),
  };
}

function ReadinessItem({
  label,
  ready,
  detail,
  pending = false,
  unavailable = false,
  actionHref,
  actionLabel,
}: {
  label: string;
  ready: boolean;
  detail: string;
  pending?: boolean;
  unavailable?: boolean;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <li className={pending || unavailable ? "event-readiness-item is-pending" : ready ? "event-readiness-item is-ready" : "event-readiness-item is-blocked"}>
      <span className="event-readiness-icon" aria-hidden="true">{pending ? "…" : unavailable ? "?" : ready ? "✓" : "!"}</span>
      <div>
        <strong>{label}</strong>
        <p>{detail}</p>
        {actionHref && actionLabel && !ready && <Link className="button-secondary event-readiness-action" to={actionHref}>{actionLabel}</Link>}
      </div>
      <span className="event-readiness-status">{pending ? "Checking" : unavailable ? "Cannot verify" : ready ? "Ready" : "Needs attention"}</span>
    </li>
  );
}

export function EventDraftPreviewPage() {
  const { organizationId = "", eventId = "" } = useParams();
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";

  const eventQuery = useQuery({
    queryKey: ["managed-event", userId, eventId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to preview this event.");
      return getManagedEvent(accessToken, eventId);
    },
    enabled: Boolean(accessToken && eventId),
  });
  const applicationsQuery = useQuery({
    queryKey: ["organization-organizer-applications", userId, organizationId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to check organizer approval.");
      return getOrganizationOrganizerApplications(accessToken, organizationId);
    },
    enabled: Boolean(accessToken && eventQuery.data?.organizationId === organizationId),
  });

  if (eventQuery.isPending) return <p className="state-message" role="status">Loading saved draft preview…</p>;
  if (eventQuery.isError) return <section className="state-panel"><h1>Draft preview unavailable</h1><p>{errorMessage(eventQuery.error)}</p><Link to={`/organizer/${organizationId}`}>Back to events</Link></section>;
  const event = eventQuery.data;
  if (event.organizationId !== organizationId) return <section className="state-panel"><h1>Event not found in this organization</h1><p>This event does not belong to the active organization.</p><Link to={`/organizer/${organizationId}`}>Back to events</Link></section>;
  if (event.status !== "DRAFT") return <section className="state-panel"><h1>This is no longer a draft</h1><p>Preview is limited to saved drafts. This event is currently {event.status.toLowerCase().replaceAll("_", " ")}.</p><Link to={`/organizer/${organizationId}`}>Back to events</Link></section>;

  // The API orders application history newest-first; only the latest decision is current.
  const application = applicationsQuery.data?.[0];
  const readiness = evaluateEventPublishReadiness({
    applicationStatus: application?.status,
    applicationPending: applicationsQuery.isPending,
    applicationError: applicationsQuery.isError,
    moderationStatus: event.moderationStatus,
    format: event.format,
    schedules: event.schedules,
    hasVenue: Boolean(event.venue),
  });
  const previewEvent = toPublicPreview(event);

  return (
    <section className="event-draft-preview-page">
      <header className="event-preview-workspace-header">
        <div><p className="eyebrow">DRAFT REVIEW</p><h2>Review before publishing.</h2><p>This is a public-facing preview of the saved draft. Private venue details are deliberately omitted.</p></div>
        <div className="event-preview-actions">
          <Link className="button-secondary" to={`/organizer/${organizationId}/events/${eventId}/edit`}>Back to editor</Link>
          <Link className="button-primary" to={`/organizer/${organizationId}`}>Event workspace</Link>
        </div>
      </header>

      <section className="event-readiness-panel" aria-labelledby="event-readiness-title">
        <div className="event-readiness-heading">
          <div><p className="eyebrow">PUBLISH CHECK</p><h3 id="event-readiness-title">Readiness summary</h3></div>
          <span className={applicationsQuery.isPending || applicationsQuery.isError || readiness.approvalUnavailable ? "event-readiness-overall is-pending" : readiness.allReady ? "event-readiness-overall is-ready" : "event-readiness-overall is-blocked"}>{applicationsQuery.isPending ? "Checking" : applicationsQuery.isError || readiness.approvalUnavailable ? "Check unavailable" : readiness.allReady ? "Checks passed" : "Action required"}</span>
        </div>
        <p className="event-readiness-disclaimer">These checks mirror the current backend publish rules. The publish endpoint remains the final authority; this summary does not publish the event.</p>
        {applicationsQuery.isPending && <p className="state-message">Checking organizer approval…</p>}
        {applicationsQuery.isError && <p className="auth-error" role="alert">Organizer approval could not be verified. Retry before treating this draft as ready. {errorMessage(applicationsQuery.error)}</p>}
        <ul className="event-readiness-list">
          <ReadinessItem
            label="Organizer approval"
            ready={readiness.approvalReady}
            pending={applicationsQuery.isPending}
            unavailable={readiness.approvalUnavailable}
            detail={applicationsQuery.isPending
              ? "Checking the current organizer application status."
              : applicationsQuery.isError
                ? "Approval could not be verified. Retry the check before publishing."
                : readiness.approvalUnavailable
                  ? "No organizer application record exists for this organization."
                  : readiness.approvalReady
                    ? "The latest organizer application is approved for this organization."
                    : `The latest organizer application status is ${application?.status ?? "unknown"}; approval is required.`}
            actionHref="/organizer/applications"
            actionLabel="View organizer application"
          />
          <ReadinessItem
            label="Moderation"
            ready={readiness.moderationReady}
            detail={readiness.moderationReady
              ? "Moderation status is CLEAR."
              : `Current moderation status: ${event.moderationStatus}. Publishing remains blocked until platform moderation clears it.`}
          />
          <ReadinessItem
            label="Schedule"
            ready={readiness.scheduleReady}
            detail={readiness.scheduleReady
              ? "At least one schedule exists and every end time follows its start time."
              : "Add at least one valid schedule; each end time must follow its start time."}
            actionHref={`/organizer/${organizationId}/events/${eventId}/edit#event-section-schedule`}
            actionLabel="Edit schedule"
          />
          <ReadinessItem
            label="Venue"
            ready={readiness.venueReady}
            detail={readiness.venueReady
              ? event.format === "ONLINE" ? "Online events do not require a venue." : "A venue record is present."
              : "In-person and hybrid events require a venue record."}
            actionHref={`/organizer/${organizationId}/events/${eventId}/edit#event-section-venue`}
            actionLabel="Add venue"
          />
        </ul>
        {applicationsQuery.isError && <button type="button" className="button-secondary" onClick={() => void applicationsQuery.refetch()}>Retry approval check</button>}
      </section>

      <PublicEventPresentation event={previewEvent} preview />
    </section>
  );
}
