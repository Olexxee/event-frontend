import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { CollectionToolbar } from "../../shared/collections/CollectionToolbar";
import { useCollectionViewPreference } from "../../shared/collections/useCollectionViewPreference";
import { filterManagedEvents, type ManagedEventFilterStatus } from "./managed-event-filters.mjs";
import { getManagedEventCoverUrl } from "./managed-event-presentation.mjs";
import { managedEventsPickerKey } from "./organizer.api";
import { getManagedEventsPage, publishManagedEvent, type ManagedEvent, type Organization } from "./organizer.api";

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

function PublishAction({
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
  if (event.status !== "DRAFT") return null;
  return (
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
  );
}

function ManagedEventCard({
  event,
  onPublish,
  publishing,
  confirming,
  setConfirming,
  variant = "grid",
}: {
  event: ManagedEvent;
  onPublish: (eventId: string) => void;
  publishing: boolean;
  confirming: boolean;
  setConfirming: (eventId: string | null) => void;
  variant?: "grid" | "list";
}) {
  const place = [event.venue?.displayName, event.venue?.city, event.venue?.state].filter(Boolean).join(" · ");
  const coverUrl = getManagedEventCoverUrl(event.mediaAttachments);
  return (
    <article className={`managed-event-card managed-event-card--${variant}`}>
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
          <span>{eventDate(event)}</span>
          {place && <span>{place}</span>}
          <span>{event.visibility.replaceAll("_", " ")}</span>
        </div>
        <PublishAction event={event} onPublish={onPublish} publishing={publishing} confirming={confirming} setConfirming={setConfirming} />
      </div>
    </article>
  );
}

function ManagedEventsTable({
  events,
  onPublish,
  publishing,
  confirmingEventId,
  setConfirmingEventId,
}: {
  events: ManagedEvent[];
  onPublish: (eventId: string) => void;
  publishing: boolean;
  confirmingEventId: string | null;
  setConfirmingEventId: (eventId: string | null) => void;
}) {
  return (
    <div className="managed-events-table-wrap" role="region" aria-label="Managed events table" tabIndex={0}>
      <table className="managed-events-table">
        <caption className="sr-only">Managed events currently loaded for this organization</caption>
        <thead>
          <tr><th scope="col">Event</th><th scope="col">Status</th><th scope="col">Date</th><th scope="col">Location</th><th scope="col">Actions</th></tr>
        </thead>
        <tbody>
          {events.map((event) => {
            const place = [event.venue?.displayName, event.venue?.city, event.venue?.state].filter(Boolean).join(" · ") || (event.format === "ONLINE" ? "Online" : "Location not set");
            return (
              <tr key={event.id}>
                <th scope="row">
                  <span className="managed-events-table-title">{event.title}</span>
                  <span className="managed-events-table-category">{event.category.name} · {event.format.replaceAll("_", " ")}</span>
                </th>
                <td><span className={`managed-event-status event-status-${event.status.toLowerCase().replaceAll("_", "-")}`}>{eventStatus(event.status)}</span></td>
                <td>{eventDate(event)}</td>
                <td>{place}</td>
                <td>
                  <div className="managed-events-table-actions">
                    <Link to={`/organizer/${event.organizationId}/events/${event.id}/${event.status === "DRAFT" ? "edit" : "preview"}`}>{event.status === "DRAFT" ? "Edit draft" : "View event"}</Link>
                    {event.status === "DRAFT" && confirmingEventId !== event.id && <button type="button" onClick={() => setConfirmingEventId(event.id)}>Publish</button>}
                    {event.status === "DRAFT" && confirmingEventId === event.id && (
                      <div className="managed-events-table-confirm" role="group" aria-label={`Confirm publishing ${event.title}`}>
                        <button type="button" onClick={() => onPublish(event.id)} disabled={publishing}>{publishing ? "Publishing…" : "Confirm"}</button>
                        <button type="button" onClick={() => setConfirmingEventId(null)} disabled={publishing}>Cancel</button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ManagedEventFilterStatus>("ALL");
  const { view, setView } = useCollectionViewPreference({
    scope: `organizer:${organizationId}:managed-events`,
    defaultView: "grid",
  });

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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["managed-events", userId, organizationId] }),
        queryClient.invalidateQueries({ queryKey: managedEventsPickerKey(userId, organizationId) }),
      ]);
    },
  });

  const managedEvents = events.data?.pages.flatMap((page) => page.events) ?? [];
  const visibleEvents = useMemo(
    () => filterManagedEvents(managedEvents, search, statusFilter),
    [managedEvents, search, statusFilter],
  );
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
        <>
          <div className="managed-events-collection-heading">
            <div>
              <p className="eyebrow">YOUR COLLECTION</p>
              <h3>{visibleEvents.length} <span>of {managedEvents.length} loaded events</span></h3>
            </div>
          </div>
          <CollectionToolbar view={view} onViewChange={setView} viewLabel="Managed events display">
            <label className="managed-events-search">
              <span>Search loaded events</span>
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, category or venue" />
            </label>
            <label className="managed-events-status-filter">
              <span>Status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as ManagedEventFilterStatus)}>
                <option value="ALL">All statuses</option>
                <option value="DRAFT">Drafts</option>
                <option value="PUBLISHED">Published</option>
                <option value="OTHER">Other statuses</option>
              </select>
            </label>
          </CollectionToolbar>
          <p className="managed-events-filter-note">Search and status filters apply to the events loaded so far. Load more to include older events.</p>
          {visibleEvents.length === 0 ? (
            <div className="managed-event-filter-empty" role="status">
              <h3>No events match these filters.</h3>
              <p>Try a different search or clear the status filter.</p>
              <button type="button" onClick={() => { setSearch(""); setStatusFilter("ALL"); }}>Clear filters</button>
            </div>
          ) : view === "table" ? (
            <ManagedEventsTable events={visibleEvents} onPublish={(id) => publishMutation.mutate(id)} publishing={publishMutation.isPending} confirmingEventId={confirmingEventId} setConfirmingEventId={setConfirmingEventId} />
          ) : (
            <div className={`managed-event-list managed-event-list--${view}`}>
              {visibleEvents.map((event) => (
                <ManagedEventCard
                  key={event.id}
                  event={event}
                  onPublish={(id) => publishMutation.mutate(id)}
                  publishing={publishMutation.isPending}
                  confirming={confirmingEventId === event.id}
                  setConfirming={setConfirmingEventId}
                  variant={view}
                />
              ))}
            </div>
          )}
        </>
      )}
      {events.hasNextPage && (
        <div className="managed-events-pagination">
          <button type="button" className="button-secondary" onClick={() => void events.fetchNextPage()} disabled={events.isFetchingNextPage}>
            {events.isFetchingNextPage ? "Loading older events…" : "Load more events"}
          </button>
        </div>
      )}
      <p className="managed-events-note">Publishing is validated by the backend. Organizer approval, moderation, schedule and venue checks still apply. A successful publish action is confirmed by the server, not assumed by this screen.</p>
    </section>
  );
}
