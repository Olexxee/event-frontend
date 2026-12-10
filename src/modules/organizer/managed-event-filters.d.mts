export type ManagedEventFilterStatus = "ALL" | "DRAFT" | "PUBLISHED" | "OTHER";

export function filterManagedEvents<T extends {
  title: string;
  summary: string;
  status: string;
  category?: { name?: string } | null;
  venue?: { displayName?: string | null; city?: string | null; state?: string | null } | null;
}>(events: readonly T[], search: string, status: ManagedEventFilterStatus): T[];
