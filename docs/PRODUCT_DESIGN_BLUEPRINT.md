# Events Platform — Product Design & Interaction Blueprint

**Status:** Modern Nightlife brand and first route-wide visual implementation approved; responsive/accessibility QA and interaction-parity work remain  
**Last updated:** 2026-11-30  
**Applies to:** `Olexxee/event-frontend`

This document is the single source of truth for page hierarchy, visual rules, interaction behaviour, system states, responsive behaviour and motion. It describes the current route set and separates shipped capability from future module scope. It does not authorize new backend capabilities.

## 1. Product and design principles

Events is a platform for discovering and organizing real-world experiences. It is not a generic social network. The consumer experience should make it easy to find something worth attending; the organizer experience should make event operations understandable and trustworthy.

Design priorities, in order:

1. **Clarity before decoration.** A user must understand what a page is for and what the primary action will do.
2. **Content before chrome.** Event title, date, location, access and organizer context outrank decorative elements.
3. **One primary action per page state.** Secondary actions must not compete visually.
4. **Honest system states.** Never imply an event is bookable, a user is signed out, an organizer is approved or a payment is complete unless the backend confirms it.
5. **Progressive complexity.** Keep discovery simple; expose operational detail only inside the organizer workspace.
6. **Mobile is a first-class layout.** Forms, filters, date/time entry and navigation must be usable at narrow widths and on touch devices.
7. **Motion explains state.** Motion is used for hierarchy, feedback and continuity—not to make every element move.

## 2. Visual direction and design tokens

### Locked visual direction — Modern Nightlife

The graphite/lime proposal is rejected. The approved brand direction is **Modern Nightlife**: atmospheric midnight surfaces, electric violet as the shared identity, and disciplined coral, cyan and amber accents. The product should feel energetic, social and culturally current without looking like a nightclub flyer or a generic SaaS dashboard.

Brand attributes: **energetic, expressive, confident, welcoming and usable**.

The six approved brand colours are:

| Token | Hex | Role |
| --- | --- | --- |
| `brand-canvas` | `#11101A` | Midnight Ink — global dark foundation |
| `brand-primary` | `#8B5CF6` | Electric Violet — shared identity and primary brand action |
| `brand-events` | `#FF4D6D` | Pulse Coral — event discovery emphasis and high-energy event actions |
| `brand-connect` | `#45D6D6` | Neon Cyan — Connect module identity and social interaction emphasis |
| `brand-highlight` | `#FFB84D` | Afterglow Amber — featured events, dates and special moments |
| `brand-on-dark` | `#F5F1EA` | Warm Ivory — primary text and light foreground surfaces |

The palette is locked as the brand baseline. Semantic UI colours (success, warning, danger, information), surface elevations, borders, disabled states and accessible text pairings must be defined separately; do not overload brand accents to communicate system status.

#### Module colour behaviour

- **Events:** Violet remains the parent brand. Coral is the module accent for discovery, featured event treatment and primary event-context emphasis. Amber is reserved for selected highlights, dates and featured labels.
- **Connect:** Violet remains the parent brand. Cyan is the module accent for connection states, messaging affordances and social-context emphasis. Connect must not become a generic social feed by virtue of this visual direction.
- **Vybe:** Staged. Amber is used only as a visual accent on the staged route; service identity and operational scope remain unassigned until the product contract is approved.
- **Organizer workspace:** Uses the same brand foundation with quieter surfaces and operational hierarchy. Avoid applying coral/cyan to every control.

#### Application rules

- Use midnight for the app canvas, with distinct elevated surfaces and restrained borders. Do not use the same flat background for every layer.
- Use violet consistently for shared brand identity and primary cross-module actions.
- Use module accents sparingly and contextually. Never place coral and cyan on every component at once.
- Large text blocks and long-form reading remain ivory/neutral, not neon.
- Gradients are allowed only as subtle, local atmosphere in hero or campaign contexts; never as the default card or form background.
- Real event photography may carry much of the party atmosphere when the API provides legitimate assets. Never fabricate event imagery or imply a real venue/event through stock photography.
- Avoid glass effects on every card, excessive pills, nested borders, giant rounded cards and dense dashboard chrome on consumer pages.

These are brand values, not a completed accessibility token set. Contrast must be calculated for every actual text/control pairing before implementation; do not claim WCAG conformance until measured.

### Typography proposal

The typography pairing is implemented in the shared consumer and organizer shells:

| Role | Proposed family | Use |
| --- | --- | --- |
| Display/headings | Bricolage Grotesque 700 | Home hero, page titles, key section headings |
| Body/UI | Plus Jakarta Sans 400–600 | Paragraphs, forms, controls, navigation |
| Utility/accent | DM Mono 500 | Dates, times, compact metadata, IDs and technical labels |

Use a small type scale: display, H1, H2, H3, body, supporting, metadata. Do not use the mono face for paragraphs. Keep heading widths wide enough to avoid awkward wrapping.

### Colour system

The six brand colours above are approved. UI implementation must derive role-based tokens rather than scattering raw hex values through components. At minimum, define tokens for canvas, surface, raised surface, primary text, muted text, border, focus ring, primary action, module accents, disabled states and semantic status colours.

Measured contrast on the approved midnight canvas (`#11101A`), calculated using WCAG relative luminance:

| Foreground on midnight canvas | Contrast ratio | Use |
| --- | ---: | --- |
| Warm Ivory `#F5F1EA` | 16.76:1 | Primary text; passes WCAG AA for normal text |
| Text secondary `#C0C2C9` | 10.60:1 | Supporting text; passes WCAG AA for normal text |
| Pulse Coral `#FF4D6D` | 5.87:1 | Events accent text and controls; passes WCAG AA for normal text |
| Neon Cyan `#45D6D6` | 10.64:1 | Connect accent text and controls; passes WCAG AA for normal text |
| Afterglow Amber `#FFB84D` | 10.98:1 | Highlight text and controls; passes WCAG AA for normal text |
| Electric Violet `#8B5CF6` | 4.46:1 | Brand marks, large accents and decorative emphasis; do not use for normal-size text on midnight |
| Accessible violet action tint `#9B78FF` | 5.86:1 | Normal-size violet action text/controls on midnight |

The exact approved violet remains `#8B5CF6`; `#9B78FF` is a contrast-adjusted UI tint, not a replacement brand colour. For filled violet actions, use the accessible tint with midnight foreground text. Coral, cyan and amber should not be used as small text on ivory surfaces without a separately measured pairing.

Semantic status colours remain separate from brand accents and must always include text or an icon as well as colour. Disabled states require their own perceptibility review. These calculations cover the listed foreground/background pairs only; they do not certify every component, state, border or focus treatment.

### Spacing, shape and layout

- Use a 4px base spacing scale: 4, 8, 12, 16, 24, 32, 48, 64.
- Main content max width: 1160–1240px; reading width: 640–760px; organizer forms: 760–900px.
- Card radius: 12–16px; form/control radius: 8–10px; pills reserved for compact status or tags.
- Prefer thin, low-contrast separators over heavy shadows.
- Consumer pages use editorial layouts; organizer pages use structured operational layouts.
- Event imagery, when supported by the backend, uses a consistent 16:9 crop. Until then, use typography and category treatments; do not fabricate event cover images.

## 3. Navigation and shared components

### Consumer shell

Desktop:
- Left: Events wordmark.
- Centre: Events, Vybe, Connect.
- Right: Organizer workspace and account/sign-in.
- Current module and current page must be distinguishable without relying only on colour.

Mobile:
- Keep the wordmark and account action visible.
- Collapse module links into an accessible menu/drawer; close it after navigation, Escape, or explicit close.
- Do not squeeze all desktop links into a second crowded header row.
- Organizer navigation stays inside the separate organizer shell.

### Organizer shell

- Distinct workspace header with a clear return-to-platform action.
- Organization context and organization switcher are visible in the workspace.
- Workspace navigation is contextual: Events, Create event, Applications/organization status.
- On mobile, sidebar becomes a horizontally scrollable, keyboard-accessible sub-navigation; active item remains visible.
- Only expose actions supported by the user's active membership and backend policy.

### Shared component contracts

- **Button:** primary, secondary, quiet, destructive. Disabled and pending states must retain readable text. Press feedback is subtle.
- **Text field:** visible label, optional helper, field-level error, disabled/read-only state and focus ring.
- **Status badge:** text label + semantic colour; never colour alone.
- **Card/list row:** clear title, key metadata, one primary action.
- **Empty state:** explain why it is empty and give the next valid action.
- **Error state:** explain what failed and offer retry only when retry can help.
- **Skeleton:** reserve final layout dimensions; no layout shift.
- **Confirmation:** required for irreversible or externally visible actions such as publish/sign out where appropriate. Do not use confirmation for harmless navigation.

## 4. Global interaction algorithms

### 4.1 Request state machine

Every data-backed screen uses the same states:

`idle → loading → success | empty | error`

- Initial load: show skeletons matching the final content shape.
- Background refresh: retain current content and show a small non-blocking refresh indicator.
- Error: retain safe cached content if available; show an inline error and retry.
- Retry: repeat the same request with the same filters/context; do not silently clear the user's inputs.
- Mutation: `idle → validating → pending → success | error`. Disable only the submitted action, prevent duplicate submission, preserve entered values on failure and map backend validation errors to the relevant field or form.

### 4.2 URL and navigation state

- Shareable state belongs in the URL: discovery filters, selected organization and event/editor route.
- Local transient state belongs in the component: open menu, confirmation dialog, unsaved input before submission.
- Back/forward navigation must restore URL-driven filters and route context.
- Preserve a safe internal return path after sign-in; reject external URLs and malformed paths.
- If an editor is dirty, intercept internal navigation and ask whether to discard or stay. Never silently discard a draft.

### 4.3 Authentication and authorization

- Session restoration: loading → authenticated, anonymous (confirmed invalid/expired refresh) or unavailable (network/5xx). Unavailable is not anonymous.
- Protected route: loading shows a restoration state; unavailable shows retry; anonymous redirects to sign-in with a safe return path; authenticated continues.
- Frontend route guards improve UX only. Backend authorization remains the security boundary.
- On 401 from an authenticated API call, attempt the shared refresh flow once; if refresh is confirmed invalid, clear auth and route to sign-in. Do not loop retries.
- On network/5xx, retain the current session state and show service unavailable.
- On logout, call backend first; only clear local session and user-scoped query cache according to the established logout contract. If server logout fails, explain that the session could not be securely ended and offer retry.

### 4.4 Forms and validation

- Validate required fields and obvious format constraints before sending.
- Backend remains authoritative for ownership, eligibility, duplicates, moderation, policy and domain validation.
- Map backend field errors to fields; otherwise show a form-level error.
- Do not clear the form after a failed request.
- Prevent double-submit; retain entered data while pending.
- Use explicit labels and helper text; never use placeholder text as the only label.

### 4.5 Motion system

Use a restrained motion scale. Durations below are starting values and should be tuned against real devices:

| Motion | Timing | Behaviour |
| --- | ---: | --- |
| Hover/focus feedback | 120–180ms | Colour/border and 1–2px lift; no layout shift |
| Button press | 80–120ms | Scale to 0.98, then spring/return |
| Menu/drawer | 180–240ms | Opacity + translate; focus enters and returns correctly |
| Dialog | 160–220ms | Backdrop fade + panel scale/translate |
| Page route | 140–200ms | Very subtle opacity/translate; no delayed navigation |
| List entry | 160–220ms | Small stagger only for a short initial batch |
| Skeleton | 1.2–1.8s loop | Low-contrast shimmer; disable under reduced motion |

Motion rules:
- Animate transform and opacity; avoid animating layout dimensions.
- Respect `prefers-reduced-motion`: remove parallax, stagger, smooth scrolling and non-essential transitions.
- No autoplay video/audio, no infinite marquee, no scroll-jacking.
- No pinned or scrubbed sections inside forms, account pages, organizer tools or event details.
- Use a cinematic scroll sequence only on the home/brand story if a real visual narrative is supplied and performance testing passes. Do not add GSAP just to animate buttons; CSS is enough for micro-interactions. Add a motion library only for a specific, approved interaction that cannot be maintained cleanly with CSS.
- Animation must never delay a control becoming usable or conceal important status changes.

## 5. Page-by-page blueprint

### 5.1 Home — `/`

**Goal:** Explain the platform and direct people to event discovery. Events is the active product; Vybe is staged; Connect is deferred.

**Layout**
1. Consumer navigation.
2. Wide editorial hero: short headline, one-sentence explanation, primary “Explore events” CTA and secondary “Organize an event” CTA.
3. Featured discovery entry point or curated event preview only when real event data is available.
4. Three module panels: Events (active), Vybe (staged), Connect (later). Each panel states what works today.
5. Footer with concise platform links.

**Interactions**
- Explore events → `/events`.
- Organize an event → `/organizer`; unauthenticated users go through sign-in and return.
- Events panel → `/events`.
- Vybe/Connect panels → their honest staged/deferred landing state; no fake product functionality.
- If a featured-events API is added, load a small server-selected set; do not fetch every event or invent client ranking.

**Motion**
- One restrained hero reveal on first view.
- CTA press feedback.
- Module panels reveal as they enter the viewport, once; reduced-motion users see static content.
- No pinned hero, forced horizontal scroll or autoplay.

**Responsive**
- Desktop: wide editorial hero with strong whitespace and a clear CTA pair.
- Mobile: one-column hero and module stack; primary CTA full width; no decorative floating elements that obscure text.

### 5.2 Event discovery — `/events`

**Goal:** Find relevant public events quickly using supported filters.

**Layout**
1. Page heading and short description.
2. Search input.
3. City input/select and category select.
4. Applied-filter summary with clear-all action.
5. Event results list/grid with title, category, first schedule, city/format and organizer.
6. Load-more affordance and result/end-of-list state.

**Interactions / algorithm**
1. Parse `search`, `city`, `category` from URL on entry.
2. Normalize text by trimming whitespace; do not silently alter user wording beyond normalization.
3. Filters are committed together on explicit form submission; the UI does not issue a request on every keystroke. The URL is the canonical filter state.
4. When any filter changes, reset the cursor and replace the old result set; never append results from a previous filter.
5. Query key includes normalized filters. Request the first page; append only when `nextCursor` exists.
6. Deduplicate appended items by event ID; stop when cursor is null. Disable load-more while fetching.
7. Empty result: show applied filters and a clear-filters action. Error: retain filters and offer retry.
8. Opening a card navigates to `/events/:eventId` while carrying the discovery URL as a safe return target; browser back and the in-page back link restore filter state.
9. Manual city selection is the reliable default. Device geolocation is optional and must ask permission only after a user action; denial falls back to manual city entry. Do not claim distance sorting until backend supports it.

**Motion**
- Filter panel expands/collapses only when needed.
- Result refresh uses skeletons or subtle content replacement; avoid animating the entire grid.
- Card hover: small lift/border emphasis; no card tilt.

**Responsive**
- Mobile filters stack and use full-width controls.
- Results are one column; desktop can use two columns, three only when card width remains readable.
- Load more is a full-width touch target on mobile.

### 5.3 Public event detail — `/events/:eventId`

**Goal:** Give enough trustworthy information for a user to decide whether the event is relevant.

**Layout**
1. Back-to-results link.
2. Event title, category, organizer and access/visibility labels.
3. Primary schedule with timezone clearly stated; additional sessions in chronological order.
4. Format and public venue summary (city/region only when returned by public API).
5. Full description.
6. Access-policy notice.

**Interactions / algorithm**
- Fetch by event ID; loading skeleton, not-found state, service-error retry.
- Format all schedule times with the event's IANA timezone. Never rely on the browser's local timezone without labelling it.
- Sort schedules by start time for display, preserving labels.
- Only display venue fields present in the public event response. Never expose exact address, private URL or access instructions from managed-event data.
- Access policy is explanatory: OPEN, approval required or invitation-only. Do not show a registration/booking CTA until a registration endpoint and policy flow exist.
- Back returns to discovery with previous URL filters.

**Motion**
- Minimal: detail content fades in as a single group; schedule rows do not stagger individually.
- No scroll-triggered parallax on event details.

### 5.4 Sign in — `/login`

**Goal:** Authenticate an existing account without losing the destination that required sign-in.

**Layout**
- Focused form column with email, password, submit, password recovery and register links.
- Small trust note explaining the HttpOnly refresh-cookie model only if it remains useful to users; avoid exposing implementation detail as primary content.

**Interactions / algorithm**
1. Validate email shape and required password.
2. Disable submit and show pending text.
3. Call login once; map credential/validation errors without exposing sensitive account existence.
4. On success, navigate to safe internal return path; otherwise `/account`.
5. On network/5xx, preserve fields and show retry.
6. If already authenticated, redirect to account or safe return destination.
7. Password visibility toggle must not clear the password or change form submission semantics.

**Motion:** focused form entrance; field focus ring; no shake animation for errors. Error text appears adjacent to the form and is announced.

### 5.5 Register — `/register`

**Goal:** Create an account with minimal friction.

**Layout**
- Display name (optional if backend allows), email, password, password guidance, submit and sign-in link.
- Do not request phone, address, identity documents or unnecessary profile fields.

**Interactions / algorithm**
1. Validate email, password minimum (12 characters per current UI/backend contract) and display name length.
2. Prevent duplicate submit.
3. Submit registration; preserve form on failure.
4. On success, show the correct verification next step. Do not imply email is verified until backend confirms.
5. Keep sign-in and registration routes linked without losing safe navigation intent.

**Motion:** same form system as login; success state replaces the form without a celebratory full-screen animation.

### 5.6 Account — `/account`

**Goal:** Show basic account and verification state; allow secure sign-out.

**Layout**
- Display name, email, account status, email verification status.
- Verification notice/action when unverified.
- Sign-out action.

**Interactions / algorithm**
- Loading/unavailable/anonymous states follow the global auth state machine.
- Resend verification calls the backend request endpoint; always show neutral eligibility-safe copy.
- Disable resend while pending; show success or retryable error.
- Sign-out pending disables the button. On confirmed success, clear session and user-scoped cached data, then route home. On failure, keep the user informed and allow retry.
- No profile-edit UI until a profile-update backend contract exists.

**Motion:** status changes fade; no animated counters or decorative dashboard metrics.

### 5.7 Verify email — `/verify-email?token=…`

**Goal:** Verify the address using a one-time token.

**Layout**
- One clear heading, explanatory status, primary verify action, and continue-to-account link on success.

**Interactions / algorithm**
1. Read token from URL. Missing token immediately shows invalid-link state.
2. Do not auto-submit repeatedly on rerender. Submit once per explicit action (or a guarded one-time effect if product chooses auto-verify).
3. Pending disables the action.
4. Backend success → verified state and continue link.
5. Expired/invalid token → clear explanation and route back to sign-in/account recovery guidance; never claim success.
6. Network/5xx → retry action; retain token in memory/URL only as required for this flow.

**Motion:** small status icon transition; no confetti.

### 5.8 Forgot password — `/forgot-password`

**Goal:** Start account recovery without revealing whether an email exists.

**Layout:** single email field, submit, neutral post-submit message, back-to-sign-in link.

**Interactions / algorithm**
- Validate email shape.
- Submit once; disable while pending.
- For every accepted response, show the same neutral “if an eligible account exists” message.
- Do not distinguish unknown email from known email in UI.
- Network/5xx shows retryable service error and preserves the address.

**Motion:** form-to-confirmation crossfade; no countdown timer.

### 5.9 Reset password — `/reset-password?token=…`

**Goal:** Set a new password using a valid reset token.

**Layout:** new password, confirmation, password guidance, update action.

**Interactions / algorithm**
- Missing token prevents submit and displays invalid-link state.
- Validate password minimum and exact match before request.
- Submit token + new password once.
- On success, display confirmation that existing sessions were invalidated (only if backend guarantees this), then sign-in link.
- On invalid/expired token, show backend error and a route back to forgot password.
- Preserve values only during the current page session; never persist passwords to storage.

**Motion:** success state replaces form; no animation that hides the status.

### 5.10 Organizer overview — `/organizer`

**Goal:** Help a signed-in user find or create an organization and understand the next organizer step.

**Layout**
1. Workspace heading and explanation.
2. Organization list with name, slug and membership role.
3. Empty state with create-organization form.
4. Create organization panel.
5. Clear next step to organizer applications.

**Interactions / algorithm**
- Require authenticated session.
- Load organizations; on error preserve context and offer retry.
- Create organization validates name (minimum 2 characters and backend max); submit once.
- On success invalidate organization query and show the new organization with OWNER role.
- Do not infer organizer approval from OWNER role.
- Selecting an organization opens its workspace only for owner/admin; a member sees a permission explanation and cannot use event-management actions.

**Motion:** organization rows enter with a short opacity/translate; create form expands in place; avoid modal for a simple form.

### 5.11 Organizer applications — `/organizer/applications`

**Goal:** Submit and track an organizer application for an organization the user owns.

**Layout**
- Page explanation.
- One application card per organization.
- Card shows role, current status, submission date and decision reason.
- Application form inline or in a focused dialog: description (20–2,000 characters), optional website (HTTP/HTTPS).

**Interactions / algorithm**
1. Load organizations and current user's applications in parallel.
2. Match application to organization by organization ID.
3. Only active OWNER can submit; non-owner gets a clear role explanation.
4. Existing active application blocks duplicate submit; show current status.
5. Approved/suspended/revoked states do not expose a new-application action.
6. Rejected/withdrawn states may expose resubmission only if backend contract permits it; backend remains authoritative.
7. Validate description and optional URL client-side; submit once.
8. On success invalidate application query and display returned status/date. On failure preserve form and show backend error.
9. Decision reason is shown verbatim but safely rendered as text.

**Motion:** form disclosure expands/collapses; status change uses a short fade. No progress meter implying approval probability.

### 5.12 Organization workspace — `/organizer/:organizationId`

**Goal:** Keep the user inside one organization context while managing its events.

**Layout**
- Organization name and role.
- Organization switcher for memberships that can manage events.
- Contextual navigation: Events, Create event, Organizer application status.
- Main outlet for event operations.

**Interactions / algorithm**
1. Fetch memberships and resolve the URL organization ID.
2. If absent, show not-found/not-a-member state; do not silently switch to another organization.
3. If role is not OWNER/ADMIN, show permission state.
4. Populate switcher only with memberships permitted by current backend role rules.
5. Switching organization navigates to the selected organization's root. If editor is dirty, confirm discard before switching.
6. Keep organization ID in the URL so refresh and browser history restore context.
7. Backend must validate every action regardless of frontend role.

**Motion:** switcher opens as a small menu; organization context changes with a subtle content fade. No full-screen transitions.

### 5.13 Managed events — `/organizer/:organizationId` (workspace Events tab)

**Goal:** Review event drafts and published event states, then take an allowed action.

**Layout**
- Page heading, organization context and Create event CTA.
- Event list/card rows with title, status, format, category, schedule and city/venue summary.
- Draft-only Edit and Publish actions.
- Empty, loading, error and publish-failure states.

**Interactions / algorithm**
- Load events scoped to organization ID.
- Do not combine events across organizations.
- Display status from backend; status label is not inferred from publishedAt alone.
- Edit action exists only for DRAFT events.
- Publish action opens an explicit confirmation with the real consequences.
- Confirm calls backend publish endpoint once; do not optimistically mark the event published.
- On success invalidate the organization's managed-event query and show backend-returned status.
- On failure keep draft visible and show the backend eligibility reason; never hide moderation or organizer approval blockers.
- Future status filters must be URL-backed if they materially affect list state.

**Motion:** row hover/focus feedback only. Confirmation panel expands in place. Published status updates with a restrained fade.

### 5.14 Create event — `/organizer/:organizationId/events/new`

**Goal:** Create a valid event draft, then continue into the persisted editor for media and preview.

**Layout**
- Use a guided multi-section builder on one route, not a forced linear wizard.
- Compact section navigation: Details, Access, Schedule, Venue, Media, Review.
- Each section shows Not started, Needs attention or Ready. These are client-side completion states, not approval states.
- Keep Save draft available in the page header/footer. On mobile, use a compact bottom action area that never covers form controls.
- Use a single-column field flow by default; use grid only for short related fields such as city/state/country or paired schedule start/end controls.
- Media is explained as the next step after the first save because an event ID is required by the attachment API.

**Interactions / algorithm**
1. Require the active organization context and let the backend enforce OWNER/ADMIN authorization.
2. Load active event categories; if unavailable, show retry. If none exist, explain that draft creation is blocked by configuration.
3. Generate slug from title until user manually edits it; after manual edit, do not overwrite it.
4. Preserve values when navigating between sections. Users may visit sections in any order; saving remains explicit.
5. Validate title (3+ chars), slug format, summary (10+), description (20+), active category and at least one schedule.
6. Validate timezone as an IANA timezone before converting local values. If schedules already exist, changing timezone requires an explicit acknowledgement that their wall-clock values will be reinterpreted; never silently shift them.
7. Convert each wall-clock schedule using the selected IANA timezone; reject invalid/nonexistent local times and end <= start. Test ambiguous daylight-saving fall-back times and document the deterministic policy.
8. Multiple schedules have stable IDs; adding/removing one must not reorder unrelated inputs.
9. For ONLINE, hide physical venue fields and omit venue from payload. For IN_PERSON/HYBRID, venue can be incomplete in a draft; publish eligibility is checked separately by backend.
10. Validate optional private URL as HTTP/HTTPS. Never include exact address, access instructions or private URL in public-facing preview data.
11. Save creates a DRAFT only. On success, clear dirty state before navigating to the persisted edit route. The user must not see a false discard confirmation after a successful save.
12. On save error, retain all fields, show actionable field/section errors and focus the first invalid field.
13. Track edits across all fields and schedule add/remove actions. Before in-app navigation, browser back/forward or organization switching, confirm discard; cancellation keeps the user on the editor. Before tab close/reload, use the browser-native unsaved-changes warning.
14. Do not implement background autosave while the backend update contract is full-resource PUT without version preconditions/conflict handling. Keep Save draft explicit.

**States**
- Category loading, category unavailable/retry, no active categories.
- Pristine, dirty, saving, saved, validation error and server error.
- Section not started / needs attention / ready.
- Organization permission denied, missing organization and event save conflict if the backend adds version control.

**Motion and responsive**
- Section navigation scrolls to a section without scroll-jacking; preserve focus and announce the destination heading.
- Schedule add/remove uses short height/opacity transitions; reduced motion disables transitions.
- Desktop: section index and editor content may sit side-by-side where space allows.
- Mobile: single-column fields, visible section navigation and compact bottom save action that does not obscure inputs.
- Keep paired actions side-by-side when the viewport permits; wrap only when necessary.

### 5.15 Edit event — `/organizer/:organizationId/events/:eventId/edit`

**Goal:** Resume and update an existing draft, manage its media, preview the saved public-facing result and prepare it for backend-validated publication.

**Layout**
- Same guided sections as create, prefilled with the persisted event.
- Clearly show “Editing draft” and the last known saved state.
- Media section manages cover and gallery attachments after the event exists.
- Review section provides a private preview and a publish-readiness summary.
- Preview clearly says “Preview — not published”; it is not a public URL or a shareable admission link.

**Interactions / algorithm**
1. Fetch the managed event and verify its organization ID matches the route organization ID.
2. If event is not DRAFT, show a read-only explanation and return link; do not render editable fields.
3. Hydrate date/time fields using the event's own IANA timezone.
4. Preserve event ID, slug unless explicitly changed, and schedule IDs.
5. Apply the create validation and timezone rules. Map server errors to fields/sections without discarding edits.
6. Save update once; invalidate managed detail and organization event list on success. Clear dirty state only after confirmed save.
7. Media upload uses the server-managed upload endpoint, then attaches the uploaded asset to this event. If upload succeeds but attachment fails, retain the uploaded asset reference so attachment can be retried without uploading the file again.
8. Preview uses the authenticated managed-draft data, but only public-safe fields. Reuse the same presentation components as public event detail. Never render exact address, access instructions or private URL.
9. Preview must not call the public published-event endpoint or claim the draft is publicly discoverable.
10. Readiness summary reports only verified backend rules: organizer approval, moderation CLEAR, valid schedule, and venue presence for IN_PERSON/HYBRID. Draft content is validated at save. Media and ticket configuration are not current publish blockers.
11. Publish requires explicit confirmation and calls the backend once. Do not optimistically mark Published. Show Published only after a successful backend response; on failure retain the draft and show the returned reason.
12. The same dirty-navigation protection applies to edit mode, including organization switching and browser tab close/reload.

**States**
- Draft loading, not found, wrong organization, permission denied, non-editable status.
- Save pending/success/failure; media upload/attachment pending/failure/retry.
- Preview loading/error and “not published” state.
- Readiness clear or one/more backend-confirmed blockers.
- Publish pending, confirmed published, or backend rejection.

**Motion and responsive**
- Do not animate individual fields during hydration.
- Preview uses a responsive public-page layout; switching between editor and preview preserves the saved draft and route context.
- Upload progress and status changes are restrained; reduced-motion preference is respected.
- Keep keyboard focus predictable when opening preview, returning to editor, validating fields or confirming publication.

### 5.16 Vybe — `/vybe/*`

**Status:** Staged module; Phase 1 customer discovery contract approved, implementation starting.

**Source of truth:** [Vybe Customer Discovery — Phase 1](./VYBE_CUSTOMER_DISCOVERY_PHASE_1.md). This detailed contract overrides the earlier generic staged-page guidance for Phase 1 only.

**Phase 1 — customer discovery**
- Use a distinct experience-discovery visual language while sharing global tokens and hybrid navigation.
- Connect to the public `GET /api/v1/vybe/catalogue` API.
- Support manual city/state selection and backend-supported category filtering; persist query state in the URL.
- Show only offerings returned by the public catalogue. Backend category activation, published status, organization status and provider approval determine discoverability.
- Use the published content snapshot for title, description, provider, location, inclusions/exclusions and price basis when present.
- Treat `mediaRefs` as references, not public image URLs, until a media resolver is verified.
- Do not infer current availability, bookability, ratings, distance, inventory or ticket admission from catalogue presence.
- The current API has no server-side text search, cursor pagination, price/date filters or public active-category endpoint. Do not simulate these as complete capabilities.
- Design loading, empty, error, retry and capped-result states. Respect keyboard, screen-reader, reduced-motion and responsive requirements.

**Later slices**
- Listing details and media resolution.
- Availability selectors specific to quantity pools, time slots, exclusive resources and accommodation room-night inventory.
- Inventory holds, durable bookings and customer booking management.
- Provider fulfilment and cancellation operations.
- Commerce coordination for mixed Ticketing + Vybe orders, followed by independent Payments integration.

**Non-negotiable boundary:** discovery is not booking. Do not display “Book now”, confirmed status or availability claims until the relevant inventory/booking contracts support them. Do not couple Phase 1 to checkout or payments.

### 5.17 Connect — `/connect/*`

**Status:** Deferred. The name does not authorize building another social network.

Before design, define:
- Core job-to-be-done and relationship model.
- What profile data is visible and to whom.
- Whether users can follow, message, join groups or only connect through event context.
- Blocking, reporting, moderation, privacy and abuse-handling rules.
- Notification and consent rules.

Until those decisions exist, retain a transparent deferred-state page. Do not add fake profiles, empty chat screens or a social feed.

### 5.18 Not found — `*`

**Goal:** Recover navigation without blaming the user.

**Layout:** concise message, primary link to Events, secondary link home.

**Interactions:** back action uses browser history when safe; otherwise navigate to home. Do not expose internal route names or stack traces.

**Motion:** none beyond normal route transition.

### 5.19 Vybe provider workspace — `/organizer/:organizationId/vybe`

**Goal:** Let an authorized organization owner/admin understand its Vybe provider eligibility, submit category/location applications and manage approved offerings from the existing organizer workspace.

**Navigation**
- Add a contextual "Vybe" destination inside the organization workspace. Keep it separate from Events and do not add a new global consumer navigation item.
- Only show provider-management actions to active organization OWNER/ADMIN memberships. This is navigation guidance only; backend authorization remains authoritative.
- The workspace must clearly distinguish provider application, provider approval and offering publication. They are separate lifecycle states.

**Layout**
1. Organization context header and current organization switcher.
2. Provider status summary, grouped by category and approved location.
3. Application cards with submitted/reviewing/needs-information/approved/rejected/withdrawn/suspended/revoked states, review reasons and timestamps where returned.
4. Approved categories with their authorized locations, expiry and conditions.
5. Managed offerings list grouped by draft/published/archived status, with category, location and last-updated metadata.
6. Primary action: apply for a category when no active approval exists; create offering only for an active category/location approval.

**Interactions / algorithm**
1. Load organization context, organization-scoped provider applications, current provider approvals and managed offerings.
2. Never infer current approval from an old application whose status is APPROVED. Use the dedicated current-approval response.
3. A provider application is scoped to organization + category + declared locations. Validate the user's organization role in the backend; frontend role checks only hide irrelevant controls.
4. Application form collects category, service description, supply-authority statement, explicit supply-authority attestation, provider terms acceptance and 1–10 service locations (city/state/country).
5. Do not expose a file/evidence uploader until a private evidence storage and authorization contract exists. Do not accept arbitrary storage references from the browser as proof.
6. After submission, invalidate provider application and eligibility queries. If the API reports an already-open application conflict, refresh the organization-scoped state and show the existing application rather than asking the user to submit repeatedly.
7. Show application review reasons and evidence decisions only when the response contract authorizes their display.
8. Offerings are editable only through managed-offering endpoints. Public catalogue/detail endpoints are not draft-management APIs.
9. If approval expires, is suspended/revoked or does not cover the requested location, disable creation/publishing and explain the backend-reported reason.
10. Category activation is a separate platform launch gate. A provider may be approved while the category is not yet publicly active; explain that distinction without offering a publish action that cannot succeed.

**States**
- Loading, unavailable/retry, no provider application, application pending, needs information, approved with location scope, rejected/reapply eligibility, approval expired/suspended/revoked, no offerings, offerings loaded and partial failure.
- Do not turn API errors into empty lists.
- Keep independent application/approval and offering list failures visible independently where possible.

**Motion**
- Use the shared motion tokens only for panel transitions, status feedback and list updates.
- No animated progress implying that an application is being reviewed in real time.
- Respect reduced motion.

**Responsive and accessibility**
- Desktop: organization summary and category status can use a two-column grid; offerings use a readable list/table.
- Mobile: stack status and application cards; use a single-column editor; all actions remain visible without horizontal page scrolling.
- Every status includes text, not colour alone. Form fields have visible labels and field-level errors.
- Announce submission and asynchronous status changes through an appropriate live region.

**Backend prerequisites — delivered in Events PR #60**
- Organization-scoped application reads for active OWNER/ADMIN members.
- Current provider approval reads with category, effective status, expiry, conditions and approved locations.
- Managed offering list and managed offering detail including latest draft and attachment set.

**Remaining backend boundary:** Private provider evidence access/storage contract before evidence upload is added.

### 5.20 Vybe offering editor — `/organizer/:organizationId/vybe/offerings/new` and `/organizer/:organizationId/vybe/offerings/:offeringId/edit`

**Goal:** Create and maintain a category-correct provider offering draft without breaking published versions or implying that the listing is bookable.

**Delivery boundary:** This is a content-only draft editor. Inventory setup and publishing are deferred until organization-scoped inventory reads/lifecycle, private evidence and a backend offering-readiness contract are delivered. See the [backend provider inventory audit](https://github.com/Olexxee/Events/blob/main/docs/VYBE_PROVIDER_INVENTORY_MANAGEMENT_AUDIT.md).

**Layout**
1. Editor header with organization, category and draft/published version context.
2. Section navigation: Overview, Location, Pricing, Category details, Terms, Media and Preview.
3. Main form in a readable single column; category-specific fields appear only after category selection.
4. Action area contains Save draft and Preview only. Do not expose Publish until backend readiness confirms provider approval, category activation and category-specific usable inventory.
5. Media gallery with upload progress, retry/cancel, reorder and remove actions.

**Shared content contract**
- Title (3–140 chars) and description (30–3,000 chars).
- Location: city, state, country and optional address. New/edit forms must select a location covered by the organization's current active category approval.
- Event association: use `PROVIDER_WIDE` only. The backend stores `EVENT_SPECIFIC` and `EVENT_ASSOCIATED`, but public discovery does not currently filter by event association or event ID. Do not expose those modes until their visibility and ownership semantics are defined.
- Price amount in NGN minor units as a digit string (maximum 18 digits); currency is NGN. The backend restricts unit to PER_PERSON, PER_ITEM, PER_PACKAGE, PER_NIGHT, PER_SESSION or PER_TABLE; accommodation must use PER_NIGHT.
- Inclusions and exclusions (up to 30 each).
- Cancellation terms and fulfilment terms (20–2,000 chars each).
- Do not put uploaded media IDs in `mediaRefs`; the current API schema requires this legacy field to remain empty. Use relational media attachments.

**Category-specific fields**
| Category | Required attributes |
|---|---|
| Accommodation | Property type, room category, max occupancy, check-in time, check-out time; price unit PER_NIGHT |
| Dining | Cuisine, 1–8 service periods, minimum and maximum party size, reservation duration |
| Drinks | Package type, quantity, service window, age-restricted flag |
| Tables & lounges | Resource type, minimum and maximum occupancy, duration |
| VIP experiences | Experience type, capacity, eligibility |
| Other services | Service type, scarce resource description, fulfilment evidence description |

The category is immutable after offering creation. Do not allow a user to switch category while editing an existing offering.

**Interactions / algorithm**
1. Load the managed offering and current draft when editing. If no draft exists, use the current published content as the starting view; the first PATCH creates the next draft version.
2. For new offerings, require an active provider approval for the selected category and location before allowing creation. The backend remains authoritative for authorization.
3. Default location to an approved location; do not permit free-text locations outside the active approval set.
4. Default event association to PROVIDER_WIDE. Do not expose event-linked association modes.
5. Validate field constraints client-side; backend Zod validation remains authoritative. Map returned field errors to the relevant fields.
6. Save the initial draft through POST /vybe/offerings and later edits through PATCH /vybe/offerings/:id/draft. Preserve form values on failure.
7. Upload each media file through POST /media/upload with purpose VYBE_OFFERING; after upload, attach it through PUT /media/attachments/vybe-offerings/:offeringId using role GALLERY.
8. Preserve all existing attachments when replacing the attachment set. Enforce the backend maximum of 12 assets. Do not invent a cover role for Vybe offerings.
9. Upload and attachment are separate operations. If upload succeeds but attachment fails, retain the uploaded asset in local pending state so attachment can be retried without re-uploading.
10. Preview the exact draft content and attached media; do not preview stale published data as if it were the current draft.
11. Keep Publish hidden. A category activation flag alone is insufficient: the backend currently does not verify category-specific inventory readiness during publish. Do not imply PUBLISHED means BOOKABLE.

**States**
- Initial load, draft loaded, no draft, validation error, save pending/success/failure, upload pending/progress/cancel/failure, attachment pending/failure, provider approval expired/revoked, category not active, inventory setup unavailable and publish not yet supported.
- Do not label a saved draft as published, or a published listing as bookable.

**Motion and responsive**
- Use restrained section transitions and upload progress feedback; no animated wizard that hides form context.
- Desktop: two-column layout only where it improves field grouping; keep action controls in one horizontal row where space permits.
- Mobile: single-column fields, full-width file selection and clear progress/retry/cancel controls. Avoid vertically stacking competing primary actions.
- Respect reduced motion and maintain keyboard focus through validation, dialogs and section changes.

**Out of scope**
- Provider inventory pool, time-slot resource and accommodation allocation management until organization-scoped reads and lifecycle operations exist.
- Publish controls until the backend readiness service validates category-specific supply.
- Event-specific/event-associated offerings until public discovery semantics are defined.
- Customer holds, reservations, booking confirmation, checkout, payment, refunds and ticketing.
- Private provider evidence upload until its storage/access model is implemented.
- Editing published versions in place; edits create a new draft version.

## 6. Responsive and accessibility acceptance

Test every route at 360px, 390px, 768px, 1024px and 1440px.

- No horizontal overflow.
- Controls have a recommended 44px touch target.
- Forms remain usable at 200% zoom.
- Every field has a visible label; errors are programmatically associated with fields.
- Logical heading hierarchy and landmarks.
- Full keyboard operation, visible focus and correct focus return after dialogs/drawers.
- Contrast is measured for text, borders, controls and focus indicators.
- Status never relies on colour alone.
- Reduced-motion mode removes non-essential motion.
- Loading, empty, error, success, permission-denied and unavailable states are designed—not left to browser defaults.
- Test on a low-end Android device and a desktop browser; avoid blur-heavy effects and large animated surfaces.

## 7. Event builder — draft preview and readiness

### Authenticated draft preview

- Route: `/organizer/:organizationId/events/:eventId/preview`; it remains inside the authenticated organization workspace.
- The page loads through the managed-event endpoint, verifies the event belongs to the route organization and only previews `DRAFT` events.
- The preview reuses the same `PublicEventPresentation` component as public event detail, so content hierarchy and schedule/media treatment stay aligned.
- The preview model is an explicit allowlist: title, summary, description, format, visibility, access policy, category, schedules, public venue name/location, organization name and attached media. Exact address, access instructions, private URL, moderation metadata and organizer approval data are excluded from the presentation model.
- A persistent notice states that the preview is not published. It is not a public or shareable event URL.

### Publish-readiness algorithm

Evaluate the persisted draft against the backend's current publish contract:

1. Organizer approval: at least one organizer application for the organization has status `APPROVED`. The current `/organizer-applications/mine` endpoint is applicant-scoped; if the signed-in manager is not the applicant, show approval as unverified rather than assuming the organization lacks approval. A dedicated organization-scoped read contract is still needed for complete visibility to every owner/admin.
2. Moderation: event moderation status is `CLEAR`.
3. Schedule: at least one schedule exists and every schedule ends after it starts.
4. Venue: a venue record exists for `IN_PERSON` and `HYBRID`; `ONLINE` does not require one.

Show each check as ready, pending or requiring attention. Do not add ticket configuration or media as blockers: neither is currently required by the backend publish endpoint. The backend publish response remains authoritative. This panel is advisory and does not publish the event.

### Interaction algorithm

- Open preview only from a persisted draft in the edit route.
- Loading/error states retain a route back to the organization event list.
- If the managed read returns an event from another organization, show a not-found state; never render it.
- If the event is no longer a draft, do not render a draft preview.
- `Back to editor` returns to the saved draft editor; `Event workspace` returns to managed events.
- Preview reads do not mutate event state or create a public URL.

## 8. Design-to-implementation workflow

The first route-wide visual implementation has been merged in focused vertical slices. Do not restart with another broad visual rewrite.

1. Keep the approved Modern Nightlife palette, role-based tokens and typography pairing as the shared baseline.
2. Run visual QA at 360px, 390px, 768px, 1024px and 1440px before calling the route-wide design complete.
3. Verify contrast for actual text/control states, keyboard navigation, focus visibility, reduced motion and screen-reader landmarks.
4. Reconcile implemented interactions with the algorithms above; filter restoration and explicit-submit search are implemented. Unsaved-draft protection now covers in-app navigation and browser unload; verify it in a real browser before marking the interaction QA gate complete.
5. Add interaction tests for URL-backed discovery state, schedule ordering/timezone display, role boundaries and publish confirmation.
6. Keep one focused vertical slice per PR and merge only when latest-head CI passes.
7. Update this blueprint when an approved backend contract or product decision changes.

### Definition of done for a page

A page is not complete until:
- Its purpose and primary action are obvious.
- Desktop and mobile layouts are specified and tested.
- Every interactive control has a written state/transition algorithm.
- Loading, empty, error, success and permission states are covered.
- Backend authorization and data visibility rules are respected.
- Motion is purposeful, performant and reduced-motion safe.
- Accessibility and keyboard behaviour are verified.
- Automated tests cover the important interaction paths.
