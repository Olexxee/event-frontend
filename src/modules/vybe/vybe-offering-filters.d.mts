import type { VybeCategory } from "./vybe.api";
import type { VybeManagedOffering } from "./vybe-provider.api";

export type VybeOfferingFilterCategory = "ALL" | VybeCategory;
export type VybeOfferingFilterStatus = "ALL" | "DRAFT" | "PUBLISHED" | "OTHER";

export function filterVybeOfferings(
  offerings: readonly VybeManagedOffering[],
  search: string,
  category: VybeOfferingFilterCategory,
  status: VybeOfferingFilterStatus,
): VybeManagedOffering[];
