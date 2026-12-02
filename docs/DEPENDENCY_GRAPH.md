# Feature Dependency Graph

**Status:** Active planning register  
**Last updated:** 2026-12-01  
**Repository:** `Olexxee/event-frontend`

This file is the dependency register for substantial frontend phases. It is not a list of every component or a substitute for the detailed implementation plan.

## 1. Graph rules

- Represent tasks as nodes and prerequisites as directed edges.
- `A -> B` means B cannot be completed safely until A or its contract is ready.
- Every graph must be a DAG (directed acyclic graph).
- Topologically sort before implementation to find valid sequences.
- Use Critical Path Method only when task duration estimates and delivery timing are needed.
- Mark a task parallelizable only when shared interfaces and ownership are stable.
- Distinguish a hard dependency from a coordination dependency. A stable API contract may allow parallel implementation before the backend feature is deployed.
- Update this file when scope, dependencies or delivery order materially change.

## 2. Current frontend foundation

The following dependency chain represents the broad platform foundation. It is a planning model, not a claim that every item is unfinished.

```mermaid
flowchart TD
  A[Product scope and accepted decisions] --> B[Backend/API contract inventory]
  A --> C[Design tokens and interaction rules]
  B --> D[Typed API client and error model]
  C --> E[Application shell and shared components]
  D --> F[Feature API adapters and query hooks]
  E --> G[Feature page composition]
  F --> G
  G --> H[Journey integration and risk-based QA]
  H --> I[Release verification]
```

## 3. Active product workstreams

| Workstream | Prerequisites | Can parallelize with | Main constraint |
|---|---|---|---|
| Events consumer discovery/detail | Existing public API contracts and shared shell | Independent organizer work | URL/form synchronization is fixed; continue pagination and journey regression coverage |
| Identity/session hardening | Auth API contract and shared API client | Public discovery QA | Preserve anonymous vs unavailable distinction; test refresh and logout |
| Organizer Guest Access | Managed events plus Event Access route/DTO/permission review | Vybe provider contract work | Requests, invitations and grants are separate audited entities |
| Event builder experience | Current editor, backend publish contract and organization-scoped approval read | Guest Access design review | Private draft preview, truthful readiness, timezone safety and media lifecycle |
| Organizer Ticket Catalogue | Ticketing managed type and inventory contracts | Other independent UI work | No sales, revenue, payments or admission claims |
| Vybe provider workspace | Auth/org context; merged org-scoped application and approval reads | Guest Access design/review | Provider application/status UI in progress; no inference from historical application state |
| Vybe offering editor | Provider eligibility + merged managed offering list/detail + create/update APIs | Shared responsive QA | Category-specific schemas; immutable published versions |
| Vybe offering media | Draft editor + shared media uploader + attachment endpoint | Independent page QA | Upload purpose VYBE_OFFERING; attachment role GALLERY; max 12 |
| Vybe customer discovery | Public catalogue/detail/availability contracts | Organizer work | Read-only availability; no holds or booking |
| Vybe booking | Approved Commerce/Payments handoff and trusted server confirmation | Non-booking design work | No browser-side confirmation or payment assertions |
| Organization profile/membership | Verified profile/member management APIs | Other work | Do not invent missing endpoints |
| Event operations | Event-scoped staff/admission backend lifecycle | Other work | Keep placeholder until backend workflows exist |
| Connect | Approved product scope, moderation and privacy contracts | Other work | Deferred; no assumed social graph or messaging |
| Responsive/accessibility QA | Stable page states and routes | Development on separate pages | Real-device and assistive-technology verification required |

## 4. Current topological sequence

The detailed route findings are in [Frontend Route Audit](./FRONTEND_ROUTE_AUDIT.md). The next dependency graph is:

```mermaid
flowchart TD
  A[Auth and organization context] --> B[Provider application/status UI]
  C[Org-scoped application and active approval read API] --> B
  B --> D[Verified provider category/location eligibility]
  E[Managed offering list and draft detail read APIs] --> F[Offering list and draft resume]
  D --> F
  F --> G[Category-specific editor]
  H[Shared media upload and Vybe attachment API] --> I[Draft media manager]
  G --> I
  I --> J[Preview and publish]
  K[Category activation status] --> J
  J --> L[Public offering regression]

  M[Managed event API and Event Access contracts] --> N[Organizer Guest Access UI]
  O[Managed Ticketing contracts] --> P[Organizer Ticket Catalogue UI]
```

Recommended execution order:

1. Build the category-specific content editor, draft-resume flow and server-managed draft media attachments; keep publishing disabled.
2. Close provider inventory management reads/lifecycle, private evidence and offering-readiness contracts; then build inventory setup and enable backend-confirmed publishing.
3. Build Organizer Guest Access UI against verified Event Access DTOs and permissions.
4. Build Organizer Ticket Catalogue UI against verified Ticketing DTOs.
5. Complete responsive, accessibility and browser-journey QA across the delivered routes.

The provider read contracts are hard prerequisites. Do not infer active approval from an old APPROVED application or use public catalogue detail to edit a draft. Keep one focused implementation PR open at a time.

## 5. Event builder dependency sequence

The detailed findings and acceptance criteria are in [Event Builder Interaction Audit](./EVENT_BUILDER_INTERACTION_AUDIT.md).

```mermaid
flowchart TD
  A[Confirm event semantics and publish contract] --> C[Extract shared public event presentation]
  B[Fix create-save dirty-state transition] --> F[Section navigation and field validation]
  C --> D[Authenticated draft preview]
  D --> E[Publish readiness summary]
  F --> H[Interaction and browser tests]
  G[Saved media and event cover cards] --> H
  E --> H
  H --> I[Responsive, accessibility and release QA]
```

Topological order: (A, B) -> (C, F) -> (D, G) -> E -> H -> I. The managed event list now renders its first usable COVER image attachment with a neutral category-art fallback, and labels counts as loaded results with the 100-record cap disclosed. Unit tests cover cover selection and fallback. The critical path is A -> C -> D -> E -> H -> I. Timezone safety is a separate editor integrity task and is now implemented with IANA suggestions, explicit timezone-change acknowledgement, and strict DST ambiguity handling. Keep autosave out of scope until the backend offers partial updates or version preconditions and conflict handling.

## 6. Feature dependency template

Copy this block into a feature plan or PR description:

```text
FEATURE:
USER OUTCOME:
SCOPE:
OUT OF SCOPE:

PREREQUISITES:
- [ ] ...

DEPENDENCY EDGES:
- A -> B

CONTRACTS:
- API:
- Request/response:
- Errors:
- Authorization:
- Backend owner/status:

IMPLEMENTATION ORDER:
1.
2.
3.

PARALLEL WORK:
- Task:
- Stable interface:
- Owner:

RISKS / CYCLES:
- ...

ACCEPTANCE CRITERIA:
- [ ] ...

VERIFICATION:
- Tests:
- Typecheck:
- Build:
- Manual journey:
```

## 7. Change log

- 2026-12-01: Initial dependency register created from the current frontend architecture, implementation plan and known backend boundaries.
- 2026-12-01: Events PR #60 merged the Vybe provider application, approval and managed offering read contracts; event-frontend PR #35 delivered the provider application/status workspace. The offering editor is now next.

- 2026-12-02: Added the event-builder experience workstream and dependency sequence after auditing the existing organizer draft, media and publish journeys.
- 2026-12-02: Implemented shared public event presentation, authenticated organization-scoped draft preview and a backend-aligned publish-readiness summary. Remaining sequence: interaction/browser tests, timezone and field validation improvements, and responsive/accessibility release QA.
- 2026-12-02: Closed managed event card cover rendering and capped-list count semantics; added pure selector tests. Browser and accessibility QA remain outstanding.
