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
