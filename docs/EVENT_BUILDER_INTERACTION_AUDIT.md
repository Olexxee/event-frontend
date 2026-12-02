# Event Builder — Interaction Audit

**Status:** Audit complete; guided sections, authenticated preview and publish-readiness summary implemented; browser verification remains pending  
**Date:** 2026-12-02  
**Repository:** `Olexxee/event-frontend`  
**Backend:** `Olexxee/Events`  
**Scope:** Organizer onboarding handoff, managed-event list, create/edit draft, media attachment, preview and publish handoff.

This audit records behaviour visible in the current frontend and backend source. It is not a claim that a live browser journey or production account was exercised.

## 1. User outcome

An approved organizer should be able to create an event draft, understand what information is needed, save and resume safely, add media, inspect the public-facing result, correct issues, and publish only after the backend accepts it.

The flow must distinguish these separate outcomes:

- **Draft saved:** the backend persisted an editable draft.
- **Previewed:** the organizer inspected a rendering of the saved draft; it is not public.
- **Published:** the backend accepted the publish command and returned the published event.
- **Admission configured:** ticket/access products may be configured independently. This is not implied by publication.
- **Paid / admitted:** not represented by this builder and must not be claimed without the independent commerce and admission contracts.

## 2. Current interaction map

```mermaid
flowchart TD
  A[Sign in] --> B[Organizer overview]
  B --> C[Create or select organization]
  C --> D[Submit organizer application]
  D --> E[Review status]
  E -->|Approved| F[Organization workspace]
  F --> G[Managed events]
  G --> H[Create event]
  H --> I[Fill four long-form sections]
  I --> J[Save draft]
  J --> K[Edit draft]
  K --> L[Upload cover and gallery]
  L --> R[Preview saved draft]
  R --> S[Review readiness checks]
  S --> M[Return to editor or event list]
  M --> N[Confirm publish]
  N --> O[Backend eligibility checks]
  O -->|Accepted| P[Published]
  O -->|Rejected| Q[Show backend error]
```

### Current routes

| Route | Purpose | Current behaviour |
|---|---|---|
| `/organizer` | Organization overview | Lists memberships and creates an organization |
| `/organizer/applications` | Organizer application | Submits and displays application status/reason |
| `/organizer/:organizationId` | Managed events | Lists up to 100 events, summary counts, draft edit and publish |
| `/organizer/:organizationId/events/new` | Create draft | One long form with four sections; creates a draft |
| `/organizer/:organizationId/events/:eventId/edit` | Edit draft | Hydrates a draft, updates it, exposes media manager and links to preview |
| `/organizer/:organizationId/events/:eventId/preview` | Draft preview | Authenticated preview of saved draft with a public-safe projection and advisory readiness checks |

## 3. Verified current capabilities

### Organizer onboarding
- Organization list/create is connected to the backend.
- Organization creation grants OWNER membership, not organizer approval.
- Organizer applications are submitted for an organization the user owns.
- The frontend displays submitted/review/decision states and decision reasons.
- The backend currently supports application submission, queue listing and approve/reject decisions.
- The frontend displays NEEDS_INFORMATION, SUSPENDED and REVOKED states, but no corresponding applicant response or recovery action is present in the verified flow.

### Event draft editor
- Active event categories are loaded before the form is shown.
- The form captures title, slug, category, summary, description, format, visibility, access policy, experience level, timezone, one or more schedules and venue fields.
- Slugs are generated from title until the user edits the slug.
- Local schedule inputs are converted using the selected IANA timezone. Nonexistent local times are rejected by the helper.
- Create and edit use backend POST/PUT operations. Draft validation errors preserve the current form values.
- Unsaved changes are guarded for in-app navigation and browser unload.
- Creating a draft navigates to the edit route; media management is available only after the draft has an ID.
- Media upload is server-managed. Cover and gallery attachment changes are persisted through the attachment API.
- The editor remains a long form, but it now has in-page section navigation and a saved-draft preview action. The preview uses the shared public event presentation and omits private venue fields.

### Publish
The managed-event list offers Publish only for DRAFT events and requires explicit confirmation. The backend independently checks:
- active OWNER/ADMIN membership and active organization;
- organizer application approval;
- moderation status CLEAR;
- at least one valid schedule;
- venue presence for IN_PERSON and HYBRID events.

The publish endpoint does not require ticket configuration or event media. The frontend must not invent either as a publication blocker. A successful publish must be confirmed from the backend response.

## 4. Findings and risks

| Priority | Finding | Evidence / consequence | Required response |
|---|---|---|---|
| High | Successful create-save could trip the dirty-navigation blocker | Addressed in the first implementation slice: the editor clears dirty state after confirmed save and bypasses the blocker only for the save-driven route transition. Browser journey verification remains pending. | Keep the regression covered in the future component/browser test layer. |
| High | No saved-draft preview | Resolved in the current implementation: the authenticated preview loads the managed draft, verifies organization ownership and draft status, and reuses public presentation through an explicit public-safe projection. | Keep the route authenticated; add browser coverage for organization mismatch, non-draft state and private-field exclusion. |
| High | Publish blockers are discovered late | The user can reach Publish from the event list and only then receive backend eligibility errors. | Show a readiness summary before confirmation, based only on known backend checks. Server remains authoritative. |
| Medium | The editor has limited progress orientation | In-page anchors now expose the five editor sections without forcing a linear wizard. Completion state and field-level validation are still absent. | Add field/section validation and consider a truthful completion summary after the form validation contract is explicit. |
| Medium | Timezone changes can reinterpret all existing wall-clock values | Helper text warns, but no explicit acknowledgement is requested. The timezone uses browser-supported IANA suggestions, validates before applying, and requires explicit acknowledgement before changing the timezone of existing schedule values. | Implemented: provide timezone suggestions, validate the selected IANA identifier, and require explicit confirmation that wall-clock values remain unchanged while UTC instants change. Reject DST gaps and repeated local times rather than silently guessing. |
| Medium | Custom validation is mainly a form-level error | Some native constraints exist, but conversion/venue errors are shown in a general alert rather than next to the relevant field. | Map validation failures to fields/sections, associate errors programmatically and focus the first invalid field. |
| Medium | Managed event count can be misleading | Backend `listManagedEvents` returns at most 100 records and has no pagination/count contract. | **Resolved in this slice:** label the metric “Loaded events” and disclose that counts cover only the loaded result set (maximum 100). |
| Medium | Event cards ignore attached cover media | Cards previously rendered generic category/status artwork despite media being present in the managed event DTO. | **Resolved in this slice:** render the first usable IMAGE attachment with role `COVER`; retain the existing category artwork when no usable cover URL exists. |
| Medium | No component/browser journey test layer is configured | Package scripts use Node's built-in test runner; there is no React component test or browser automation dependency in the current package manifest. | Keep existing fast Node tests; add a minimal component/browser layer only when this interaction slice is implemented and CI cost is understood. |
| Low | Visibility and access policy are not explained | Both controls include an INVITATION_ONLY value, but their distinct effect is not explained in the form. | Add concise descriptions and test supported combinations against backend semantics. |
| Low | Media is a second step after initial draft creation | This is intentional: attachment requires a persisted event ID. It adds a save-and-continue transition. | Keep the dependency explicit; show a clear next step after draft creation and retain a direct resume path. |

## 5. Important engineering constraints

### Do not add autosave yet
The current draft update endpoint is a full event update (`PUT /managed/events/:id`), not a partial field patch. There is no verified optimistic concurrency/version contract for concurrent editor sessions. Background autosave could overwrite newer values or race with explicit saves.

Keep an explicit **Save draft** action for the first redesign. A future autosave proposal requires a partial-update or version-precondition contract, conflict handling and clear recovery semantics.

### Keep preview private
The public event detail endpoint only returns PUBLISHED, PUBLIC and moderation-CLEAR events. A draft preview must use an authenticated managed-event read, remain under the organization route, and render only public-safe fields. Exact address, access instructions and private URL must never enter the public preview model.

### Keep readiness honest
The readiness summary may report only verified rules:
- organizer approval;
- moderation status;
- valid schedule;
- venue requirement for in-person/hybrid.

Required event content is already validated when saving the draft. Media and ticket configuration are not current backend publish requirements. Do not label a client-side checklist as final approval.

### Keep commerce separate
Publishing an event does not configure ticket inventory, create a sale, issue admission or confirm payment. Those are separate modules and contracts.

## 6. Target interaction model

Use a **guided multi-section builder**, not a forced linear wizard.

1. Keep all sections on one route and preserve all entered values when navigating between sections.
2. Add a compact section index: Details, Access, Schedule, Venue, Media, Review.
3. Allow direct navigation to any section. Show section state as Not started, Needs attention or Ready; do not imply backend approval.
4. Keep Save draft available from the header/footer. On mobile, use a compact bottom action area that does not cover controls.
5. Saving creates/updates the draft. After first creation, transition to the edit route and explicitly clear dirty state before navigation.
6. Add media only after a persisted draft exists. Preserve upload retry without re-upload when the asset upload succeeded but attachment failed.
7. Add a private Preview action for the saved draft. Preview must distinguish “Preview — not published” from the live public event.
8. Add a publish-readiness panel based on saved backend data. Show exact blockers and keep Publish disabled or unavailable until known blockers are clear; the server still performs the final checks.
9. Publishing requires a separate confirmation and a successful backend response before showing Published.
10. Preserve the existing route organization context, role boundaries, private venue data, reduced-motion and dirty-navigation protections.

## 7. Dependency graph and topological order

Nodes:
- A — Confirm event domain semantics and backend publish contract.
- B — Fix create-save dirty-state transition.
- C — Extract shared public event presentation into reusable components.
- D — Define safe managed-draft preview model and route.
- E — Define readiness selector from persisted event + approved organizer status.
- F — Add section navigation/progress and field-level validation.
- G — Integrate saved-draft media state and event cover card.
- H — Add interaction/component tests and browser journey coverage.
- I — Update blueprint and verify responsive/accessibility behaviour.

Edges:
- A -> D, A -> E
- B -> F
- C -> D
- D -> E
- F -> H
- G -> H
- E -> H
- H -> I

Valid topological sequence:
1. A + B (contract audit and dirty-state regression are independent).
2. C + F (presentation extraction and editor navigation can proceed in parallel only after their file/component ownership is agreed).
3. D + G (preview and media/card presentation).
4. E (readiness panel against verified data).
5. H (integrated interaction and browser tests).
6. I (responsive, accessibility and release verification).

Critical path: A -> C -> D -> E -> H -> I.

## 8. Acceptance criteria for the implementation phase

- [ ] User can move between builder sections without losing input.
- [ ] User can save at any point after required draft fields are valid.
- [ ] First save navigates to the persisted edit route without a false discard prompt.
- [ ] Failed saves retain all values and show actionable field/section errors.
- [x] Timezone is validated against browser-supported IANA identifiers and changing it after schedules exist requires acknowledgement.
- [x] Schedule conversion rejects nonexistent and ambiguous local times; repeated-hour times are never silently assigned an offset.
- [ ] Media upload/attachment retry does not duplicate uploads unnecessarily.
- [x] Draft preview is authenticated, private and visually consistent with public event detail.
- [x] Private venue fields are excluded from preview/public-facing data.
- [x] Readiness checks match backend publish rules; no ticket/media requirement is invented.
- [ ] Publish result is taken from the backend response.
- [x] Event list count does not claim a total when only a capped page is loaded; the UI labels it as loaded results and states the 100-event cap.
- [x] Cover image is used when available; fallback remains accessible and decorative cover images do not duplicate the adjacent event title for assistive technology.
- [ ] Keyboard navigation, focus, errors, 200% zoom, reduced motion and 360/390/768/1024/1440px layouts are verified.
- [ ] Tests cover create-save navigation, validation, timezone, preview privacy and publish failure/success states.

## 9. References

- [Current editor](../src/modules/organizer/EventEditorPage.tsx)
- [Managed events](../src/modules/organizer/ManagedEventsPage.tsx)
- [Media manager](../src/modules/organizer/EventMediaManager.tsx)
- [Frontend API adapter](../src/modules/organizer/organizer.api.ts)
- [Backend event routes](https://github.com/Olexxee/Events/blob/main/src/modules/events/events.routes.ts)
- [Backend event validation](https://github.com/Olexxee/Events/blob/main/src/modules/events/events.validators.ts)
- [Backend event persistence and publish rules](https://github.com/Olexxee/Events/blob/main/src/modules/events/events.db.ts)
- [W3C multi-page form guidance](https://www.w3.org/WAI/tutorials/forms/multi-page/)
- [USWDS complex form progress guidance](https://designsystem.digital.gov/patterns/complete-a-complex-form/progress-easily/)

## 10. Change log

- 2026-12-02: Audited current organizer onboarding, event list, draft editor, media manager and backend publish contract. Recorded current behaviour, gaps, risks, target interaction model and dependency order.

- 2026-12-02: First implementation slice adds in-page section anchors, disables editable fields while a save is pending, and prevents the post-create navigation from being treated as an unsaved discard. CI and browser verification pending.
- 2026-12-02: Extracted shared public event presentation and added an authenticated organization-scoped draft preview with an explicit public-safe projection. Added advisory readiness checks for organizer approval, moderation, schedule and venue. Browser verification remains pending.\n- 2026-12-02: Added supported IANA timezone suggestions, explicit timezone-change acknowledgement, and strict rejection of nonexistent or ambiguous local times.
- 2026-12-02: Managed event cards now use the first usable cover image attachment, with the existing category artwork as fallback. Event counts are explicitly labelled as loaded results and disclose the endpoint's 100-event cap. Added selector unit tests; browser verification remains pending.
