export type ManagedEventCoverAttachment = {
  role: string;
  sortOrder?: number;
  mediaAsset?: {
    resourceType: string;
    secureUrl: string | null;
  };
};

export function getManagedEventCoverUrl(
  attachments?: readonly ManagedEventCoverAttachment[],
): string | null;
