import type {
  VybeCategory,
  VybeProviderApplication,
  VybeProviderApproval
} from "./vybe-provider.api";

export type VybeCategoryWorkspaceState = {
  state:
    | "NOT_APPLIED"
    | "IN_REVIEW"
    | "NEEDS_INFORMATION"
    | "APPROVED"
    | "EXPIRED"
    | "SUSPENDED"
    | "REVOKED"
    | "REJECTED"
    | "WITHDRAWN"
    | "APPROVAL_MISSING";
  application: VybeProviderApplication | null;
  approval: VybeProviderApproval | null;
  canApply: boolean;
};

export function getVybeCategoryWorkspaceState(
  category: VybeCategory,
  applications?: VybeProviderApplication[],
  approvals?: VybeProviderApproval[]
): VybeCategoryWorkspaceState;

export function getVybeReadinessBlockerLabel(code: string): string;
