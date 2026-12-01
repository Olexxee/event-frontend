# Release Checklist

Use this checklist for material frontend releases. Mark items not applicable with a reason; do not check them merely to complete the list.

## 1. Scope and compatibility

- [ ] User-visible scope and exclusions are clear.
- [ ] Backend API contract and deployment compatibility are verified.
- [ ] No unsupported booking, payment, ticketing or authorization behaviour is implied.
- [ ] Environment variables and production API origin are correct; no secrets are committed.
- [ ] Any feature flag has a documented default, owner and rollback/disable path.

## 2. Code and data safety

- [ ] No credentials, tokens or private data are logged or persisted insecurely.
- [ ] Error and retry behaviour is safe.
- [ ] Duplicate-sensitive operations respect the backend's idempotency contract.
- [ ] Database migrations are reviewed for frontend compatibility where the release depends on them.
- [ ] Breaking API changes are coordinated with backend deployment order.

## 3. User experience

- [ ] Loading, empty, error, retry, pending and success states are accurate.
- [ ] Responsive layouts are checked at relevant widths.
- [ ] Keyboard navigation and focus states work.
- [ ] Labels and semantic structure are usable by assistive technology.
- [ ] Reduced-motion preference is respected.
- [ ] Destructive or externally visible actions have appropriate confirmation.

## 4. Automated verification

- [ ] `npm ci` passes.
- [ ] `npm test` passes.
- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.
- [ ] Relevant contract and end-to-end checks pass where configured.
- [ ] CI result belongs to the exact latest PR head.

## 5. Merge and deployment

- [ ] Diff and changed-file list reviewed.
- [ ] No unrelated or generated files included accidentally.
- [ ] PR description and linked documentation are current.
- [ ] Merge only after latest-head required checks pass.
- [ ] Deployment points to the intended commit and environment.
- [ ] Production smoke test covers the changed journey.
- [ ] Runtime errors and key user flows are monitored after release.

## 6. Closeout

- [ ] Implementation plan reflects actual status.
- [ ] README reflects user-visible capability changes.
- [ ] Architecture/decision docs are updated if boundaries or decisions changed.
- [ ] Known limitations and next dependencies are recorded.
