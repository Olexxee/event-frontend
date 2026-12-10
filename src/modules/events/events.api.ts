import type { MediaAttachment } from "../media/media.api";
import { apiRequest } from "../../shared/api/api-client";
type ApiEnvelope<T> = { success: true; data: T };
export type EventCategory = { id: string; slug: string; name: string; description: string | null };
export type PublicEvent = {
  id: string; title: string; slug: string; summary: string;
  format: "IN_PERSON" | "ONLINE" | "HYBRID";
  visibility: "PUBLIC" | "UNLISTED" | "INVITATION_ONLY";
  accessPolicy: "OPEN" | "APPROVAL_REQUIRED" | "INVITATION_ONLY";
  experienceLevel: "STANDARD" | "PREMIUM" | null;
  timezone: string; publishedAt: string;
  category: { slug: string; name: string };
  schedules: { startsAt: string; endsAt: string; label?: string | null }[];
  venue: { displayName: string | null; city: string | null; state: string | null; country: string | null } | null;
  organization: { name: string; slug: string };
  mediaAttachments: MediaAttachment[];
};
export type PublicEventDetails = PublicEvent & { description: string; schedules: { startsAt: string; endsAt: string; label: string | null }[] };
export type EventFilters = { search?: string; city?: string; state?: string; category?: string; cursor?: string; limit?: number };
export type EventPage = { items: PublicEvent[]; nextCursor: string | null };
export async function getEventCategories() {
  const response = await apiRequest<ApiEnvelope<{ categories: EventCategory[] }>>("/event-categories");
  return response.data.categories;
}
export async function discoverEvents(filters: EventFilters) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.city) params.set("city", filters.city);
  if (filters.state) params.set("state", filters.state);
  if (filters.category) params.set("category", filters.category);
  if (filters.cursor) params.set("cursor", filters.cursor);
  params.set("limit", String(filters.limit ?? 20));
  const response = await apiRequest<ApiEnvelope<EventPage>>(`/events?${params.toString()}`);
  return response.data;
}
export async function getPublicEvent(eventId: string) {
  const response = await apiRequest<ApiEnvelope<{ event: PublicEventDetails }>>(`/events/${encodeURIComponent(eventId)}`);
  return response.data.event;
}
