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
| Events consumer discovery/detail | Existing public API contracts and shared shell | Independent organizer work | Fix URL/form synchronization and add journey regression coverage |
| Identity/session hardening | Auth API contract and shared API client | Public discovery QA | Preserve anonymous vs unavailable distinction; test refresh and logout |
| Organizer Guest Access | Managed events plus Event Access route/DTO/permission review | Vybe provider contract work | Requests, invitations and grants are separate audited entities |
| Organizer Ticket Catalogue | Ticketing managed type and inventory contracts | Other independent UI work | No sales, revenue, payments or admission claims |
| Vybe provider workspace | Auth/org context; org-scoped application and approval reads | Guest Access design/review | Current application "mine" read is applicant-scoped; current approval state is not exposed |
| Vybe offering editor | Provider eligibility + managed offering list/detail + create/update APIs | Shared responsive QA | Category-specific schemas; immutable published versions |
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

1. Fix event discovery URL/form synchronization and add regression tests (small independent slice).
2. Close the Vybe provider read-contract gaps: organization-visible application state, current approvals/locations, managed offering list and draft detail.
3. Build provider application/status workspace.
4. Build category-specific offering list/editor and draft-resume flow.
5. Add Vybe offering media management and backend-confirmed publish flow.
6. Build Organizer Guest Access UI against verified Event Access DTOs and permissions.
7. Build Organizer Ticket Catalogue UI against verified Ticketing DTOs.
8. Complete responsive, accessibility and browser-journey QA across the delivered routes.

The provider read contracts are hard prerequisites. Do not infer active approval from an old APPROVED application or use public catalogue detail to edit a draft. Keep one focused implementation PR open at a time.

## 5. Feature dependency template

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

## 6. Change log

- 2026-12-01: Initial dependency register created from the current frontend architecture, implementation plan and known backend boundaries.
