import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { discoverEvents, getEventCategories, getPublicEvent, type EventFilters, type PublicEvent } from "./events.api";

function dateLabel(value: string, timezone: string) {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: timezone }).format(new Date(value));
}
function accessLabel(policy: PublicEvent["accessPolicy"]) {
  return policy === "APPROVAL_REQUIRED" ? "Approval required" : policy === "INVITATION_ONLY" ? "Invitation only" : "Open access";
}
function EventCard({ event }: { event: PublicEvent }) {
  const schedule = event.schedules[0];
  const place = [event.venue?.city, event.venue?.state, event.venue?.country].filter(Boolean).join(", ");
  return <Link className="event-card" to={`/events/${event.id}`}>
    <div className="event-card-top"><span>{event.category.name}</span><span>{accessLabel(event.accessPolicy)}</span></div>
    <h2>{event.title}</h2><p>{event.summary}</p>
    <div className="event-card-meta"><span>{event.format.replace("_", " ")}</span>{place && <span>{place}</span>}</div>
    {schedule && <p className="event-date">{dateLabel(schedule.startsAt, event.timezone)}</p>}
    <div className="event-card-footer"><span>By {event.organization.name}</span><span aria-hidden="true">↗</span></div>
  </Link>;
}
export function EventDiscoveryPage() {
  const [params, setParams] = useSearchParams();
  const filters: EventFilters = { search: params.get("search") || undefined, city: params.get("city") || undefined, category: params.get("category") || undefined, limit: 20 };
  const categories = useQuery({ queryKey: ["event-categories"], queryFn: getEventCategories, staleTime: 300_000 });
  const events = useInfiniteQuery({
    queryKey: ["public-events", filters], initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => discoverEvents({ ...filters, cursor: pageParam ?? undefined }),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const key of ["search", "city", "category"]) {
      const value = String(form.get(key) ?? "").trim();
      if (value) next.set(key, value);
    }
    setParams(next);
  }
  const items = events.data?.pages.flatMap((page) => page.items) ?? [];
  return <section className="discovery-page">
    <div className="discovery-heading"><p className="eyebrow">FIND YOUR NEXT EXPERIENCE</p><h1>Discover events</h1><p>Browse public events. Search by name, choose a category, or enter a city.</p></div>
    <form key={params.toString()} className="event-filters" onSubmit={applyFilters}>
      <label>Search events<input name="search" defaultValue={filters.search ?? ""} placeholder="Event name or description" /></label>
      <label>City<input name="city" defaultValue={filters.city ?? ""} placeholder="Enter a city" autoComplete="address-level2" /></label>
      <label>Category<select name="category" defaultValue={filters.category ?? ""}><option value="">All categories</option>{(categories.data ?? []).map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select></label>
      <div className="filter-actions"><button type="submit">Apply filters</button><button type="button" className="button-secondary" onClick={() => setParams({})}>Clear</button></div>
    </form>
    {categories.isError && <p className="inline-error">Categories could not be loaded. Check the API connection.</p>}
    {events.isPending && <p className="state-message">Loading events…</p>}
    {events.isError && <div className="state-panel"><h2>Events are temporarily unavailable</h2><p>{events.error.message}</p><button onClick={() => void events.refetch()}>Try again</button></div>}
    {events.isSuccess && items.length === 0 && <div className="state-panel"><h2>No matching public events</h2><p>Try a broader search or remove a filter.</p></div>}
    {items.length > 0 && <div className="event-grid">{items.map((item) => <EventCard key={item.id} event={item} />)}</div>}
    {events.hasNextPage && <div className="load-more"><button disabled={events.isFetchingNextPage} onClick={() => void events.fetchNextPage()}>{events.isFetchingNextPage ? "Loading…" : "Load more events"}</button></div>}
  </section>;
}
export function EventDetailsPage() {
  const { eventId = "" } = useParams();
  const query = useQuery({ queryKey: ["public-event", eventId], queryFn: () => getPublicEvent(eventId), enabled: Boolean(eventId) });
  if (query.isPending) return <p className="state-message">Loading event…</p>;
  if (query.isError) return <section className="state-panel"><h1>Event unavailable</h1><p>{query.error.message}</p><Link to="/events">Back to discovery</Link></section>;
  const event = query.data;
  const place = [event.venue?.displayName, event.venue?.city, event.venue?.state, event.venue?.country].filter(Boolean).join(" · ");
  return <article className="event-detail">
    <Link className="back-link" to="/events">← Back to events</Link>
    <p className="eyebrow">{event.category.name} · {event.format.replace("_", " ")}</p><h1>{event.title}</h1>
    <p className="event-detail-summary">{event.summary}</p>
    <div className="event-detail-meta"><span>{accessLabel(event.accessPolicy)}</span><span>Organized by {event.organization.name}</span>{place && <span>{place}</span>}</div>
    <section className="event-description"><h2>About this event</h2><p>{event.description}</p></section>
    <section className="event-schedule"><h2>Schedule</h2>{event.schedules.map((s,index)=><div className="schedule-row" key={`${s.startsAt}-${index}`}><strong>{s.label || `Session ${index+1}`}</strong><span>{dateLabel(s.startsAt,event.timezone)}</span><span>Until {dateLabel(s.endsAt,event.timezone)}</span></div>)}</section>
    <p className="access-notice">{event.accessPolicy === "OPEN" ? "This event is marked as open access. Registration and ticketing are not available in this frontend phase." : event.accessPolicy === "APPROVAL_REQUIRED" ? "Attendance requires organizer approval. Access requests are not available in this frontend phase." : "This event is invitation-only. Invitation handling is not available in this frontend phase."}</p>
  </article>;
}
