# Event Publish Readiness — Actionable Guidance

**Status:** Implemented in frontend branch `feat/actionable-event-publish-readiness`  
**Scope:** Organizer saved-draft preview and publish-readiness guidance  
**Backend source of truth:** `Olexxee/Events/src/modules/events/events.db.ts`

## Verified publish contract

The backend publish transaction requires all of the following:

1. The actor is an active OWNER or ADMIN of an active organization.
2. The organization has an organizer application with status `APPROVED`.
3. Event moderation status is `CLEAR`.
4. At least one schedule exists and no schedule ends at or before its start.
5. An event with format `IN_PERSON` or `HYBRID` has a venue record. `ONLINE` does not require one.

Ticket configuration and media are not publish requirements. The UI must not add them as blockers. The backend remains authoritative and can reject a publish even when the client summary passes.

## Interaction rules

- Organizer approval links to the organizer application workspace. The summary never treats a pending or failed approval lookup as approved.
- Invalid/missing schedules link directly to the schedule section in the event editor.
- A missing venue for an in-person or hybrid event links directly to the venue section.
- Moderation restrictions are described as platform-controlled; the organizer is not offered a fake self-service action.
- The readiness calculation is a pure selector with Node-native unit tests. It does not mutate event state or publish anything.
- The preview remains an authenticated saved-draft view and continues to use a public-safe event projection.

## Verification

The unit suite covers:
- all checks passing;
- unapproved organizer application;
- pending, failed and absent approval data;
- empty, malformed and non-positive schedules;
- venue rules across ONLINE, IN_PERSON and HYBRID;
- non-CLEAR moderation status.

Browser journey and responsive/accessibility verification remain separate release gates. Passing unit tests does not establish that the live UI has been exercised in a browser.
