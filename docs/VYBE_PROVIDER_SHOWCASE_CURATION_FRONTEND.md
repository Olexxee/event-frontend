# Provider Showcase Curation — Frontend

## Provider workspace

The authenticated Provider Entity workspace links to its Provider Showcase. The Showcase is separate from category Verification Materials.

## Persistent ordering

- The library uses the backend's persisted `displayOrder`.
- Move-up and move-down actions submit the complete ordered list of all non-withdrawn portfolio item IDs.
- The server is authoritative and rejects duplicate, incomplete, foreign or stale lists.
- The UI refreshes from the server after a successful reorder; it does not treat local order as saved state.

## Cover selection

- A provider can set a cover only on an approved, published item while the Provider Entity is active.
- The backend additionally validates media cleanliness/public eligibility and active category approval.
- Clearing a cover is explicit.
- The UI reflects the backend's `isCover` value and refreshes after each change.
- Withdrawal, unpublication and reviewer rejection/takedown clear cover state on the backend.

## Rights attestation

The upload API requires an explicit `rightsAttested: true` value. The UI passes this only after the provider checks the rights-and-permission confirmation.

## Non-goals

- No client-only cover or ordering state.
- No public media preview URL is fabricated by the frontend.
- No public attendee profile or unrelated profile data is introduced.
