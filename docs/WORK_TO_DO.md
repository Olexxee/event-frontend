# Work To Do — Functional Audit and Delivery Backlog

**Status:** Active backlog; source-level audit findings recorded 2026-12-02  
**Repositories:** `Olexxee/event-frontend` and `Olexxee/Events`  
**Rule:** A feature is not complete because a route, button, or API endpoint exists. Completion requires a verified end-to-end user outcome, authorization, failure handling, tests and documentation.

This document is the working queue. Update the status and evidence as each item is audited or implemented. Do not mark production behaviour verified from source inspection or CI alone.

## 1. Current organizer dashboard findings

### P1 — Authorization and lifecycle

- [ ] **Define and enforce the email-verification policy.** Source inspection shows the access-token authentication path returns the account's verification state but does not itself reject unverified accounts. Decide which actions require verified email (at minimum evaluate organizer application submission and event publishing); enforce the decision in backend services/middleware, not only in the UI. Preserve limited onboarding/read access if intended. Add tests for verified/unverified accounts at each protected action.
- [ ] **Complete organizer application lifecycle.** Review current application statuses and transitions, including NEEDS_INFORMATION, SUSPENDED and REVOKED. Define authorized actors, transition rules, reasons, notifications, audit events and the effect of each state on publishing. Do not expose controls until backend contracts exist.
- [x] **Make organizer eligibility visible in the workspace.** The organization overview now reads the backend dashboard contract and displays account verification, membership role, latest application decision, publishing eligibility and backend blocking reasons as separate states. Event-specific publish validation remains authoritative.
- [ ] **Connect publishing readiness to the publish journey.** Provide clear preflight guidance from the event workspace and preview, then treat the publish endpoint response as authoritative. Handle stale readiness, conflicts and backend rejection without claiming publication prematurely.

### P1 — Draft integrity

- [ ] **Add optimistic concurrency to event draft updates.** Introduce a revision/version precondition and a conflict response so stale editors cannot silently overwrite newer schedules, venue or content.
- [ ] **Verify full draft round-trip.** Test create, reload, edit, save, media attach/reorder/remove, preview, publish and retry after API failure. Confirm that saved form values survive validation and network errors.
- [ ] **Verify schedule and venue edge cases.** Include daylight-saving transitions, invalid/nonexistent local times, timezone changes, multiple schedules, online/in-person/hybrid formats and private venue field redaction.

### P2 — Workspace completeness

- [ ] **Paginate managed events.** The current frontend/backend contract is capped at 100 results. Add stable cursor pagination, explicit loaded/total counts where supported, filters and deterministic ordering.
- [x] **Implement organizer Guest Access UI.** Event-scoped Requests, Invitations and Access grants workspace merged in [frontend PR #46](https://github.com/Olexxee/event-frontend/pull/46). Backend invitation delivery uses the encrypted outbox in [Events PR #66](https://github.com/Olexxee/Events/pull/66). Browser-level lifecycle QA and production-safe smoke testing remain outstanding.
- [x] **Implement organizer Ticket Catalogue UI.** Event-scoped catalogue, immutable versioning, sales rules, lifecycle, audited capacity adjustments and private hold inspection merged in [frontend PR #47](https://github.com/Olexxee/event-frontend/pull/47), against backend [Events PR #72](https://github.com/Olexxee/Events/pull/72). Exact-head frontend CI passed in [run #151](https://github.com/Olexxee/event-frontend/actions/runs/46976725298). Browser QA and production smoke testing remain outstanding.
- [ ] **Implement organization profile and member management.** Verify APIs before building edit profile, contact details, invitations, role changes, member removal and activity history. Organization roles must remain separate from event-scoped staff permissions.
- [x] **Implement public ticket selection preview.** Merged in [frontend PR #48](https://github.com/Olexxee/event-frontend/pull/48), exact-head CI [run #153](https://github.com/Olexxee/event-frontend/actions/runs/46980099992) passed. Guest browsing is limited to PUBLIC + OPEN; restricted events require sign-in/access grants. Quantity and NGN subtotal are local preview only; no holds, orders or checkout.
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
| Guest access | Backend lifecycle foundation plus paginated organizer read APIs; organizer UI is a placeholder | Secure invitation delivery, route-level authorization, lifecycle race/expiry coverage and complete browser journeys |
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


## 6. Organizer module dependency audit — Guest Access (2026-12-02)

**Audit status:** Source reviewed across frontend and backend; not browser- or production-verified.  
**Frontend:** `src/modules/organizer/OrganizerToolPages.tsx` currently renders an implementation-status placeholder for Guest Access.  
**Backend:** `src/modules/event-access/event-access.routes.ts`, `event-access.controller.ts`, `event-access.service.ts`, `event-access.db.ts`, validators, Prisma models and `tests/event-access.integration.test.ts`.

### 6.1 Verified backend foundation

- Public/authenticated user flows: submit an access request, inspect own access state, withdraw a pending request, accept/decline an invitation.
- Organizer flows: list submitted requests, approve/reject with a required reason, issue an invitation, revoke a pending invitation, revoke an active invitation/request grant with a required reason.
- Platform-only intervention: place/release an event access hold and revoke a grant.
- Organizer mutation/read authorization checks active OWNER/ADMIN membership, active organization status, active organizer approval and event-to-organization ownership.
- Event access additionally checks event lifecycle, organization status, organizer approval, moderation state, active platform hold and event schedule expiry.
- Request submission serializes concurrent submissions for the same event/user pair with a PostgreSQL advisory transaction lock.
- Mutations generally write audit records and outbox messages in the same database transaction.
- Invitation tokens are random, persisted as SHA-256 digests, single-use by status transition, and bound to the intended authenticated recipient account.
- Merged in Events PR #64: organizer request, invitation and access-grant lists are event-scoped and cursor-paginated; list responses omit token digests.
- Merged in Events PR #66: invitation tokens are encrypted in the transactional outbox, raw tokens are no longer returned to organizer clients, and a shared email dispatcher exposes QUEUED/SENT/FAILED delivery state with bounded retries and audited manual resend.
- The merged PR's PostgreSQL integration suite verifies request pagination, invitation listing, grant listing and the distinction between an active grant and checkout eligibility. The exact final PR head passed Prisma validation, migrations, typecheck, lint, formatting, all tests and build.
- Access grant, invitation and request are separate persisted models and must remain separate in the UI.
- Evidence level: source verified and automated PostgreSQL integration verified; no browser journey or production smoke test has been performed.

### 6.1.1 Merged organizer read contracts — Events PR #64

The backend read contracts are now available:

| Purpose | Endpoint | Query |
|---|---|---|
| Pending access requests | `GET /organizations/:organizationId/events/:eventId/access-requests` | `limit` (default 25, max 100), opaque `cursor` |
| Invitations | `GET /organizations/:organizationId/events/:eventId/invitations` | `limit`, `cursor`, optional `status` |
| Access grants | `GET /organizations/:organizationId/events/:eventId/access-grants` | `limit`, `cursor`, optional `status` |

Each response contains its resource collection and `pageInfo: { hasMore, nextCursor }`. Treat `nextCursor` as opaque; do not decode or construct it. Invitation status filters include PENDING, ACCEPTED, DECLINED, EXPIRED and REVOKED. Grant filters include ACTIVE, REVOKED and EXPIRED.

All three endpoints require an active OWNER/ADMIN membership, active organization, active organizer approval and event ownership by that organization. The list DTOs do not expose invitation token digests. Merged Events PR #66 removes raw invitation tokens from organizer responses. Encrypted token material is held in the transactional outbox and dispatched through the shared email service; SENT means accepted by the provider, not confirmed inbox delivery.

### 6.2 Findings / gaps

| Priority | Finding | Evidence / consequence | Required resolution |
|---|---|---|---|
| P1 — resolved in Events PR #64 | No organizer list endpoint for invitations or grants | Added event-scoped, owner/admin-authorized invitation and access-grant list endpoints with bounded pagination; token digests are excluded from responses. | Frontend list integration is implemented in the current branch; browser and production verification remain. |
| P1 — resolved in Events PR #66 | Invitation delivery is not proven | Raw tokens are no longer returned to the organizer. AES-256-GCM encrypted token material is stored in the transactional outbox; the shared dispatcher sends invitation email and records QUEUED/SENT/FAILED, with bounded retry and audited manual resend. | Frontend delivery-state display is implemented in the current branch. Provider acceptance is not inbox delivery; retain this distinction. |
| P1 — partially resolved in Events PR #64/#66 | Lifecycle test coverage is incomplete | PostgreSQL integration coverage verifies request pagination, invitation visibility, grant visibility and checkout-eligibility semantics. Secure delivery and resend are implemented, but controller authorization, expiry-worker behaviour and lifecycle races remain unproven. | Add route-level authorization and race/expiry tests; cover outbox delivery/retry and invitation expiry before production sign-off. |
| P1 — resolved in Events PR #64 | Request list is capped at 100 with no pagination | Replaced the fixed 100-row result with bounded cursor pagination, deterministic `createdAt`/ID ordering, a default page size of 25 and a maximum of 100. | Frontend must preserve the opaque cursor and event scope when loading subsequent pages. |
| P2 | No organizer summary/read model | Dashboard cannot show counts for pending requests, pending invitations or active grants without multiple ad hoc queries. | Add a compact event-scoped summary only after list contracts are stable; derive every count from persisted states and document freshness. |
| P2 | Policy-change and race semantics need explicit tests | Access policy, invitation response, request decision, invitation revocation and grant revocation can race. Existing conditional updates help, but the full invariants are not tested. | Add concurrent integration tests and specify outcomes for policy changes, duplicate acceptance, acceptance-vs-revocation and approval-vs-withdrawal. |
| P2 | Grant semantics need UI-safe wording | An invitation acceptance can create a grant with `canCheckout=false` under `APPROVAL_REQUIRED`; an approved access request can later enable checkout. A grant is therefore not synonymous with checkout eligibility. | Display access visibility and checkout eligibility as distinct states; do not label every active grant as “approved to buy” or “ticketed”. |
| P2 | Invitation recipient discovery is restrictive | Invitation issuance looks up an existing active, email-verified account by exact normalized email. | Make the limitation explicit in UI. Decide separately whether non-account email invitations are a future requirement; do not silently create accounts or send raw invite links. |
| P2 | Test suite still lacks full route and lifecycle coverage | The new integration assertions cover the read contracts, but do not yet exercise organizer list/decision/invitation/revoke controllers, cross-organization denial, invitation expiry-worker behaviour or competing lifecycle mutations. | Add service/integration and route-level authorization tests before exposing the dashboard. |

### 6.3 Guest Access domain invariants

1. **Access request:** submitted by an authenticated active user for an eligible event using `APPROVAL_REQUIRED`; one pending request per user/event; requester may withdraw only while submitted; organizer decision is terminal.
2. **Invitation:** created by an authorized organizer for an existing active verified account; token is bound to that recipient; pending invitation may be accepted, declined, revoked or expired; response is single-use.
3. **Access grant:** created from a valid invitation acceptance, approved access request or platform intervention; carries source, expiry, visibility and checkout capabilities; can be revoked/expired independently.
4. **Ticket:** not represented by any of the above. A grant does not issue a ticket, confirm payment or prove admission.
5. **Organizer authority:** active OWNER/ADMIN membership plus active organizer approval and matching event organization. Frontend route access is not the security boundary.
6. **Platform hold:** platform intervention only; must not be exposed as an organizer action.
7. **Audit/notifications:** every state-changing action must preserve actor, reason where applicable, resource, timestamp and reliable downstream notification intent.

### 6.4 Dependency graph and topological implementation order

The DAG below is the implementation plan. A node is ready only when all incoming dependencies are complete and tested.

```mermaid
flowchart TD
  A[Confirm domain invariants and policy matrix] --> B[Verify event and organization authorization]
  B --> C[Define list DTOs and cursor pagination]
  C --> D[Invitation and grant read APIs — merged]
  C --> E[Request pagination — merged]
  D --> F[Complete API contract and authorization tests]
  E --> F
  A --> G[Define invitation delivery contract]
  G --> H[Implement secure notification dispatch and delivery states]
  F --> I[Build organizer access API client and query keys]
  H --> I
  I --> J[Build request review queue]
  I --> K[Build invitations management]
  I --> L[Build active grants management]
  J --> M[Add loading, empty, error, retry and conflict states]
  K --> M
  L --> M
  M --> N[Browser journey and accessibility tests]
  N --> O[Production-safe read-only smoke verification]
```

**Topological batches**

| Batch | Work | Exit condition |
|---|---|---|
| 0 | Domain invariants, policy matrix, event/organization authorization review | Written contract and threat cases agreed |
| 1 | Request pagination; invitation/grant read DTOs and endpoints — completed in Events PR #64 | Event-scoped read APIs merged; PostgreSQL integration tests pass |
| 2 | Invitation delivery architecture and implementation | Raw token handled safely; delivery/retry state observable; no false “sent” state |
| 3 | Remaining backend route authorization and lifecycle tests | Cross-organization denial, concurrency and expiry cases pass against PostgreSQL |
| 4 | Frontend API client, query invalidation and organizer UI | Requests, invitations and grants are independently manageable |
| 5 | Browser, accessibility and safe production verification | Complete organizer and recipient journeys verified |

### 6.5 Suggested dashboard interaction model

- Event-level Guest Access workspace, not one global organization-wide guest list.
- Three distinct views: **Requests**, **Invitations**, **Access grants**.
- Request row: requester identity (minimum necessary), submitted time, request message, decision reason prompt and pending/decided state.
- Invitation row: recipient, issued time, expiry, delivery state, accepted/declined/revoked/expired state, resend only if supported by the delivery contract.
- Grant row: recipient, source, granted time, expiry, detail visibility, checkout eligibility and revocation action with mandatory reason.
- Filters and pagination must preserve event scope and deterministic ordering.
- Do not display ticket counts, sales, revenue, payment status or attendance here.

### 6.6 Next module after Guest Access

Ticketing depends on event lifecycle and organization authorization, but it does **not** depend on access-grant creation. Keep the modules linked by event identity and policy, not by treating access grants as tickets. Ticket catalogue/inventory can be audited in parallel after the shared event/organization authorization baseline is documented. Event Operations depends on admission credentials and explicit event-scoped staff permissions, so it comes after ticket issuance design—not immediately after Guest Access.



### 6.7 Cross-module organizer dashboard DAG

This is the broader dependency order for modules linked from the organization workspace. It prevents false dependencies and keeps payments deferred without blocking non-payment work.

```mermaid
flowchart TD
  A[Identity and session reliability] --> B[Organization membership and role authorization]
  B --> C[Organizer approval and workspace eligibility]
  C --> D[Event lifecycle, schedule and publishing]
  D --> E[Media and event branding]
  D --> F[Guest Access]
  D --> G[Ticket catalogue and inventory]
  B --> H[Vybe provider application and approval]
  H --> I[Vybe offering catalogue and drafts]
  I --> J[Vybe inventory, availability and booking lifecycle]
  F --> K[Notification delivery infrastructure]
  H --> K
  J --> K
  G --> L[Commerce integration boundary]
  L --> M[Ticket issuance and credential lifecycle]
  M --> N[Event-scoped staff permissions and Event Operations]
  F --> O[Organizer workspace integration and browser QA]
  G --> O
  E --> O
  J --> O
  N --> O
  O --> P[Operational reporting and insights]
```

**Topological execution plan**

| Order | Module/slice | Dependencies | Can proceed in parallel? |
|---|---|---|---|
| 1 | Identity/session and organization membership authorization | None | Foundation; blocks privileged organizer actions |
| 2 | Organizer approval and workspace eligibility | 1 | No; this gates event-management authority |
| 3 | Event lifecycle, schedule, publish readiness and concurrency | 2 | No; shared event context for the event modules |
| 4 | Media and branding hardening | 3 | Yes, alongside Guest Access and Ticket Catalogue contract work |
| 5 | Guest Access APIs and organizer workflow | 3, plus notification contract for delivery | Yes, alongside Ticket Catalogue |
| 6 | Ticket catalogue and inventory | 3 | Yes, alongside Guest Access; payment remains out of scope |
| 7 | Vybe provider lifecycle, offerings, inventory and booking operations | 1 and provider approval rules | Yes; separate domain from event ticketing |
| 8 | Notification delivery and delivery-state visibility | Notification contract; event modules supply events | Cross-cutting; can be built alongside 4–7 |
| 9 | Commerce boundary and free-registration policy | 6 | Deferred until non-payment ticket configuration is stable |
| 10 | Ticket issuance and admission credentials | 6 and 9 (or a separately specified free-registration path) | No; depends on the ticket/commerce contract |
| 11 | Event Operations | 10 plus explicit event-scoped staff authorization | No; admission credentials and staff scope must exist first |
| 12 | Workspace integration, browser journeys and accessibility | Completed user-facing slices | Continuous per slice; final full pass after 11 |
| 13 | Insights and reporting | Reliable persisted operational sources from 5–11 | Last; do not invent metrics before source workflows exist |

**Important independence rules**

- Guest Access does not depend on Ticket Catalogue. An access grant is not a ticket.
- Ticket Catalogue and inventory do not depend on Guest Access.
- Vybe provider offerings, inventory and bookings are a separate domain; do not model them as event tickets.
- Media is a shared capability, but each domain must authorize attachment to its own resource type.
- Notifications are cross-cutting. A database outbox record is intent, not proof of delivery.
- Event Operations must not be implemented as a scanner UI before credential issuance and event-scoped staff permissions exist.
- Insights come after the workflows that generate trustworthy data.
- Payment integration remains deferred; non-payment catalogue configuration and inventory correctness should be completed first.


### 6.8 Guest Access frontend — merged

**Status:** Merged in [frontend PR #46](https://github.com/Olexxee/event-frontend/pull/46). Backend encrypted invitation delivery is merged in [Events PR #66](https://github.com/Olexxee/Events/pull/66). Browser QA and safe production verification remain outstanding.

- Replaced the organization-level Guest Access placeholder with an event-scoped workspace. Only PUBLISHED, SALES_PAUSED and ONGOING events are selectable because the backend access workflow requires a live event.
- Added three independent views: Requests, Invitations and Access grants.
- Added typed API functions for the exact backend routes and response DTOs.
- All list requests use the backend's opaque cursor and bounded page size; the UI exposes a next-page action and does not silently truncate the list.
- Request decisions require a 5–1000 character reason, matching backend validation.
- Invitation issue requires an email address and explicitly states that the recipient must already have an active, verified Events account. Failed delivery can be manually requeued; the backend enforces pending/unexpired status and a three-resend-per-24-hour limit.
- Invitation revoke and grant revoke require a reason. Platform-only holds and platform grant revocation are not exposed to organizers.
- Grant detail visibility and checkout eligibility are shown separately. The UI explicitly states that a grant is not a ticket, payment record or admission credential.
- Loading, empty, error/retry, mutation error and pagination states are included; query invalidation is scoped to the selected organization/event.
- CSS uses responsive grid/flex layouts, visible focusable native controls and reduced-motion handling.
- CI passed on the exact merged frontend PR head. Still required: browser tests for each lifecycle, authorization-denial checks, keyboard/screen-reader review and production-safe read-only smoke verification.


### 6.9 Organizer Ticketing frontend — merged

**Status:** Merged in [frontend PR #47](https://github.com/Olexxee/event-frontend/pull/47), exact-head CI [run #151](https://github.com/Olexxee/event-frontend/actions/runs/46976725298) passed.

- Replaced the generic Ticketing placeholder with an event-scoped catalogue workspace.
- Added typed API clients for ticket types, immutable version updates, sales rules, lifecycle, capacity adjustments and cursor-paginated hold inspection.
- Ticket cards display backend-authoritative capacity, issued, held and available quantities; the UI does not calculate availability itself.
- Create/version and sales-rule forms use the event timezone helper. Naira values are converted with BigInt to exact minor units.
- Capacity adjustments require a reason and expected capacity. Conflicts refresh the catalogue rather than replaying stale values.
- Hold inspection intentionally omits buyer identity and checkout references.
- No checkout, order, payment, ticket issuance, transfer, QR, admission or refund UI was added.
- Still required: browser-level organizer journey, mobile/responsive review, keyboard/screen-reader review and production-safe smoke testing.

### 6.10 Public ticket selection preview — merged

**Status:** Merged in [frontend PR #48](https://github.com/Olexxee/event-frontend/pull/48), exact-head CI [run #153](https://github.com/Olexxee/event-frontend/actions/runs/46980099992) passed. Backend guest catalogue policy is merged in [Events PR #74](https://github.com/Olexxee/Events/pull/74).

- Anonymous browsing is allowed only for PUBLIC + OPEN events.
- Unlisted, invitation-only and approval-required catalogues still require authentication and the existing access-grant checks.
- The public event page shows ticket options, server availability, per-order limits and a local quantity/subtotal preview.
- A selected quantity is not an inventory hold. Do not call the hold endpoint from this UI.
- No order, checkout, payment, ticket issuance or admission state is exposed until Commerce and fulfilment contracts exist.

- Browser E2E for anonymous public/open browsing, authenticated browsing, restricted/no-grant access, sold-out and empty catalogues, and retry states remains outstanding.
- Confirm in browser QA that public selection never sends a hold-creation request.
- Production smoke tests against the actual deployed backend and frontend commits remain outstanding.


## Commerce frontend integration — customer order intent

**Status:** Implemented on `feat/commerce-order-intent-client`; awaiting exact-head CI and review.

- Added typed API functions for Commerce capabilities, order-intent creation, customer order listing and customer order detail.
- Added `ApiError.code` and `ApiError.requestId`; fetch and upload failures now retain the backend's `x-request-id` where available.
- Connected public ticket selection to the authenticated Ticketing order-intent endpoint, gated by the server-owned Commerce capabilities response.
- The browser sends only event ID, ticket type ID and quantity. It does not submit prices, totals or customer identity.
- An order attempt is stored in session storage with its idempotency key and exact request payload. A retry reuses both; ticket quantities are locked while an unresolved attempt exists.
- Successful creation is labelled as an order intent. The UI explicitly states that it does not reserve inventory, confirm admission or collect payment.
- Catalogue preview totals remain estimates and are never presented as payable.
- Customer order list/detail API functions are ready for a later order-history surface; no unsupported route or checkout UI has been added.

**Not included:** reservation creation, fulfilment, ticket issuance, cancellation, payment, Vybe ordering or accommodation conversion.

**Next backend dependency:** implement the durable Commerce reservation saga and Ticketing hold adapter before building a completed checkout journey.


### 6.11 Organization dashboard overview — implementation in progress

**Frontend branch:** `feat/organizer-dashboard-overview`  
**Backend dependency:** merged Events PR #125 — `GET /api/v1/organizations/:organizationId/dashboard`.

- Added a dedicated organization overview route; managed events now has its own `/organizer/:organizationId/events` destination.
- Added the typed dashboard API client and a responsive overview with backend-authoritative draft, published and upcoming counts.
- Displays account email verification, organization role, latest organizer application status, publishing eligibility and backend-provided blocking reasons.
- Keeps event-specific moderation, schedule and venue checks in the publish endpoint; the overview does not claim that organization-level eligibility guarantees every event can publish.
- No revenue, attendance, ticket-sales or payment metrics are shown because no reliable reporting contract exists.
- CI and review are pending. Browser journey and production smoke verification remain separate follow-up evidence.
