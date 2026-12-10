import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { ApiRequestDiagnostics } from "../../shared/api/ApiRequestDiagnostics";
import { managedEventsPickerKey, getManagedEvent, getEventCategories, createEventDraft, updateEventDraft, type EventDraftInput, type ManagedEvent } from "./organizer.api";
import { getSupportedTimeZones, isValidTimeZone, isoToLocalDateTime, localDateTimeToIso } from "./event-time.mjs";
import { EventMediaManager } from "./EventMediaManager";

type EditorMode = "create" | "edit";
type ScheduleDraft = { id: string; label: string; startsAtLocal: string; endsAtLocal: string };
type VenueDraft = {
  displayName: string;
  city: string;
  state: string;
  country: string;
  exactAddress: string;
  accessInstructions: string;
  privateUrl: string;
};

const DEFAULT_TIMEZONE = "Africa/Lagos";
const SUPPORTED_TIMEZONES = getSupportedTimeZones();

function defaultSchedule(timezone = DEFAULT_TIMEZONE): ScheduleDraft {
  const startsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const endsAt = new Date(startsAt.getTime() + 2 * 60 * 60 * 1000);
  return {
    id: crypto.randomUUID(),
    label: "",
    startsAtLocal: isoToLocalDateTime(startsAt.toISOString(), timezone),
    endsAtLocal: isoToLocalDateTime(endsAt.toISOString(), timezone),
  };
}

function slugFromTitle(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 200);
}

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : "The request could not be completed. Try again.";
}

function venueFromEvent(event: ManagedEvent): VenueDraft {
  return {
    displayName: event.venue?.displayName ?? "",
    city: event.venue?.city ?? "",
    state: event.venue?.state ?? "",
    country: event.venue?.country ?? "",
    exactAddress: event.venue?.exactAddress ?? "",
    accessInstructions: event.venue?.accessInstructions ?? "",
    privateUrl: event.venue?.privateUrl ?? "",
  };
}

export function EventEditorPage({ mode }: { mode: EditorMode }) {
  const { organizationId = "", eventId = "" } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";
  const queryClient = useQueryClient();

  const categories = useQuery({ queryKey: ["event-categories"], queryFn: getEventCategories });
  const existingEvent = useQuery({
    queryKey: ["managed-event", userId, eventId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to edit this event.");
      return getManagedEvent(accessToken, eventId);
    },
    enabled: mode === "edit" && Boolean(accessToken && eventId),
  });

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [format, setFormat] = useState<EventDraftInput["format"]>("IN_PERSON");
  const [visibility, setVisibility] = useState<EventDraftInput["visibility"]>("PUBLIC");
  const [accessPolicy, setAccessPolicy] = useState<EventDraftInput["accessPolicy"]>("OPEN");
  const [experienceLevel, setExperienceLevel] = useState<"STANDARD" | "PREMIUM" | "">("");
  const [timezone, setTimezone] = useState(DEFAULT_TIMEZONE);
  const [timezoneInput, setTimezoneInput] = useState(DEFAULT_TIMEZONE);
  const [schedules, setSchedules] = useState<ScheduleDraft[]>(() => [defaultSchedule()]);
  const [venue, setVenue] = useState<VenueDraft>({
    displayName: "", city: "", state: "", country: "", exactAddress: "", accessInstructions: "", privateUrl: "",
  });
  const [formError, setFormError] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const allowSavedNavigationRef = useRef(false);
  const blocker = useBlocker(() => isDirty && !allowSavedNavigationRef.current);

  useEffect(() => {
    allowSavedNavigationRef.current = false;
  }, [eventId]);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    const discard = window.confirm("You have unsaved event changes. Leave this page and discard them?");
    if (discard) blocker.proceed();
    else blocker.reset();
  }, [blocker.state, blocker.proceed, blocker.reset]);

  useEffect(() => {
    if (!isDirty) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    const event = existingEvent.data;
    if (!event || event.organizationId !== organizationId) return;
    setTitle(event.title);
    setSlug(event.slug);
    setSlugTouched(true);
    setCategoryId(event.category.id);
    setSummary(event.summary);
    setDescription(event.description);
    setFormat(event.format);
    setVisibility(event.visibility);
    setAccessPolicy(event.accessPolicy);
    setExperienceLevel(event.experienceLevel ?? "");
    setTimezone(event.timezone);
    setTimezoneInput(event.timezone);
    setSchedules(event.schedules.map((schedule) => ({
      id: schedule.id,
      label: schedule.label ?? "",
      startsAtLocal: isoToLocalDateTime(schedule.startsAt, event.timezone),
      endsAtLocal: isoToLocalDateTime(schedule.endsAt, event.timezone),
    })));
    setVenue(venueFromEvent(event));
    setIsDirty(false);
  }, [existingEvent.data, organizationId]);

  const saveMutation = useMutation({
    mutationFn: (input: EventDraftInput) => {
      if (!accessToken) throw new Error("Sign in to save event drafts.");
      return mode === "create"
        ? createEventDraft(accessToken, organizationId, input)
        : updateEventDraft(accessToken, eventId, input);
    },
    onSuccess: async (savedEvent) => {
      setIsDirty(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["managed-events", userId, organizationId] }),
        queryClient.invalidateQueries({ queryKey: managedEventsPickerKey(userId, organizationId) }),
      ]);
      if (mode === "create") {
        allowSavedNavigationRef.current = true;
        setIsDirty(false);
        navigate(
          `/organizer/${encodeURIComponent(organizationId)}/events/${encodeURIComponent(savedEvent.id)}/edit`,
          { replace: true }
        );
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["managed-event", userId, eventId] });
    },
  });

  function commitTimezoneChange() {
    const nextTimezone = timezoneInput.trim();
    if (!isValidTimeZone(nextTimezone)) {
      setFormError("Choose a valid timezone from the supported IANA timezone suggestions.");
      return;
    }
    if (nextTimezone === timezone) return;
    const hasScheduleValues = schedules.some((item) => item.startsAtLocal || item.endsAtLocal);
    if (hasScheduleValues) {
      const confirmed = window.confirm(
        `Change the event timezone from ${timezone} to ${nextTimezone}? The entered wall-clock dates and times will stay the same, but their actual UTC instants will change. Review every schedule after confirming.`,
      );
      if (!confirmed) {
        setTimezoneInput(timezone);
        return;
      }
    }
    setTimezone(nextTimezone);
    setTimezoneInput(nextTimezone);
    setFormError("");
  }

  function updateSchedule(id: string, field: keyof Omit<ScheduleDraft, "id">, value: string) {
    setSchedules((current) => current.map((item) => item.id === id ? { ...item, [field]: value } : item));
  }

  function updateVenue(field: keyof VenueDraft, value: string) {
    setVenue((current) => ({ ...current, [field]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    try {
      const cleanTitle = title.trim();
      const cleanSlug = slug.trim();
      const cleanSummary = summary.trim();
      const cleanDescription = description.trim();
      const cleanTimezone = timezoneInput.trim();
      if (!isValidTimeZone(cleanTimezone) || cleanTimezone !== timezone) throw new Error("Choose and confirm a valid event timezone before saving.");
      if (cleanTitle.length < 3) throw new Error("Event title must contain at least 3 non-space characters.");
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) throw new Error("Use a lowercase URL slug with letters, numbers and single hyphens.");
      if (cleanSummary.length < 10) throw new Error("Event summary must contain at least 10 non-space characters.");
      if (cleanDescription.length < 20) throw new Error("Event description must contain at least 20 non-space characters.");
      const availableCategories = categories.data ?? [];
      if (!availableCategories.some((category) => category.id === categoryId)) throw new Error("Choose an active event category.");
      if (schedules.length < 1) throw new Error("Add at least one event schedule.");

      const normalizedSchedules = schedules.map((item, index) => {
        const startsAt = localDateTimeToIso(item.startsAtLocal, cleanTimezone);
        const endsAt = localDateTimeToIso(item.endsAtLocal, cleanTimezone);
        if (Date.parse(endsAt) <= Date.parse(startsAt)) throw new Error(`Schedule ${index + 1}: end time must be after start time.`);
        const label = item.label.trim();
        return { startsAt, endsAt, ...(label ? { label } : {}) };
      });

      const venueFields = Object.fromEntries(
        Object.entries(venue).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value !== ""),
      ) as NonNullable<EventDraftInput["venue"]>;
      if (format !== "ONLINE" && Object.keys(venueFields).length > 0) {
        if (!venueFields.displayName || !venueFields.city) throw new Error("When adding a venue, provide both a venue name and city.");
        if (venueFields.privateUrl) {
          const parsed = new URL(venueFields.privateUrl);
          if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Venue link must use HTTP or HTTPS.");
        }
      }

      const input: EventDraftInput = {
        categoryId,
        title: cleanTitle,
        slug: cleanSlug,
        summary: cleanSummary,
        description: cleanDescription,
        format,
        visibility,
        accessPolicy,
        experienceLevel: experienceLevel || null,
        timezone: cleanTimezone,
        schedules: normalizedSchedules,
        ...(format !== "ONLINE" && Object.keys(venueFields).length > 0 ? { venue: venueFields } : {}),
      };
      saveMutation.mutate(input);
    } catch (error) {
      setFormError(errorMessage(error));
    }
  }

  if (mode === "edit" && existingEvent.isPending) return <p className="state-message">Loading event draft…</p>;
  if (mode === "edit" && existingEvent.isError) return <section className="state-panel"><h1>Event draft could not be loaded</h1><p>{errorMessage(existingEvent.error)}</p><ApiRequestDiagnostics error={existingEvent.error} /><button type="button" onClick={() => void existingEvent.refetch()}>Try again</button></section>;
  if (mode === "edit" && existingEvent.data && existingEvent.data.organizationId !== organizationId) return <section className="state-panel"><h1>Event not found in this organization</h1><p>This event does not belong to the active organization.</p><Link to={`/organizer/${organizationId}`}>Back to events</Link></section>;
  if (mode === "edit" && existingEvent.data && existingEvent.data.status !== "DRAFT") return <section className="state-panel"><h1>This event can no longer be edited</h1><p>Only draft events can be changed in the current backend workflow.</p><Link to={`/organizer/${organizationId}`}>Back to events</Link></section>;

  return (
    <section className="event-editor-page">
      <header className="event-editor-heading">
        <div><p className="eyebrow">EVENT DRAFT</p><h2>{mode === "create" ? "Create an event." : "Edit event draft."}</h2><p>Save a draft first. Publishing is a separate backend-gated action.</p></div>
        <div className="event-editor-heading-actions">{mode === "edit" && existingEvent.data?.status === "DRAFT" && <Link className="button-secondary" to={`/organizer/${organizationId}/events/${eventId}/preview`}>Preview saved draft</Link>}<Link to={`/organizer/${organizationId}`}>Cancel</Link></div>
      </header>

      {categories.isPending && <p className="state-message">Loading event categories…</p>}
      {categories.isError && <div className="state-panel"><h3>Event categories could not be loaded</h3><p>{errorMessage(categories.error)}</p><button type="button" onClick={() => void categories.refetch()}>Try again</button></div>}
      {categories.isSuccess && categories.data.length === 0 && <div className="state-panel"><h3>No active event categories</h3><p>Event drafts cannot be created until an administrator activates at least one event category.</p></div>}

      {categories.isSuccess && categories.data.length > 0 && (
        <form className="event-editor-form" onSubmit={submit} onChangeCapture={() => setIsDirty(true)}>
          <nav className="event-builder-section-nav" aria-label="Event builder sections">
            <a href="#event-section-details">01 Details</a>
            <a href="#event-section-access">02 Access</a>
            <a href="#event-section-schedule">03 Schedule</a>
            <a href="#event-section-venue">04 Venue</a>
            <a href="#event-section-media">05 Media</a>
          </nav>
          <fieldset className="event-editor-fields" disabled={saveMutation.isPending}>
            <legend className="event-editor-sr-only">Event details</legend>
          <section id="event-section-details" aria-label="Basic information" className="event-editor-section">
            <p className="eyebrow">01 / BASIC INFORMATION</p>
            <label>Event title<input value={title} onChange={(event) => { const value = event.target.value; setTitle(value); if (!slugTouched) setSlug(slugFromTitle(value)); }} required minLength={3} maxLength={180} /></label>
            <label>URL slug<input value={slug} onChange={(event) => { setSlug(event.target.value); setSlugTouched(true); }} required minLength={3} maxLength={200} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" /><span className="event-editor-help">Used in the public event URL. Lowercase letters, numbers and hyphens only.</span></label>
            <label>Category<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required><option value="">Select a category</option>{mode === "edit" && categoryId && !categories.data.some((category) => category.id === categoryId) && <option value={categoryId} disabled>Previous category unavailable</option>}{categories.data.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            <label>Short summary<textarea value={summary} onChange={(event) => setSummary(event.target.value)} required minLength={10} maxLength={500} rows={3} /></label>
            <label>Event description<textarea value={description} onChange={(event) => setDescription(event.target.value)} required minLength={20} maxLength={20000} rows={7} /></label>
          </section>

          <section id="event-section-access" aria-label="Access and format" className="event-editor-section">
            <p className="eyebrow">02 / ACCESS AND FORMAT</p>
            <div className="event-editor-grid">
              <label>Format<select value={format} onChange={(event) => setFormat(event.target.value as EventDraftInput["format"])}><option value="IN_PERSON">In person</option><option value="ONLINE">Online</option><option value="HYBRID">Hybrid</option></select></label>
              <label>Visibility<select value={visibility} onChange={(event) => setVisibility(event.target.value as EventDraftInput["visibility"])}><option value="PUBLIC">Public</option><option value="UNLISTED">Unlisted</option><option value="INVITATION_ONLY">Invitation only</option></select></label>
              <label>Access policy<select value={accessPolicy} onChange={(event) => setAccessPolicy(event.target.value as EventDraftInput["accessPolicy"])}><option value="OPEN">Open access</option><option value="APPROVAL_REQUIRED">Approval required</option><option value="INVITATION_ONLY">Invitation only</option></select></label>
              <label>Experience level<select value={experienceLevel} onChange={(event) => setExperienceLevel(event.target.value as "STANDARD" | "PREMIUM" | "")}><option value="">Not specified</option><option value="STANDARD">Standard</option><option value="PREMIUM">Premium</option></select></label>
            </div>
          </section>

          <section id="event-section-schedule" aria-label="Event schedule" className="event-editor-section">
            <p className="eyebrow">03 / SCHEDULE</p>
            <label>Event timezone<input list="event-timezone-options" value={timezoneInput} onChange={(event) => setTimezoneInput(event.target.value)} onBlur={commitTimezoneChange} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); commitTimezoneChange(); } }} required maxLength={80} placeholder="Search e.g. Africa/Lagos" aria-describedby="event-timezone-help" /><datalist id="event-timezone-options">{SUPPORTED_TIMEZONES.map((zone) => <option key={zone} value={zone} />)}</datalist><span id="event-timezone-help" className="event-editor-help">Choose an IANA timezone from the suggestions. Changing it requires confirmation because it keeps the displayed clock times but changes their actual UTC instants. Review every schedule afterward.</span></label>
            {schedules.map((item, index) => (
              <div className="event-schedule-editor" key={item.id}>
                <div className="event-schedule-heading"><strong>Schedule {index + 1}</strong>{schedules.length > 1 && <button className="button-secondary" type="button" onClick={() => { setIsDirty(true); setSchedules((current) => current.filter((schedule) => schedule.id !== item.id)); }}>Remove</button>}</div>
                <label>Session label <span className="optional-label">Optional</span><input value={item.label} onChange={(event) => updateSchedule(item.id, "label", event.target.value)} maxLength={120} placeholder="Main event" /></label>
                <div className="event-editor-grid">
                  <label>Starts at<input type="datetime-local" value={item.startsAtLocal} onChange={(event) => updateSchedule(item.id, "startsAtLocal", event.target.value)} required /></label>
                  <label>Ends at<input type="datetime-local" value={item.endsAtLocal} onChange={(event) => updateSchedule(item.id, "endsAtLocal", event.target.value)} required /></label>
                </div>
              </div>
            ))}
            <button className="button-secondary" type="button" onClick={() => { setIsDirty(true); setSchedules((current) => [...current, defaultSchedule(timezone)]); }}>Add another schedule</button>
          </section>

          <section id="event-section-venue" aria-label="Event venue" className="event-editor-section">
            <p className="eyebrow">04 / VENUE</p>
            {format === "ONLINE" ? <p className="event-editor-help">Online events do not use a physical venue. A meeting link can be shared through the appropriate attendee access workflow later.</p> : (
              <>
                <p className="event-editor-help">Venue details are optional while saving a draft. In-person and hybrid events need a venue before publishing. Exact address, access instructions and private links are not shown in the public event summary.</p>
                <div className="event-editor-grid">
                  <label>Venue name<input value={venue.displayName} onChange={(event) => updateVenue("displayName", event.target.value)} maxLength={160} placeholder="Venue or location name" /></label>
                  <label>City<input value={venue.city} onChange={(event) => updateVenue("city", event.target.value)} maxLength={100} placeholder="City" /></label>
                  <label>State<input value={venue.state} onChange={(event) => updateVenue("state", event.target.value)} maxLength={100} placeholder="State" /></label>
                  <label>Country<input value={venue.country} onChange={(event) => updateVenue("country", event.target.value)} maxLength={100} placeholder="Country" /></label>
                </div>
                <label><span>Exact address <span className="optional-label">Private</span></span><input value={venue.exactAddress} onChange={(event) => updateVenue("exactAddress", event.target.value)} maxLength={500} /></label>
                <label><span>Access instructions <span className="optional-label">Private</span></span><textarea value={venue.accessInstructions} onChange={(event) => updateVenue("accessInstructions", event.target.value)} maxLength={10000} rows={3} /></label>
                <label>Private venue URL<input type="url" value={venue.privateUrl} onChange={(event) => updateVenue("privateUrl", event.target.value)} maxLength={1000} placeholder="https://…" /></label>
              </>
            )}
          </section>

          {mode === "edit" && existingEvent.data && accessToken && (
            <div id="event-section-media">
              <EventMediaManager
                accessToken={accessToken}
                organizationId={organizationId}
                eventId={eventId}
                initialAttachments={existingEvent.data.mediaAttachments}
              />
            </div>
          )}
          {mode === "create" && (
            <section id="event-section-media" className="event-editor-section event-media-create-note">
              <p className="eyebrow">05 / EVENT MEDIA</p>
              <h2>Add your event visuals after saving.</h2>
              <p className="event-editor-help">Save this draft first. The cover and gallery manager will open next, where you can upload and arrange your media.</p>
            </section>
          )}
          {(formError || saveMutation.isError) && <p className="auth-error" role="alert">{formError || errorMessage(saveMutation.error)}</p>}
          </fieldset>
          <div className="event-editor-footer"><p>Saving creates or updates a draft. It does not publish the event.</p><button type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? "Saving…" : "Save draft"}</button></div>
        </form>
      )}
    </section>
  );
}
