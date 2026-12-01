# Vybe Provider Workspace — Phase 1

**Route:** /organizer/:organizationId/vybe  
**Status:** Merged in event-frontend PR #35 (2026-12-01)  
**Backend dependency:** Events PR #60 (merged 2026-12-01)

## Outcome

Give an active organization owner/admin one reliable view of provider applications, current category approvals and managed offering summaries. Allow an organization to apply for a category and declared service locations without exposing unsupported private evidence upload.

This phase does not implement the category-specific offering editor, draft media manager, publish controls, customer booking or payments.

## Backend contracts

All provider reads are organization-scoped and enforce active OWNER/ADMIN authority on the server:

- GET /api/v1/organizations/:organizationId/vybe/provider-applications
- GET /api/v1/organizations/:organizationId/vybe/provider-approvals
- GET /api/v1/organizations/:organizationId/vybe/offerings?limit=20&cursor=:id
- GET /api/v1/organizations/:organizationId/vybe/offerings/:id
- POST /api/v1/vybe/provider-applications

The frontend must not use GET /vybe/provider-applications/mine as the organization workspace source. It must not use public catalogue detail to read or edit drafts.

## Page composition

1. Organization context is inherited from OrganizationWorkspaceLayout.
2. Provider category grid covers Accommodation, Dining, Drinks, Tables & lounges, VIP experiences and Other services.
3. Each category shows the latest application state, current approval state, review reasons, approved locations, conditions and expiry.
4. A managed offerings section shows draft/published version metadata and uses cursor pagination.
5. Application form is opened from the relevant category card; service locations are repeatable (1–10).

## Category eligibility algorithm

The frontend uses the dedicated current approval response; it never infers eligibility from an APPROVED application alone.

Precedence:
1. Current approval effectiveStatus ACTIVE → APPROVED; no reapplication.
2. SUSPENDED or REVOKED approval → restricted; no reapplication.
3. Open application (SUBMITTED, UNDER_REVIEW, NEEDS_INFORMATION) → show that application state; block duplicate submission.
4. EXPIRED approval → EXPIRED; allow reapplication.
5. Latest final application REJECTED or WITHDRAWN → show final state; allow reapplication.
6. APPROVED application with no corresponding approval record → show an explicit data inconsistency and block new submission.
7. No application or approval → NOT_APPLIED; allow application.

The backend remains authoritative and can still reject stale/conflicting submissions. On HTTP 409, refresh the application and approval queries before the user retries.

## Application algorithm

Client-side validation mirrors the server's current schema:
- category is fixed by the selected category card;
- service description: 20–1,500 characters;
- supply-authority statement: 20–2,000 characters;
- supply-authority attestation must be explicitly true;
- termsAccepted must be explicitly true;
- service locations: 1–10, each with city/state/country of 2–100 characters.

No evidence array is sent. The frontend must not create fake storage references, reuse public media upload for private documents or expose private evidence URLs. If the review team requests information, show the reason and evidence requirement metadata; do not offer an upload control until private evidence storage/access is designed.

**Terms publication risk:** The backend records terms version vybe-provider-v1, but the repository currently has no public terms text or terms-read endpoint. The checkbox must be linked to the actual approved, versioned terms before production release. Do not treat undisclosed terms as a complete consent experience.

## Query and failure behavior

- Applications, approvals and managed offerings are independent queries so one failure does not erase successful data from another section.
- Loading, error/retry and empty states are distinct. A failed query is never rendered as an empty list.
- Successful application submission invalidates application and approval queries.
- A 409 submission response also invalidates both queries and tells the user that category state was refreshed.
- Offerings use a 20-item cursor page; the load-more action is disabled while the next page is loading.
- Query keys are organization-scoped to prevent cross-organization cache reuse.

## Visual and accessibility rules

- Grid-first category and offering cards; no competing buttons stacked vertically.
- Application form fields use a responsive two-column grid that collapses to one column.
- Service locations use a responsive grid with a visible remove action; at least one location is always retained.
- Status is always expressed as text, not colour alone.
- Review reasons and approval conditions remain readable and wrap on narrow screens.
- Use visible labels, required-state semantics, field-level validation and live status announcements.
- Respect reduced-motion preferences and existing global focus styles.

## Acceptance criteria

- [x] OWNER/ADMIN can load organization applications, approvals and managed offerings.
- [x] Member/outsider cannot access the workspace APIs; frontend navigation is not treated as security.
- [x] Application evidence response types do not contain storageReference.
- [x] Current approval state overrides historical application state.
- [x] Expired approvals allow reapplication; suspended/revoked approvals do not.
- [x] Open applications prevent duplicate submission.
- [x] Approved application without approval record is shown as an inconsistency, not as eligible.
- [x] Application form enforces all current backend field constraints and sends no evidence references.
- [x] 409 refreshes application/approval state.
- [x] Offering list handles empty, failure, first-page and next-page states.
- [x] Public customer availability remains read-only; no booking/checkout/payment controls are introduced.
- [ ] Browser/device accessibility QA is completed before production release.

## Next phase

Build a content-only category-specific offering editor at:
- /organizer/:organizationId/vybe/offerings/new
- /organizer/:organizationId/vybe/offerings/:offeringId/edit

Use the merged managed offering detail endpoint for draft resume and the existing POST/PATCH draft APIs. Add media management only through the server-managed uploader and relational attachment endpoint. Keep publish controls hidden until the provider inventory management, private evidence and offering-readiness gaps in the [backend inventory audit](https://github.com/Olexxee/Events/blob/main/docs/VYBE_PROVIDER_INVENTORY_MANAGEMENT_AUDIT.md) are closed.


**Merge:** [PR #35](https://github.com/Olexxee/event-frontend/pull/35), merge commit 17500215e8e748ccc9b07539419f9be4201cc6d2.
