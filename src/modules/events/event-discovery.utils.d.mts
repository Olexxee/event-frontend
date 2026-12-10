export interface EventDiscoveryFilters {
  search?: string;
  city?: string;
  state?: string;
  category?: string;
}
export function getEventFiltersFromSearchParams(params: URLSearchParams): EventDiscoveryFilters;
export function buildEventSearchParams(values?: EventDiscoveryFilters & Record<string, unknown>): URLSearchParams;
