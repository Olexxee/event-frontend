import { Link } from "react-router-dom";
import type { PublicEventDetails } from "./events.api";
import { PublicTicketSelectionPanel } from "./PublicTicketSelectionPanel";

function dateLabel(value: string, timezone: string) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(value));
}

function accessLabel(event: PublicEventDetails) {
  if (
    event.visibility === "INVITATION_ONLY" ||
    event.accessPolicy === "INVITATION_ONLY"
  ) {
    return "Invitation only";
  }
  if (event.accessPolicy === "APPROVAL_REQUIRED") {
    return "Approval required";
  }
  return event.visibility === "UNLISTED" ? "Unlisted access" : "Open access";
}

export function PublicEventPresentation({
  event,
  backTo,
  preview = false,
}: {
  event: PublicEventDetails;
  backTo?: string;
  preview?: boolean;
}) {
  const place = [event.venue?.displayName, event.venue?.city, event.venue?.state, event.venue?.country].filter(Boolean).join(" · ");
  const schedules = [...event.schedules].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const cover = event.mediaAttachments.find((item) => item.role === "COVER" && item.mediaAsset.secureUrl);

  return (
    <article className="event-detail event-detail-page">
      {preview && (
        <div className="event-preview-notice" role="status">
          <strong>Preview — not published</strong>
          <span>Only you and authorized organization managers can view this saved-draft preview.</span>
        </div>
      )}
      {backTo && <Link className="back-link" to={backTo}><span aria-hidden="true">←</span> Back</Link>}
      <header className="event-detail-hero">
        <div className="event-detail-copy">
          <p className="eyebrow">{event.category.name} <span>·</span> {event.format.replaceAll("_", " ")}</p>
          <h1>{event.title}</h1>
          <p className="event-detail-summary">{event.summary}</p>
          <div className="event-detail-tags">
            <span>{accessLabel(event)}</span>
            <span>{event.visibility.replaceAll("_", " ")}</span>
          </div>
        </div>
        <div className="event-detail-art" aria-hidden="true">
          {cover?.mediaAsset.secureUrl ? (
            <img src={cover.mediaAsset.secureUrl} alt="" />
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
          {event.mediaAttachments.some((item) => item.role === "GALLERY" && item.mediaAsset.secureUrl) && (
            <section className="event-public-gallery">
              <p className="eyebrow">THE MOMENTS</p>
              <h2>Event gallery</h2>
              <div className="event-public-gallery-grid">
                {event.mediaAttachments
                  .filter((item) => item.role === "GALLERY" && item.mediaAsset.secureUrl)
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
          {!preview && (
            <PublicTicketSelectionPanel
              eventId={event.id}
              timezone={event.timezone}
            />
          )}
        </div>

        <aside className="event-detail-aside" aria-label="Event information">
          <div className="event-fact-card">
            <p className="eyebrow">THE DETAILS</p>
            <dl>
              <div><dt>Organizer</dt><dd>{event.organization.name}</dd></div>
              <div><dt>Format</dt><dd>{event.format.replaceAll("_", " ")}</dd></div>
              <div><dt>Access</dt><dd>{accessLabel(event)}</dd></div>
              {place && <div><dt>Location</dt><dd>{place}</dd></div>}
            </dl>
          </div>
          <div className="access-notice">
            <strong>Before you go</strong>
            <p>{event.visibility === "PUBLIC" && event.accessPolicy === "OPEN"
              ? "This event is public and open. Ticket options are shown below. Your selection is only a preview; reservations and checkout are not available yet."
              : event.accessPolicy === "APPROVAL_REQUIRED"
                ? "Attendance requires organizer approval. Sign in with an approved account to view ticket options."
                : "This event is unlisted or invitation-only. Sign in with an approved account to view ticket options."}</p>
          </div>
        </aside>
      </div>
    </article>
  );
}
