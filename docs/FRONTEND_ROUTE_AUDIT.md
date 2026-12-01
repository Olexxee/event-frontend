# Frontend Route and Capability Audit

**Verified:** 2026-12-01  
**Repository:** `Olexxee/event-frontend`  
**Baseline:** `main` at `1ec9d393982348338a0a42548a4a365fb1d79683`  
**Backend checked:** `Olexxee/Events` main  
**Purpose:** Compare implemented routes and integrations with the Product Design Blueprint, current implementation plan and backend contracts before selecting the next frontend slice.

## Executive finding

The frontend is not a blank redesign. The Modern Nightlife design direction and most current consumer, identity and event-organizer routes already exist. The correct next move is to close verified interaction gaps and build the missing provider-management journey, not redesign every existing screen from scratch.

The highest-value active feature is the Vybe provider workspace and offering editor. The required organization-scoped application, approval, managed offering list and draft detail reads were merged in Events PR #60. The provider application/status workspace and managed offering summaries were merged in event-frontend PR #35; the category-specific editor, draft resume and media manager follow next.

## 1. Route inventory

| Route | Current implementation | Audit result |
|---|---|---|
| `/` | Home page in consumer shell | Implemented; visual/responsive/accessibility QA remains |
| `/events` | Public discovery, URL filters, infinite query | Implemented; URL-to-form synchronization and pagination regression tests remain |
| `/events/:eventId` | Public detail, timezone schedules, access policy labels | Implemented; distinguish 404 from service failure and add schedule/access-state tests |
| `/login`, `/register` | Shared identity form | Implemented; session and recovery integration coverage remains |
| `/account` | Account/session view | Implemented; verify logout/cache behaviour and profile scope against backend contracts |
| `/verify-email` | Verification route | Implemented; end-to-end token/error coverage remains |
| `/forgot-password`, `/reset-password` | Recovery routes | Implemented; end-to-end recovery coverage remains |
| `/organizer` | Organization list/create | Implemented |
| `/organizer/applications` | Organizer application flow/status | Implemented; lifecycle integration coverage remains |
| `/organizer/:organizationId` | Managed events | Implemented |
| `/organizer/:organizationId/events/new` | Event draft editor | Implemented; preserve draft blocker and media regression coverage |
| `/organizer/:organizationId/events/:eventId/edit` | Event draft editor | Implemented; preserve draft blocker and media regression coverage |
| `/organizer/:organizationId/access` | Honest capability placeholder | Backend Event Access APIs exist; organizer UI is pending |
| `/organizer/:organizationId/ticketing` | Honest capability placeholder | Ticket-type and inventory APIs exist; organizer catalogue UI is pending; checkout/payment remains excluded |
| `/organizer/:organizationId/operations` | Honest capability placeholder | Backend event staff/admission operations are not ready; keep as placeholder |
| `/organizer/:organizationId/settings` | Branding manager plus capability information | Logo/cover upload works; profile and member-management UI/API remain pending |
| `/organizer/:organizationId/vybe` | Provider application/status workspace | Implemented in current slice against merged organization-scoped application, approval and offering read APIs; offering editor remains next |
| `/vybe` | Public catalogue and location/category filters | Implemented; no server pagination/text search/price/date filtering in current API |
| `/vybe/:offeringId` | Public details, media gallery, quantity/time-slot/accommodation availability | Implemented as read-only discovery; no customer hold or booking controls |
| `/connect/*` | Deferred-state placeholder | Correctly deferred; do not add social features without approved scope |
| `*` | Not-found page | Implemented |

## 2. Confirmed strengths

- The active entry point is `src/main.tsx` → `src/app/App.tsx` → `src/app/router.tsx`; the consumer and organizer shells are separate.
- The source structure broadly follows the accepted modular-monolith boundaries.
- API calls are centralized through `src/shared/api/api-client.ts`; feature API modules own endpoint functions.
- TanStack Query is used for remote state and URL parameters are used for discovery state.
- Session restoration distinguishes anonymous from service-unavailable states.
- Organizer draft editing uses React Router `useBlocker` and a `beforeunload` guard for unsaved changes.
- Event and organization media use the server-managed multipart uploader and attachment API. The frontend supports upload progress and cancellation.
- Vybe customer pages correctly distinguish indicative availability from reservation/booking and do not expose unsupported checkout controls.
- Global styles include responsive breakpoints, focus styling and reduced-motion handling. The Vybe module has an additional responsive stylesheet.
- The organizer tool placeholders clearly distinguish existing backend foundations from unfinished UI and avoid fabricated metrics.

## 3. Findings and gaps

### Resolved — Event discovery form could drift from URL state

The discovery form now keys its uncontrolled controls by `params.toString()`, so a changed search-parameter string remounts the controls with current URL values. Filter parsing and serialization are centralized in `event-discovery.utils.mjs`; only trimmed `search`, `city` and `category` fields are serialized. Node-native regression tests cover URL parsing, blanks, stable serialization, round trips and exclusion of unsupported fields.

The browser-history remount behaviour follows React Router's updated `useSearchParams` value and the keyed form. A dedicated browser-level history test remains part of later UI journey coverage; the current test suite does not include a DOM/browser harness.

### P1 — Vybe provider workspace and offering editor

The organization-scoped provider application/status workspace and managed offering summaries were merged in event-frontend PR #35. The category-specific content editor and draft media manager remain outstanding.

Backend capabilities verified:
- `POST /api/v1/vybe/provider-applications`
- `GET /api/v1/organizations/:organizationId/vybe/provider-applications`
- `GET /api/v1/organizations/:organizationId/vybe/provider-approvals`
- `GET /api/v1/organizations/:organizationId/vybe/offerings`
- `GET /api/v1/organizations/:organizationId/vybe/offerings/:id`
- `GET /api/v1/vybe/catalogue/categories/activation`
- `POST /api/v1/vybe/offerings`
- `PATCH /api/v1/vybe/offerings/:id/draft`
- `POST /api/v1/vybe/offerings/:id/publish`
- `POST /api/v1/media/upload` with purpose `VYBE_OFFERING`
- `PUT /api/v1/media/attachments/vybe-offerings/:offeringId`

The create/update/publish service requires an active category approval covering the offering's city/state/country and organization OWNER/ADMIN authority. Publishing also requires the category activation gate to be active. However, do not expose Publish yet: provider-side inventory reads/lifecycle, private evidence and an offering-readiness gate are still missing. See the [backend provider inventory audit](https://github.com/Olexxee/Events/blob/main/docs/VYBE_PROVIDER_INVENTORY_MANAGEMENT_AUDIT.md).

**Read-contract status:** Organization-scoped application, approval and managed-offering reads were closed in Events PR #60; the public category activation read was added in PR #61. The frontend must use these endpoints for provider management; it must not fall back to the applicant-scoped `mine` endpoint or public catalogue detail for draft editing.

**Safe next slice:** Build category-specific content drafts and draft-version media attachments only. Keep inventory setup and publishing controls hidden until the provider inventory management and readiness contracts are delivered.

**Evidence boundary:** Provider evidence currently uses a `storageReference` field. Do not build a document uploader or expose private evidence URLs until a dedicated private evidence storage/access contract exists.

### P1 — Organizer Guest Access UI is missing despite backend APIs

The organizer Access route is a placeholder. Backend Event Access routes provide request listing, decisions, invitation issue/revoke and grant revoke under organization/event scope. The next design should reuse these records and audit history; it must not create a second guest list or treat access grants as tickets.

Before implementation, verify response DTOs, pagination, event scoping, role requirements and audit fields. The frontend must handle request, invitation and grant lifecycles as distinct entities.

### P2 — Ticketing organizer catalogue UI is missing

The Ticketing route is a placeholder. Backend routes support managed ticket-type list/create, public ticket-type list and inventory holds/releases. The first frontend slice can cover ticket-type configuration and inventory visibility only after the exact contract is verified. Do not show sales, revenue, payments, issued tickets or attendance from catalogue/hold records.

### P2 — Organization profile and member management remain incomplete

Branding upload is integrated. Profile editing, public contact details, member invitation/removal/role management and organization activity history require API contract verification; do not invent endpoints.

### P2 — Event detail error states need finer classification

The public event detail currently renders a common error presentation for all query failures. The blueprint calls for distinct not-found and service-unavailable states. Map 404 separately from network/5xx and retain a retry action only where retry can help.

### P2 — Automated UI journey coverage is absent

The repository currently has four Node-native test files covering event-time utilities, session error classification, Vybe discovery utilities and Vybe provider application/approval state rules (30 test cases by source inspection). There are no React component interaction or browser end-to-end test dependencies/scripts in `package.json`.

Current CI runs `npm ci`, `npm test`, `npm run typecheck` and `npm run build`. It does not currently run lint, browser E2E or automated accessibility checks. Do not report those as enforced gates until configured.

Add UI tests in a deliberate sequence: URL filter state, event details/timezone, auth lifecycle, organizer draft/publish, media attachment, then provider and access workflows. Select a browser-test framework only when the first high-value end-to-end suite is scoped; do not add dependencies speculatively.

### P3 — Source cleanup and maintainability

- `src/App.tsx` is a legacy static page and is not imported by the active entry point. Remove it after confirming no deployment/build references remain.
- `src/styles.css` is a large global stylesheet (about 2,260 lines). Keep it for now; split by shell/module only when ownership boundaries and repeated edits justify it.
- Several feature pages are large files. Avoid mechanical splitting; extract components when they have independent behaviour, meaningful reuse or test boundaries.
- The Vybe stylesheet already demonstrates module-level separation. Keep global tokens and shared primitives in the shared layer.

## 4. Recommended topological implementation order

The next work is intentionally sequenced by prerequisites. The two organizer workstreams are not interchangeable because the Vybe provider editor has additional missing backend read contracts.

```mermaid
flowchart TD
  A[Existing auth and organization context] --> B[Provider application/status UX]
  C[Backend org-scoped application and approval read APIs] --> B
  B --> D[Provider eligibility and approved-location state]
  E[Backend managed offering list/detail read APIs] --> F[Offering list and draft resume]
  D --> F
  F --> G[Category-specific offering editor]
  H[Shared media uploader and Vybe attachment API] --> I[Draft media manager]
  G --> I
  I --> J[Preview and publish flow]
  K[Category activation and provider approval] --> J
  J --> L[Public Vybe detail regression]

  M[Managed event list and Event Access APIs] --> N[Organizer Guest Access UI]
  O[Ticketing managed type APIs] --> P[Organizer Ticket Catalogue UI]
```

### Ordered backlog

| Priority | Slice | Prerequisites | Acceptance outcome |
|---|---|---|---|
| 0 | Offering editor and draft resume | Provider eligibility + merged managed offering list/detail + create/update APIs | Providers can create, resume and edit category-correct drafts |
| 1 | Vybe offering media manager and publish | Shared upload/attachment APIs; draft editor; activation status | Media attaches to the draft version; publish state is backend-confirmed; published versions remain immutable |
| 2 | Organizer Guest Access UI | Event Access DTO and permission contract | Requests, invitations and grants are managed as distinct audited records |
| 3 | Organizer Ticket Catalogue UI | Ticketing DTO and permission contract | Ticket types and inventory holds are visible/configurable without implying sales or payments |
| 4 | Responsive/accessibility and journey QA | Completed slices | High-risk journeys pass browser, keyboard, screen-reader and responsive checks |


A small URL-state fix can ship independently. Keep one focused implementation PR open at a time, consistent with the repository delivery rule.

## 5. Explicitly deferred

- Vybe customer booking, checkout and payment until the trusted Commerce/Payments integration is available.
- Accommodation booking conversion until its separate multi-night booking design is approved.
- Event ticket purchase, payment, ticket issuance and admission scanning until their respective contracts are available.
- Event Operations UI until event-scoped staff/admission backend workflows exist.
- Connect social graph, messaging or feed until purpose, privacy, safety and moderation are approved.
- Provider evidence document upload until private storage and access control are designed.

## 6. Audit limitations

This audit compares repository source, route definitions, existing project documents and backend route/service contracts. It does not claim a live browser visual inspection, real-device accessibility certification, production API smoke test or user research. Those are explicit QA tasks, not inferred from source code.
