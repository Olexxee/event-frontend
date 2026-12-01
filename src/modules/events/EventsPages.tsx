import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { type FormEvent } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { discoverEvents, getEventCategories, getPublicEvent, type EventFilters, type PublicEvent } from "./events.api";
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
      category: String(form.get("category") ?? ""),
    }));
  }

  const items = Array.from(
    new Map((events.data?.pages.flatMap((page) => page.items) ?? []).map((item) => [item.id, item])).values(),
  );
  const hasFilters = Boolean(filters.search || filters.city || filters.category);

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

  const event = query.data;
  const from = (location.state as { from?: unknown } | null)?.from;
  const backToDiscovery = typeof from === "string" && /^\/events(?:\?.*)?$/.test(from) ? from : "/events";
  const place = [event.venue?.displayName, event.venue?.city, event.venue?.state, event.venue?.country].filter(Boolean).join(" · ");
  const schedules = [...event.schedules].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

  return (
    <article className="event-detail event-detail-page">
      <Link className="back-link" to={backToDiscovery}><span aria-hidden="true">←</span> Back to discovery</Link>
      <header className="event-detail-hero">
        <div className="event-detail-copy">
          <p className="eyebrow">{event.category.name} <span>·</span> {event.format.replaceAll("_", " ")}</p>
          <h1>{event.title}</h1>
          <p className="event-detail-summary">{event.summary}</p>
          <div className="event-detail-tags">
            <span>{accessLabel(event.accessPolicy)}</span>
            <span>{event.visibility.replaceAll("_", " ")}</span>
          </div>
        </div>
        <div className="event-detail-art" aria-hidden="true">
          {event.mediaAttachments.find((item) => item.role === "COVER")?.mediaAsset.secureUrl ? (
            <img
              src={event.mediaAttachments.find((item) => item.role === "COVER")?.mediaAsset.secureUrl ?? undefined}
              alt=""
            />
          ) : (
            <>
              <span className="detail-art-circle" />
              <span className="detail-art-star">✳</span>
              <span className="detail-art-word">{event.category.name}</span>
              <span className="detail-art-foot">SHOW UP / BE THERE</span>
            </>
          )}
        </div>
      </header>

      <div className="event-detail-layout">
        <div className="event-detail-main">
          <section className="event-description">
            <p className="eyebrow">THE GOOD PART</p>
            <h2>About this event</h2>
            <p>{event.description}</p>
          </section>
          {event.mediaAttachments.some((item) => item.role === "GALLERY") && (
            <section className="event-public-gallery">
              <p className="eyebrow">THE MOMENTS</p>
              <h2>Event gallery</h2>
              <div className="event-public-gallery-grid">
                {event.mediaAttachments
                  .filter((item) => item.role === "GALLERY")
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((item, index) => (
                    <figure key={item.mediaAsset.id}>
                      {item.mediaAsset.resourceType === "VIDEO" ? (
                        <video src={item.mediaAsset.secureUrl ?? undefined} controls preload="metadata" />
                      ) : (
                        <img src={item.mediaAsset.secureUrl ?? undefined} alt={`${event.title} gallery item ${index + 1}`} />
                      )}
                    </figure>
                  ))}
              </div>
            </section>
          )}
          <section className="event-schedule">
            <p className="eyebrow">SAVE THE MOMENT</p>
            <h2>When it's happening</h2>
            {schedules.map((schedule, index) => (
              <div className="schedule-row" key={`${schedule.startsAt}-${index}`}>
                <div><strong>{schedule.label || `Session ${index + 1}`}</strong><span>{event.timezone}</span></div>
                <div><span>Starts</span><strong>{dateLabel(schedule.startsAt, event.timezone)}</strong></div>
                <div><span>Ends</span><strong>{dateLabel(schedule.endsAt, event.timezone)}</strong></div>
              </div>
            ))}
          </section>
        </div>

        <aside className="event-detail-aside" aria-label="Event information">
          <div className="event-fact-card">
            <p className="eyebrow">THE DETAILS</p>
            <dl>
              <div><dt>Organizer</dt><dd>{event.organization.name}</dd></div>
              <div><dt>Format</dt><dd>{event.format.replaceAll("_", " ")}</dd></div>
              <div><dt>Access</dt><dd>{accessLabel(event.accessPolicy)}</dd></div>
              {place && <div><dt>Location</dt><dd>{place}</dd></div>}
            </dl>
          </div>
          <div className="access-notice">
            <strong>Before you go</strong>
            <p>{event.accessPolicy === "OPEN"
              ? "This event is marked as open access. Registration and ticketing are not available in this frontend phase."
              : event.accessPolicy === "APPROVAL_REQUIRED"
                ? "Attendance requires organizer approval. Access requests are not available in this frontend phase."
                : "This event is invitation-only. Invitation handling is not available in this frontend phase."}</p>
          </div>
        </aside>
      </div>
    </article>
  );
}
