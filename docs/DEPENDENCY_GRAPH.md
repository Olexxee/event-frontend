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
| Events consumer discovery/detail | API contracts, shared shell, design system | Independent organizer improvements | Only backend-supported public data and filters |
| Identity/session hardening | Auth API contract, shared API client | Public discovery QA | Network unavailable is not the same as signed out |
| Organizer workspace | Auth/session, organization and managed-event contracts | Consumer discovery improvements | Backend owns membership, approval and publishing eligibility |
| Vybe customer experience | Catalogue/detail/availability contracts, shared shell | Independent Events/organizer QA | Current availability is read-only; do not imply holds or booking |
| Vybe media display | Backend public media URL contract | Non-media page work | Media IDs are not automatically public delivery URLs |
| Vybe booking | Approved hold, booking and Commerce/Payments confirmation contracts | Design research and non-booking work | Do not expose booking controls before trusted end-to-end confirmation |
| Connect | Approved product scope, moderation and privacy contracts | Other modules | Deferred; no assumed social graph or messaging scope |
| Accessibility/responsive QA | Implemented page states and stable layouts | Development on separate pages | Test real routes and interactions, not screenshots alone |

## 4. Current next-sequence recommendation

1. Audit the current frontend against the Product Design Blueprint and existing backend contracts.
2. Resolve shared foundation issues that block multiple journeys.
3. Complete page-specific interaction and responsive/accessibility gaps.
4. Close the Vybe public media URL resolution contract before presenting uploaded media as displayable.
5. Continue Vybe booking only after backend hold/booking/confirmation boundaries are approved and available.
6. Keep Connect and independent payment integration deferred until their product and service contracts are approved.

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
