# Engineering Standards

**Status:** Adopted for this repository  
**Applies to:** `Olexxee/event-frontend`  
**Last updated:** 2026-12-01

This document defines the default engineering workflow for this repository. It supplements, and does not replace, [Frontend Architecture](./FRONTEND_ARCHITECTURE.md), [Product Design Blueprint](./PRODUCT_DESIGN_BLUEPRINT.md) and the active [Implementation Plan](./FRONTEND_IMPLEMENTATION_PLAN.md).

## 1. Non-negotiable principles

1. Backend contracts and authorization remain authoritative. The frontend must not invent capabilities or security guarantees.
2. Keep the modular-monolith architecture. A feature owns its internals and exposes only deliberate public contracts.
3. Prefer the simplest design that solves a demonstrated problem. No speculative abstraction or dependency.
4. Define dependencies and acceptance criteria before substantial implementation.
5. Preserve existing product decisions unless an explicit decision record supersedes them.
6. Make user-visible states honest: loading, empty, unavailable, error, pending and confirmed are distinct.
7. Keep documentation synchronized with meaningful implementation and architectural changes.
8. A feature is not complete because it renders. Its interaction, failure, accessibility, responsive and integration paths must be verified.

## 2. Standard feature workflow

For every substantial feature or phase:

1. **Frame the problem:** user, problem, scope, exclusions and measurable outcome.
2. **Inspect the system:** current code, routes, reusable components, backend endpoints, schemas and existing tests.
3. **Define the contract:** request/response types, errors, auth requirements, state ownership and API limitations.
4. **Map dependencies:** list prerequisite tasks and relationships in `DEPENDENCY_GRAPH.md`; identify independent work.
5. **Order the work:** topologically sort the dependency DAG. Identify the critical path and parallelizable tasks.
6. **Design the interaction:** page structure, responsive layout, states, keyboard behaviour, motion and acceptance criteria.
7. **Implement in vertical slices:** complete a real user outcome across UI, API adapter, state and tests; avoid disconnected scaffolding.
8. **Verify by risk:** prioritize permissions, identity, destructive actions, dates/timezones, inventory and transaction-sensitive behaviour.
9. **Review and deliver:** inspect the complete diff, run quality gates, update docs and report exact CI status for the latest PR head.
10. **Close the loop:** after merge/deploy, verify the resulting application and update the implementation plan.

Small copy, styling or isolated maintenance changes may use a shortened version. Record why any material gate is not applicable.

## 3. Dependency analysis

Model implementation tasks as a directed graph:

- An edge `A -> B` means B requires A to be completed or its contract to be stable.
- The graph must be acyclic. A cycle means the boundary or sequencing needs redesign.
- Use topological sorting to identify valid implementation orders.
- Use Critical Path Method (CPM) when estimates and delivery dates matter; topological order alone does not estimate duration.
- Independent tasks may proceed in parallel only when their interfaces and ownership are clear.
- Record dependencies on backend work explicitly; do not silently substitute mock behaviour for missing production contracts.

Do not build a graph for every tiny CSS adjustment. Use it for features, multi-page work and cross-module changes.

## 4. Architecture and decisions

- Follow the modular-monolith boundaries in [Frontend Architecture](./FRONTEND_ARCHITECTURE.md).
- Use C4 diagrams when a system, deployment or integration boundary is difficult to understand; do not create diagrams for trivial changes.
- Record consequential decisions in [Decision Records](./DECISIONS/README.md).
- Use Domain-Driven Design concepts where business rules and ownership are complex. Do not introduce aggregates, repositories or domain layers mechanically into simple UI code.
- Feature modules may depend on shared infrastructure and their own internals, not another module's private files.
- Keep API access behind the shared typed API client.

## 5. Contracts and state

- Agree API contracts before parallel frontend/backend work.
- Treat runtime API payloads as untrusted; validate critical boundaries.
- Use TanStack Query for remote server state, local React state for ephemeral UI state, URL parameters for shareable navigation/filter state, and the auth provider for session state.
- Model multi-step workflows with explicit states and permitted transitions. Use state machines when invalid transitions or lifecycle complexity are material.
- Prevent duplicate submissions in the UI, but enforce duplicate protection on the server for consequential operations.
- Use idempotency keys only where the backend contract supports them; a client-generated key alone is not a guarantee.
- Do not duplicate authorization or business eligibility rules in the browser.

## 6. Testing policy

- Use test-first development for high-risk deterministic business logic and complex state transitions.
- Test user-observable behaviour, not implementation details.
- Add regression tests for fixed defects.
- Prioritize risk: security and authorization boundaries, session lifecycle, publishing, dates/timezones and inventory representations receive stronger coverage than decorative components.
- Use contract tests or schema-level checks when frontend/backend drift is a realistic risk.
- Do not claim coverage for behaviour that tests do not exercise.

See [Testing Strategy](./TESTING_STRATEGY.md).

## 7. Performance and reliability

Apply techniques where they solve measured or predictable problems:

- Debounce user-driven search input when requests would otherwise be excessive.
- Throttle high-frequency events when appropriate.
- Paginate or cursor-fetch growing datasets; do not load unbounded collections.
- Cache remote data with explicit freshness and invalidation rules.
- Abort obsolete requests where supported.
- Use optimistic updates only when rollback and conflict behaviour are clear.
- Do not add caching, retries or background polling without defining stale-data and failure semantics.
- Respect reduced-motion preferences and avoid layout shifts.

## 8. Security and privacy

- Never treat route guards, hidden controls or client-side role checks as authorization.
- Never store passwords, access tokens or refresh tokens in browser storage.
- Do not log credentials, tokens or private user data.
- Do not expose private provider evidence, restricted event data or admission credentials through public UI contracts.
- Validate user input and render user-generated content safely.
- Keep secrets and production configuration out of source control.
- Request sensitive browser permissions only after clear user action and provide a usable alternative.

## 9. Pull requests and delivery

- Keep PRs small enough to review and coherent enough to deliver a complete slice.
- Do not open multiple overlapping PRs that modify the same foundation without a reason.
- CI must pass on the exact latest PR head before merge.
- Required local checks: `npm ci`, `npm test`, `npm run typecheck`, `npm run build`.
- Review migration/API compatibility and deployment implications even in a frontend repository.
- Update README, implementation plan, architecture, design blueprint or feature docs when their facts change.
- After deployment, verify the actual deployed experience; CI success is not production verification.

## 10. Definition of Done

A feature is done only when applicable criteria are met:

- [ ] Scope, exclusions and acceptance criteria are documented.
- [ ] Dependencies and backend contracts are understood.
- [ ] No unauthorized or unsupported capability is implied.
- [ ] Loading, empty, error, retry, pending and success states are handled as applicable.
- [ ] Keyboard, focus, semantic labels and reduced motion are considered.
- [ ] Responsive behaviour is checked at relevant viewport sizes.
- [ ] Automated tests cover important behaviour and regressions.
- [ ] Test, typecheck and production build pass.
- [ ] Documentation and handoff are current.
- [ ] Latest-head CI passes before merge.
- [ ] Production is verified after deployment when the change is released.
