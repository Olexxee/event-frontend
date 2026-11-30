# Frontend Implementation Plan

**Status:** Active delivery roadmap  
**Last updated:** 2026-11-30  
**Repository:** `Olexxee/event-frontend`  
**Architecture:** See [Frontend Architecture](./FRONTEND_ARCHITECTURE.md).

## Locked decisions

- Hybrid navigation: shared platform navigation plus module-specific navigation.
- Location-first event discovery with manual location selection; device location is optional.
- Separate organizer workspace with its own operational layout and navigation.
- Payments are a separate system and are deferred until non-payment modules are stable.

## Delivery principles

1. Ship vertical slices that work end to end rather than disconnected UI screens.
2. Keep frontend and backend responsibilities explicit; backend remains authoritative.
3. Keep payment and checkout out of the current delivery.
4. Each phase ends with tests, typecheck, build and latest-head CI verification.
5. Update this plan and README when scope or implementation status changes.
6. Keep one focused implementation PR open at a time; merge only after the latest PR head passes required CI.

## Current implementation snapshot

| Area | Status | Remaining work |
| --- | --- | --- |
| Application shell and hybrid navigation | Implemented | Accessibility and responsive regression coverage |
| Public event discovery | Initial slice implemented | More resilient query states and coverage |
| Public event details | Initial slice implemented | Timezone/access-state edge-case coverage |
| Browser identity | Initial slice implemented | Session outage handling and broader auth tests |
| Email verification and password recovery | UI/API integration implemented | End-to-end coverage and production email verification |
| Organizer workspace | Shell only | Organization onboarding, applications and operational workflows |
| Vybe | Placeholder | Staged scope definition and implementation |
| Connect | Placeholder | Product scope and privacy/moderation decisions |
| Payments | Deferred | Separate payment-system integration phase |

## Phase 0 — Engineering hardening

**Status:** In progress.

Scope:
- Add focused unit tests and run them in CI.
- Distinguish invalid/expired sessions from network and backend failures.
- Provide a retry path when session restoration is unavailable.
- Add and document frontend environment configuration.
- Commit a valid npm lockfile and switch CI to `npm ci`.
- Keep typecheck and production build as required gates.

Acceptance:
- A clean checkout installs deterministically with `npm ci`.
- A 401 during session restoration clears the local session.
- Network errors and 5xx responses do not silently sign users out.
- Users can retry session restoration without reloading the application.
- CI runs tests, typecheck and build on the latest PR head.

## Phase 1 — Public event discovery

**Status:** Initial slice implemented.

Remaining work:
- Verify URL persistence and composition of city, category and search filters.
- Strengthen loading, empty, error and retry state tests.
- Verify cursor pagination against backend contract edge cases.
- Maintain privacy boundaries; public discovery must never expose private venue fields.

## Phase 2 — Public event details

**Status:** Initial slice implemented.

Remaining work:
- Test timezone-aware schedule rendering and multi-session lifecycle states.
- Verify not-found, unavailable, loading and error states.
- Keep access actions informational until the backend contract supports the operation.

## Phase 3 — Discovery quality and backend alignment

**Status:** Not started.

Do not introduce client-only ranking, distance claims or geospatial filtering. Any new ranking must be server-side, deterministic across cursor pages and supported by measurable signals and backend contracts.

## Phase 4 — Identity and account

**Status:** Initial slice implemented; hardening continues in Phase 0.

Remaining work:
- Cover refresh rotation, concurrent requests, invalid sessions, service outages and sign-out failure.
- Verify recovery and verification flows against production backend behaviour.
- Add profile and preference management only after their backend contracts are defined.

## Phase 5 — Organizer onboarding and workspace

**Status:** Workspace shell only. This is the next product implementation phase after Phase 0.

Scope:
- Organization discovery/creation and membership context using existing backend contracts.
- Light organizer application flow; do not introduce excessive KYC or collect documents unless a documented risk/legal requirement exists.
- Application status and review outcomes.
- Organization switching for users with multiple memberships.
- Event draft list, creation and editing using existing backend endpoints.
- Publish action only when the backend confirms organizer approval and event eligibility.

Acceptance:
- A user can apply for organizer status through the backend-supported flow.
- Application states and decision reasons are visible.
- The frontend does not imply that organization creation alone grants publishing rights.
- The backend independently enforces organization membership, organizer approval and event publication rules.

## Phase 6 — Vybe staged experience

**Status:** Not started.

Deliver the approved staged Vybe experience without coupling it to payment implementation. Define the staged launch's exact user journeys and backend capabilities before implementation. Do not assume booking, inventory or hospitality partner capabilities.

## Phase 7 — Connect

**Status:** Deferred.

Define Connect's product scope, moderation model and privacy rules before implementation. The module name does not authorize a social graph or messaging system.

## Phase 8 — Independent commerce/payment integration

**Status:** Deferred.

Integrate the separately designed payment system only after non-payment modules are stable. Requires separate architecture, security, reconciliation, refund, webhook and operational decisions. No payment provider credentials or payment state are introduced in earlier phases.

## Immediate next work

1. Complete Phase 0, including a real npm lockfile and `npm ci`.
2. Merge only after the latest PR head passes tests, typecheck and build.
3. Start organizer onboarding as a separate focused PR after Phase 0 is merged.
