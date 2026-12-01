# Architecture Decision Records

Architecture Decision Records (ADRs) capture decisions that materially affect structure, technology, integration contracts, security, delivery or long-term maintenance.

## When to write an ADR

Write one when a decision:
- changes a system or module boundary;
- introduces or removes a significant dependency;
- changes API, state ownership, data flow or security posture;
- affects deployment, migrations, reliability or operational cost;
- resolves a consequential trade-off that future contributors may revisit.

Do not write ADRs for routine component styling, naming or reversible local implementation details.

## Naming

Use sequential names:

`NNNN-short-decision-title.md`

Example: `0001-adopt-engineering-playbook.md`.

## Required format

Copy [ADR Template](./TEMPLATE.md).

## Status values

- **Proposed:** under discussion; not an implementation instruction.
- **Accepted:** decision approved and current.
- **Superseded:** replaced by a later ADR; link the replacement.
- **Rejected:** considered and not selected; retain the rationale.

## Rules

- ADRs are append-only in intent. Correct factual errors, but do not silently rewrite history when a decision changes.
- A superseding ADR explains what changed and why.
- Link relevant ADRs from the architecture, implementation plan or feature documentation.
- An ADR records the decision; it does not replace implementation, tests or operational documentation.
