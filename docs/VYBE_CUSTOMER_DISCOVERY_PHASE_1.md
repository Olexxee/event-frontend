# Vybe Customer Discovery — Phase 1

**Status:** Catalogue discovery implemented; read-only offering detail in progress  
**Owner:** Events Frontend  
**Date:** 2026-11-30  
**Product mode:** Staged launch  
**Depends on:** Events API, Identity (optional for discovery), Vybe public catalogue  
**Related backend design:** `Olexxee/Events/docs/VYBE_DESIGN.md`

## 1. Objective

Deliver the first real customer-facing Vybe experience: a location-aware discovery surface that displays only offerings returned by the public Vybe catalogue API.

This phase establishes the storefront and its data contract. It does not claim that a displayed offering is currently bookable. Availability selection, holds, durable bookings, checkout and payment are later phases.

## 2. Product boundary

Vybe is the marketplace for event-linked and standalone experiences. It is not limited to hotels or hospitality and must not be reduced to a generic event add-on list.

The customer should be able to:
- Understand what Vybe offers.
- Browse offerings in a selected city/state.
- Narrow results by an activated category.
- Inspect concise listing information and open a read-only offering detail view.
- Understand when no eligible listings are available.

Phase 1 is discovery only. It does not reserve inventory or promise availability.

## 3. Categories and staged activation

The backend catalogue currently recognizes these categories:

| API category | Customer-facing label |
| --- | --- |
| `ACCOMMODATION` | Stays |
| `DINING` | Dining |
| `DRINKS` | Drinks |
| `TABLES_LOUNGES` | Tables & lounges |
| `VIP_EXPERIENCES` | VIP experiences |
| `OTHER_SERVICES` | Other experiences |

The category list is a domain taxonomy, not a promise that every category is live. The public catalogue endpoint already filters offerings to categories whose platform activation is active, and also filters out unpublished offerings, inactive organizations and providers without current category approval. The frontend must use the API response as the source of truth.

Do not hard-code every category as an active filter option. The customer-facing category controls should be derived from categories represented in the current response, or from a future explicit public active-category endpoint. A category with zero current listings should not be advertised as operational merely because its enum exists.

## 4. Verified backend contract

### Endpoint

`GET /api/v1/vybe/catalogue`

The backend router declares `GET /vybe/catalogue`; the frontend API base URL supplies the `/api/v1` prefix.

### Supported query parameters

| Parameter | Type | Meaning |
| --- | --- | --- |
| `category` | Vybe category enum | Exact category filter |
| `city` | string | Case-insensitive exact city match |
| `state` | string | Case-insensitive exact state match |

There is currently no server-side free-text search, price range, date/availability filter, sort parameter, cursor or page-size parameter.

### Response

The controller returns a success envelope with `data.offerings`. Each public offering contains:
- `id`
- `category`
- `providerName`
- `version`
- `content` — the published content snapshot
- `publishedAt`

Relevant published content fields include:
- `title`, `description`
- `mediaRefs`
- `inclusions`, `exclusions`
- `location.city`, `location.state`, `location.country`
- `price.amountMinor`, `price.currency`, `price.unit`
- `cancellationTerms`, `fulfilmentTerms`
- category-specific `attributes`

The list response is an array, not a paginated page object. The detail endpoint returns `data.offering` and queries by ID, so direct links do not depend on the 100-result list cap.

### Important API limitations

The discovery list currently returns at most 100 candidate offerings and applies location/category filtering in the backend. It does not expose cursor pagination or free-text search. Do not implement fake pagination, claim the results are exhaustive, or filter only the first 100 results and present that as a complete search.

The `price.amountMinor` value is a string of minor units and `currency` is currently `NGN`; frontend formatting must preserve the integer precision. The `mediaRefs` are references, not guaranteed browser-ready image URLs. Do not pass them directly to an image element until the media delivery contract is verified. Use a deliberate category fallback image where no resolved public asset is available.

The backend applies an additional future-supply eligibility check for accommodation. For other categories, catalogue visibility must not be mistaken for real-time inventory availability. No category should display “available now” or a bookable badge from catalogue presence alone.

## 5. Phase 1 page blueprint

### Route and navigation

- Route: `/vybe` (with optional query parameters for selected city/state/category).
- Entry points: global module navigation and relevant event detail cross-links when event association is available.
- Preserve the existing hybrid platform navigation.
- Keep the Vybe surface visually distinct while using the shared Modern Nightlife design tokens.

### Layout

1. **Hero / orientation**
   - Short statement explaining Vybe as experiences around events and beyond.
   - Location selector with a manual city/state choice.
   - Do not request device location permission automatically.
2. **Category navigation**
   - Show only categories supported by current public results until a dedicated active-category contract exists.
   - Include an “All experiences” state.
3. **Discovery results**
   - Responsive card grid.
   - Each card shows title, category, provider, city/state, concise description and price basis only when present and valid.
   - Show inclusions as concise supporting information when available.
   - Do not display provider ratings, reviews, distance, inventory counts or availability unless the backend later supplies them.
4. **State handling**
   - Initial loading skeleton.
   - Empty state for a valid search with no matching offerings.
   - Error state with retry.
   - Service-unavailable state distinct from an empty catalogue.
   - Partial/limited-result disclosure if the API remains capped at 100.
5. **Listing action**
   - Cards link to a read-only detail route backed by the same published catalogue snapshot.
   - Do not label the action “Book now”. Use “Explore” or “View details”.
   - Offering detail is fetched by ID from the public catalogue; a refresh or shared link does not rely on the discovery list cache.

### Responsive behaviour

- Mobile-first single-column layout at narrow widths, two columns at medium widths and three columns only when card content remains readable.
- Location and category controls must remain usable without horizontal page overflow.
- Category navigation may scroll horizontally, with visible focus states and no hidden keyboard traps.
- Cards must not use hover as the only way to reveal information or actions.

## 6. Interaction algorithms

### 6.1 Location selection

1. Start with no inferred precise location.
2. Allow manual city and state selection/input.
3. Submit the selected location to the backend using the exact `city` and `state` parameters.
4. Preserve the selection in the URL so refresh, share and browser history restore the same discovery context.
5. Changing city or state resets any category selection only if the selected category is no longer represented; otherwise retain it.
6. Do not calculate distance or “near me” ranking in the browser.
7. Device geolocation is optional and out of scope for this phase.

### 6.2 Category selection

1. Derive currently represented categories from returned public offerings.
2. Selecting a category updates the URL and triggers a catalogue query with the exact enum value.
3. “All experiences” removes the category parameter.
4. If a category query returns no listings, show a category-specific empty state and a clear way back to all experiences.
5. Never infer category activation from the static enum list.

### 6.3 Query lifecycle and caching

- Use the shared API client and TanStack Query.
- Query key must include normalized city, state and category.
- Debounce only if a text-search control is added after the backend supports it; Phase 1 does not invent client-only search.
- Keep previous results only when the query context remains clear; label stale results if they are intentionally retained.
- Retry transient network/server errors through an explicit retry action. Do not convert errors into empty arrays.
- Do not optimistically create or mutate catalogue offerings from the customer surface.

### 6.4 Listing card rendering

- Treat the published `content` snapshot as untrusted display data: validate optional fields and provide safe fallbacks.
- Treat `amountMinor` as the backend's decimal-string minor-unit value, `currency` as `NGN`, and `unit` as the supported enum. Format without converting large integer values through JavaScript floating point. Do not hard-code a currency conversion or infer a price from category.
- Render category-specific metadata only when its attribute shape matches the category.
- Do not render `mediaRefs` as URLs until a media resolver/public asset contract is available.
- Do not imply availability, instant confirmation, booking status or ticket admission.

## 7. Motion and visual direction

- Preserve the approved Modern Nightlife visual system.
- Use restrained entrance transitions for the hero and result cards; avoid staggered animations that delay content access.
- Filter changes should update the results region with a short opacity transition, not a full-page transition.
- Skeletons should be static or use low-motion shimmer; respect `prefers-reduced-motion`.
- No autoplay video, parallax, scroll-jacking or large blur-heavy effects.
- Focus, selected and loading states must remain visible without relying on animation or colour alone.

## 8. Accessibility and quality gates

Test at 360px, 390px, 768px, 1024px and 1440px.

- All controls have visible labels and keyboard operation.
- Category selection exposes selected state to assistive technology.
- Result count and loading/error changes are announced appropriately without excessive live-region chatter.
- Images have meaningful alt text when informative; decorative fallbacks use empty alt text.
- Price, location and category are not conveyed by colour alone.
- Contrast, focus visibility, 200% zoom and reduced motion are verified.
- No horizontal overflow or card action reachable only by hover.

## 9. Explicitly out of scope

- Availability selection and all booking-specific actions. Read-only offering detail is included.
- Live availability, date calendars, time-slot selection, quantity selection or room-night search.
- Inventory holds and booking conversion.
- Provider onboarding or provider workspace.
- Customer booking history and cancellation.
- Ticket selection, ticket issuance, QR admission or check-in.
- Cart, mixed ticket/Vybe orders, checkout, payment, refunds or wallet balances.
- Ratings/reviews, distance ranking, recommendations or free-text search until their source contracts exist.

## 10. Dependencies and follow-up API work

Before expanding discovery beyond the current contract, backend work is required for:
1. Stable cursor pagination and an explicit total/has-more contract.
2. Server-side text search over approved public fields.
3. A public active-category list, including display labels and ordering, if category navigation must show active-but-empty categories.
4. Public media URL resolution or a signed/public asset delivery contract.
5. Explicit public listing detail endpoint if the catalogue response is not sufficient for detail views.
6. Date-aware availability query contracts per inventory model; do not unify room nights, dining slots and quantity pools into one generic availability request.

## 11. Definition of done

Phase 1 is accepted only when:
- `/vybe` uses the real public catalogue API.
- Manual city/state and category filters are URL-backed and survive refresh/back/forward navigation.
- Only API-returned public offerings are shown.
- Loading, empty, error, retry and limited-result states are tested.
- Cards accurately display only verified published content and do not imply bookability.
- Media references are not treated as public URLs without a resolver.
- Mobile, keyboard, screen-reader, contrast and reduced-motion checks pass.
- Unit/component tests, typecheck, production build and latest-head CI pass.
- README, implementation plan and product blueprint point to this document as the Phase 1 source of truth.
