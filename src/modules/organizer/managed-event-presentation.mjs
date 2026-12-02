export function getManagedEventCoverUrl(attachments = []) {
  const cover = [...attachments]
    .filter((attachment) => attachment?.role === "COVER")
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .find((attachment) =>
      attachment?.mediaAsset?.resourceType === "IMAGE" &&
      typeof attachment.mediaAsset.secureUrl === "string" &&
      attachment.mediaAsset.secureUrl.trim().length > 0
    );

  return cover?.mediaAsset.secureUrl ?? null;
}
