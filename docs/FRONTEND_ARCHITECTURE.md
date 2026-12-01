# Frontend Architecture

**Status:** Accepted baseline  
**Last updated:** 2026-11-28  
**Repository:** `Olexxee/event-frontend`

## 1. Locked product decisions

These decisions are architectural constraints for implementation:

- **Navigation:** hybrid. The platform has shared global navigation and each module may provide its own contextual navigation.
- **Discovery:** location-first. Users can choose a location manually; browser/device location is optional and must never be required to use discovery.
- **Organizer workspace:** separate operational workspace with its own layout, navigation and dashboard. It is reachable from the main application but is not mixed into consumer navigation.

## 2. Architectural style

Use a **modular monolith**: one React application, one deployment, explicit feature boundaries. Do not introduce microfrontends, module-specific deployments, or a second frontend application without a demonstrated scaling or ownership need.

The frontend is a presentation and interaction client. The backend remains authoritative for persistence, authorization, organizer approval, event publication, access grants, moderation, booking, inventory and payments.

### Layer responsibilities

1. **Application shell** — startup, route tree, global providers, error boundaries, top-level navigation and layout selection.
2. **Feature modules** — Events, Vybe, Connect, Account, Organizations and Organizer workflows. Each owns its pages, components, hooks, API adapters, schemas and feature-specific domain logic.
3. **Domain/presentation logic** — deterministic transformations needed to present backend data: date labels, filter state, display grouping and ranking presentation only when backed by a defined server contract.
4. **Shared infrastructure** — typed API client, query cache, session integration, shared design system, logging, common utilities and cross-cutting error handling.
5. **Backend services** — authoritative business rules and data. The frontend consumes versioned/ documented API contracts and must not imitate missing backend functionality.

### Dependency rules

- `app` may compose modules and shared infrastructure.
- A feature module may depend on `shared` and its own internal files.
- A feature module must not import another feature module's internal files.
- Cross-module communication must use an explicit public contract, shared primitive, route, or backend API.
- `shared` must not import from `modules`.
- Page components must not contain raw network calls, persistence logic, authorization rules or complex ranking algorithms.
- Avoid creating generic abstractions until at least two real use cases need them.

## 3. Proposed source structure

```text
src/
  app/
    providers/
    router/
    layouts/
    navigation/
    app.tsx
  shared/
    api/
    auth/
    components/
    design-system/
    hooks/
    lib/
    types/
  modules/
    events/
      api/
      components/
      pages/
      hooks/
      schemas/
      algorithms/
      types/
      index.ts
    vybe/
    connect/
    account/
    organizations/
    organizer/
      api/
      components/
      pages/
      hooks/
      schemas/
      types/
      index.ts
  main.tsx
```

This is a target structure, not a requirement to create empty folders immediately. Add folders when the corresponding feature is implemented.

## 4. Navigation and route model

Use shared global navigation for platform-level destinations and module-specific navigation within each experience.

Suggested route map (exact paths can be finalized during router implementation):

- `/` — public landing page
- `/events` — event discovery
- `/events/:eventId` — public event details
- `/vybe/*` — Vybe experience
- `/connect/*` — Connect experience (when launched)
- `/account/*` — account and preferences
- `/workspace` — organizer workspace entry/overview
- `/workspace/organizations/:organizationId/*` — organization operations

The organizer workspace gets a distinct shell: workspace sidebar/navigation, organization context and operational page layouts. Do not duplicate the consumer global navigation inside every workspace screen. Provide a clear route back to the consumer experience.

Route guards improve navigation UX only. Every protected operation must still be authorized by the backend. Do not treat hidden buttons or client-side roles as security controls.

## 5. State and data-fetching strategy

Use different tools for different state categories:

| State category | Strategy |
| --- | --- |
| Remote API data | TanStack Query |
| Local ephemeral UI state | React state/reducer |
| Shareable discovery/filter/sort state | URL search parameters |
| Session and identity | Dedicated auth/session provider backed by the identity API |
| Forms | React Hook Form with Zod schemas where complexity warrants it |
| Durable user preferences | Explicit persistence policy; do not persist secrets in local storage |

The exact libraries should be added in the implementation PR that needs them. Do not add dependencies speculatively.

All API calls go through one configured typed API client. Feature API modules define endpoint functions and query/mutation hooks. Components consume hooks and render states; they do not call `fetch` directly.

The API client must centralize base URL configuration, credentials/token handling as specified by the backend auth contract, JSON parsing, timeout/abort behaviour and normalized errors. Never hardcode production URLs or secrets. Environment variables must be validated at startup and documented in an example env file.

## 6. Design system and responsive layouts

Maintain shared design tokens and primitives for typography, color, spacing, borders, focus states, buttons, form controls, cards, dialogs and feedback states.

Two layout families are intentional:

- **Consumer shell:** mobile-first, discovery-led, editorial/visual content, compact navigation and accessible event cards.
- **Organizer workspace shell:** operational density, persistent contextual navigation, tables/forms, clear status and action hierarchy.

The two shells share design tokens and primitives but are not forced into the same page composition.

Requirements:
- Mobile-first responsive behaviour; test narrow Android and iOS viewport sizes as well as desktop.
- Keyboard-operable navigation and controls, visible focus, semantic landmarks and labels.
- Loading, empty, error, retry and partial-data states for all remote-data screens.
- Avoid fixed heights that clip content; use page-level scrolling only where content requires it.
- Respect reduced-motion preferences.

## 7. Event discovery algorithms

### 7.1 Candidate eligibility

Discovery must only display records returned by the backend public-discovery contract. The backend currently filters to published, public, moderation-clear events and supports category, city, text search, cursor and limit. Do not broaden visibility in the browser or query private endpoints to fill public results.

### 7.2 Location-first UX

1. Offer a manually selected city/location as the default reliable path.
2. Offer device/browser location as an optional convenience, only after clear user action and permission.
3. If permission is denied or unavailable, continue with manual selection and a useful default state.
4. Do not send precise coordinates unless the backend endpoint explicitly supports them and the user has opted into location-based discovery.
5. Current event venue data exposes city/state/country, not a verified geospatial coordinate contract. Therefore, initial discovery uses city/state matching, not radius or distance claims.

### 7.3 Filtering and URL state

Category, city, search term, sort mode and pagination cursor should be represented in URL query parameters where applicable. Refreshing or sharing a URL must preserve the same filter state. Invalid query parameters should be normalized safely to defaults.

Filtering is a hard eligibility constraint; ranking must never reintroduce events that fail the selected city/category/search constraints.

### 7.4 Search

Initial search uses the backend's supported title/summary search. Normalize whitespace and avoid client-side filtering of only the currently loaded page. Search suggestions, typo tolerance, synonyms and semantic/vector search are later enhancements and require evidence from usage.

### 7.5 Ranking

The current backend list order is publication recency. Do not claim that a weighted relevance ranking exists yet.

A later ranking design may evaluate text relevance, date proximity, category match, location match and freshness, but:
- weights are hypotheses, not product truth;
- hard filters are applied before ranking;
- ranking must be server-side over the eligible candidate set, not only the first page in the browser;
- cursor pagination must remain deterministic under the selected sort;
- ranking should be measurable with impressions, clicks, saves and downstream conversion where available;
- no popularity, ticket-sales or personalization signal should be used until trustworthy data and the required product consent exist.

Initial implementation should expose backend-supported filters and the existing publication ordering. A separate backend change is required before introducing new ranking or distance sorting.

## 8. Date, timezone and event lifecycle presentation

- Parse ISO timestamps with offsets and display them in the event's IANA timezone when the product context requires it.
- Always retain the event timezone in the data model; do not infer it from the viewer's device timezone.
- A multi-session event is not completed just because its first session ended.
- Derive customer-facing labels from all schedule sessions: upcoming, ongoing or completed. Treat postponed/cancelled as authoritative backend states when those states are exposed.
- Use a single tested date/time utility layer; do not scatter date arithmetic through components.
- Define boundary behaviour for exact start/end instants and daylight-saving transitions in tests.

## 9. Access-state presentation

The UI can explain and initiate an access action, but the backend decides access. Map backend access outcomes to clear user actions:

- Open access — show the next supported admission action.
- Approval required — offer an access request action.
- Invitation only — explain invitation requirements and validate through the backend.
- Restricted/on hold — do not offer access actions; display safe explanatory messaging.

Never expose exact private addresses, access instructions, private venue URLs, invitation tokens or restricted event details from public discovery responses. Do not implement checkout, payment, inventory or booking behaviour until the corresponding backend contract and product phase are approved.

## 10. Security and privacy

- Backend authorization is authoritative; client-side route guards are not security boundaries.
- Do not store passwords, access tokens or sensitive identity data in local storage.
- Do not log tokens, private event data or personal information.
- Request browser location only with user action and provide a manual alternative.
- Render user-generated descriptions as text or sanitized content; do not inject raw HTML.
- Treat all API responses as untrusted runtime data at the boundary; validate critical payloads where needed.
- Keep environment-specific API origins out of source control.

## 11. Quality gates

Every feature PR should include the applicable:
- TypeScript strict typecheck.
- Production build.
- Unit tests for domain transformations and algorithms.
- Component/integration tests for loading, empty, error and success states.
- API contract tests or mocked integration tests.
- Accessibility and responsive checks for changed journeys.

CI must be evaluated on the latest PR head SHA. Do not merge a failing or stale run.

## 12. Explicit non-goals for the discovery slice

- Payments, checkout, ticket inventory or refunds.
- Full authentication implementation unless required by a verified API contract.
- Organizer dashboard implementation.
- AI recommendations, semantic search or behavioural profiling.
- Geospatial radius search before backend coordinates and endpoint support exist.
- Vybe booking or Connect social features.

These boundaries keep the first vertical slice small without compromising the intended architecture.


## 12. Engineering workflow

Substantial feature work follows the repository [Engineering Standards](./ENGINEERING_STANDARDS.md). Define backend contracts and feature dependencies before parallel implementation, topologically order the dependency DAG, and use explicit decision records for consequential architectural changes.

- [Dependency Graph](./DEPENDENCY_GRAPH.md) records prerequisites, parallel work and implementation order.
- [Frontend Route Audit](./FRONTEND_ROUTE_AUDIT.md) records verified route coverage and backend gaps.
- [Testing Strategy](./TESTING_STRATEGY.md) defines risk-based verification.
- [Architecture Decision Records](./DECISIONS/README.md) preserve accepted decisions and rationale.
- [Release Checklist](./RELEASE_CHECKLIST.md) defines merge and production verification.

These practices supplement the architecture boundaries above; they do not authorize new backend capabilities or change the modular-monolith decision.
