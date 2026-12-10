import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { type FormEvent } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { discoverEvents, getEventCategories, getPublicEvent, type EventFilters, type PublicEvent } from "./events.api";
import { PublicEventPresentation } from "./PublicEventPresentation";
import { buildEventSearchParams, getEventFiltersFromSearchParams } from "./event-discovery.utils.mjs";

function dateLabel(value: string, timezone: string) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(value));
}

function accessLabel(policy: PublicEvent["accessPolicy"]) {
  return policy === "APPROVAL_REQUIRED" ? "Approval required" : policy === "INVITATION_ONLY" ? "Invitation only" : "Open access";
}

function firstSchedule(event: PublicEvent) {
  return [...event.schedules].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];
}

function EventCard({ event, returnTo }: { event: PublicEvent; returnTo: string }) {
  const schedule = firstSchedule(event);
  const place = [event.venue?.city, event.venue?.state, event.venue?.country].filter(Boolean).join(", ");

  return (
    <Link className="event-card" to={`/events/${event.id}`} state={{ from: returnTo }}>
      <div className="event-card-art" aria-hidden="true">
        {event.mediaAttachments.find((item) => item.role === "COVER")?.mediaAsset.secureUrl ? (
          <img
            src={event.mediaAttachments.find((item) => item.role === "COVER")?.mediaAsset.secureUrl ?? undefined}
            alt=""
          />
        ) : (
          <>
            <span className="event-card-art-kicker">{event.category.slug.replaceAll("-", " ").toUpperCase()}</span>
            <span className="event-card-art-title">{event.category.name}</span>
            <span className="event-card-art-footer">YOUR NEXT EXPERIENCE <i>↗</i></span>
          </>
        )}
      </div>
      <div className="event-card-content">
        <div className="event-card-top">
          <span>{event.format.replaceAll("_", " ")}</span>
          <span>{accessLabel(event.accessPolicy)}</span>
        </div>
        <h2>{event.title}</h2>
        <p className="event-card-summary">{event.summary}</p>
        <div className="event-card-meta">
          {place && <span><i aria-hidden="true">⌖</i>{place}</span>}
          {schedule && <span><i aria-hidden="true">◷</i>{dateLabel(schedule.startsAt, event.timezone)}</span>}
        </div>
        <div className="event-card-footer"><span>By {event.organization.name}</span><span aria-hidden="true">↗</span></div>
      </div>
    </Link>
  );
}

export function EventDiscoveryPage() {
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  const [params, setParams] = useSearchParams();
  const filters: EventFilters = {
    ...getEventFiltersFromSearchParams(params),
    limit: 20,
  };
  const categories = useQuery({
    queryKey: ["event-categories"],
    queryFn: getEventCategories,
    staleTime: 300_000,
  });
  const events = useInfiniteQuery({
    queryKey: ["public-events", filters],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => discoverEvents({ ...filters, cursor: pageParam ?? undefined }),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setParams(buildEventSearchParams({
      search: String(form.get("search") ?? ""),
      city: String(form.get("city") ?? ""),
      state: String(form.get("state") ?? ""),
      category: String(form.get("category") ?? ""),
    }));
  }

  const items = Array.from(
    new Map((events.data?.pages.flatMap((page) => page.items) ?? []).map((item) => [item.id, item])).values(),
  );
  const hasFilters = Boolean(filters.search || filters.city || filters.state || filters.category);

  return (
    <section className="discovery-page events-discovery-page">
      <header className="discovery-hero">
        <div>
          <p className="eyebrow">THE CITY IS YOURS</p>
          <h1>Find your<br /><span>next thing.</span></h1>
          <p>Good nights, new people, fresh perspectives. Find public events worth making time for.</p>
        </div>
        <div className="discovery-hero-art" aria-hidden="true">
          <span className="discovery-art-ring" />
          <span className="discovery-art-star">✳</span>
          <span className="discovery-art-label">GO<br />WHERE<br /><em>IT HAPPENS.</em></span>
          <span className="discovery-art-caption">EVENTS / YOUR CITY</span>
        </div>
      </header>

      <form key={params.toString()} className="event-filters" onSubmit={applyFilters}>
        <label className="filter-search">
          <span>Search events</span>
          <input name="search" type="search" defaultValue={filters.search ?? ""} placeholder="What are you in the mood for?" />
        </label>
        <label>
          <span>City</span>
          <input name="city" defaultValue={filters.city ?? ""} placeholder="Enter a city" autoComplete="address-level2" />
        </label>
        <label>
          <span>State / region</span>
          <input name="state" defaultValue={filters.state ?? ""} placeholder="Enter a state or region" autoComplete="address-level1" />
        </label>
        <label>
          <span>Category</span>
          <select name="category" defaultValue={filters.category ?? ""}>
            <option value="">All categories</option>
            {(categories.data ?? []).map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
          </select>
        </label>
        <div className="filter-actions">
          <button type="submit">Find events <span aria-hidden="true">↗</span></button>
          <button type="button" className="button-secondary" onClick={() => setParams({})}>Clear</button>
        </div>
      </form>

      <div className="discovery-results-heading">
        <div>
          <p className="eyebrow">OUT THERE, WAITING</p>
          <h2>{hasFilters ? "Your search." : "Explore what's on."}</h2>
        </div>
        {hasFilters && (
          <button className="clear-filter-link" type="button" onClick={() => setParams({})}>Clear all filters</button>
        )}
      </div>

      {categories.isError && <p className="inline-error" role="status">Event categories could not be loaded. You can still browse without a category filter.</p>}
      {events.isPending && <div className="event-loading-state" role="status"><span className="loading-orbit" />Finding events…</div>}
      {events.isError && (
        <div className="state-panel event-state-panel">
          <p className="eyebrow">A QUICK PAUSE</p>
          <h2>Events aren't loading right now.</h2>
          <p>{events.error.message}</p>
          <button onClick={() => void events.refetch()}>Try again</button>
        </div>
      )}
      {events.isSuccess && items.length === 0 && (
        <div className="state-panel event-state-panel">
          <p className="eyebrow">NOT THIS TIME</p>
          <h2>No matching public events.</h2>
          <p>Try a broader search or clear one of your filters. There may be something else worth discovering.</p>
          {hasFilters && <button onClick={() => setParams({})}>Clear filters</button>}
        </div>
      )}
      {items.length > 0 && <div className="event-grid">{items.map((item) => <EventCard key={item.id} event={item} returnTo={returnTo} />)}</div>}
      {events.hasNextPage && (
        <div className="load-more">
          <button disabled={events.isFetchingNextPage} onClick={() => void events.fetchNextPage()}>
            {events.isFetchingNextPage ? "Loading…" : "Load more events"}
          </button>
        </div>
      )}
    </section>
  );
}

export function EventDetailsPage() {
  const location = useLocation();
  const { eventId = "" } = useParams();
  const query = useQuery({
    queryKey: ["public-event", eventId],
    queryFn: () => getPublicEvent(eventId),
    enabled: Boolean(eventId),
  });

  if (query.isPending) {
    return <section className="event-detail-state" role="status"><span className="loading-orbit" /><p>Loading event details…</p></section>;
  }

  if (query.isError) {
    return (
      <section className="event-detail-state">
        <p className="eyebrow">WE COULDN'T FIND THE DETAILS</p>
        <h1>This event isn't available right now.</h1>
        <p>{query.error.message}</p>
        <Link className="button-primary" to="/events">Back to discovery <span aria-hidden="true">↗</span></Link>
      </section>
    );
  }

  const from = (location.state as { from?: unknown } | null)?.from;
  const backToDiscovery = typeof from === "string" && /^\/events(?:\?.*)?$/.test(from) ? from : "/events";
  return <PublicEventPresentation event={query.data} backTo={backToDiscovery} />;
}
