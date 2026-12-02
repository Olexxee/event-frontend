# Public Ticket Selection — Audit and Implementation Contract

**Updated:** 2026-12-02  
**Implementation:** Merged in [frontend PR #48](https://github.com/Olexxee/event-frontend/pull/48); exact-head CI [run #153](https://github.com/Olexxee/event-frontend/actions/runs/46980099992) passed. Browser E2E and production smoke testing remain outstanding.  
**Frontend repository:** `Olexxee/event-frontend`  
**Backend repository:** `Olexxee/Events`  
**Guest catalogue policy:** [Events PR #74](https://github.com/Olexxee/Events/pull/74)

## 1. Audit findings

### Existing event detail experience

- `PublicEventPresentation` renders event description, gallery, schedules, organizer, venue, and access policy.
- It previously told visitors that ticketing was unavailable in this frontend phase.
- No public ticket catalogue API client or customer ticket-selection component existed.
- Event detail pages are publicly navigable, so the ticket discovery experience must account for anonymous visitors.

### Backend contract

`GET /events/:eventId/ticket-types` returns the currently sellable catalogue, including ticket name/class, price snapshot, benefits, per-order limits, sales window, and server-authoritative availability.

- Anonymous reads are allowed only when `visibility = PUBLIC` and `accessPolicy = OPEN`.
- Unlisted, invitation-only, and approval-required catalogues require authentication; the existing access-grant and approval checks remain authoritative.
- Ticket hold creation remains authenticated.
- The public catalogue excludes ticket types that are paused or outside their sales window. An empty result therefore means no ticket types are currently on sale, not necessarily that the event has no configured ticket types.
- Sold-out active types remain in the result with `availableQuantity = 0`.

## 2. Correct scope for this phase

Build a customer-facing catalogue and local selection preview only.

A selected quantity is browser state. It does not reserve inventory, create an order, initiate checkout, or guarantee availability. Do not call `POST /events/:eventId/ticket-holds` from this UI.

The current hold API creates a short-lived inventory reservation, but the platform does not yet have a durable Commerce order, hold-consumption, payment, or fulfilment contract. Exposing a reserve action before those contracts exist would create reservations that customers cannot complete.

## 3. Access and state matrix

| Visitor/event | Catalogue behavior |
|---|---|
| Anonymous + PUBLIC + OPEN | Show ticket options and local selection preview |
| Authenticated + PUBLIC + OPEN | Show ticket options and local selection preview |
| Anonymous + UNLISTED or INVITATION_ONLY | Prompt sign-in |
| Anonymous + APPROVAL_REQUIRED | Prompt sign-in |
| Authenticated + restricted event, no valid grant | Show access-required state |
| Authenticated + restricted event, valid grant | Show ticket options and local selection preview |
| Event not sellable, schedule ended, or access hold active | Show the server's not-currently-available state |
| No currently sellable ticket types | Show “No ticket types are currently on sale” |
| Active ticket type with zero available quantity | Show “Sold out” |

A hidden or disabled control is not an authorization boundary. The backend remains authoritative.

## 4. Selection behavior

- Show ticket class/name, NGN price, description, included benefits, availability, and per-order limits.
- Quantity choices are zero or values from `minPerOrder` through `min(maxPerOrder, availableQuantity)`.
- If remaining inventory is below the minimum order, disable selection and explain why.
- Availability is never recomputed from capacity in the browser; use the backend's `availableQuantity`.
- Calculate subtotal from the immutable `unitPriceMinor` snapshot using `BigInt`, never floating-point arithmetic.
- Display the subtotal as an estimate and show an explicit warning that inventory is not reserved and may change before checkout.
- Do not display revenue, payment state, orders, tickets issued, refunds, QR codes, or admission status.

## 5. Dependency graph

```text
Public event detail
       |
       v
Auth/session state
       |
       v
GET /events/:eventId/ticket-types
       |
       +---------------------------+
       |                           |
       v                           v
PUBLIC + OPEN guest read      Restricted event
       |                           |
       v                           v
Catalogue response           Sign-in + grant check
       |                           |
       +-------------+-------------+
                     |
                     v
          Server-authoritative options
                     |
                     v
        Local quantity selection state
                     |
                     v
         BigInt subtotal preview
                     |
                     v
      Explicit “not reserved / no checkout”
                     |
                     v
        Future Commerce order contract
                     |
                     v
          Hold binding and consumption
                     |
                     v
        Separate Payments integration
```

Implementation order:
1. Add a typed public catalogue client with optional bearer authentication.
2. Render catalogue loading, empty, sold-out, access-required, and retry states on the public event page.
3. Add local quantity controls constrained by server limits.
4. Add exact minor-unit subtotal calculation and tests.
5. Verify event detail, guest/authenticated access, restricted access, mobile layout, and keyboard behavior.
6. Keep hold creation out of scope until Commerce is designed and implemented.

## 6. Verification still required

- Browser E2E for anonymous public/open browsing, authenticated public browsing, restricted/no-grant access, sold-out and empty catalogues, and retry states.
- Confirm the public page never sends a hold-creation request.
- Confirm a stale catalogue does not imply inventory reservation; availability may change before a future checkout.
- Production smoke tests against the actual deployed backend and frontend commits.
