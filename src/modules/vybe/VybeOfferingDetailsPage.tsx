import { useQueries, useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { useState } from "react";
import { getVybeAccommodationAvailability, getVybeAccommodationRoomCategory, getVybeInventoryAvailability, getVybeOffering, getVybeTimeSlotAvailability, getVybeTimeSlotOccurrences, type VybeOffering } from "./vybe.api";
import { addVybeCalendarDays, buildVybeTimeSlotWindow, formatVybePrice, formatVybeOccurrenceDateTime, formatVybeStayDate, getVybeAccommodationAvailabilityState, getVybeAttributeEntries, getVybeAvailabilityState, getVybePropertyLocalDate, getVybeTimeSlotAvailabilityState, isValidVybeStayDateRange } from "./vybe-discovery.utils.mjs";

const categoryLabels: Record<string, string> = {
  ACCOMMODATION: "Stays",
  DINING: "Dining",
  DRINKS: "Drinks",
  TABLES_LOUNGES: "Tables & lounges",
  VIP_EXPERIENCES: "VIP experiences",
  OTHER_SERVICES: "Other experiences",
};

function safeText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function VybeMediaGallery({
  media,
  title
}: {
  media: VybeOffering["media"];
  title: string;
}) {
  if (media.length === 0) return null;

  return (
    <section className="vybe-detail-panel vybe-media-gallery">
      <h2 className="vybe-detail-section-title">Photos and videos</h2>
      <div className="vybe-media-grid">
        {media.map((item, index) => (
          <figure className="vybe-media-item" key={item.id}>
            {item.resourceType === "VIDEO" ? (
              <video src={item.url ?? undefined} controls preload="metadata" />
            ) : (
              <img src={item.url ?? undefined} alt={`${title} gallery image ${index + 1}`} />
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}

function DetailList({ title, items, exclusions = false }: { title: string; items: unknown[]; exclusions?: boolean }) {
  const values = items.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  if (!values.length) return null;
  return (
    <section className="vybe-detail-panel">
      <h2 className="vybe-detail-section-title">{title}</h2>
      <ul className={"vybe-detail-list" + (exclusions ? " exclusions" : "")}>
        {values.map((item, index) => <li key={title + "-" + index}>{item}</li>)}
      </ul>
    </section>
  );
}

function TimeSlotAvailabilitySection({ offeringId }: { offeringId: string }) {
  const [window] = useState(() => buildVybeTimeSlotWindow(14));
  const occurrencesQuery = useQuery({
    queryKey: ["vybe-time-slot-occurrences", offeringId, window.from, window.to],
    queryFn: () => getVybeTimeSlotOccurrences(offeringId, window),
    staleTime: 15_000,
    retry: 1,
  });
  const occurrences = occurrencesQuery.data ?? [];
  const availabilityQueries = useQueries({
    queries: occurrences.map((occurrence) => ({
      queryKey: ["vybe-time-slot-availability", occurrence.id],
      queryFn: () => getVybeTimeSlotAvailability(occurrence),
      staleTime: 15_000,
      retry: 1,
    })),
  });

  return (
    <section className="vybe-detail-panel vybe-time-slots-panel" aria-live="polite" aria-busy={occurrencesQuery.isPending}>
      <div className="vybe-time-slots-heading">
        <div>
          <h2 className="vybe-detail-section-title">Scheduled sessions</h2>
          <p className="vybe-time-slots-window">Next 14 days · up to 50 sessions · times shown in the experience’s local timezone</p>
        </div>
      </div>
      {occurrencesQuery.isPending && <p>Finding scheduled sessions…</p>}
      {occurrencesQuery.isError && <p role="status">We could not load scheduled sessions. The experience details remain available, but session availability cannot be verified.</p>}
      {occurrencesQuery.isSuccess && occurrences.length === 0 && (
        <p>No scheduled sessions are published for the next 14 days.</p>
      )}
      {occurrences.length > 0 && (
        <div className="vybe-time-slot-list">
          {occurrences.map((occurrence, index) => {
            const availabilityQuery = availabilityQueries[index];
            const availability = availabilityQuery?.data;
            const state = getVybeTimeSlotAvailabilityState(occurrence, availability);
            const start = formatVybeOccurrenceDateTime(occurrence.serviceStartsAt, occurrence.timezone);
            const end = formatVybeOccurrenceDateTime(occurrence.serviceEndsAt, occurrence.timezone);
            const count = occurrence.inventoryMode === "CAPACITY"
              ? availability?.inventoryMode === "CAPACITY" ? availability.availableQuantity : null
              : availability?.inventoryMode === "EXCLUSIVE" ? availability.availableResourceCount : null;
            return (
              <article className="vybe-time-slot-card" key={occurrence.id}>
                <div className="vybe-time-slot-main">
                  <strong>{start ?? "Scheduled time unavailable"}</strong>
                  <span>{end ? "Ends " + end : "End time unavailable"}</span>
                  <small>{occurrence.timezone}</small>
                </div>
                <div className="vybe-time-slot-status">
                  {availabilityQuery?.isPending && <span className="vybe-time-slot-neutral">Checking availability…</span>}
                  {availabilityQuery?.isError && <span className="vybe-time-slot-neutral">Availability not verified</span>}
                  {availabilityQuery?.isSuccess && state === "available" && (
                    <span className="vybe-time-slot-available">{count} {occurrence.inventoryMode === "CAPACITY" ? (count === 1 ? "spot" : "spots") : (count === 1 ? "option" : "options")} available</span>
                  )}
                  {availabilityQuery?.isSuccess && state === "sold-out" && <span className="vybe-time-slot-sold-out">No availability at last check</span>}
                  {availabilityQuery?.isSuccess && state === "unknown" && <span className="vybe-time-slot-neutral">Availability could not be interpreted</span>}
                  <small>Indicative only · no session is reserved</small>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="vybe-time-slots-disclaimer">Availability can change before a reservation. Selecting a session or viewing this count does not create a hold or booking.</p>
    </section>
  );
}

function AccommodationAvailabilitySection({ offeringId }: { offeringId: string }) {
  const categoryQuery = useQuery({
    queryKey: ["vybe-accommodation-room-category", offeringId],
    queryFn: () => getVybeAccommodationRoomCategory(offeringId),
    staleTime: 60_000,
    retry: 1,
  });
  const roomCategory = categoryQuery.data;
  const timezone = roomCategory?.property.timezone ?? "";
  const localToday = roomCategory ? getVybePropertyLocalDate(timezone) : null;
  const [checkInOverride, setCheckInOverride] = useState<string | null>(null);
  const [checkOutOverride, setCheckOutOverride] = useState<string | null>(null);
  const [roomQuantity, setRoomQuantity] = useState(1);
  const checkInDate = checkInOverride ?? localToday ?? "";
  const checkOutDate =
    checkOutOverride ??
    (checkInOverride
      ? addVybeCalendarDays(checkInDate, 1) ?? ""
      : addVybeCalendarDays(localToday ?? "", 1) ?? "");
  const validDateRange = isValidVybeStayDateRange(checkInDate, checkOutDate);
  const validRoomQuantity = Number.isInteger(roomQuantity) && roomQuantity >= 1 && roomQuantity <= 20;
  const availabilityQuery = useQuery({
    queryKey: [
      "vybe-accommodation-availability",
      roomCategory?.id,
      checkInDate,
      checkOutDate,
      roomQuantity,
    ],
    queryFn: () =>
      getVybeAccommodationAvailability({
        roomCategoryId: roomCategory!.id,
        checkInDate,
        checkOutDate,
        roomQuantity,
      }),
    enabled: Boolean(roomCategory && validDateRange && validRoomQuantity),
    staleTime: 15_000,
    retry: 1,
  });
  const availabilityState = getVybeAccommodationAvailabilityState(
    availabilityQuery.data,
    {
      roomCategoryId: roomCategory?.id ?? "",
      checkInDate,
      checkOutDate,
      roomQuantity,
    },
  );

  return (
    <section className="vybe-detail-panel vybe-accommodation-panel" aria-live="polite">
      <div className="vybe-accommodation-heading">
        <div>
          <h2 className="vybe-detail-section-title">Stay availability</h2>
          {roomCategory && (
            <p className="vybe-accommodation-subtitle">
              {roomCategory.property.name} · {roomCategory.name} · up to {roomCategory.maxOccupancy} guests per room
            </p>
          )}
        </div>
      </div>
      {categoryQuery.isPending && <p>Loading room and property details…</p>}
      {categoryQuery.isError && (
        <p role="status">We could not verify the room category or property details. Stay availability cannot be checked.</p>
      )}
      {categoryQuery.isSuccess && !localToday && (
        <p role="status">The property timezone could not be verified. We cannot safely calculate local stay dates.</p>
      )}
      {roomCategory && localToday && (
        <>
          <div className="vybe-accommodation-fields">
            <label className="vybe-accommodation-field">
              <span>Check-in</span>
              <input
                type="date"
                min={localToday}
                value={checkInDate}
                onChange={(event) => {
                  const nextDate = event.target.value;
                  setCheckInOverride(nextDate);
                  if (checkOutDate <= nextDate) {
                    setCheckOutOverride(addVybeCalendarDays(nextDate, 1));
                  }
                }}
              />
            </label>
            <label className="vybe-accommodation-field">
              <span>Check-out</span>
              <input
                type="date"
                min={addVybeCalendarDays(checkInDate, 1) ?? localToday}
                value={checkOutDate}
                onChange={(event) => setCheckOutOverride(event.target.value)}
              />
            </label>
            <label className="vybe-accommodation-field">
              <span>Rooms</span>
              <input
                type="number"
                min={1}
                max={20}
                step={1}
                value={roomQuantity}
                onChange={(event) => setRoomQuantity(Number(event.target.value))}
              />
            </label>
          </div>
          <p className="vybe-accommodation-timezone">
            Stay dates follow the property's local calendar · {timezone}
          </p>
          {!validDateRange && (
            <p className="vybe-accommodation-validation" role="alert">
              Choose a valid check-out date after check-in. A stay can cover at most 366 nights.
            </p>
          )}
          {!validRoomQuantity && (
            <p className="vybe-accommodation-validation" role="alert">
              Choose between 1 and 20 rooms.
            </p>
          )}
          {validDateRange && validRoomQuantity && availabilityQuery.isPending && (
            <p>Checking every night in your stay…</p>
          )}
          {validDateRange && validRoomQuantity && availabilityQuery.isError && (
            <p role="status">We could not verify room availability for these dates. No rooms have been reserved.</p>
          )}
          {availabilityQuery.isSuccess && availabilityState === "available" && (
            <p className="vybe-time-slot-available">
              Available · at least {availabilityQuery.data.minimumAvailableQuantity} rooms remain on every night
            </p>
          )}
          {availabilityQuery.isSuccess && availabilityState === "insufficient" && (
            <p className="vybe-time-slot-neutral">
              Only {availabilityQuery.data.minimumAvailableQuantity} {availabilityQuery.data.minimumAvailableQuantity === 1 ? "room is" : "rooms are"} available on the tightest night. Reduce the room count or change your dates.
            </p>
          )}
          {availabilityQuery.isSuccess && availabilityState === "sold-out" && (
            <p className="vybe-time-slot-sold-out">
              At least one night in this stay has no available rooms.
            </p>
          )}
          {availabilityQuery.isSuccess && availabilityState === "unknown" && (
            <p role="status">The availability response could not be interpreted safely. No rooms have been reserved.</p>
          )}
          {availabilityQuery.isSuccess && availabilityState !== "unknown" && (
            <div className="vybe-room-night-list">
              {availabilityQuery.data.nights.map((night) => (
                <div className="vybe-room-night-row" key={night.stayDate}>
                  <span>{formatVybeStayDate(night.stayDate) ?? night.stayDate}</span>
                  <strong>{night.availableQuantity} {night.availableQuantity === 1 ? "room" : "rooms"}</strong>
                </div>
              ))}
            </div>
          )}
          <p className="vybe-time-slots-disclaimer">
            Availability is a snapshot for the selected local stay nights. It does not hold or reserve a room.
          </p>
        </>
      )}
    </section>
  );
}

function OfferingDetails({ offering }: { offering: VybeOffering }) {
  const availabilityQuery = useQuery({
    queryKey: ["vybe-inventory-availability", offering.id],
    queryFn: () => getVybeInventoryAvailability(offering.id),
    enabled: offering.category !== "ACCOMMODATION",
    staleTime: 15_000,
    retry: 1,
  });
  const availabilityState = getVybeAvailabilityState(availabilityQuery.data);
  const content = offering.content ?? {};
  const location = [content.location?.city, content.location?.state, content.location?.country]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join(", ");
  const price = formatVybePrice(content.price);
  const attributes = getVybeAttributeEntries(content.attributes);

  return (
    <>
      <Link className="vybe-back-link" to="/vybe">← Back to experiences</Link>
      <div className="vybe-detail-layout">
        <main className="vybe-detail-main">
          {offering.media[0]?.url ? (
            <div className="vybe-detail-cover vybe-detail-cover-media">
              {offering.media[0].resourceType === "VIDEO" ? (
                <video src={offering.media[0].url ?? undefined} controls preload="metadata" />
              ) : (
                <img src={offering.media[0].url} alt={safeText(content.title) || "Vybe experience"} />
              )}
            </div>
          ) : (
            <div className="vybe-detail-cover" aria-hidden="true"><span className="vybe-detail-cover-mark">V</span></div>
          )}
          <section className="vybe-detail-panel">
            <p className="vybe-detail-eyebrow">{categoryLabels[offering.category] ?? "Experience"}</p>
            <h1 id="vybe-detail-heading" className="vybe-detail-title">{safeText(content.title) || "Experience"}</h1>
            <p className="vybe-detail-provider">Provided by {safeText(offering.providerName) || "Provider information unavailable"}</p>
            <p className="vybe-detail-description">{safeText(content.description) || "Details are not available for this offering."}</p>
          </section>
          <VybeMediaGallery media={offering.media.slice(1)} title={safeText(content.title) || "Vybe experience"} />
          <DetailList title="What's included" items={Array.isArray(content.inclusions) ? content.inclusions : []} />
          <DetailList title="What isn't included" items={Array.isArray(content.exclusions) ? content.exclusions : []} exclusions />
          {attributes.length > 0 && (
            <section className="vybe-detail-panel">
              <h2 className="vybe-detail-section-title">Experience details</h2>
              <div className="vybe-detail-attribute-grid">
                {attributes.map((item) => (
                  <div className="vybe-detail-attribute" key={item.label}>
                    <span>{item.label}</span><strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}
          {safeText(content.cancellationTerms) && (
            <section className="vybe-detail-panel">
              <h2 className="vybe-detail-section-title">Cancellation terms</h2>
              <p className="vybe-detail-terms">{content.cancellationTerms}</p>
            </section>
          )}
          {safeText(content.fulfilmentTerms) && (
            <section className="vybe-detail-panel">
              <h2 className="vybe-detail-section-title">Fulfilment information</h2>
              <p className="vybe-detail-terms">{content.fulfilmentTerms}</p>
            </section>
          )}
        </main>
        <aside className="vybe-detail-aside">
          {offering.category === "ACCOMMODATION" ? (
            <AccommodationAvailabilitySection offeringId={offering.id} />
          ) : (
            <>
            <section className="vybe-detail-panel vybe-availability-panel" aria-live="polite" aria-busy={availabilityQuery.isPending}>
              <h2 className="vybe-detail-section-title">Availability</h2>
              {availabilityQuery.isPending && <p>Checking current inventory…</p>}
              {availabilityQuery.isError && (
                <p role="status">We could not verify current inventory. This listing is informational only; no reservation has been made.</p>
              )}
              {availabilityQuery.isSuccess && availabilityState === "not-exposed" && (
                <p>Live availability for this experience’s inventory type is not exposed in this view yet.</p>
              )}
              {availabilityQuery.isSuccess && availabilityState === "available" && (
                <>
                  <strong>{availabilityQuery.data.availableQuantity} {availabilityQuery.data.availableQuantity === 1 ? "unit" : "units"} currently available</strong>
                  <p>Availability is indicative and can change before a reservation is made.</p>
                </>
              )}
              {availabilityQuery.isSuccess && availabilityState === "sold-out" && (
                <p>No units are currently available in the online inventory allocation.</p>
              )}
              {availabilityQuery.isSuccess && availabilityState === "unknown" && (
                <p>Availability data could not be interpreted safely. No reservation has been made.</p>
              )}
            </section>
            <TimeSlotAvailabilitySection offeringId={offering.id} />
  
            </>
          )}
          {price && (
            <section className="vybe-detail-price">
              <p className="vybe-detail-price-label">Listed price</p>
              <strong>{price.amount}</strong>
              {price.unit && <small>{price.unit}</small>}
            </section>
          )}
          <section className="vybe-detail-panel vybe-detail-meta">
            <h2 className="vybe-detail-section-title">Location</h2>
            <p>{location || "Location details unavailable"}</p>
            {content.location?.address && <p>{content.location.address}</p>}
          </section>
          <p className="vybe-detail-disclaimer">
            This page describes a published offering. It does not confirm live availability or reserve inventory. Booking will be introduced only when the relevant availability and checkout flows are ready.
          </p>
        </aside>
      </div>
    </>
  );
}

export function VybeOfferingDetailsPage() {
  const { offeringId = "" } = useParams();
  const query = useQuery({
    queryKey: ["vybe-offering", offeringId],
    queryFn: () => getVybeOffering(offeringId),
    enabled: Boolean(offeringId),
    staleTime: 60_000,
  });

  return (
    <section className="discovery-page vybe-details-page" aria-labelledby="vybe-detail-heading">
      {query.isPending && (
        <div className="vybe-state-panel" role="status">
          <p className="vybe-detail-eyebrow">VYBE / EXPERIENCE DETAILS</p>
          <h1 id="vybe-detail-heading">Loading experience…</h1>
          <p>Fetching the latest published offering.</p>
        </div>
      )}
      {query.isError && (
        <div className="vybe-state-panel vybe-detail-state" role="alert">
          <p className="vybe-detail-eyebrow">EXPERIENCE UNAVAILABLE</p>
          <h1 id="vybe-detail-heading">We couldn't load this experience.</h1>
          <p>{query.error.message || "This offering may no longer be publicly listed."}</p>
          <div className="vybe-detail-error-actions">
            <Link className="vybe-back-link" to="/vybe">← Back to experiences</Link>
            <button type="button" onClick={() => void query.refetch()}>Try again</button>
          </div>
        </div>
      )}
      {query.isSuccess && <OfferingDetails offering={query.data} />}
    </section>
  );
}
