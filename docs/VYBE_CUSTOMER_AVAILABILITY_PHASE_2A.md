# Vybe Customer Availability — Phase 2A

**Status:** Read-only quantity-pool availability UI implemented; other inventory models blocked on public discovery contracts  
**Date:** 2026-11-30  
**Depends on:** Vybe public catalogue/detail API and inventory availability API  
**Related backend design:** `Olexxee/Events/docs/VYBE_DESIGN.md`

## 1. Objective

Add an honest availability signal to the customer offering detail page using the existing public quantity-pool availability endpoint. This is an informational read only. It does not reserve stock or make an offering bookable.

## 2. Verified endpoint

`GET /api/v1/vybe/offerings/:offeringId/availability`

The route accepts the public offering UUID and requires no customer authentication or query parameters. The success envelope contains `data.availability` with:

- `offeringId`
- `category`
- `inventoryEnabled`
- `allocatedQuantity` when an active pool exists
- `heldQuantity` when an active pool exists
- `committedQuantity` when an active pool exists
- `availableQuantity`

The backend calculates available quantity as allocated minus committed minus unexpired active holds. It returns `inventoryEnabled: false` and `availableQuantity: 0` when there is no active quantity pool. The UI must not translate this response into a sold-out claim: the offering may use a different inventory model.

## 3. Implemented customer behaviour

On the read-only offering detail page:

1. Fetch availability independently from the published offering detail.
2. Keep offering content visible if the availability request fails.
3. Show a pending state while the request is in flight.
4. Show the indicative quantity only when the API confirms an active quantity pool.
5. Show an explicit unsupported/not-exposed message when no active quantity pool is exposed.
6. Show zero availability only when the API confirms an active quantity pool with zero remaining units.
7. Show a verification error, never a sold-out state, when the API fails.
8. Do not add quantity selection, holds, checkout, payment, booking or ticketing controls.

Availability is a snapshot. It may change before a future hold request; a later hold must re-check inventory atomically.

## 4. Important inventory-model gaps

The backend already has read endpoints for other inventory models, but the customer detail contract does not currently expose the identifiers required to call them:

| Inventory model | Existing read endpoint | Missing customer discovery contract |
| --- | --- | --- |
| Quantity pool | `GET /vybe/offerings/:offeringId/availability` | None; offering ID is public |
| Time-slot capacity/resource | `GET /vybe/time-slots/:occurrenceId/availability` and `/resource-availability` | Public occurrence discovery by offering and date/time window |
| Accommodation room nights | `GET /vybe/accommodation/room-categories/:roomCategoryId/availability` | Public room-category discovery by offering, plus date-range input |

Do not expose provider-only inventory records or infer these identifiers from offering attributes. The next backend slice must add narrowly scoped public discovery contracts that return only eligible, customer-visible occurrences/room categories and preserve provider/category/publication gates. Accommodation availability must retain local stay-date and property-timezone semantics. Time-slot queries must retain UTC interval comparisons and the location IANA timezone.

## 5. Explicit exclusions

- Creating, extending, releasing or consuming any hold.
- Quantity, room, date, session or resource selection.
- Durable booking creation or booking management.
- Provider confirmation or fulfilment.
- Commerce, checkout, payments, refunds or wallet balances.
- Ticket issuance, QR admission or check-in.

## 6. Acceptance

- The detail page calls the real quantity-pool availability endpoint.
- Availability loading/error states do not block published offering content.
- Unsupported inventory is not presented as sold out.
- Zero is shown only for an enabled quantity pool with zero available quantity.
- The customer UI does not create holds or claim booking confirmation.
- Unit tests, typecheck, production build and latest-head CI pass.
- Responsive and accessibility checks cover the new status panel.
