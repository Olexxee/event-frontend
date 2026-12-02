# Organizer Ticketing Frontend — Audit and Implementation Contract

**Updated:** 2026-12-02  
**Repository:** `Olexxee/event-frontend`  
**Backend contract:** [Ticketing Organizer Management](https://github.com/Olexxee/Events/blob/main/docs/TICKETING_ORGANIZER_MANAGEMENT_DESIGN.md)  
**Backend API:** [PR #72](https://github.com/Olexxee/Events/pull/72)

## 1. Audit findings

### Existing foundation to reuse

- The organizer route is nested under `OrganizationWorkspaceLayout`, which already enforces the organization workspace access boundary and supplies the selected organization through outlet context.
- `useAuth` provides the authenticated user and access token.
- `apiRequest` centralizes the API base URL, bearer token, JSON serialization, credentials, and `ApiError` handling.
- `@tanstack/react-query` is already used for organizer data loading, pagination, caching, mutation state, and invalidation.
- `getManagedEvents` supplies the event selector data.
- `event-time.mjs` already converts between event-timezone wall-clock values and ISO timestamps, including daylight-saving ambiguity checks.
- The Guest Access workspace provides a proven event-scoped organizer UI pattern.

### Existing gap

The Ticketing route still renders the generic organizer placeholder. There was no Ticketing-specific API client, catalogue editor, sales-rule editor, capacity workflow, or hold-inspection view. The backend now exposes these contracts, so the frontend can be implemented without inventing new server behavior.

## 2. Backend API contract consumed by this UI

| Operation | Method and route |
|---|---|
| List organizer ticket types and inventory | `GET /managed/events/:eventId/ticket-types` |
| Create ticket type | `POST /managed/events/:eventId/ticket-types` |
| Create immutable ticket version | `POST /managed/events/:eventId/ticket-types/:ticketTypeId/versions` |
| Update sales rules | `PATCH /managed/events/:eventId/ticket-types/:ticketTypeId/sales-rules` |
| Pause, resume, or archive | `PATCH /managed/events/:eventId/ticket-types/:ticketTypeId/status` |
| Adjust capacity | `POST /managed/events/:eventId/ticket-types/:ticketTypeId/capacity-adjustments` |
| Inspect event holds | `GET /managed/events/:eventId/ticket-holds` |

The organizer UI consumes backend-authoritative `capacity`, `issuedQuantity`, `heldQuantity`, and `availableQuantity`. It does not recompute inventory or infer sale eligibility from client state.

## 3. Authorization and action gates

The backend is authoritative: only active organization OWNER/ADMIN members with an approved organizer application can use these endpoints. The frontend route remains nested inside the existing owner/admin workspace. It must not treat a hidden button as an authorization boundary.

- Create a ticket type: event must be PUBLISHED and moderation CLEAR.
- Version/sales-rule updates: event must be PUBLISHED or SALES_PAUSED and moderation CLEAR.
- Pause: allowed as a risk-reducing action in later event states.
- Resume: only PUBLISHED or SALES_PAUSED with moderation CLEAR.
- Archive: terminal; backend rejects while active unexpired holds exist.
- Capacity increase: only PUBLISHED or SALES_PAUSED with moderation CLEAR.
- Capacity decrease: may remain available in later states, but never below issued quantity plus active unexpired holds.

The UI may pre-disable operations based on the selected event and ticket status, but it must display server errors when the authoritative check rejects an operation.

## 4. Information architecture

The workspace is event-scoped:

1. **Header and event selector** — event name, lifecycle status, moderation status, and event timezone.
2. **Ticket catalogue** — responsive ticket-type cards with current version, NGN price, status, capacity, issued, held, available, per-order limits, sales window, and included benefits.
3. **Ticket type editor** — create a new type or create a new immutable version. Existing version details are prefilled; the command includes `expectedCurrentVersion`.
4. **Sales rules editor** — update the sales start/end and per-order limits. Blank dates explicitly clear the boundary.
5. **Capacity adjustment** — requires the expected current capacity and a reason. Display the minimum safe capacity derived from issued plus held inventory; the backend rechecks under the inventory row lock.
6. **Lifecycle controls** — pause, resume, and confirm permanent archive. Do not imply that pausing silently releases existing holds.
7. **Temporary hold inspector** — filter by status, paginate with the opaque cursor, and show hold ID, timestamps, ticket-type/quantity/price snapshots. Never show buyer email, profile details, raw tokens, or checkout references.

The catalogue and hold inspector use a responsive CSS grid. Card actions wrap horizontally; forms use two-column grids that collapse to one column on narrow screens. Motion is subtle and respects `prefers-reduced-motion`.

## 5. Data correctness rules

### Money

The API accepts integer minor-unit strings. The UI accepts Naira text and converts it with `BigInt`, never floating-point arithmetic. Only up to two decimal places are accepted. The API's 18-digit minor-unit limit is enforced client-side before submission. Display formatting also uses integer arithmetic.

### Time

Sales window inputs are interpreted in the event's IANA timezone, not the organizer's device timezone. Use `localDateTimeToIso` and `isoToLocalDateTime` from the shared organizer event-time helper. Reject nonexistent or repeated wall-clock times instead of silently shifting them.

### Version and capacity conflicts

- Version update includes `expectedCurrentVersion`. On HTTP 409, refresh the catalogue and require the organizer to review the current version before retrying.
- Capacity adjustment includes `expectedCapacity`. On HTTP 409, refresh inventory; never automatically replay a stale capacity command.
- Mutations invalidate the selected event's ticket types and hold queries.
- Do not optimistically change inventory counts. The server is authoritative.

## 6. Dependency graph and implementation order

```text
Organization workspace + auth token
                |
                v
         Managed events query
                |
                v
          Selected event
                |
        +-------+--------+
        |                |
        v                v
Ticketing API client   Event timezone
        |                |
        +-------+--------+
                |
                v
       Managed catalogue query
                |
       +--------+---------+
       |        |         |
       v        v         v
    Create   Version   Sales rules
       |        |         |
       +--------+---------+
                |
                v
        Lifecycle / capacity
                |
                v
        Hold inspection query
                |
                v
     Query invalidation + conflict UI
```

Implementation order:
1. Define typed API DTOs and route functions against the merged backend.
2. Add exact Naira conversion helpers and tests; reuse the event timezone helper.
3. Replace the placeholder with event selection and server-authoritative catalogue reads.
4. Add create/version and sales-rule forms.
5. Add lifecycle and capacity actions with explicit conflict/error states.
6. Add cursor-paginated hold inspection with the privacy boundary.
7. Verify typecheck, Node tests, production build, responsive behavior, keyboard access, and a live organizer API smoke test after deployment.

## 7. Explicit exclusions

- No order creation, checkout, payment provider, wallet, revenue, paid/unpaid counts, refund, or settlement UI.
- No ticket issuance, ticket transfer, QR code, admission scanning, or staff permission UI.
- No Vybe inventory or booking data in the Ticketing catalogue.
- A temporary hold is not an order, payment, ticket, or admission credential.
