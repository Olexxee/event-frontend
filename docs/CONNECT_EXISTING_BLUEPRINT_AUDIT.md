# Connect Existing Blueprint and Frontend Audit

**Audit status:** Completed for the current frontend blueprint and route/module surface  
**Audited branch:** `main`  
**Purpose:** Establish what exists before extending Connect with organizer, organization and brand discovery  
**Related proposal:** [Connect Discovery Upgrade Proposal](./CONNECT_DISCOVERY_UPGRADE_PROPOSAL.md)  
**Original blueprint:** [Product Design & Interaction Blueprint — section 5.17](./PRODUCT_DESIGN_BLUEPRINT.md#517-connect--connect)

## 1. Executive finding

Connect is intentionally deferred in the existing product blueprint and is not implemented as a discovery or social module in the current frontend.

The current route `/connect/*` renders a transparent placeholder. There is no dedicated Connect module, search API, organizer directory, brand directory, profile detail route, portfolio discovery or inquiry flow in the audited frontend tree.

Therefore, this is not a case of replacing an existing Connect experience. The correct approach is to preserve the existing platform navigation and product architecture, then add the agreed discovery capabilities within Connect when the outstanding product and backend contracts are ready.

## 2. Existing blueprint position

The original blueprint's section 5.17 marks Connect as deferred and explicitly requires decisions about:

- Core job-to-be-done and relationship model.
- Profile visibility and access.
- Whether users can follow, message, join groups or only connect through event context.
- Blocking, reporting, moderation, privacy and abuse handling.
- Notifications and consent.

It also prohibits fake profiles, empty chat screens and a social feed while those decisions remain unresolved.

**Audit conclusion:** The new proposal must remain additive. It must not silently replace the original blueprint or reinterpret Connect as a generic social network.

## 3. Frontend route and navigation audit

### 3.1 Route

File: `src/app/router.tsx`

Current route:

- `connect/*` renders `PlaceholderPage`.
- The placeholder explains that Connect's purpose, privacy and safety boundaries are still being defined.
- No dedicated Connect page module or nested Connect route hierarchy exists.

### 3.2 Platform navigation

File: `src/app/layouts/PlatformLayout.tsx`

- Connect already has a primary platform navigation entry.
- It sits alongside Events and Vybe.
- The platform header and navigation should be preserved.
- The Connect upgrade should not introduce a new global navigation system without a separate product decision.

### 3.3 Home page

File: `src/app/pages/HomePage.tsx`

- Connect already has a home module card.
- Its current copy describes a future connection layer and says its purpose and privacy rules are being defined.
- The card and destination can be retained.
- Copy should only be updated when the upgraded Connect scope is approved for public communication.

### 3.4 Placeholder

File: `src/app/pages/PlaceholderPage.tsx`

- Connect-specific copy makes the deferred state explicit.
- It states that profiles, feeds and messaging are not live features.
- This is appropriate while the module remains unimplemented.
- Do not remove the placeholder until a real Connect experience is ready to replace it.

## 4. Reusable frontend patterns

### 4.1 Event discovery

Files:

- `src/modules/events/EventsPages.tsx`
- `src/modules/events/events.api.ts`
- `src/modules/events/event-discovery.utils.mjs`

Existing patterns include:

- Search and category/location filters.
- URL search-parameter persistence.
- Query-driven result loading.
- Paginated event results.
- Loading, error, retry and empty states.
- Event result cards.

**Reuse opportunity:** These are proven frontend patterns for Connect search and result states. They should be adapted to Connect's entity types and data contracts, not copied wholesale. Event categories are not automatically organizer service categories.

### 4.2 Vybe discovery

Files:

- `src/modules/vybe/VybeDiscoveryPage.tsx`
- `src/modules/vybe/vybe.api.ts`

Existing patterns include:

- Category and location filtering.
- URL-backed filter state.
- Catalogue result cards.
- Explicit loading, error and empty states.
- Clear distinction between discovery and booking/availability.

**Reuse opportunity:** The category/location filter pattern is relevant to service discovery. Vybe's offering catalogue and provider identity are not substitutes for organizer profiles or brand profiles.

### 4.3 Organization identity and branding

File: `src/modules/organizer/OrganizationBrandingManager.tsx`

The existing organizer workspace supports organization logo and cover media.

**Boundary:** This is organization branding management, not a public organization profile, personal organizer profile or brand profile. It does not provide a Connect-ready public directory or profile detail contract.

### 4.4 Organizer workspace and account

Relevant files include:

- `src/app/layouts/OrganizerLayout.tsx`
- `src/modules/organizer/OrganizationWorkspaceLayout.tsx`
- `src/modules/organizer/OrganizerPages.tsx`
- `src/modules/identity/IdentityPages.tsx`

The existing authenticated organizer workspace and organization membership context are natural places to expose profile setup and editing to eligible organizers.

Existing organizer accounts must be supported through an explicit profile backfill or equivalent resource lifecycle. Do not force existing organizers through a duplicate organizer application.

## 5. Responsive and visual system observations

- The platform navigation already has a responsive mobile treatment.
- Existing discovery pages use responsive card grids and filter layouts.
- Shared styling includes a Connect accent token and placeholder styling.
- There is no Connect-specific responsive discovery layout to preserve because the discovery module does not exist yet.

**Recommendation:** Preserve the established platform shell and responsive navigation. Build Connect's internal responsive layouts using the existing discovery patterns and shared design tokens. Do not redesign the platform's major navigation as part of this upgrade.

## 6. Capability inventory

| Capability | Current frontend status | Decision |
|---|---|---|
| Connect primary navigation | Exists | Preserve |
| Connect home card | Exists | Preserve; update copy only when appropriate |
| Connect placeholder | Exists | Keep until replacement is ready |
| Connect search | Not found | New capability |
| Service/category discovery | Not found in Connect | New capability |
| Location discovery | Not found in Connect | New capability |
| Portfolio/experience discovery | Not found | New capability |
| Personal organizer profile | Not found | New capability |
| Public organization profile | Not found as a Connect profile | New capability |
| Public brand profile | Not found | New capability |
| Inquiry/contact workflow | Not found | Requires separate product decision |
| Social feed/following/messaging | Not found | Not authorized by this proposal |

## 7. Important gaps and risks

### 7.1 No canonical Connect entity/search contract

The frontend has no public API contract for searching organizers, organizations and brands together or separately.

Before frontend implementation, define stable entity types, search filters, pagination, visibility and authorization behaviour.

### 7.2 Service taxonomy must not fragment

Events, Vybe and organizer applications have different domain concepts. Connect should reuse canonical service categories where semantically appropriate, but must not assume event categories are service categories or that Vybe provider categories cover every organizer specialty.

### 7.3 Profile ownership and existing-account migration

Personal organizer profiles must belong to individuals, not organizations. Existing eligible organizers need a safe backfill and edit path. A PATCH update should not be assumed to create a missing resource unless an explicit upsert contract exists.

### 7.4 Brand identity remains unresolved

The existing organization branding feature is not a complete brand profile system. Brand ownership, organization relationship, access control, subscription payer and public profile lifecycle remain open.

### 7.5 Portfolio provenance and moderation

The platform must distinguish verified platform work from organizer-submitted work. It needs media ownership, upload, moderation, attribution and takedown rules before public portfolios are implemented.

### 7.6 Privacy and inquiry safety

No inquiry or messaging feature should be added until consent, blocking, reporting, rate limiting, notification and moderation rules are defined. Ordinary attendees must not be exposed as public profiles.

### 7.7 Ranking and sponsored placement

No Connect ranking system exists in the frontend. The organic ranking and sponsored-placement rules require backend data and explicit product policy. Subscription must not guarantee organic ranking.

## 8. Recommended additive upgrade approach

The audit supports the following sequence without changing the major platform blueprint:

1. Preserve the current platform navigation, home module entry and existing route boundary.
2. Finalize the Connect page hierarchy by mapping discovery capabilities onto the existing platform shell; do not invent a new global navigation.
3. Define the public entity and search contracts for organizers, organizations and brands.
4. Define the personal organizer profile model, existing-organizer backfill and account/workspace editing path.
5. Define brand profile ownership and organization relationships.
6. Define canonical service categories, location coverage and portfolio provenance.
7. Define ranking, sponsored placement, privacy, moderation and inquiry behaviour.
8. Implement Connect only after the necessary backend contracts and product decisions are approved.

## 9. Audit conclusion

**The existing Connect blueprint is not in conflict with the proposed organizer and brand discovery direction.** It is intentionally incomplete and provides guardrails rather than a detailed layout.

The proposed upgrade can fit the existing platform architecture:

- Keep the existing Connect navigation entry.
- Keep the existing platform shell.
- Replace the placeholder only when a real, backed Connect experience is ready.
- Reuse discovery interaction patterns from Events and Vybe without conflating their domain models.
- Treat personal organizer, organization and brand profiles as distinct entities.
- Keep ordinary attendees private.
- Avoid social-network features unless separately approved.

**No application code, routes, APIs, schemas or product behaviour were changed by this audit.**
