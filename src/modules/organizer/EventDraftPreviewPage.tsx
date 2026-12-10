import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { PublicEventPresentation } from "../events/PublicEventPresentation";
import type { PublicEventDetails } from "../events/events.api";
import { getEventPublishReadiness, getManagedEvent } from "./organizer.api";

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
  const readinessQuery = useQuery({
    queryKey: ["event-publish-readiness", userId, eventId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to check publishing readiness.");
      return getEventPublishReadiness(accessToken, eventId);
    },
    enabled: Boolean(
      accessToken &&
        eventId &&
        eventQuery.data?.organizationId === organizationId &&
        eventQuery.data.status === "DRAFT"
    )
  });

  if (eventQuery.isPending) return <p className="state-message" role="status">Loading saved draft preview…</p>;
  if (eventQuery.isError) return <section className="state-panel"><h1>Draft preview unavailable</h1><p>{errorMessage(eventQuery.error)}</p><Link to={`/organizer/${organizationId}`}>Back to events</Link></section>;
  const event = eventQuery.data;
  if (event.organizationId !== organizationId) return <section className="state-panel"><h1>Event not found in this organization</h1><p>This event does not belong to the active organization.</p><Link to={`/organizer/${organizationId}`}>Back to events</Link></section>;
  if (event.status !== "DRAFT") return <section className="state-panel"><h1>This is no longer a draft</h1><p>Preview is limited to saved drafts. This event is currently {event.status.toLowerCase().replaceAll("_", " ")}.</p><Link to={`/organizer/${organizationId}`}>Back to events</Link></section>;

  const readiness = readinessQuery.data;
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
          <span className={readinessQuery.isPending || readinessQuery.isError ? "event-readiness-overall is-pending" : readiness?.canPublish ? "event-readiness-overall is-ready" : "event-readiness-overall is-blocked"}>
            {readinessQuery.isPending ? "Checking" : readinessQuery.isError ? "Check unavailable" : readiness?.canPublish ? "Checks passed" : "Action required"}
          </span>
        </div>
        <p className="event-readiness-disclaimer">These checks come from the backend publishing rules. The publish endpoint remains the final authority; this summary does not publish the event.</p>
        {readinessQuery.isPending && <p className="state-message" role="status">Checking publishing requirements…</p>}
        {readinessQuery.isError && <div className="auth-error" role="alert"><p>Publishing readiness could not be verified. Do not assume this event is ready. {errorMessage(readinessQuery.error)}</p><button type="button" className="button-secondary" onClick={() => void readinessQuery.refetch()}>Retry readiness check</button></div>}
        {readiness && <>
          <ul className="event-readiness-list">
            {readiness.checks.map((check) => {
              const actions: Record<string, { href: string; label: string }> = {
                EMAIL_VERIFICATION_REQUIRED: { href: "/verify-email", label: "Verify email" },
                ORGANIZER_APPROVAL_REQUIRED: { href: "/organizer/applications", label: "View organizer application" },
                EVENT_SCHEDULE_INVALID: { href: `/organizer/${organizationId}/events/${eventId}/edit#event-section-schedule`, label: "Edit schedule" },
                EVENT_VENUE_REQUIRED: { href: `/organizer/${organizationId}/events/${eventId}/edit#event-section-venue`, label: "Add venue" }
              };
              const action = actions[check.code];
              return <ReadinessItem key={check.code} label={check.code.replaceAll("_", " ").toLowerCase()} ready={check.ready} detail={check.message} actionHref={action?.href} actionLabel={action?.label} />;
            })}
          </ul>
          <p className="event-readiness-disclaimer">Last checked: {new Date(readiness.generatedAt).toLocaleString()}</p>
        </>}
      </section>

      <PublicEventPresentation event={previewEvent} preview />
    </section>
  );
}
