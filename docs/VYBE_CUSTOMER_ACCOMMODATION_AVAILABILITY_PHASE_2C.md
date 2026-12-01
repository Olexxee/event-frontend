# Vybe Customer Accommodation Availability — Phase 2C

**Status:** Frontend implementation in progress  
**Depends on:** Backend public room-category discovery PR #55 and existing public room-night availability endpoint  
**Scope:** Customer room-category discovery and read-only per-night availability only

## API contracts

### Resolve room category from offering

`GET /api/v1/vybe/accommodation/offerings/:offeringId/room-category`

Returns the operational room-category ID, name, description, maximum occupancy, property name/location and property IANA timezone. The backend only exposes categories with a current matching published offering, active provider/property/category, active approval, verified physical capacity and active future room-night allocation.

The response does not expose provider keys, physical inventory counts, evidence references, allocation lots or holds.

### Read room-night availability

`GET /api/v1/vybe/accommodation/room-categories/:roomCategoryId/availability?checkInDate=YYYY-MM-DD&checkOutDate=YYYY-MM-DD&roomQuantity=1`

The endpoint returns per-night available quantities, minimum available quantity across the stay, requested room quantity, an availability boolean and an `asOf` timestamp.

## Customer interaction algorithm

1. Resolve the room category from the offering ID.
2. Read the property's IANA timezone and calculate today's date in that timezone.
3. Default check-in to the property's local today and check-out to the next local calendar date.
4. Allow check-in, check-out and room quantity changes. Room quantity is limited to 1–20.
5. Validate a strict local date-only stay interval: check-out must be after check-in and the stay cannot exceed 366 nights.
6. Query availability only when the room category, date range and room quantity are valid.
7. Display each stay night and its remaining room quantity, plus the minimum quantity available across all nights.
8. Distinguish enough inventory, insufficient inventory for the requested room quantity, a zero-availability night, loading, request failure and malformed response.
9. Keep the offering detail page usable when discovery or availability fails.
10. State clearly that availability is indicative and no room has been held or reserved.

## Date and timezone invariants

- Treat check-in/check-out as property-local calendar dates, not timestamps.
- A stay consumes `[checkInDate, checkOutDate)`; checkout is not a consumed night.
- Use calendar-day arithmetic on `YYYY-MM-DD` values. Never add 24-hour milliseconds to local dates or convert them to UTC instants.
- Use the property's IANA timezone to determine the current local date.
- Format stay-night labels as date-only values without timezone shifting.
- Keep this model separate from time-slot occurrences, which use explicit-offset timestamps and occurrence IANA timezones.

## Explicit exclusions

- No room hold creation, booking, checkout, payment, refund or ticketing.
- No claim that a positive availability snapshot guarantees a reservation.
- No provider allocation details or physical-unit counts shown to customers.
- No generic availability model that collapses accommodation nights into time slots.

## Acceptance

- Public room category resolves by offering ID.
- Date defaults follow property-local date even when the browser timezone differs.
- Date-only arithmetic survives daylight-saving transitions.
- The availability query is disabled for invalid ranges or room quantities.
- Per-night counts and minimum availability are checked against the selected date range and requested room quantity.
- Loading, empty/ineligible, error, available, insufficient, sold-out and unknown states are distinct.
- Tests, typecheck, production build, responsive checks and latest-head CI pass.
