const OPEN_APPLICATION_STATUSES = new Set([
  "SUBMITTED",
  "UNDER_REVIEW",
  "NEEDS_INFORMATION",
]);
const RESTRICTED_APPROVAL_STATUSES = new Set([
  "ACTIVE",
  "SUSPENDED",
  "REVOKED",
]);

function newestByDate(items, field) {
  return [...items].sort((left, right) => {
    const leftTime = Date.parse(left[field] ?? "") || 0;
    const rightTime = Date.parse(right[field] ?? "") || 0;
    return rightTime - leftTime;
  })[0] ?? null;
}

function applicationState(status) {
  if (status === "SUBMITTED" || status === "UNDER_REVIEW") return "IN_REVIEW";
  if (status === "NEEDS_INFORMATION") return "NEEDS_INFORMATION";
  if (status === "REJECTED") return "REJECTED";
  if (status === "WITHDRAWN") return "WITHDRAWN";
  if (status === "APPROVED") return "APPROVAL_MISSING";
  return "NOT_APPLIED";
}

export function getVybeCategoryWorkspaceState(category, applications = [], approvals = []) {
  const application = newestByDate(
    applications.filter((item) => item.category === category),
    "submittedAt",
  );
  const approval = newestByDate(
    approvals.filter((item) => item.category === category),
    "approvedAt",
  );
  const approvalStatus = approval?.effectiveStatus ?? approval?.status ?? null;
  const hasOpenApplication = Boolean(
    application && OPEN_APPLICATION_STATUSES.has(application.status),
  );

  let state = "NOT_APPLIED";
  if (approvalStatus === "ACTIVE") state = "APPROVED";
  else if (approvalStatus === "SUSPENDED") state = "SUSPENDED";
  else if (approvalStatus === "REVOKED") state = "REVOKED";
  else if (hasOpenApplication) state = applicationState(application.status);
  else if (approvalStatus === "EXPIRED") state = "EXPIRED";
  else if (application) state = applicationState(application.status);

  const hasRestrictedApproval = RESTRICTED_APPROVAL_STATUSES.has(approvalStatus);
  return {
    state,
    application,
    approval,
    canApply: !hasOpenApplication && !hasRestrictedApproval && state !== "APPROVAL_MISSING",
  };
}

const READINESS_BLOCKER_LABELS = {
  ACTIVE_QUANTITY_POOL_REQUIRED: "Add an active inventory quantity pool.",
  QUANTITY_POOL_HAS_NO_AVAILABLE_UNITS: "The quantity pool has no units remaining.",
  ACTIVE_ROOM_CATEGORY_AND_PROPERTY_REQUIRED: "Activate the property and its room category.",
  FUTURE_ROOM_NIGHT_CAPACITY_REQUIRED: "Allocate at least one available future room night.",
  ACTIVE_VARIANT_WITH_AVAILABLE_STOCK_REQUIRED: "Add an active product variant with available stock.",
  FUTURE_SERVICE_CAPACITY_OR_PREPARED_QUANTITY_REQUIRED: "Add future service capacity or available prepared quantities.",
  FUTURE_RESOURCE_OR_CAPACITY_REQUIRED: "Add an available future resource or capacity slot.",
  FUTURE_CAPACITY_OR_QUANTITY_POOL_REQUIRED: "Add future capacity or an available quantity pool.",
};

export function getVybeReadinessBlockerLabel(code) {
  return READINESS_BLOCKER_LABELS[code] ?? "Resolve the supply requirement and check readiness again.";
}
