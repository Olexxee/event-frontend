# Work To Do — Functional Audit and Delivery Backlog

**Status:** Active backlog; source-level audit findings recorded 2026-12-02  
**Repositories:** `Olexxee/event-frontend` and `Olexxee/Events`  
**Rule:** A feature is not complete because a route, button, or API endpoint exists. Completion requires a verified end-to-end user outcome, authorization, failure handling, tests and documentation.

This document is the working queue. Update the status and evidence as each item is audited or implemented. Do not mark production behaviour verified from source inspection or CI alone.

## 1. Current organizer dashboard findings

### P1 — Authorization and lifecycle

- [ ] **Define and enforce the email-verification policy.** Source inspection shows the access-token authentication path returns the account's verification state but does not itself reject unverified accounts. Decide which actions require verified email (at minimum evaluate organizer application submission and event publishing); enforce the decision in backend services/middleware, not only in the UI. Preserve limited onboarding/read access if intended. Add tests for verified/unverified accounts at each protected action.
- [ ] **Complete organizer application lifecycle.** Review current application statuses and transitions, including NEEDS_INFORMATION, SUSPENDED and REVOKED. Define authorized actors, transition rules, reasons, notifications, audit events and the effect of each state on publishing. Do not expose controls until backend contracts exist.
- [ ] **Make organizer eligibility visible in the workspace.** Display account verification, organization membership/role, application decision and publishing eligibility as separate states. Do not conflate organization ownership with organizer approval.
- [ ] **Connect publishing readiness to the publish journey.** Provide clear preflight guidance from the event workspace and preview, then treat the publish endpoint response as authoritative. Handle stale readiness, conflicts and backend rejection without claiming publication prematurely.

### P1 — Draft integrity

- [ ] **Add optimistic concurrency to event draft updates.** Introduce a revision/version precondition and a conflict response so stale editors cannot silently overwrite newer schedules, venue or content.
- [ ] **Verify full draft round-trip.** Test create, reload, edit, save, media attach/reorder/remove, preview, publish and retry after API failure. Confirm that saved form values survive validation and network errors.
- [ ] **Verify schedule and venue edge cases.** Include daylight-saving transitions, invalid/nonexistent local times, timezone changes, multiple schedules, online/in-person/hybrid formats and private venue field redaction.

### P2 — Workspace completeness

- [ ] **Paginate managed events.** The current frontend/backend contract is capped at 100 results. Add stable cursor pagination, explicit loaded/total counts where supported, filters and deterministic ordering.
- [ ] **Implement organizer Guest Access UI.** First verify Event Access DTOs, pagination, organization/event scoping, permissions, invitation lifecycle, grant lifecycle and audit fields. Keep requests, invitations and grants distinct; an access grant is not a ticket.
- [ ] **Implement organizer Ticket Catalogue UI.** Verify managed ticket-type and inventory contracts. Show configuration and inventory only where supported; do not invent sales, revenue, orders, payment, issued-ticket or attendance data.
- [ ] **Implement organization profile and member management.** Verify APIs before building edit profile, contact details, invitations, role changes, member removal and activity history. Organization roles must remain separate from event-scoped staff permissions.
- [ ] **Implement Event Operations only after backend support exists.** Define event-scoped staff assignment/revocation, admission validation, duplicate-scan protection, offline behaviour, exception handling and audit history before exposing controls.

### P2 — UI quality and verification

- [ ] Add browser-level journeys for sign-in/session restore, organizer onboarding, organization switching, draft creation/editing, media management, preview and publishing.
- [ ] Add explicit 401/403/404/409/422/429/5xx and offline/network failure coverage where relevant.
- [ ] Verify keyboard navigation, focus management, screen-reader labels, responsive layouts, reduced motion and touch targets on real browser viewports.
- [ ] Distinguish not-found from service-unavailable states on public event detail pages.
- [ ] Verify query-cache invalidation after organization, application, event and media mutations.
- [ ] Add lint, browser E2E and automated accessibility checks only after selecting and configuring the appropriate tooling; current CI's test/typecheck/build success does not imply these checks exist.

## 2. Functional audit programme — whole product

Audit each capability against the same checklist:

1. **User outcome:** what task can a real user complete?
2. **Entry and permissions:** who can reach it, and who is denied?
3. **Contract:** exact request/response, validation, ownership scope and state transitions.
4. **State machine:** loading, empty, success, pending, failure, retry, cancellation and terminal states.
5. **Integrity:** idempotency, concurrency, duplicate actions, auditability and recovery.
6. **Privacy/security:** data minimization, private-field redaction, authorization and abuse limits.
7. **Tests:** unit, API integration and browser journey coverage proportionate to risk.
8. **Production evidence:** safe smoke test and observed result; do not infer this from CI.

### Product capability inventory

| Capability | Current source-level position | Functional audit still required |
|---|---|---|
| Identity and sessions | Registration, login, refresh-cookie restoration, logout and account status implemented | Token rotation/reuse, expiry, revoked sessions, email verification, password recovery, rate limits and multi-tab behaviour |
| Public event discovery | Search/filter, URL state, category/city filters and event cards implemented | Pagination/infinite loading, browser history, empty/error states, query correctness and mobile usability |
| Public event details | Detail, schedules, access-policy labels and media presentation implemented | 404 vs 5xx, schedule timezone display, visibility/access states, private data leakage and stale/unpublished event behaviour |
| Organizer onboarding | Organization create/list and organizer application flow implemented | Ownership, duplicate submissions, review transitions, NEEDS_INFORMATION response, suspension/revocation and verified-email policy |
| Organizer event management | Managed list, draft editor, preview and publish handoff implemented | 100-item cap, stale updates, publish preflight, retry/idempotency, moderation rejection and full journey |
| Media and branding | Server-managed upload and attachment workflows integrated | File content validation, limits, cancellation/cleanup, orphan cleanup, cross-organization isolation, replacement races and delivery authorization |
| Guest access | Backend foundation; organizer UI is a placeholder | Request/invitation/grant lifecycle, event scoping, permissions, expiry, revoke and audit |
| Ticketing | Backend catalogue/inventory foundations; organizer UI is a placeholder | Ticket type lifecycle, capacity correctness, hold expiry/release, concurrency, idempotency and separation from payment |
| Event operations | Not ready; UI is a placeholder | Staff scope, admission credential validation, duplicate scans, offline/retry behaviour, manual exceptions and audit |
| Vybe customer discovery | Public catalogue, detail and read-only availability flows implemented | Search/filter completeness, timezone/date boundaries, stale availability, privacy and responsive journeys |
| Vybe provider workspace | Application/status and managed offering summaries implemented; category-specific editor/inventory/publish not complete | Approval/location eligibility, draft versioning, media, inventory modes, private evidence and publish readiness |
| Commerce and payments | Deliberately separate/deferred | Contract boundary, reconciliation, refunds, order/payment state, webhook authenticity and idempotency before integration |
| Notifications/email | Identity email workflows exist | Provider configuration, delivery failures, retries, templates, verification resend limits and observable delivery status |
| Platform administration/moderation | Backend review/moderation foundations exist | Role provisioning, least privilege, reviewer audit, moderation queue, appeals and production bootstrap-admin lifecycle |
| Connect | Deferred | No implementation until product purpose, privacy, abuse controls and moderation scope are approved |

## 3. Audit execution order (dependency-aware)

```mermaid
flowchart TD
  A[Inventory routes, APIs and state machines] --> B[Identity and authorization audit]
  B --> C[Organization and organizer lifecycle]
  C --> D[Event draft integrity and publishing]
  D --> E[Media and branding]
  E --> F[Guest access]
  E --> G[Ticket catalogue and inventory]
  F --> H[Event operations]
  G --> I[Commerce integration design]
  J[Public discovery and event detail] --> K[Browser journey and accessibility QA]
  D --> K
  H --> K
```

Recommended sequence:

1. Identity/session + authorization policy.
2. Organization membership + organizer application lifecycle.
3. Event creation/editing + publish eligibility and concurrency.
4. Media upload/attachment + privacy.
5. Public discovery and event detail journeys.
6. Guest access.
7. Ticket catalogue and inventory.
8. Vybe provider lifecycle and customer availability regression.
9. Event operations, only after backend contracts are ready.
10. Notifications, moderation/admin and production readiness.
11. Commerce/payment integration as a separate system after non-payment journeys are stable.

## 4. Audit evidence and delivery rules

- Record each finding with severity, exact repository/path or endpoint, reproducible scenario, expected behaviour, actual behaviour and test evidence.
- Distinguish **source verified**, **automated test verified**, **browser verified** and **production smoke-tested**.
- Do not call a UI placeholder a feature, an endpoint a complete workflow, a passing build a functional test, or an approval record proof of email verification.
- Backend authorization is authoritative. Frontend guards improve UX but are never security boundaries.
- Do not invent APIs or show unsupported metrics/actions.
- Keep payments separate; do not block non-payment dashboard work on a payment UI.
- Implement one dependency-cohesive slice at a time. Update this backlog and the relevant architecture/interaction document in the same change.
- Keep one focused implementation PR open at a time. Merge only after the latest PR head passes the required CI checks and the diff has been reviewed.
- No production data mutation or verification bypass as a substitute for testing. Use seeded/test identities and auditable workflows.

## 5. Known audit limitations

The 2026-12-02 dashboard audit was based on repository source and API/service contracts. It did not perform a live browser session, full API integration run, production smoke test, real-device accessibility audit or end-user research. These remain open evidence tasks.
