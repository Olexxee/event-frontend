# Connect Discovery Upgrade Proposal

**Status:** Product direction agreed; detailed interaction and implementation decisions pending  
**Document type:** Additive upgrade proposal — not a replacement for the original Connect blueprint  
**Applies to:** `Olexxee/event-frontend`  
**Related blueprint:** [Product Design & Interaction Blueprint — Connect, section 5.17](./PRODUCT_DESIGN_BLUEPRINT.md#517-connect--connect)

## 1. Purpose

Upgrade the existing Connect concept to support discovery of event professionals, organizations and brands.

This proposal extends the existing product blueprint. It does not authorize a new Connect information architecture, a social network, or implementation of features that have not been agreed.

The existing Connect principles remain in force:

- Connect must not become a generic social network.
- Do not fabricate profiles, activity, reviews, messages or portfolio evidence.
- Privacy, consent, moderation, reporting and abuse handling must be designed before public interaction features are implemented.
- Backend contracts and authorization remain authoritative.

## 2. Product direction

Connect should help users discover relevant people and businesses in the events ecosystem, understand the work they offer, and decide whether to engage.

Discovery has two complementary paths:

1. **Service and location discovery:** Find a professional or business by what they offer and where they operate.
2. **Portfolio and experience discovery:** Evaluate relevant work, specializations and credible experience.

These are complementary discovery methods within the existing Connect experience, not separate products or a replacement navigation model.

## 3. Identity and domain model

Connect must distinguish public domain entities while retaining one human login.

### 3.1 Human account

- One person has one platform `User`, one login and one credential/recovery lifecycle.
- A person does not create a second login to operate as both an Organizer and a Vybe Provider.
- The authenticated User is the actor; Organizer, Provider and Brand are separate domain entities with independently checked ownership and permissions.
- Workspace switching is a navigation convenience only. Backend authorization must resolve and validate the relevant entity on every request.

### 3.2 Personal organizer profile

- A professional profile belongs to an individual User, not to an Organization.
- An organizer has one personal professional profile that can be associated with multiple Organizations through explicit authorized relationships.
- The profile and portfolio remain with the individual if they leave an Organization.
- Public organizer profiles are for organizers only. Ordinary attendees do not receive public profiles through this proposal.
- A personal organizer profile is separate from private login credentials and does not itself grant event-management permission.

### 3.3 Organization profile

- Represents the event-operating organization, its identity, work and public presence.
- Remains separate from the personal profiles of its accountable organizer.
- Phase 1 has one active accountable organizer User per Organization. Additional admin/member/staff access is not part of the current foundation.
- An Organization profile or organizer relationship does not automatically create a Provider Entity.

### 3.4 Brand profile

- Represents a brand or business as a distinct discoverable entity.
- Must not be represented as an individual organizer or silently merged with an Organization or Provider Entity.
- Brand ownership/control must be explicit and auditable.
- A Brand may have separately authorized relationships with an Organization and/or Provider Entity; association does not imply ownership or workspace permission.
- The exact Brand owner cardinality and supported control relationships must be finalized in the backend architecture before implementation.

### 3.5 Vybe Provider relationship

- A person may use the same User login to own an individual Provider Entity or represent a business-owned Provider Entity.
- Provider application and approval are explicit and independent of Organizer approval.
- Provider ownership does not grant event-organizer authority.
- Provider Entity, Organization and Brand remain separate records even when the same person controls more than one of them.
- Provider staffing remains excluded from Phase 1.

**Canonical backend decision:** [Platform Identity and Domain Ownership Architecture](https://github.com/Olexxee/Events/blob/main/docs/PLATFORM_IDENTITY_AND_DOMAIN_OWNERSHIP_ARCHITECTURE.md).

## 4. Attendee privacy and anonymity

Ordinary users should be able to explore public events and Connect discovery without being required to create or publish a public personal profile.

Rules:

- Browsing public events does not require a public identity.
- Ordinary attendees are not listed in organizer or brand discovery.
- Account identity, ticket-buyer identity and ticket-holder identity are distinct concepts and must not be assumed to be the same person.
- Identity and personal information should be collected only when required for a specific account, purchase, ticket issuance, security or legal purpose.
- A ticket transaction may require authentication or buyer/ticket-holder details; this does not create a public attendee profile.
- Do not expose attendee lists or purchaser identities through organizer/brand discovery.

The exact authentication and data requirements at each ticket-purchase step remain governed by the ticketing and payment contracts.

## 5. Organizer profile journey

### 5.1 New organizers

Profile setup should be part of the existing organizer journey rather than a separate account-registration system.

- Collect only the minimum information required to establish a professional profile.
- Allow the organizer to publish immediately after satisfying the minimum publishing requirements.
- Do not require manual administrator approval for ordinary profile publication.
- Automated validation, moderation and abuse controls still apply.
- Profile publication does not grant organizer authorization, organization ownership, event publishing permission or Vybe provider approval.

### 5.2 Existing organizers

Existing organizers must not be forced through a second registration or organizer application.

- Detect eligible existing organizer accounts.
- Provide profile setup from their existing account and organizer workspace.
- Prepopulate only information that is already available and appropriate to reuse.
- Preserve existing organization memberships, roles, events and permissions.
- Let the organizer complete and publish their profile without blocking access to existing organizer tools.

The preferred resource lifecycle is to backfill profile records for eligible existing organizers, then use an update operation for subsequent edits. The exact API contract and migration strategy must be confirmed during backend design. A PATCH request must not be assumed to create a missing profile unless an explicit upsert contract is defined.

### 5.3 Minimal profile content

Keep the first version deliberately small.

| Field | Proposed requirement |
|---|---|
| Professional display name | Required |
| Profile photograph | Optional |
| Short professional description | Optional |
| Service/expertise categories | Required for discovery |
| Service locations/coverage | Required where location-based services are offered |
| Portfolio | Optional |
| Associated organizations | Only where association is authorized |
| Contact preferences | Pending interaction and privacy decisions |

Do not require years of experience, public contact details, a full biography, social links or a large portfolio to publish a basic profile.

## 6. Discovery capabilities

### 6.1 Service and location discovery

Users should be able to find professionals and businesses based on:

- Service or expertise category.
- Service location and coverage area.
- Relevant keywords.
- Event or service type, where supported by the category model.
- Availability only when a reliable backend contract exists.

Use the platform's canonical service categories where possible. Do not create a second incompatible category taxonomy for Connect.

### 6.2 Portfolio and experience discovery

Users should be able to assess relevant work through:

- Portfolio category and specialization.
- Completed platform events and projects where the organizer's relationship is verified.
- Organizer-submitted work samples, clearly distinguished from platform-verified work.
- Relevant images, videos and descriptions.
- Verified achievements where a reliable source of truth exists.

An organizer must not be able to claim another organization's event or another person's work as their own. New organizers must still have a fair path to discovery; portfolio volume alone must not determine eligibility.

### 6.3 Combined search

Service/location and portfolio/experience should work together through the existing Connect search and filtering experience. The final placement of filters, tabs, search controls and result views must be audited against the original Connect blueprint before changing its information architecture.

## 7. Ranking and sponsored visibility

Organic discovery must prioritize relevance and user intent.

Potential organic signals:

- Match to the selected service or expertise.
- Location and service coverage match.
- Portfolio relevance.
- Verified platform experience.
- Credible reliability and quality signals, once defined and supported by data.

Subscription rules:

- A paid subscription may unlock promotional tools or eligibility for sponsored placements.
- Subscription tier alone must not guarantee organic ranking.
- Sponsored placements must be clearly labelled.
- Featured-placement eligibility does not override relevance, moderation, verification or user filters.
- Performance signals must be based on reliable platform data and protected against manipulation.

The exact ranking formula, weighting, sponsored inventory and performance thresholds are not decided.

## 8. Subscription boundaries

The organizer subscription discussion established that profile enhancements may be tiered, but the exact profile entitlements remain provisional.

Potential subscription-controlled enhancements include:

- Expanded portfolio capacity.
- Advanced profile customization.
- Profile analytics.
- Promotional tools and sponsored-placement eligibility.

The following must not be subscription-gated:

- The existence of an organizer's professional identity.
- Continued access to an already-published profile after a downgrade.
- Basic profile correction and privacy controls.
- The ability to preserve a portfolio when leaving an organization.

Organization subscriptions belong to organizations. They do not automatically upgrade every member's personal profile. The payer and entitlement model for personal profile enhancements is still undecided.

## 9. Connect interaction boundary

The next action after discovery has not yet been decided.

Potential actions include viewing a profile and sending an inquiry or connection request. Do not implement public phone-number exposure, unrestricted direct messaging, following, groups or a social feed without a separate decision.

Before adding interaction features, define:

- The relationship model and consent rules.
- Who can contact whom and under what conditions.
- Message or inquiry delivery and retention.
- Blocking, reporting, moderation and abuse handling.
- Notification preferences and controls.
- Privacy defaults and contact-detail exposure.

## 10. Dependencies

| Dependency | Why it matters |
|---|---|
| Organizer identity and authorization | Determines who may create and publish a professional profile |
| Existing organizer account and organization records | Supports a safe migration path without duplicate onboarding |
| Canonical service categories | Keeps Connect filters consistent with provider and organizer capabilities |
| Location/service coverage model | Enables meaningful geographic discovery |
| Portfolio/media contracts | Controls uploads, ownership, moderation and public rendering |
| Verified event participation/ownership data | Prevents false portfolio claims |
| Subscription and entitlement service | Controls profile enhancements and promotional eligibility |
| Ranking and moderation data | Supports fair, explainable discovery |
| Contact/inquiry contract | Required before enabling user-to-organizer engagement |

## 11. Decisions captured

The following product directions were agreed during discussion:

- Connect is upgraded additively; the original blueprint and its core information architecture are not to be replaced without an audit and explicit decision.
- Connect should support both service/location discovery and portfolio/experience discovery.
- Organizer, organization and brand profiles are separate entity types under one human login.
- Ordinary attendees do not receive public profiles and should retain anonymity while browsing.
- Personal organizer profiles belong to individuals and can be associated with multiple organizations.
- Organizer profiles can be published immediately after minimum requirements are met; ordinary profile publishing does not require manual administrator approval.
- Existing organizers use their existing accounts and organization relationships; they are not sent through duplicate onboarding.
- A profile backfill for existing eligible organizers, followed by PATCH-based updates, is the preferred resource lifecycle, subject to backend contract confirmation.
- Subscription can unlock profile enhancements and promotional eligibility, but cannot guarantee organic ranking.

## 12. Open decisions

Do not treat these as approved requirements:

- Exact Connect page layout and placement of discovery modes.
- Whether organizer, organization and brand results share one search or have entity filters.
- Canonical service taxonomy and location coverage model.
- Exact mandatory profile fields and validation rules.
- Final Brand owner/control cardinality and the explicit typed relationships between Users, Organizations and Provider Entities.
- Personal profile enhancement payer and subscription entitlement model.
- Portfolio limits and media rules per tier.
- Verification rules for organizer-submitted portfolio work.
- Ranking formula and sponsored placement policy details.
- Contact, inquiry, connection and messaging behaviour.
- Blocking, reporting, moderation, notification and consent workflows.
- Analytics and performance measurement requirements.

## 13. Non-goals

This proposal does not authorize:

- Replacing the existing Connect blueprint or redesigning its major navigation structure.
- Building a generic social network, public attendee profiles, follower counts, groups or a social feed.
- Introducing unrestricted direct messaging.
- Publishing personal contact details by default.
- Inventing reviews, ratings, achievements, availability or performance metrics.
- Allowing subscription status to bypass organizer authorization, moderation or verification.
- Treating profile publication as organizer approval or Vybe provider approval.
- Implementing payment, subscription billing or ticket platform fees.

## 14. Audit and delivery sequence

1. Audit the original Connect blueprint and current frontend route/module state.
2. Map each proposed discovery capability to the existing Connect pages and journeys.
3. Identify which existing blueprint decisions remain valid and which require explicit revision.
4. Confirm organizer profile ownership, migration/backfill and API contracts with the backend.
5. Define the brand profile ownership and subscription boundary.
6. Define discovery data, taxonomy, location and portfolio verification contracts.
7. Decide contact/inquiry, privacy, moderation and abuse-handling rules.
8. Only then produce a phased implementation plan with frontend/backend dependencies and acceptance criteria.

**Current implementation status:** This document records product direction only. It does not indicate that Connect discovery, organizer profiles or brand profiles have been implemented.
