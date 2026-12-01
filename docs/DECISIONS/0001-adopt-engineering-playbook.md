# ADR-0001: Adopt a dependency-aware engineering playbook

- **Status:** Accepted
- **Date:** 2026-12-01
- **Owners:** Product and engineering
- **Related:** [Engineering Standards](../ENGINEERING_STANDARDS.md), [Dependency Graph](../DEPENDENCY_GRAPH.md), [Frontend Architecture](../FRONTEND_ARCHITECTURE.md)

## Context

The frontend has an established modular-monolith architecture, a product design blueprint and a phased implementation plan. However, planning and delivery practices need a consistent way to expose dependencies, order implementation, coordinate parallel work, preserve decisions and verify completed journeys.

Without a shared workflow, implementation can begin before API contracts or prerequisites are stable, and documentation can drift from the code.

## Decision drivers

- Reduce rework caused by hidden dependencies.
- Preserve the current architecture and product boundaries.
- Make parallel work safe by defining interfaces first.
- Improve consistency of testing, PR review and release verification.
- Avoid process overhead on small changes.

## Options considered

### Option A — Keep project planning informal

Benefits:
- Minimal documentation overhead.

Costs and risks:
- Dependencies and assumptions remain implicit.
- Repeated decisions and inconsistent acceptance criteria are more likely.

### Option B — Adopt a heavyweight enterprise process

Benefits:
- Extensive governance and formal controls.

Costs and risks:
- Excessive overhead for the current team and repository size.
- Encourages process compliance rather than useful engineering outcomes.

### Option C — Adopt a lightweight, risk-based playbook

Benefits:
- Consistent workflow for substantial features.
- Explicit dependency ordering, contracts, quality gates and decision history.
- Small changes can use a shortened process.

Costs and risks:
- Requires maintaining a small set of living documents.
- Poorly scoped graphs or ADRs can become bureaucracy.

## Decision

Adopt the lightweight, risk-based playbook in `docs/ENGINEERING_STANDARDS.md`. Use topological sorting for substantial feature dependency graphs, Critical Path Method when scheduling warrants it, contract-first integration, ADRs for consequential decisions, risk-based testing, and exact-head CI plus production verification.

Retain the existing architecture and product blueprint as authoritative. The playbook does not authorize new product capabilities, payment integration, booking flows or module scope.

## Consequences

### Positive
- Feature work begins with explicit prerequisites and acceptance criteria.
- Backend/frontend parallelism is coordinated through stable contracts.
- Delivery and verification expectations are consistent.

### Negative / trade-offs
- More upfront planning for cross-module and high-risk work.
- The dependency register and implementation plan must be updated as work changes.

### Follow-up work
- [ ] Use the dependency template for the next substantial frontend feature.
- [ ] Audit the current implementation against the design blueprint.
- [ ] Review the playbook after two substantial feature deliveries and remove any process that adds no value.

## Validation

The playbook is useful if subsequent features show fewer avoidable contract mismatches, blocked tasks, duplicate implementations and regressions, without materially increasing lead time for small changes.
