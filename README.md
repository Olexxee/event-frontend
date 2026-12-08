# Events Frontend

React 19 + TypeScript frontend for the Events platform. The current route set includes public discovery and event details, browser identity and recovery, organizer onboarding and event draft management. The Modern Nightlife design system is implemented across the current pages. Vybe is staged, with its customer discovery phase now defined; Connect remains deferred.

## Current implementation

- Shared Modern Nightlife consumer shell with responsive hybrid navigation and a campaign-style home page.
- Public event discovery and event detail pages backed by the Events API, with responsive event cards, URL-synchronized search/city/category filters, timezone-aware schedules and explicit access-policy states.
- Manual city selection and backend-supported category/search filters; device geolocation is optional and not required.
- Registration, sign-in, in-memory access tokens, HttpOnly refresh-cookie session restoration, sign-out and account status.
- Email verification and password recovery screens wired to the identity API.
- Protected organizer workspace with organization listing and creation.
- Lightweight organizer applications with status/decision reason display. Website is optional; no business registration documents are collected in this flow.
- Organization context switching and managed event listing are implemented for active owner/admin memberships. Organizers can create/edit drafts with multiple schedules and timezone-aware inputs, then request publishing through the backend's approval, moderation, schedule and venue gates. The organizer workspace and editor have dedicated responsive layouts.
- Vybe and Connect have distinct module accents. Vybe customer discovery now includes catalogue listings, read-only offering details, quantity-pool availability, scheduled-session availability and accommodation room-night availability using property-local stay dates. No holds or bookings are created; checkout and payment remain deferred. See [Vybe Customer Discovery — Phase 1](docs/VYBE_CUSTOMER_DISCOVERY_PHASE_1.md), [Phase 2A](docs/VYBE_CUSTOMER_AVAILABILITY_PHASE_2A.md), [Phase 2B](docs/VYBE_CUSTOMER_TIME_SLOT_DISCOVERY_PHASE_2B.md) and [Phase 2C](docs/VYBE_CUSTOMER_ACCOMMODATION_AVAILABILITY_PHASE_2C.md). Connect remains deferred.
- Organization-scoped Vybe provider application/status workspace with current approvals, approved locations and managed offering summaries. The category-specific editor and publish flow are the next phase.
- Organizer Ticketing workspace is implemented against the merged backend management contract: event-scoped catalogue, immutable ticket versions, sales rules, lifecycle, audited capacity adjustments and private hold inspection. Public ticket selection is connected to Commerce order intents. Customer order tracking and a ticket wallet now use the customer-owned Commerce and Ticketing APIs; reservation and zero-value acceptance actions are strictly capability-gated by the backend. Admission credentials are fetched on demand and held only in page memory. Payments remain deferred, and a positive-value reservation is never represented as a paid or issued ticket.

## Stack

- React 19
- TypeScript (strict)
- Vite 7
- React Router 7
- TanStack Query 5
- Node.js 22+

## Architecture and delivery plan

- [Frontend architecture](docs/FRONTEND_ARCHITECTURE.md) — layering, module boundaries, navigation, discovery, privacy and quality rules.
- [Frontend implementation plan](docs/FRONTEND_IMPLEMENTATION_PLAN.md) — delivery phases, current implementation status and acceptance criteria.
- [Product design blueprint](docs/PRODUCT_DESIGN_BLUEPRINT.md) — page-by-page layouts, interaction algorithms, visual tokens, motion, responsive behaviour and accessibility acceptance.
- [Engineering standards](docs/ENGINEERING_STANDARDS.md) — required feature workflow, dependency analysis, architecture, testing, security and delivery principles.
- [Dependency graph](docs/DEPENDENCY_GRAPH.md) — prerequisites, implementation order and parallel work.
- [Frontend route audit](docs/FRONTEND_ROUTE_AUDIT.md) — route-by-route implementation status, backend contract gaps and prioritized next steps.
- [Work To Do — Functional Audit and Delivery Backlog](docs/WORK_TO_DO.md) — consolidated organizer dashboard findings, whole-product functionality audit inventory, dependency order, acceptance evidence and delivery rules.
- [Event builder interaction audit](docs/EVENT_BUILDER_INTERACTION_AUDIT.md) — organizer posting journey, verified backend publish rules, interaction gaps and implementation dependencies.
- [Ticketing organizer frontend audit](docs/TICKETING_ORGANIZER_FRONTEND_AUDIT.md) — backend contract crosswalk, data correctness rules, UX information architecture and dependency-ordered implementation plan.
- [Public ticket selection audit](docs/PUBLIC_TICKET_SELECTION_AUDIT.md) — guest access matrix, backend catalogue contract, selection-preview boundary and Commerce dependencies.
- [Testing strategy](docs/TESTING_STRATEGY.md) — risk-based test layers and regression requirements.
- [Release checklist](docs/RELEASE_CHECKLIST.md) — pre-merge, deployment and production verification.
- [Architecture Decision Records](docs/DECISIONS/README.md) — durable decisions and ADR template.
- [Vybe Customer Discovery — Phase 1](docs/VYBE_CUSTOMER_DISCOVERY_PHASE_1.md) — Phase 1 scope, verified API contract, discovery UX, algorithms, motion and acceptance criteria.
- [Vybe Customer Availability — Phase 2A](docs/VYBE_CUSTOMER_AVAILABILITY_PHASE_2A.md) — quantity-pool availability and inventory-model boundaries.
- [Vybe Customer Time-Slot Discovery — Phase 2B](docs/VYBE_CUSTOMER_TIME_SLOT_DISCOVERY_PHASE_2B.md) — public occurrence discovery, timezone handling and inventory-mode-specific read-only availability.
- [Vybe Customer Accommodation Availability — Phase 2C](docs/VYBE_CUSTOMER_ACCOMMODATION_AVAILABILITY_PHASE_2C.md) — property-local check-in/check-out dates, room quantity and per-night availability.
- [Vybe Provider Workspace — Phase 1](docs/VYBE_PROVIDER_WORKSPACE_PHASE_1.md) — organization-scoped provider applications, approval state and managed offering summaries.

Locked decisions:
- Hybrid navigation: shared platform navigation plus module-specific navigation.
- Location-first discovery: manual location selection is the reliable default; device location is optional.
- Separate organizer workspace with its own operational layout and navigation.
- Payments are a separate system and remain out of scope until the non-payment journeys are stable.

## Brand and visual system

The approved visual direction is **Modern Nightlife**: Midnight Ink (`#11101A`), Electric Violet (`#8B5CF6`), Pulse Coral (`#FF4D6D`), Neon Cyan (`#45D6D6`), Afterglow Amber (`#FFB84D`) and Warm Ivory (`#F5F1EA`). Events uses coral as its module accent; Connect uses cyan while retaining violet as the shared brand identity. See the [Product Design Blueprint](docs/PRODUCT_DESIGN_BLUEPRINT.md) for usage rules, accessibility requirements and motion guidance.

## Configuration

Copy `.env.example` to `.env` and set the API origin:

```bash
cp .env.example .env
```

`VITE_API_BASE_URL` must include the API version prefix, normally `/api/v1`. The local fallback is `http://localhost:3000/api/v1`; production deployments must set the deployed API URL explicitly. Configure the backend CORS allowlist with the exact frontend origin.

## Development

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev
```

## Verification

```bash
npm test
npm run typecheck
npm run build
```

CI runs the same test, typecheck and build checks on pull requests and pushes to `main`.

## Identity and session behaviour

- Sign-in: `POST /api/v1/auth/login`
- Registration: `POST /api/v1/auth/register`
- Session restore/rotation: `POST /api/v1/auth/refresh` using the HttpOnly refresh cookie
- Current account: `GET /api/v1/auth/me`
- Sign-out: `POST /api/v1/auth/logout`
- Email verification and password recovery use the corresponding backend identity endpoints.

The browser keeps access tokens in memory only. Refresh tokens are held in an HttpOnly cookie and are not copied into localStorage or sessionStorage. A confirmed unauthorized response clears the client session. Network failures and server errors are treated as service unavailability, not proof that the user is signed out; the user can retry session restoration.

## Organizer and event management APIs

- List organizations: `GET /api/v1/organizations`
- Create an organization: `POST /api/v1/organizations`
- List your organizer applications: `GET /api/v1/organizer-applications/mine`
- Submit an organizer application: `POST /api/v1/organizer-applications`
- List active event categories: `GET /api/v1/event-categories`
- List managed events: `GET /api/v1/organizations/:organizationId/events`
- Create an event draft: `POST /api/v1/events`
- Read a managed event: `GET /api/v1/managed/events/:id`
- Update a draft: `PUT /api/v1/managed/events/:id`
- Publish a draft: `POST /api/v1/managed/events/:id/publish`

Creating an organization makes the signed-in user its owner; it does not grant organizer approval. Only an active owner can apply. The application requires a 20–2,000 character description; a website URL is optional. Event schedules are entered in the event's IANA timezone (default `Africa/Lagos`) and converted to UTC before submission. The backend remains authoritative for membership, duplicate applications, draft editability, moderation and publishing eligibility. Publishing requires an approved organizer application, clear moderation, valid schedules and a venue for in-person/hybrid events. Saved drafts can be previewed inside the authenticated organization workspace. The preview reuses public event presentation but excludes exact addresses, access instructions and private venue links. Its readiness summary reports only the backend's current publish checks; it does not publish the event and does not invent ticket or media prerequisites.

## Engineering rules

- Backend contracts and authorization are authoritative. UI route guards are not security boundaries.
- Do not duplicate backend business rules in the browser.
- Do not introduce payment, booking, inventory or publishing behaviour without the corresponding approved backend contract.
- Keep environment-specific configuration out of source control; only the example file is committed.
- Keep feature API access behind the shared API client.
- Add automated tests for URL filter parsing/serialization, state classification and user-facing loading, error, empty and success states.
- Keep the consumer and organizer layouts distinct while reusing shared design tokens and primitives.


## Media uploads and attachments

- Event drafts support organization-authorized cover and gallery uploads from the organizer editor, including upload progress, cancellation, retry, removal and gallery ordering.
- Organization Settings supports logo and cover image management.
- Public Event pages render attached cover/gallery media; public Vybe offering pages render media from the published offering version.
- Uploads use the backend's server-managed Cloudinary multipart endpoint. Frontend code never receives Cloudinary API credentials or controls upload folders/public IDs.
- Provider-side Vybe media editing remains pending until the provider offering editor is implemented.
