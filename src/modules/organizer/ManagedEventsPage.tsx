import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { getManagedEvents, publishManagedEvent, type ManagedEvent, type Organization } from "./organizer.api";

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "The request could not be completed. Try again.";
}

function eventDate(event: ManagedEvent) {
  const first = event.schedules[0];
  if (!first) return "Schedule not set";
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: event.timezone }).format(new Date(first.startsAt));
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
  return (
    <article className="managed-event-card">
      <div className="managed-event-topline">
        <span className={`managed-event-status event-status-${event.status.toLowerCase().replaceAll("_", "-")}`}>{eventStatus(event.status)}</span>
        <span>{event.format.replaceAll("_", " ")}</span>
      </div>
      <h2>{event.title}</h2>
      <p>{event.summary}</p>
      <div className="managed-event-meta"><span>{event.category.name}</span><span>{eventDate(event)}</span>{place && <span>{place}</span>}</div>
      {event.status === "DRAFT" && (
        <div className="managed-event-actions">
          <Link className="managed-event-edit-link" to={`/organizer/${event.organizationId}/events/${event.id}/edit`}>Edit draft</Link>
          {!confirming ? <button className="button-secondary" type="button" onClick={() => setConfirming(event.id)}>Publish</button> : (
            <div className="publish-confirmation">
              <p>Publishing makes this event live according to its visibility settings if organizer approval, moderation, schedule and venue checks pass.</p>
              <button type="button" onClick={() => onPublish(event.id)} disabled={publishing}>{publishing ? "Publishing…" : "Confirm publish"}</button>
              <button className="button-secondary" type="button" onClick={() => setConfirming(null)} disabled={publishing}>Cancel</button>
            </div>
          )}
        </div>
      )}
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

  const events = useQuery({
    queryKey: ["managed-events", userId, organizationId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view managed events.");
      return getManagedEvents(accessToken, organizationId);
    },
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

  return (
    <section className="managed-events-page">
      <header className="managed-events-heading">
        <div><p className="eyebrow">EVENT OPERATIONS</p><h2>Events</h2><p>Manage drafts and published events for {organization.name}.</p></div>
        <div className="managed-events-heading-actions"><span className="managed-event-count">{events.data?.length ?? 0} total</span><Link className="create-event-link" to={`/organizer/${organization.id}/events/new`}>Create event</Link></div>
      </header>

      {events.isPending && <p className="state-message">Loading managed events…</p>}
      {events.isError && <div className="state-panel"><h2>Events could not be loaded</h2><p>{errorMessage(events.error)}</p><button type="button" onClick={() => void events.refetch()}>Try again</button></div>}
      {publishMutation.isError && <p className="auth-error" role="alert">{errorMessage(publishMutation.error)}</p>}
      {events.isSuccess && events.data.length === 0 && <div className="state-panel"><h2>No events yet</h2><p>This organization has no managed events.</p><Link to={`/organizer/${organization.id}/events/new`}>Create your first event</Link></div>}
      {events.data && events.data.length > 0 && (
        <div className="managed-event-list">
          {events.data.map((event) => <ManagedEventCard key={event.id} event={event} onPublish={(id) => publishMutation.mutate(id)} publishing={publishMutation.isPending} confirming={confirmingEventId === event.id} setConfirming={setConfirmingEventId} />)}
        </div>
      )}
      <p className="managed-events-note">Publishing is validated by the backend. An approved organizer application, clear moderation state, valid schedule and a venue for in-person or hybrid events are required.</p>
    </section>
  );
}
