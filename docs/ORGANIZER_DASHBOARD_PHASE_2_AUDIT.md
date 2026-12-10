# Organizer Dashboard — Phase 2A Audit and View-System Blueprint

**Status:** Source audit complete; implementation not started.  
**Repositories:** `Olexxee/event-frontend`, `Olexxee/Events`  
**Scope:** Organizer workspace information architecture, current dashboard composition, data ownership, responsive presentation modes, and implementation dependencies.

## 1. Audit evidence and limits

This audit inspected the current frontend router, organization workspace layout, organization overview, managed events page, Guest Access page, Ticketing workspace, Vybe provider workspace, organizer API client, and the merged organization dashboard API implementation.

Evidence levels:
- **Source verified:** confirmed in repository code and merged PR diffs.
- **Automated-test verified:** covered by existing CI/integration tests where noted.
- **Browser/production verified:** not established by this source audit. The organizer workflows still require real authenticated browser testing.

## 2. Current topology

### Frontend routes

The organization workspace is rooted at `/organizer/:organizationId`:
- Index: organization dashboard overview.
- `/events`: managed events.
- `/events/new`, `/events/:eventId/edit`, `/events/:eventId/preview`: event lifecycle.
- `/vybe`: provider applications, approvals, offerings and publish readiness.
- `/access`: Guest Access.
- `/ticketing`: event ticket catalogues and hold inspection.
- `/operations`: placeholder; event-scoped staff/admission backend is not ready.
- `/settings`: branding is integrated; profile/member-management remains incomplete.

The shared workspace header provides organization switching and a horizontal sub-navigation. It currently exposes all module destinations, including Event Operations even though that route is explicitly a placeholder.

### Domain ownership

| Domain | Source of truth | Dashboard responsibility |
|---|---|---|
| Events | Events API | Event lifecycle, managed event lists and event counts |
| Vybe | Vybe API | Provider status, offering drafts, inventory and readiness |
| Guest Access | Event Access API | Requests, invitations and access grants; never tickets |
| Ticketing | Ticketing API | Ticket catalogue, versions, sales rules, capacity and holds |
| Organization | Organization/identity APIs | Membership, organization identity and role |
| Organizer dashboard | Organization dashboard API | Read-only composition and navigation |
| Payments | Separate future system | Excluded from this phase |

Do not duplicate domain state in a dashboard-specific frontend store or create a second source of truth.

## 3. Findings

### P1 — Resolve eligibility semantic mismatch before expanding summary UI

- The organization dashboard API selects the latest organizer application by `submittedAt desc, id desc` and derives `publishingEligible` from that latest status.
- Event publish-readiness currently looks for an APPROVED application record, and an existing integration test explicitly covers an older APPROVED application alongside a newer REJECTED application.
- Consequently, the overview can report the latest application as REJECTED / not eligible while event readiness may still treat the organization approval gate as satisfied.
- This is a policy-consistency issue, not a visual issue. Decide whether approval is durable until explicitly suspended/revoked, or whether the latest application decision supersedes prior approvals. Then align dashboard, readiness and publish enforcement and add cross-contract tests. Do not paper over it in the UI.

### P1 — Dashboard overview is not yet an operational command centre

Current overview shows:
- Draft, published and upcoming event totals.
- Account email verification, organization role, latest application status and publishing eligibility.
- Backend-provided blocking reasons.
- Links to Events, Guest Access, Ticketing and Settings.

Gaps:
- No Vybe provider/offering status or readiness summary.
- No actionable attention queue linking to the owning module.
- No recent activity feed or freshness breakdown beyond a single generated timestamp.
- No explicit module availability/readiness distinction; the navigation exposes a placeholder Event Operations destination.
- No data for ticket sales, attendance, revenue or payments. These must remain absent until a real reporting contract exists.

### P2 — Managed Events has pagination but lacks discovery controls

- Current presentation is a fixed card/row-like list; no user-selectable Grid, List or Table view.
- No status/category/date filters, search or sort controls.
- Draft and published counts describe only loaded pages; the UI correctly labels them as loaded counts.
- Cursor pagination is implemented with a default 50-item page. The UI loads older events, but there is no total count or server-side filter contract in the current response.
- Publish confirmation exists; backend publish remains authoritative. The page does not currently expose a structured readiness preflight per event.

### P2 — Vybe and other modules have inconsistent presentation patterns

- Vybe categories and offerings use card grids; offering pagination exists.
- Guest Access uses separate Requests, Invitations and Grants tabs with record lists and cursor pagination.
- Ticketing uses a mixture of ticket-type cards, inventory grids and hold lists.
- These patterns are appropriate to their data in isolation, but there is no shared view-mode control, consistent density scale or common list/table treatment.

### P2 — Navigation and module availability need clearer semantics

- Organization navigation is a horizontal subnav and is not yet an adaptive sidebar/drawer pattern.
- Event Operations is visible despite being a placeholder. It must be clearly labelled as unavailable/coming later or hidden until a real backend workflow exists; do not imply it is operational.
- Guest Access, Ticketing and Settings currently have mixed implementation maturity. Module labels and empty states should distinguish working workflows from incomplete ones.

### P2 — Verification gap

- Existing frontend scripts provide typecheck, Node tests and build, but no browser E2E or automated accessibility script is configured.
- Source and CI do not prove real browser behaviour, responsive layout, keyboard operation, screen-reader usability or production API integration.
- Add browser journeys and accessibility checks in the appropriate verification phase, not as a substitute for source/contract review.

## 4. Multi-view design system

Implement a reusable, accessible view-mode control, but only expose modes that make sense for the underlying data.

### Supported modes

| Mode | Best use | Behaviour |
|---|---|---|
| **Grid** | Visual entities: events, Vybe offerings, ticket types | Responsive cards, media-led hierarchy, clear status and primary action |
| **List / Rows** | Operational records: events, offerings, access records, holds | Full-width rows with denser metadata and quick actions |
| **Table / Compact** | High-volume, comparable records: events, ticket types, holds, access history | Column labels, aligned values, sorting only when backed by stable data; horizontal overflow or responsive row labels on narrow screens |

Do not add a map view to administrative inventory merely for variety. A map is appropriate only where location comparison or geographic planning is a real task.

### Interaction rules

- Put the view switcher beside the relevant collection heading and filters, not in global navigation.
- Use clear accessible labels and pressed/selected state; icon-only controls need accessible names and tooltips.
- Preserve the current search, filters, sort and pagination when changing view.
- Keep one data query and one source of truth; render the same records through different presentations.
- Persist the user's view preference per module/collection, not globally across unrelated data types.
- Default to Grid for media-rich event/offering discovery; default to List for operational queues; use Table only when columns materially improve comparison.
- On mobile, Grid becomes a single-column card layout, List remains readable rows, and Table becomes a labelled compact list or a horizontally scrollable table with deliberate focus handling.
- View changes must not change authorization, available actions, record ordering or business rules.

### Component architecture

Build shared primitives in the existing frontend structure, without adding a UI framework dependency:
- `CollectionViewSwitcher`: accessible Grid / List / Table control.
- `useCollectionViewPreference`: scoped preference handling with a safe default.
- `CollectionToolbar`: search, filters, sort and view control slots.
- Collection-specific renderers remain in their domain modules. Do not force event cards, ticket types and access grants into one generic card with dozens of conditional props.

## 5. Recommended page composition

### Organization overview
1. Organization context and primary action.
2. Compact event summary cards.
3. Actionable attention panel, sourced from owning APIs.
4. Module overview: Events, Vybe, Guest Access, Ticketing and Settings with honest availability states.
5. Recent activity only after an authoritative activity feed exists.

The overview remains a responsive dashboard grid; it does not need a Grid/List/Table toggle because it is a composed summary, not a homogeneous collection.

### Managed Events
- Grid / List / Table views.
- Search and server-supported filters (status, category, date range) before claiming complete filtering.
- Sort by updated date, event date or title only with deterministic backend ordering.
- Cursor pagination and loaded-count wording remain explicit.
- Per-event readiness/preflight uses the Events API; publish endpoint remains authoritative.

### Vybe provider workspace
- Grid / List / Table views for offerings.
- Keep category approvals and evidence in a separate workflow; do not collapse private evidence into public offering cards.
- Filters by category, offering status and readiness only where backend data supports them.
- Preserve category-specific readiness and final publish transaction semantics.

### Guest Access
- Keep Requests / Invitations / Grants as distinct resource tabs.
- List is the default. Table/compact view may be added where field comparison is useful; Grid is not the default for operational access decisions.
- Preserve separate status semantics: access grant is not ticket ownership or admission.

### Ticketing
- Grid / List / Table for ticket types where it helps compare catalogue items.
- List / Table for holds and inventory records.
- Keep editors and mutation workflows independent of the selected collection view.

## 6. Dependency-ordered Phase 2 plan

1. **2A — Audit and policy alignment:** complete source audit; resolve organizer application approval semantics across overview, readiness and publish enforcement.
2. **2B — Shared view primitives:** add the accessible view switcher, scoped preferences and collection toolbar; test preference persistence and responsive behaviour.
3. **2C — Managed Events:** introduce Grid/List/Table, then add server-backed search/filter/sort only after agreeing and testing the API contract.
4. **2D — Vybe offerings:** adopt the same view system while preserving category-specific readiness and private evidence boundaries.
5. **2E — Overview composition:** add truthful Vybe/module status and actionable attention items from existing APIs; create new summary contracts only where multiple module calls are insufficient and a real owner can maintain them.
6. **2F — Guest Access and Ticketing polish:** apply List/Table where useful; do not expose Event Operations functionality before its backend foundation exists.
7. **2G — Browser and accessibility verification:** verify the full organizer journey, keyboard/touch behaviour, responsive breakpoints, loading/empty/error states and query-cache invalidation.

Keep one focused implementation PR open at a time. Each PR updates this audit/backlog with source, test and production evidence. No payment UI, invented analytics or placeholder workflow is included.

## 7. Acceptance criteria for the view system

- Same data and actions across Grid, List and Table.
- Selected view persists within the relevant module.
- Filters, sort and cursor state are not silently reset on view change.
- Keyboard and screen-reader users can identify and operate the control.
- Layout remains usable at desktop, tablet and mobile widths.
- Empty, loading, error, retry and partial-pagination states are consistent.
- No unsupported fields, fake counts, or business logic are introduced by presentation components.
