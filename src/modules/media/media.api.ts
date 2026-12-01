import { apiRequest, apiUpload } from "../../shared/api/api-client";

type ApiEnvelope<T> = { success: true; data: T };

export type MediaPurpose =
  | "EVENT_COVER"
  | "EVENT_GALLERY"
  | "ORGANIZATION_BRANDING"
  | "VYBE_OFFERING";

export type MediaAsset = {
  id: string;
  organizationId: string;
  resourceType: "IMAGE" | "VIDEO";
  purpose: MediaPurpose;
  status: "PENDING_UPLOAD" | "ACTIVE" | "REJECTED" | "EXPIRED";
  secureUrl: string | null;
  format: string | null;
  bytes: number | null;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
};

export type MediaAttachmentRole =
  | "COVER"
  | "GALLERY"
  | "BRAND_LOGO"
  | "BRAND_COVER";

export type MediaAttachment = {
  id: string;
  role: MediaAttachmentRole;
  sortOrder: number;
  mediaAsset: Pick<
    MediaAsset,
    | "id"
    | "resourceType"
    | "secureUrl"
    | "format"
    | "width"
    | "height"
    | "durationSeconds"
  >;
};

export async function uploadMedia(
  accessToken: string,
  input: {
    organizationId: string;
    file: File;
    purpose: MediaPurpose;
    signal?: AbortSignal;
    onProgress?: (progress: number) => void;
  },
) {
  const form = new FormData();
  form.append("file", input.file);
  form.append("organizationId", input.organizationId);
  form.append(
    "resourceType",
    input.file.type.startsWith("video/") ? "VIDEO" : "IMAGE",
  );
  form.append("purpose", input.purpose);

  const response = await apiUpload<ApiEnvelope<{ asset: MediaAsset }>>(
    "/media/upload",
    form,
    {
      accessToken,
      signal: input.signal,
      onProgress: input.onProgress,
    },
  );
  return response.data.asset;
}

export async function replaceMediaAttachments(
  accessToken: string,
  targetType: "events" | "vybe-offerings" | "organizations",
  targetId: string,
  attachments: { mediaAssetId: string; role: MediaAttachmentRole }[],
) {
  const response = await apiRequest<
    ApiEnvelope<{ attachments: MediaAttachment[] }>
  >(
    `/media/attachments/${targetType}/${encodeURIComponent(targetId)}`,
    {
      method: "PUT",
      accessToken,
      body: { attachments },
    },
  );
  return response.data.attachments;
}

export async function getOrganizationBrandingMedia(organizationId: string) {
  const response = await apiRequest<
    ApiEnvelope<{ attachments: MediaAttachment[] }>
  >(
    `/organizations/${encodeURIComponent(organizationId)}/branding/media`,
  );
  return response.data.attachments;
}
