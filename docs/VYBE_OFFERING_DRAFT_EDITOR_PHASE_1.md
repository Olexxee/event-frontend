# Vybe Offering Draft Editor — Phase 1

**Routes**
- /organizer/:organizationId/vybe/offerings/new
- /organizer/:organizationId/vybe/offerings/:offeringId/edit

**Status:** Implementation in progress  
**Prerequisites:** Backend PR #60 managed offering reads; backend PR #61 category activation read; backend PR #62 published-media inheritance (pending merge at time of implementation).

## Scope

Build and maintain category-specific offering content drafts and draft-version media. This phase does not manage inventory, publish offerings, create customer holds or implement booking/checkout/payment.

## API contracts

- GET /api/v1/organizations/:organizationId/vybe/provider-approvals
- GET /api/v1/organizations/:organizationId/vybe/offerings/:id
- GET /api/v1/vybe/catalogue/categories/activation
- POST /api/v1/vybe/offerings
- PATCH /api/v1/vybe/offerings/:id/draft
- POST /api/v1/media/upload (purpose VYBE_OFFERING)
- PUT /api/v1/media/attachments/vybe-offerings/:offeringId

The editor uses organization-scoped approvals and managed offering detail. It does not use public catalogue detail to resume drafts.

## Eligibility and location algorithm

1. New offering categories are limited to categories with an approval whose effectiveStatus is ACTIVE.
2. Existing offering category is immutable.
3. A selected location must match city/state/country in the current active category approval.
4. If the existing location is no longer approved, require the provider to select a currently approved location before saving.
5. The backend remains authoritative for owner/admin membership, provider approval and location checks.
6. Platform category activation is displayed separately. A provider approval does not imply the platform has activated that category.

## Content contract

- Title: 3–140 characters.
- Description: 30–3,000 characters.
- Location: city/state/country from approved locations; optional address up to 300 characters.
- Event association: PROVIDER_WIDE only. Event-specific and event-associated modes are not exposed because public discovery does not yet enforce their visibility semantics.
- Price: NGN only; amount is entered in naira and converted to a digit string in kobo/minor units (maximum 18 digits). Allowed units: PER_PERSON, PER_ITEM, PER_PACKAGE, PER_NIGHT, PER_SESSION, PER_TABLE. Accommodation must use PER_NIGHT.
- Inclusions/exclusions: up to 30 lines each; every line 2–200 characters.
- Cancellation terms and fulfilment terms: 20–2,000 characters each.
- mediaRefs is always an empty array. Media is represented by relational attachments.
- Existing structured cancellation policy is preserved on edit but remains read-only in this phase.

### Category attributes

| Category | Required fields and limits |
|---|---|
| Accommodation | propertyType enum; roomCategory 2–100; maxOccupancy 1–30; check-in/check-out HH:mm |
| Dining | cuisine 2–100; 1–8 service periods (2–80 each); min party 1–50; max party 1–100 and not below minimum; duration 15–600 minutes |
| Drinks | packageType 2–100; quantity 1–10,000; serviceWindow 2–160; ageRestricted boolean |
| Tables & lounges | resourceType 2–100; min occupancy 1–100; max occupancy 1–300 and not below minimum; duration 15–1,440 minutes |
| VIP experiences | experienceType 2–100; capacity 1–10,000; eligibility 10–1,000 |
| Other services | serviceType 2–100; scarceResource 10–500; fulfilmentEvidence description 10–500 |

The backend Zod schema remains authoritative. Client validation exists to catch invalid input before sending.

## Draft lifecycle

- New offering: POST creates the initial draft; after success navigate to the managed edit route.
- Existing draft: PATCH updates the draft without mutating published versions.
- Published offering with no draft: PATCH creates the next draft version. Backend PR #62 copies active media attachments from the current published version to the new draft; expired/inactive assets are excluded.
- Archived offerings and non-provider-wide event-associated offerings are not editable through this first editor.
- Save failure preserves form state. Unsaved changes trigger in-app and beforeunload protection.

## Media workflow

1. Save the offering draft first.
2. Upload one file at a time through server-managed multipart upload with purpose VYBE_OFFERING.
3. Accept JPEG/PNG/WebP/AVIF images up to 12 MiB and MP4/QuickTime/WebM videos up to 100 MiB.
4. Attach uploaded asset IDs through PUT /media/attachments/vybe-offerings/:offeringId with role GALLERY.
5. Maximum 12 attachments per draft version.
6. Reorder/remove operations replace the attachment set for the current draft only.
7. If upload succeeds but attachment fails, retain the uploaded asset in pending state so attachment can be retried without uploading again.
8. Never send media asset IDs in content.mediaRefs or use a direct Cloudinary client upload.

## Publication and inventory boundary

Publish controls are intentionally absent. The backend currently checks provider approval and category activation but does not verify required inventory readiness. Provider-side inventory reads/lifecycle and private evidence contracts are incomplete. See the [backend inventory management audit](https://github.com/Olexxee/Events/blob/main/docs/VYBE_PROVIDER_INVENTORY_MANAGEMENT_AUDIT.md).

Do not label a draft as published or a published listing as bookable. Do not expose inventory configuration until organization-scoped read and lifecycle APIs are available.

## Acceptance criteria

- [ ] New draft creation only offers actively approved categories and approved locations.
- [ ] Existing offering category is locked.
- [ ] Existing draft and published versions load correctly; event-linked/archived offerings are blocked from this first editor.
- [ ] Content validation matches backend Zod limits.
- [ ] NGN amount conversion is exact to two decimal places.
- [ ] Existing structured cancellation policy survives edits.
- [ ] Save errors preserve form content; unsaved navigation is guarded.
- [ ] New draft from published offering inherits active media without changing published attachments.
- [ ] Media upload uses server-managed API, progress, cancellation and attachment retry.
- [ ] Gallery reorder/remove updates only the draft version; max 12 is enforced.
- [ ] No Publish, inventory, booking, checkout or payment controls are exposed.
- [ ] Browser, keyboard, mobile and reduced-motion QA passes before production release.

## Next phase

Close provider inventory management reads/lifecycle and private evidence. Add a backend offering-readiness service that checks category activation, approval/location and required category supply; re-check readiness transactionally at publish. Only then build category-specific inventory setup and expose Publish.
