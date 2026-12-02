export type EventPublishReadinessInput = {
  applicationStatus?: string | null;
  applicationPending: boolean;
  applicationError: boolean;
  moderationStatus: string;
  format: "ONLINE" | "IN_PERSON" | "HYBRID";
  schedules: { startsAt: string; endsAt: string }[];
  hasVenue: boolean;
};

export type EventPublishReadiness = {
  approvalReady: boolean;
  approvalUnavailable: boolean;
  scheduleReady: boolean;
  venueReady: boolean;
  moderationReady: boolean;
  allReady: boolean;
};

export function evaluateEventPublishReadiness(
  input: EventPublishReadinessInput,
): EventPublishReadiness;
