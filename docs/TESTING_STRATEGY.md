# Frontend Testing Strategy

**Status:** Adopted baseline  
**Last updated:** 2026-12-01  
**Repository:** `Olexxee/event-frontend`

## 1. Testing objectives

Testing must establish that users can complete supported journeys, invalid states are handled safely, backend contracts are consumed correctly and regressions are caught before merge.

Test observable behaviour. Avoid tests that only mirror component implementation details.

## 2. Risk-based priority

| Risk tier | Examples | Expected verification |
|---|---|---|
| Critical | Session/token handling, authorization-dependent UI, publish actions, booking/payment boundary | Unit tests, integration/contract tests where possible, negative cases and manual journey verification |
| High | Event schedules/timezones, organizer context switching, draft persistence, availability display | Boundary-focused unit tests, API adapter tests, state transition tests and journey tests |
| Normal | Search/filter URL state, pagination, forms, navigation | Unit/component tests and relevant integration tests |
| Low | Decorative presentation, static copy and non-interactive layout | Typecheck/build plus targeted visual/accessibility review |

Risk depends on impact and likelihood, not how visually prominent a feature is.

## 3. Test layers

### Unit tests
Test deterministic functions in isolation:
- date/time conversion and event lifecycle classification;
- URL query parsing/normalization;
- response/state classification;
- validation and formatting;
- state transition rules, including Vybe application/approval precedence, expiry and reapplication eligibility;
- Vybe offering editor money conversion, category defaults and line-based content normalization.

Include boundary values, invalid inputs and timezone cases.

### Component and interaction tests
Test user-visible behaviour:
- labels, validation messages and disabled/pending states;
- keyboard operation and focus behaviour;
- loading, empty, error, retry and success rendering;
- preservation of user input after recoverable failures;
- responsive interaction logic where it can be tested automatically.

### API and contract tests
Test:
- endpoint paths, methods, payloads and response parsing;
- normalized API errors;
- credentials and session behaviour;
- compatibility with backend OpenAPI/schema or agreed contract when available.

Never use a mock to imply a production backend capability that does not exist.

### End-to-end journey tests
Where browser automation is configured, cover complete high-value journeys such as:
- public event discovery to event details;
- registration/sign-in/session restoration/sign-out;
- organizer onboarding and draft creation/editing;
- Vybe catalogue/detail/read-only availability.

Do not test a future booking, payment or ticket issuance journey as if it were supported.

### Manual verification
For each material UI change, check relevant routes at 360px, 390px, 768px, 1024px and 1440px, and at least one realistic mobile browser when available. Check keyboard-only navigation, visible focus, reduced motion, semantic labels and actual contrast pairings.

## 4. Mandatory regression cases

- Network failure and server errors must not be treated as confirmed sign-out.
- Confirmed unauthorized session responses must clear the client session according to the auth contract.
- Retrying a failed mutation must not silently discard form values.
- Duplicate submissions must be prevented in the UI; server-side duplicate protection remains backend-owned.
- Event date/time rendering must use the event's IANA timezone where required.
- Multi-session event lifecycle must account for all sessions.
- Invalid URL filters must normalize safely; back/forward navigation must restore valid state.
- Organizer UI must not imply permissions beyond backend authorization.
- Vybe availability must not be presented as a guaranteed reservation or booking.
- Missing public media URL resolution must not be replaced by guessed URLs.

## 5. Test-first guidance

Use TDD when:
- implementing a complex state machine or deterministic domain transformation;
- fixing a defect with a clear regression case;
- handling high-impact date, access or transaction-adjacent logic.

For ordinary layout work, write focused interaction/accessibility tests where useful. Do not impose test-first ceremony on every CSS adjustment.

## 6. Local and CI checks

Run:

```bash
npm ci
npm test
npm run typecheck
npm run build
```

The current GitHub Actions workflow runs install, tests, typecheck and build. Keep this document aligned with the actual workflow; do not claim lint, coverage, browser automation or security scanning is enforced until configured.

## 7. Completion evidence

A PR should state:
- what behaviour changed;
- which automated tests were added or updated;
- commands run and their results;
- manual viewport/accessibility checks performed;
- known gaps and why they are not blockers.

A green build alone is not proof that a user journey works.
