# Platform Admin Workspace — Phase 1 Audit and Delivery Blueprint

**Status:** Source audit complete; implementation not started.  
**Repositories:** `Olexxee/event-frontend`, `Olexxee/Events`  
**Scope:** Platform-level administration, permissions, moderation and operational tooling. This is separate from organization-owned Organizer workspaces.

## 1. Executive finding

The platform has meaningful backend administration foundations, but it does not yet have a complete Admin product.

Verified foundations:
- Platform roles and permission resolution exist in Identity.
- Backend permission middleware enforces permission strings on selected routes.
- Organizer application review and Vybe provider application review already have protected queue and decision endpoints.
- Platform event-access intervention and Commerce reservation-recovery endpoints exist.
- Vybe catalogue category activation is permission-gated.
- A platform-wide append-only `AuditLog` model exists and domain workflows write audit records.

Critical gaps:
- No `/admin` frontend route, Admin layout, or Admin module exists.
- No dedicated platform Admin overview/read-model API exists.
- `GET /auth/me` does not return platform roles or permissions. The frontend's `AuthUser` type also omits them, so it cannot reliably determine which Admin sections to expose.
- No identity routes for platform-role assignment/revocation were found.
- No Admin audit-log read/search endpoint was found.
- The Event model has `moderationStatus` values (`CLEAR`, `UNDER_REVIEW`, `RESTRICTED`, `SUSPENDED`, `TAKEDOWN`), but the Events routes inspected expose no platform moderation queue or moderation decision endpoint.
- Existing permissions for support read, platform admin read, finance read/reconcile, configuration management and role management have no corresponding Admin routes identified in the inspected route set.
- Production bootstrap/provisioning and recovery for the first `SUPER_ADMIN` have not been verified.

This means the correct first implementation is not a dashboard full of placeholder cards. It is an access contract and an evidence-backed operational read model, followed by domain-owned queues and audited actions.

## 2. Existing platform permission matrix

Permissions are derived server-side from persisted `PlatformRoleAssignment` records during authentication.

| Platform role | Existing permissions |
|---|---|
| `SUPPORT` | `platform:support:read` |
| `PLATFORM_ADMIN` | `platform:admin:read`, `platform:moderation:manage`, `platform:organizers:review`, `platform:vybe:providers:review`, `platform:vybe:catalogue:manage`, `platform:events:access:intervene`, `platform:commerce:reservation-recover` |
| `FINANCE_ADMIN` | `finance:read`, `finance:reconcile` |
| `SUPER_ADMIN` | All permissions above plus `platform:configuration:manage` and `platform:roles:manage` |

Important distinction: this is the current permission mapping, not proof that every permission has a usable API or UI. The browser must never be the authorization boundary; every protected operation remains enforced by the backend.

## 3. Existing backend capabilities and gaps

| Capability | Source-level evidence | Admin readiness |
|---|---|---|
| Organizer application review | `GET /organizer-applications`, `PATCH /organizer-applications/:id/decision`; requires `platform:organizers:review` | Existing queue/action; pagination, reviewer independence, audit and full state transitions need a focused contract audit |
| Vybe provider review | `GET /vybe/provider-applications`, `PATCH /vybe/provider-applications/:id/review`; approval status endpoint; requires `platform:vybe:providers:review` | Existing queue/action; queue currently takes at most 100 records; private evidence handling and reviewer controls need careful UI integration |
| Vybe category activation | Category activation routes include `platform:vybe:catalogue:manage` | Existing protected capability; inspect full request/response contract before UI |
| Event access intervention | Platform event access hold and platform grant revocation routes exist | Existing intervention surface; must expose reason, scope, expiry and audit history accurately |
| Commerce reservation recovery | Dead-letter listing and retry routes require `platform:commerce:reservation-recover` | Existing operational capability; keep it distinct from finance and customer payment workflows |
| Event moderation | Event moderation status exists in the schema; Events routes inspected do not expose a moderation queue or decision action | Backend gap |
| Audit history | Append-only `AuditLog` model with actor, action, resource, outcome, request ID, IP, user agent, metadata and timestamp | No Admin read/search endpoint identified |
| User and organization controls | User, organization and membership status/role models exist | No complete platform-level user/org management API identified |
| Platform role management | Role assignment model and `platform:roles:manage` permission exist | No grant/revoke route or verified bootstrap lifecycle identified |
| Admin overview | No platform Admin overview route identified | Backend read-model gap |
| Finance | Finance permissions exist | Excluded from this Admin phase; Payments remains a separate future system |

## 4. Identity and authorization requirements

### Current contract limitation

- Authentication middleware attaches server-resolved permissions to `req.auth`.
- `GET /auth/me` currently selects user identity/profile fields only; it does not return platform role assignments or effective permissions.
- The frontend AuthProvider therefore cannot make an accurate Admin navigation decision from its current user model.

### Required contract

Add an authenticated identity/access response that includes:
- persisted platform roles;
- effective permissions resolved by the same server-side permission mapping used by authentication;
- no client-supplied or client-editable role values.

The frontend may use these fields to render navigation and route guards, but each API endpoint must independently enforce its permission. A hidden route is not security.

### Role provisioning safeguards — policy gate

Before implementing role management, define and test:
- the approved first-`SUPER_ADMIN` bootstrap and recovery process without a public self-service endpoint or hardcoded production credentials;
- who may grant/revoke each role;
- prevention of self-escalation and unsafe removal/demotion of the last active `SUPER_ADMIN`;
- whether sensitive role changes require a second approver;
- mandatory reason, actor, target, timestamp and request correlation in immutable audit history;
- immediate permission refresh/revocation behaviour for active sessions after role changes.

Do not expose role assignment UI until these backend invariants exist and are tested.

## 5. Admin workspace information architecture

Proposed route root: `/admin`, protected by authenticated server-derived platform permissions.

| Section | Purpose | Initial access rule |
|---|---|---|
| Overview | Queue health, actionable workload, service/module availability and recent administrative activity | `platform:admin:read` |
| Organizer review | Review submitted organizer applications and decisions | `platform:organizers:review` |
| Vybe review | Review provider applications, evidence and provider approval state | `platform:vybe:providers:review` |
| Event moderation | Review reported/flagged events and apply documented moderation decisions | `platform:moderation:manage`; requires backend queue/action first |
| Event access interventions | Inspect active holds and platform grants; place/release holds and revoke platform grants | `platform:events:access:intervene` |
| Vybe catalogue | Manage category activation and platform catalogue controls | `platform:vybe:catalogue:manage` |
| Commerce recovery | Inspect dead-letter reservation recovery and retry eligible commands | `platform:commerce:reservation-recover` |
| Audit log | Search administrative and domain audit events | Dedicated read permission/contract to be resolved; do not assume `platform:admin:read` should expose sensitive metadata |
| Users and organizations | Inspect account/organization state and apply permitted interventions | Requires explicit permissions and backend APIs |
| Platform roles/configuration | Grant/revoke roles and manage configuration | `platform:roles:manage` / `platform:configuration:manage`; SUPER_ADMIN only under current mapping |
| Finance | Reconciliation and financial reporting | Out of scope for this phase |

The Admin shell should be a distinct platform workspace with responsive sidebar/drawer navigation, clear active-role context and a permission-aware section list. It must not reuse organization membership roles as platform roles.

## 6. Interaction and presentation rules

- Use Grid for visual records only when media materially helps review.
- Use List/Rows as the default for operational queues.
- Use Table/Compact for audit logs, dense queues and comparable records.
- Persist view preferences per Admin collection, not globally.
- Preserve filters, search and cursor position when changing presentation mode.
- Search/filter scope must be explicit: server-wide only when backed by API parameters; otherwise label loaded-page scope.
- Every queue needs loading, empty, error, retry and partial-pagination states.
- Every decision/intervention needs a clear target, reason, confirmation where impact is material, pending state, result and audit reference.
- Never represent a failed module request as zero work or an empty queue.
- Private evidence must remain private; never copy private evidence URLs into public offering/event data.
- Do not fabricate activity, user counts, ticket sales, attendance, revenue or payment status.

## 7. Dependency-ordered delivery plan

1. **Admin 1A — Access foundation:** expose server-derived platform roles/permissions to the authenticated frontend contract; add backend authorization integration tests; verify forbidden roles receive 403.
2. **Admin 1B — Read-only Admin shell and overview:** create `/admin`, permission-aware navigation and truthful module availability/queue summaries using existing owning APIs. No mutations in this slice.
3. **Admin 1C — Existing review queues:** integrate organizer and Vybe review workflows, with server pagination, evidence controls, reviewer independence, reason requirements and audit visibility.
4. **Admin 1D — Event moderation:** design and implement the missing backend moderation queue, state transition policy, reason capture, audit and public visibility enforcement before UI actions.
5. **Admin 1E — Platform interventions:** integrate event-access interventions, Vybe category controls and reservation recovery with explicit impact confirmation and audit outcomes.
6. **Admin 1F — Audit history:** implement permission-scoped, paginated audit search with redaction rules for tokens, private evidence, secrets and unnecessary personal data.
7. **Admin 1G — User/org and role governance:** only after lifecycle policy, bootstrap recovery, self-escalation protections and audit guarantees are tested.
8. **Admin 1H — Browser/accessibility/security verification:** test each role against allowed and denied routes/actions, session permission changes, responsive navigation, keyboard access, pagination, stale data and failure states.

Keep one focused implementation PR open at a time. Backend policy and contracts precede frontend controls. Each PR must update this plan with source, test and production evidence.

## 8. Explicit exclusions

- Payments, checkout, financial ledgers, payouts and revenue dashboards.
- Event Operations/admission staffing and scanning.
- Generic CRUD controls that bypass Events, Vybe, Identity or Commerce ownership.
- Client-side-only role checks or a public role bootstrap endpoint.
- Unverified production data mutation or role seeding.

## 9. Evidence limitations

This is a source-level audit of the current default branches. It does not establish production role assignments, the identity of any bootstrap administrator, live queue volumes, production permission behaviour, browser usability or end-to-end operational readiness. Those require seeded test identities, API integration tests and controlled production verification.
