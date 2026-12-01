# Vybe Customer Time-Slot Discovery — Phase 2B

**Status:** Frontend implementation in progress  
**Depends on:** Backend public time-slot discovery PR #54 and existing read-only occurrence availability endpoints  
**Scope:** Customer-visible session discovery and read-only availability only

## Verified API contracts

### Discover occurrences

`GET /api/v1/vybe/offerings/:offeringId/time-slots?from=<ISO-8601>&to=<ISO-8601>&limit=50`

- `from` and `to` require explicit UTC offsets.
- The window cannot exceed 31 days.
- The public endpoint returns eligible active occurrences in ascending start-time order.
- Returned fields are restricted to `id`, `inventoryMode`, `timezone`, `serviceStartsAt` and `serviceEndsAt`.
- It does not expose resource group IDs, resource IDs, capacity configuration, holds or occupancy.
- Backend public-offering eligibility is rechecked before returning occurrences.

### Read availability by inventory mode

- `CAPACITY`: `GET /api/v1/vybe/time-slots/:occurrenceId/availability`
  - Response includes `availableQuantity`, capacity, committed and held quantities, and `asOf`.
- `EXCLUSIVE`: `GET /api/v1/vybe/time-slots/:occurrenceId/resource-availability`
  - Response includes `availableResourceCount`, `eligibleResourceCount` and `asOf`.

The frontend must call only the endpoint matching the occurrence's returned `inventoryMode`. A mismatched response is unknown, not sold out.

## Customer interaction

1. When offering details load, request a rolling 14-day UTC discovery window. This stays below the backend's 31-day maximum.
2. Display occurrence start/end in the occurrence's IANA timezone, never the browser's implicit timezone.
3. Fetch read-only availability independently for each occurrence.
4. Show pending, error, available, sold-out and uninterpretable states separately.
5. A capacity occurrence shows remaining places; an exclusive occurrence shows remaining resources. Do not leak resource identity.
6. If occurrence discovery fails, preserve the offering detail and explain that sessions could not be verified.
7. If no occurrences are returned, say no sessions are published in the queried 14-day window; do not claim the offering is unavailable overall.
8. Display a persistent disclaimer: availability is indicative and no reservation is created.

## Explicit exclusions

- No session selection, quantity selection or date-picker booking flow.
- No holds, bookings, checkout, payment, ticketing or provider confirmation.
- Accommodation room-night discovery remains a separate phase with local stay dates and property timezone semantics.
- No generic availability abstraction that erases inventory-mode differences.

## Acceptance

- Real public occurrence endpoint used with a valid bounded window.
- Correct availability endpoint selected by inventory mode.
- Occurrence date/time formatted in its IANA timezone.
- Error, empty, pending, available, sold-out and unknown states handled without hiding offering details.
- Automated tests cover timezone conversion and inventory response classification.
- Typecheck, tests, production build and latest-head CI pass.
