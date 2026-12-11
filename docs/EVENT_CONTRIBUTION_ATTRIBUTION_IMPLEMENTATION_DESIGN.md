# Event Contribution and Attribution — Implementation Design

**Status:** Proposed; product and API decisions require approval  
**Scope:** Design documentation only. This document does not authorize schema or application changes.  
**Depends on:** Existing Event, Organization, OrganizationMembership, User, EventRevision and audit-log foundations.

## 1. Purpose

Connect needs a defensible way to show which people contributed to events hosted on the platform.

The current event model establishes organizational ownership through `Event.organizationId`. It does not establish individual professional contribution. Organization membership, event-management permission, event action history and professional attribution are different facts and must remain distinct.

This design introduces an explicit event-to-person contribution relationship without replacing the existing event-to-organization relationship.

The objective is accurate attribution for professional discovery and portfolios. Metrics, performance scoring, subscription rewards and ranking systems are explicitly outside this implementation scope.

## 2. Existing foundation and constraints

The current backend provides:

- `Event.organizationId` as the event's organization relationship.
- Organization memberships with roles and membership status.
- Organizer applications and organization-level publishing authorization.
- Event revisions recording actions such as creation, updates and publication, including `actorUserId`.
- Audit-log records for relevant operations.
- Organization-scoped event management APIs.

The current system does not provide:

- An event-specific contributor/assignment relation.
- A canonical list of people credited for an event.
- Contributor confirmation or dispute workflow.
- A personal organizer profile or verified portfolio resource.

Important constraints:

1. An organization member must not automatically receive credit for every event belonging to that organization.
2. An OWNER or ADMIN role is not evidence of creative or operational contribution.
3. An event action actor is evidence that an action occurred, not necessarily proof of a professional role.
4. Organizer approval is organization-level publishing authorization, not individual portfolio verification.
5. Existing event ownership, memberships, permissions and publishing rules must remain authoritative.

## 3. Proposed dependency model

```text
User
  └── EventContribution ── Event
                              └── Organization
```

The existing `Event.organizationId` remains the source of truth for event ownership and organization context.

A proposed `EventContribution` resource links a user to an event and records the nature and provenance of that attribution.

One event may have multiple contributors. One user may contribute to events across multiple organizations. The organization association for a contribution is derived from the event and must not be independently editable in a way that can contradict the event's organization.

## 4. Proposed contribution record

Conceptual fields (not a finalized Prisma schema):

| Field | Purpose |
|---|---|
| `id` | Stable contribution identifier |
| `eventId` | Event being attributed |
| `userId` | Person receiving attribution |
| `contributionRole` | Canonical role or responsibility |
| `status` | Attribution lifecycle state |
| `source` | How the attribution was created |
| `assignedByUserId` | Actor who proposed or assigned the attribution |
| `confirmedByUserId` | Actor who confirmed it, when applicable |
| `confirmedAt` | Confirmation timestamp |
| `createdAt`, `updatedAt` | Record lifecycle timestamps |

The schema should include appropriate foreign keys, uniqueness rules and indexes. A uniqueness rule should prevent duplicate active attribution for the same event, user and role, while still allowing an auditable correction/revocation history.

Do not store a second organization ID on the contribution unless a future, demonstrated query requirement makes it necessary. Derive it through the event relationship to avoid inconsistent ownership data.

### 4.1 Role taxonomy

Start with a small controlled vocabulary rather than unrestricted user-entered titles. Candidate roles:

- Event organizer / lead
- Event producer
- Creative / design
- Marketing / promotion
- Operations / logistics
- Programme / talent coordination
- Service provider

This list is illustrative. Final roles should be mapped to existing event and service taxonomies where sensible. Do not invent a large taxonomy before validating actual discovery use cases. A custom display label may be considered later, but must not replace the canonical role.

## 5. Attribution lifecycle and trust

Candidate states:

- `PENDING`: proposed, not publicly attributable.
- `CONFIRMED`: confirmed by an authorized organization representative or another approved verification path.
- `DISPUTED`: subject to a dispute; excluded from verified portfolio claims.
- `REVOKED`: attribution withdrawn or invalidated; retained for audit history.

Candidate sources:

- `DIRECT_ASSIGNMENT`: explicitly assigned by an authorized organization representative.
- `SELF_REQUEST`: a person requests attribution; it requires approval and must not become public automatically.
- `LEGACY_CREATION_ACTOR`: derived from a historical event creation revision.
- Other system-derived sources only when their evidence and semantics are documented.

A source is provenance, not a trust status. For example, a historical creation actor may be accurately recorded as the person who created the event record, but this does not prove they performed the professional work represented by the event.

### Recommended rules

1. An OWNER or ADMIN of the event's organization may propose or confirm contributors, subject to server-side active-membership checks.
2. A contributor may accept or decline an invitation. Self-asserted claims must not become verified automatically.
3. The platform must retain moderation authority to dispute, suspend or revoke attribution in cases of abuse or fraud.
4. A confirmed contribution should be immutable in its core provenance; corrections should create auditable state transitions rather than silently rewriting history.
5. If a user leaves an organization, previously confirmed attribution is not automatically deleted. The organization association remains historical context from the event.
6. Removing or suspending an organization membership must not grant or revoke event attribution automatically.
7. Event cancellation, archival or deletion policy must be explicitly mapped to portfolio visibility. Do not assume that an event's status alone validates a person's contribution.

## 6. Assignment and confirmation workflow

Proposed initial workflow:

1. An event exists under an organization.
2. An authorized OWNER or ADMIN opens contributor management for that event.
3. They select an existing platform user and a canonical contribution role.
4. The system creates a pending contribution invitation/record.
5. The invited person accepts or declines.
6. The authorized organization representative confirms the attribution, or the platform applies a separately approved confirmation policy.
7. Confirmed contributions may be shown in the person's portfolio, subject to event visibility and privacy rules.
8. Disputes and revocations remain auditable and are excluded from verified portfolio presentation.

The first release should not support unrestricted public claims, public contributor search, or automatic credit for all organization members.

## 7. Historical backfill

Historical attribution must be conservative.

- Do not backfill all organization members as contributors.
- Do not infer contribution from OWNER, ADMIN or MEMBER membership.
- Do not infer professional contribution from event management access.
- Where an event's earliest `CREATED` revision has a valid actor ID, a migration may create a non-public, unverified `LEGACY_CREATION_ACTOR` candidate.
- That candidate must be clearly distinguished from a confirmed professional contribution.
- If the actor cannot be resolved to an existing user, do not fabricate a user record or attribution.
- Preserve original revisions and audit logs.
- Backfill must be idempotent, measurable and reversible through explicit records/state transitions.
- Existing organizers must not lose access or be forced to reapply because historical attribution is incomplete.

The first release may defer historical backfill entirely if revision coverage or actor resolution is insufficient. New explicit attribution should not be blocked by legacy data quality.

## 8. API boundary (proposed)

Exact routes and payloads require contract review against current module conventions. Candidate organization-scoped routes:

| Method | Candidate route | Purpose |
|---|---|---|
| GET | `/api/v1/organizations/:organizationId/events/:eventId/contributors` | List contributors visible to authorized organization actors |
| POST | `/api/v1/organizations/:organizationId/events/:eventId/contributors` | Propose/assign a contributor |
| PATCH | `/api/v1/event-contributions/:contributionId/response` | Accept or decline an invitation |
| PATCH | `/api/v1/event-contributions/:contributionId/decision` | Confirm, dispute or revoke through authorized workflow |
| GET | `/api/v1/organizers/me/contributions` | List the authenticated user's own contribution records |

These are discussion-level route candidates, not approved endpoints.

All access control must be enforced in the service/database boundary, not only in frontend navigation. Validate that the event belongs to the supplied organization and that the acting user has the required active membership and permission.

Public Connect queries should expose only confirmed, eligible contributions and only fields intended for public display. Private invitation state, dispute details, internal actor identifiers and audit metadata must not leak into public responses.

## 9. Portfolio and Connect consumption

Connect should consume contribution records; it should not become their source of truth.

A personal organizer portfolio may display:

- Event title and public event link, when the event is public.
- Canonical contribution role.
- Organization context.
- Event date or period, where appropriate.
- A verified/confirmed attribution indicator only when the confirmation policy has been satisfied.

Do not expose private, unlisted or invitation-only event details through public portfolio responses. Do not make a private event discoverable merely because a contributor has a public profile.

The profile owner may control whether eligible work is displayed on their portfolio, but hiding a portfolio item must not erase the underlying attribution record.

## 10. Security, privacy and abuse controls

- Enforce authorization server-side for every assignment, response and decision.
- Prevent users from assigning themselves through an organization they do not control.
- Prevent cross-organization event ID substitution.
- Rate-limit invitation and self-request flows.
- Audit assignment, acceptance, confirmation, dispute and revocation actions.
- Provide a dispute/report path before broad public rollout.
- Avoid exposing private event details, private user information or internal moderation notes.
- Apply media moderation and event visibility rules before showing portfolio media.
- Keep contribution verification separate from organizer publishing approval and Vybe provider approval.

## 11. Tests required before implementation is considered complete

- OWNER/ADMIN can propose contributors for events in their organization.
- MEMBER and non-members cannot assign or confirm contributors unless a separately authorized permission is introduced.
- An event ID belonging to another organization is rejected.
- A contributor can accept or decline only their own invitation.
- Duplicate active event/user/role records are rejected or idempotently handled.
- A former member's historical confirmed contribution remains intact.
- Membership removal does not silently delete contribution history.
- Pending, disputed and revoked records are excluded from verified public portfolio output.
- Private and unlisted event details do not leak through public Connect responses.
- Audit records capture every meaningful state transition.
- Backfill is idempotent and does not create attribution for all organization members.
- Existing event creation, publishing, access and ticketing flows remain unaffected.

## 12. Topological implementation sequence

Do not implement all layers in one change. Recommended order:

1. **Contract and permission audit:** confirm event actions, membership permissions, audit-log conventions and actor identity integrity.
2. **Contribution domain:** agree role taxonomy, lifecycle states, provenance and uniqueness rules.
3. **Persistence:** add the contribution model and migration with no change to existing event ownership.
4. **Authorization and service layer:** implement assignment, response, confirmation, dispute and revocation rules.
5. **API and integration tests:** publish the organization-scoped and personal read contracts.
6. **Historical data decision:** assess revision coverage, then approve a conservative backfill or defer it.
7. **Personal profile integration:** consume confirmed contribution records in organizer portfolio.
8. **Connect discovery integration:** expose eligible public portfolio data through Connect.

Each phase should be separately reviewable, with one focused PR at a time. No metrics, ranking formula, subscription entitlement or performance score is part of these phases.

## 13. Decisions still requiring product approval

- Final role taxonomy and whether service-provider roles belong in this domain or a separate Vybe relationship.
- Whether contributor acceptance is mandatory before confirmation.
- Whether an OWNER/ADMIN can confirm without contributor acceptance, and under what evidence standard.
- Whether event creators receive an automatic pending record or only an auditable creator-provenance marker.
- Who may initiate self-attribution requests.
- Dispute handling, appeal authority and response time.
- Which event lifecycle states are eligible for public portfolio display.
- Whether the first release includes historical backfill.
- Whether organization teams need a more granular event-level permission than current OWNER/ADMIN event management.
- Whether attribution is one role per person per event or supports multiple roles.

## 14. Explicit non-goals

This design does not implement or decide:

- Organizer performance metrics or scoring.
- Subscription tiers, pricing or subscription rewards.
- Search ranking or sponsored placement.
- Public attendee profiles, followers, feeds or social networking.
- Direct messaging or unrestricted contact.
- Event payment, payout or ticketing changes.
- Vybe provider approval or provider subscriptions.
