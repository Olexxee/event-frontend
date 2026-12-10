import test from "node:test";
import assert from "node:assert/strict";
import {
  getVybeCategoryWorkspaceState,
  getVybeReadinessBlockerLabel,
} from "../src/modules/vybe/vybe-provider.utils.mjs";

const application = (status, submittedAt = "2026-11-01T00:00:00.000Z") => ({
  id: `application-${status}`,
  category: "DINING",
  status,
  submittedAt,
});

const approval = (status, effectiveStatus = status) => ({
  id: `approval-${status}`,
  category: "DINING",
  status,
  effectiveStatus,
  approvedAt: "2026-10-01T00:00:00.000Z",
});

test("active approval is authoritative over historical application state", () => {
  const result = getVybeCategoryWorkspaceState(
    "DINING",
    [application("REJECTED")],
    [approval("ACTIVE")],
  );
  assert.equal(result.state, "APPROVED");
  assert.equal(result.canApply, false);
});

test("expired approval allows a fresh application", () => {
  const result = getVybeCategoryWorkspaceState(
    "DINING",
    [application("APPROVED")],
    [approval("ACTIVE", "EXPIRED")],
  );
  assert.equal(result.state, "EXPIRED");
  assert.equal(result.canApply, true);
});

test("open application blocks duplicate submissions", () => {
  const result = getVybeCategoryWorkspaceState(
    "DINING",
    [application("NEEDS_INFORMATION")],
    [],
  );
  assert.equal(result.state, "NEEDS_INFORMATION");
  assert.equal(result.canApply, false);
});

test("rejected and withdrawn applications can be resubmitted", () => {
  for (const status of ["REJECTED", "WITHDRAWN"]) {
    const result = getVybeCategoryWorkspaceState(
      "DINING",
      [application(status)],
      [],
    );
    assert.equal(result.state, status);
    assert.equal(result.canApply, true);
  }
});

test("suspended and revoked approvals block reapplication", () => {
  for (const status of ["SUSPENDED", "REVOKED"]) {
    const result = getVybeCategoryWorkspaceState(
      "DINING",
      [],
      [approval(status)],
    );
    assert.equal(result.state, status);
    assert.equal(result.canApply, false);
  }
});

test("approved application without an approval record is treated as inconsistent", () => {
  const result = getVybeCategoryWorkspaceState(
    "DINING",
    [application("APPROVED")],
    [],
  );
  assert.equal(result.state, "APPROVAL_MISSING");
  assert.equal(result.canApply, false);
});

test("latest application is selected when application history contains retries", () => {
  const result = getVybeCategoryWorkspaceState(
    "DINING",
    [
      application("REJECTED", "2026-10-01T00:00:00.000Z"),
      application("SUBMITTED", "2026-11-01T00:00:00.000Z"),
    ],
    [],
  );
  assert.equal(result.state, "IN_REVIEW");
  assert.equal(result.application?.status, "SUBMITTED");
});

test("readiness blocker codes have actionable provider-facing explanations", () => {
  assert.equal(
    getVybeReadinessBlockerLabel("FUTURE_ROOM_NIGHT_CAPACITY_REQUIRED"),
    "Allocate at least one available future room night.",
  );
  assert.equal(
    getVybeReadinessBlockerLabel("ACTIVE_VARIANT_WITH_AVAILABLE_STOCK_REQUIRED"),
    "Add an active product variant with available stock.",
  );
  assert.equal(
    getVybeReadinessBlockerLabel("UNRECOGNIZED_BLOCKER"),
    "Resolve the supply requirement and check readiness again.",
  );
});
