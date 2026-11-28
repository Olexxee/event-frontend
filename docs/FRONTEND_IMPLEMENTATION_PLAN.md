# Frontend Implementation Plan

**Status:** Accepted roadmap baseline  
**Last updated:** 2026-11-28  
**Repository:** `Olexxee/event-frontend`  
**Architecture:** See [Frontend Architecture](./FRONTEND_ARCHITECTURE.md).

## Locked decisions

- Hybrid navigation: shared platform navigation plus module-specific navigation.
- Location-first event discovery with manual location selection; device location is optional.
- Separate organizer workspace with its own operational layout and navigation.

## Delivery principles

1. Ship vertical slices that work end to end rather than disconnected UI screens.
2. Keep frontend and backend responsibilities explicit; backend remains authoritative.
3. Keep payment and checkout out of the current delivery.
4. Each phase ends with typecheck, build, tests and latest-head CI verification.
5. Update this plan and README when scope or implementation status changes.

## Phase 0 — Engineering foundation

**Goal:** Make the existing shell reproducible and ready for feature work.

Scope:
- Commit the npm lockfile and standardize Node/npm usage.
- Add the agreed router and query/data-fetching dependencies only as used.
- Establish validated environment configuration and an example env file.
- Create the shared API client and normalized API error model.
- Establish global providers, route-level error handling and design tokens.
- Add lint/test tooling if absent, with scripts and CI checks.
- Document local development and deployment configuration.

Acceptance:
- Clean checkout followed by `npm ci` succeeds.
- Typecheck and production build pass.
- API base URL is configured by environment, not hardcoded.
- No feature component makes raw network requests.
- CI runs the same verification commands as local development.

## Phase 1 — Public event discovery

**Goal:** A visitor can discover published public events using backend-supported capabilities.

Scope:
- Add the consumer application shell and hybrid navigation foundation.
- Build event discovery page and reusable event cards.
- Load categories from `GET /api/v1/event-categories`.
- Load public events from `GET /api/v1/events`.
- Support city, category and text search using existing backend query parameters.
- Store filters in URL search parameters.
- Support cursor pagination using the backend response contract.
- Provide loading, empty, error and retry states.
- Provide manual location selection; optional browser geolocation is not a blocker for release.

Acceptance:
- Discovery uses real backend data, not hardcoded sample events.
- Only public API-returned events appear.
- Filters combine correctly and persist on refresh/share.
- Pagination does not duplicate or skip records under the current API contract.
- No private venue fields are requested or rendered.
- Responsive and keyboard-accessible on supported mobile and desktop sizes.

## Phase 2 — Public event details

**Goal:** A visitor can understand an event and its access requirements.

Scope:
- Integrate `GET /api/v1/events/:id` using the verified route and DTO.
- Display event description, organizer, category, format, schedules and public venue information.
- Add timezone-aware schedule presentation and multi-session status labels.
- Map access policy and backend access state to safe calls to action.
- Add not-found, unavailable, loading and error states.
- Preserve privacy boundaries for exact address, access instructions and private links.

Acceptance:
- Detail page renders only fields allowed by the public response.
- Date/time displays use the event timezone consistently.
- Access CTA reflects backend policy and does not claim authorization locally.
- Navigation back to discovery preserves filters where appropriate.

## Phase 3 — Discovery quality and backend alignment

**Goal:** Improve discovery only where data and backend support justify it.

Scope:
- Review search and filter analytics.
- Define sort modes and stable cursor semantics with backend.
- Consider server-side relevance ranking after agreeing measurable ranking signals.
- Add geospatial search only after venue coordinates, consent and backend endpoint contracts exist.
- Add search suggestions or typo tolerance only when observed usage supports them.

Acceptance:
- Ranking is applied server-side over eligible candidates.
- Filters remain hard constraints.
- Pagination is deterministic for each sort mode.
- Ranking changes are measurable and documented.
- No false claims of distance accuracy or personalization.

## Phase 4 — Identity and account

**Goal:** Establish account creation, sign-in, recovery and profile journeys against the approved identity contract.

Scope:
- Confirm backend authentication and session lifecycle before UI implementation.
- Implement sign-in/sign-up, recovery, session expiry and sign-out.
- Add account profile and preference management.
- Implement route guards as UX only; backend remains authorization authority.

Acceptance:
- No secrets stored in local storage.
- Expired/invalid sessions recover cleanly.
- Protected backend operations remain independently authorized.
- Account state is shared consistently across modules.

## Phase 5 — Organizer workspace foundation

**Goal:** Introduce a separate operational workspace.

Scope:
- Dedicated workspace shell, navigation and organization context.
- Organization switching where membership allows it.
- Organizer application status and onboarding entry points.
- Event draft list and creation/editing workflows using existing backend contracts.
- Publish action only when backend confirms organizer approval and event eligibility.

Acceptance:
- Workspace is visually and navigationally distinct from consumer experience.
- Users only see organizations they can access.
- Backend enforces organizer permissions and publishing rules.
- Draft, validation, approval and moderation states are explicit.

## Phase 6 — Vybe staged experience

**Goal:** Deliver the approved staged Vybe experience without coupling it to payment implementation.

Scope and acceptance must be defined in a separate Vybe design decision before implementation. Do not assume booking, inventory, hospitality partner or payment capabilities.

## Phase 7 — Connect

**Goal:** Deliver Connect after its product scope, moderation model and privacy rules are documented.

No social graph or messaging implementation is implied by the module name alone.

## Phase 8 — Independent commerce/payment integration

**Goal:** Integrate the separately designed payment system after non-payment modules are stable.

Requires separate architecture, security, reconciliation, refund, webhook and operational decisions. No payment provider credentials or payment state are introduced in the discovery phases.

## Immediate next PR

Create the engineering foundation PR, beginning with:
1. lockfile and reproducible installation;
2. routing/provider foundation;
3. environment configuration;
4. typed API client;
5. shared error/loading primitives;
6. tests and CI alignment.

Do not implement all later phases in this PR. After Phase 0 merges, create a separate PR for public discovery, then another for event details.
