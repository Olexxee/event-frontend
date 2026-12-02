export function evaluateEventPublishReadiness(input) {
  const approvalReady = input.applicationStatus === "APPROVED";
  const approvalUnavailable =
    input.applicationError ||
    (!input.applicationPending && !input.applicationStatus);

  const scheduleReady =
    input.schedules.length > 0 &&
    input.schedules.every((schedule) => {
      const startsAt = Date.parse(schedule.startsAt);
      const endsAt = Date.parse(schedule.endsAt);
      return Number.isFinite(startsAt) &&
        Number.isFinite(endsAt) &&
        endsAt > startsAt;
    });

  const venueReady =
    input.format === "ONLINE" || input.hasVenue;
  const moderationReady = input.moderationStatus === "CLEAR";

  return {
    approvalReady,
    approvalUnavailable,
    scheduleReady,
    venueReady,
    moderationReady,
    allReady:
      approvalReady &&
      scheduleReady &&
      venueReady &&
      moderationReady,
  };
}
