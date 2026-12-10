import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { getManagedEventsPage, publishManagedEvent, type ManagedEvent, type Organization } from "./organizer.api";
import { getManagedEventCoverUrl } from "./managed-event-presentation.mjs";

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "The request could not be completed. Try again.";
}

function RequestDiagnostics({ error }: { error: unknown }) {
  if (!(error instanceof ApiError)) return null;
  return (
    <dl className="managed-event-diagnostics">
      <div><dt>HTTP status</dt><dd>{error.status === 0 ? "Network error" : error.status}</dd></div>
      {error.code && <div><dt>Error code</dt><dd>{error.code}</dd></div>}
      {error.requestId && <div><dt>Request ID</dt><dd>{error.requestId}</dd></div>}
    </dl>
  );
}

function eventDate(event: ManagedEvent) {
  const first = [...event.schedules].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];
  if (!first) return "Schedule not set";
  return new Intl.DateTimeFormat("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: event.timezone,
    timeZoneName: "short",
  }).format(new Date(first.startsAt));
}

function eventStatus(status: ManagedEvent["status"]) {
  return status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (value) => value.toUpperCase());
}

function ManagedEventCard({
  event,
  onPublish,
  publishing,
  confirming,
  setConfirming,
}: {
  event: ManagedEvent;
  onPublish: (eventId: string) => void;
  publishing: boolean;
  confirming: boolean;
  setConfirming: (eventId: string | null) => void;
}) {
  const place = [event.venue?.displayName, event.venue?.city, event.venue?.state].filter(Boolean).join(" · ");
  const coverUrl = getManagedEventCoverUrl(event.mediaAttachments);
  return (
    <article className="managed-event-card">
      <div className={`managed-event-art${coverUrl ? " has-cover" : ""}`} aria-hidden="true">
        {coverUrl && <img src={coverUrl} alt="" loading="lazy" />}
        <span>{event.category.name}</span>
        <strong>{eventStatus(event.status)}</strong>
      </div>
      <div className="managed-event-content">
        <div className="managed-event-topline">
          <span className={`managed-event-status event-status-${event.status.toLowerCase().replaceAll("_", "-")}`}>{eventStatus(event.status)}</span>
          <span>{event.format.replaceAll("_", " ")}</span>
        </div>
        <h2>{event.title}</h2>
        <p className="managed-event-summary">{event.summary}</p>
        <div className="managed-event-meta">
          <span>{event.category.name}</span>
          <span>{eventDate(event)}</span>
          {place && <span>{place}</span>}
        </div>
        {event.status === "DRAFT" && (
          <div className="managed-event-actions">
            <Link className="managed-event-edit-link" to={`/organizer/${event.organizationId}/events/${event.id}/edit`}>Edit draft <span aria-hidden="true">↗</span></Link>
            {!confirming ? (
              <button className="button-secondary" type="button" onClick={() => setConfirming(event.id)}>Publish</button>
            ) : (
              <div className="publish-confirmation" role="group" aria-label={`Confirm publishing ${event.title}`}>
                <p>Publishing makes this event live according to its visibility settings if organizer approval, moderation, schedule and venue checks pass.</p>
                <div>
                  <button type="button" onClick={() => onPublish(event.id)} disabled={publishing}>{publishing ? "Publishing…" : "Confirm publish"}</button>
                  <button className="button-secondary" type="button" onClick={() => setConfirming(null)} disabled={publishing}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function ManagedEventsPage() {
  const { organization } = useOutletContext<{ organization: Organization }>();
  const { organizationId = "" } = useParams();
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";
  const queryClient = useQueryClient();
  const [confirmingEventId, setConfirmingEventId] = useState<string | null>(null);

  const events = useInfiniteQuery({
    queryKey: ["managed-events", userId, organizationId],
    queryFn: ({ pageParam }) => {
      if (!accessToken) throw new Error("Sign in to view managed events.");
      return getManagedEventsPage(accessToken, organizationId, pageParam ?? undefined);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(accessToken && organizationId),
  });

  const publishMutation = useMutation({
    mutationFn: (eventId: string) => {
      if (!accessToken) throw new Error("Sign in to publish events.");
      return publishManagedEvent(accessToken, eventId);
    },
    onSuccess: async () => {
      setConfirmingEventId(null);
      await queryClient.invalidateQueries({ queryKey: ["managed-events", userId, organizationId] });
    },
  });

  const managedEvents = events.data?.pages.flatMap((page) => page.events) ?? [];
  const draftCount = managedEvents.filter((event) => event.status === "DRAFT").length;
  const publishedCount = managedEvents.filter((event) => event.status === "PUBLISHED").length;

  return (
    <section className="managed-events-page">
      <header className="managed-events-heading">
        <div>
          <p className="eyebrow">EVENT OPERATIONS</p>
          <h2>Your events.</h2>
          <p>Keep drafts moving and stay on top of what you've published for {organization.name}.</p>
        </div>
        <Link className="create-event-link" to={`/organizer/${organization.id}/events/new`}><span aria-hidden="true">＋</span> Create event</Link>
      </header>

      <div className="managed-event-stats" aria-label="Loaded event counts">
        <div><span>Loaded events</span><strong>{managedEvents.length}</strong></div>
        <div><span>Drafts</span><strong>{draftCount}</strong></div>
        <div><span>Published</span><strong>{publishedCount}</strong></div>
      </div>
      <p className="managed-events-count-note">Counts reflect the events loaded so far. Load older events to continue through the full organization history.</p>

      {events.isPending && <div className="workspace-state" role="status"><span className="loading-orbit" /><p>Loading your events…</p></div>}
      {events.isError && managedEvents.length === 0 && (
        <div className="state-panel managed-event-state">
          <p className="eyebrow">COULDN'T LOAD EVENTS</p>
          <h2>Let's try that again.</h2>
          <p>{errorMessage(events.error)}</p>
          <RequestDiagnostics error={events.error} />
          <button type="button" onClick={() => void events.refetch()}>Retry</button>
        </div>
      )}
      {events.isError && managedEvents.length > 0 && (
        <div className="state-panel managed-event-state" role="alert">
          <p>More events could not be loaded: {errorMessage(events.error)}</p>
          <RequestDiagnostics error={events.error} />
          <button type="button" onClick={() => void events.fetchNextPage()}>Retry loading more</button>
        </div>
      )}
      {publishMutation.isError && <p className="auth-error" role="alert">{errorMessage(publishMutation.error)}</p>}
      {events.isSuccess && managedEvents.length === 0 && (
        <div className="managed-event-empty">
          <span className="empty-event-mark" aria-hidden="true">✳</span>
          <p className="eyebrow">THE FIRST ONE STARTS HERE</p>
          <h2>Your event lineup is empty.</h2>
          <p>Create a draft, add the details and get it ready for review.</p>
          <Link className="create-event-link" to={`/organizer/${organization.id}/events/new`}>Create your first event <span aria-hidden="true">↗</span></Link>
        </div>
      )}
      {managedEvents.length > 0 && (
        <div className="managed-event-list">
          {managedEvents.map((event) => (
            <ManagedEventCard
              key={event.id}
              event={event}
              onPublish={(id) => publishMutation.mutate(id)}
              publishing={publishMutation.isPending}
              confirming={confirmingEventId === event.id}
              setConfirming={setConfirmingEventId}
            />
          ))}
        </div>
      )}
      {events.hasNextPage && (
        <div className="managed-events-pagination">
          <button
            type="button"
            className="button-secondary"
            onClick={() => void events.fetchNextPage()}
            disabled={events.isFetchingNextPage}
          >
            {events.isFetchingNextPage ? "Loading older events…" : "Load more events"}
          </button>
        </div>
      )}
      <p className="managed-events-note">Publishing is validated by the backend. Organizer approval, moderation, schedule and venue checks still apply. A successful publish action is confirmed by the server, not assumed by this screen.</p>
    </section>
  );
}
