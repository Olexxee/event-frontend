# Provider Entity onboarding — frontend contract

## Scope

The Provider Entity workspace is a standalone provider-facing area. It is not nested under an Organizer Organization and does not require the user to create or join an Organizer account.

Route: `/vybe/provider`

## Draft creation

The signed-in user can create one of two draft types:

- **Individual:** provider display name.
- **Business:** provider display name, legal business name, jurisdiction, and an optional registration identifier.

The backend assigns the authenticated user as the individual owner or the business representative. The client must never send an owner or representative user ID.

The interface must not request government identity documents, residential address, date of birth, biometrics, or personal financial details as default onboarding fields.

## Draft management

- List entities returned by `GET /vybe/provider-entities/mine`.
- Read a selected entity through `GET /vybe/provider-entities/:id`.
- Edit only while status is `DRAFT`.
- Include the current `version` as `expectedVersion` on every update.
- Treat `PROVIDER_ENTITY_VERSION_CONFLICT` as a real concurrency conflict. Do not silently retry with stale form values; reload the latest entity and let the user reconcile.
- Do not expose identity editing after submission. Category applications are a separate workflow.

## Lifecycle display

The backend entity statuses are `DRAFT`, `SUBMITTED`, `ACTIVE`, `SUSPENDED`, and `CLOSED`. Do not conflate these with category application or category approval statuses.

## Compatibility

The existing Organization-owned provider application and offering workspace remains available under the Organizer workspace. This standalone route must not repoint or mutate those Organization-owned records.

## Acceptance criteria

1. A signed-in user can create an individual draft.
2. A signed-in user can create a business draft with the required business fields.
3. The current authenticated user is assigned as owner/representative by the backend; no client identity override exists.
4. The user's Provider Entities load independently of Organization membership.
5. Only DRAFT entities expose edit controls.
6. Updates send the exact entity version and surface a 409 conflict without overwriting a concurrent edit.
7. Loading, empty, retry, error, and mutation-pending states are visible and accessible.
8. Existing Organizer provider flows remain unchanged.
