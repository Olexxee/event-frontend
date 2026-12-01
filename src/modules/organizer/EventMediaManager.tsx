import { useEffect, useRef, useState } from "react";
import {
  ApiError
} from "../../shared/api/api-client";
import {
  replaceMediaAttachments,
  uploadMedia,
  type MediaAsset,
  type MediaAttachment,
  type MediaAttachmentRole
} from "../media/media.api";

type PendingUpload = {
  file: File;
  role: "COVER" | "GALLERY";
  asset: MediaAsset | null;
};

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : error instanceof Error
      ? error.message
      : "The media request could not be completed.";
}

function attachmentInput(attachments: MediaAttachment[]) {
  return attachments.map((attachment) => ({
    mediaAssetId: attachment.mediaAsset.id,
    role: attachment.role
  }));
}

export function EventMediaManager({
  accessToken,
  organizationId,
  eventId,
  initialAttachments
}: {
  accessToken: string;
  organizationId: string;
  eventId: string;
  initialAttachments: MediaAttachment[];
}) {
  const [attachments, setAttachments] = useState(initialAttachments);
  const [pending, setPending] = useState<PendingUpload | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setAttachments(initialAttachments);
  }, [initialAttachments]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const cover = attachments.find((item) => item.role === "COVER");
  const gallery = attachments
    .filter((item) => item.role === "GALLERY")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  function selectFile(role: "COVER" | "GALLERY", file?: File) {
    if (!file) return;
    setError("");

    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (role === "COVER" && !isImage) {
      setError("Event covers must be image files.");
      return;
    }
    if (!isImage && !(role === "GALLERY" && isVideo)) {
      setError("Choose a supported image or video file.");
      return;
    }

    const limit = isVideo ? 100 * 1024 * 1024 : 12 * 1024 * 1024;
    if (file.size > limit) {
      setError(isVideo ? "Videos must be 100 MB or smaller." : "Images must be 12 MB or smaller.");
      return;
    }

    setPending({ file, role, asset: null });
    setProgress(0);
  }

  async function uploadAndAttach() {
    if (!pending || busy) return;
    setBusy(true);
    setError("");

    try {
      let asset = pending.asset;
      if (!asset) {
        const controller = new AbortController();
        abortRef.current = controller;
        asset = await uploadMedia(accessToken, {
          organizationId,
          file: pending.file,
          purpose: pending.role === "COVER" ? "EVENT_COVER" : "EVENT_GALLERY",
          signal: controller.signal,
          onProgress: setProgress
        });
        setPending((current) =>
          current && current.file === pending.file
            ? { ...current, asset }
            : current
        );
      }

      const next = [
        ...(pending.role === "COVER"
          ? []
          : attachments
              .filter((item) => item.role === "COVER")
              .map((item) => ({
                mediaAssetId: item.mediaAsset.id,
                role: item.role
              }))),
        ...(pending.role === "COVER"
          ? []
          : gallery.map((item) => ({
              mediaAssetId: item.mediaAsset.id,
              role: item.role
            }))),
        ...(pending.role === "COVER"
          ? [{ mediaAssetId: asset.id, role: "COVER" as const }]
          : []),
        ...(pending.role === "GALLERY"
          ? [
              ...gallery.map((item) => ({
                mediaAssetId: item.mediaAsset.id,
                role: item.role
              })),
              { mediaAssetId: asset.id, role: "GALLERY" as const }
            ]
          : [])
      ];

      const saved = await replaceMediaAttachments(
        accessToken,
        "events",
        eventId,
        next
      );
      setAttachments(saved);
      setPending(null);
      setProgress(0);
    } catch (uploadError) {
      if (uploadError instanceof DOMException && uploadError.name === "AbortError") {
        setError("Upload cancelled. You can retry without losing the selected file.");
      } else {
        setError(errorMessage(uploadError));
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  async function removeAttachment(assetId: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const saved = await replaceMediaAttachments(
        accessToken,
        "events",
        eventId,
        attachmentInput(attachments.filter((item) => item.mediaAsset.id !== assetId))
      );
      setAttachments(saved);
    } catch (removeError) {
      setError(errorMessage(removeError));
    } finally {
      setBusy(false);
    }
  }

  async function moveGalleryItem(assetId: string, direction: -1 | 1) {
    if (busy) return;
    const index = gallery.findIndex((item) => item.mediaAsset.id === assetId);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= gallery.length) return;

    const reordered = [...gallery];
    [reordered[index], reordered[nextIndex]] = [
      reordered[nextIndex],
      reordered[index]
    ];
    const ordered = [
      ...(cover
        ? [{ mediaAssetId: cover.mediaAsset.id, role: "COVER" as const }]
        : []),
      ...reordered.map((item) => ({
        mediaAssetId: item.mediaAsset.id,
        role: "GALLERY" as const
      }))
    ];

    setBusy(true);
    setError("");
    try {
      const saved = await replaceMediaAttachments(
        accessToken,
        "events",
        eventId,
        ordered
      );
      setAttachments(saved);
    } catch (reorderError) {
      setError(errorMessage(reorderError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="event-editor-section event-media-manager">
      <p className="eyebrow">05 / EVENT MEDIA</p>
      <div className="event-media-heading">
        <div>
          <h2>Cover and gallery</h2>
          <p className="event-editor-help">
            Upload a cover image and up to 10 gallery images or videos. Media is attached to this draft and appears publicly after the event is published.
          </p>
        </div>
      </div>

      <div className="event-media-grid">
        <section className="event-media-slot event-media-cover">
          <h3>Cover image</h3>
          {cover?.mediaAsset.secureUrl ? (
            <img src={cover.mediaAsset.secureUrl} alt="Current event cover" />
          ) : (
            <div className="event-media-empty">No cover image added</div>
          )}
          <label>
            Replace cover
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={busy}
              onChange={(event) => {
                selectFile("COVER", event.target.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
          </label>
          {cover && (
            <button
              className="button-secondary"
              type="button"
              disabled={busy}
              onClick={() => void removeAttachment(cover.mediaAsset.id)}
            >
              Remove cover
            </button>
          )}
        </section>

        <section className="event-media-slot event-media-gallery">
          <div className="event-media-gallery-heading">
            <h3>Gallery ({gallery.length}/10)</h3>
            <label className="button-secondary">
              Add media
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm"
                disabled={busy || gallery.length >= 10}
                onChange={(event) => {
                  selectFile("GALLERY", event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
          </div>
          {gallery.length === 0 ? (
            <div className="event-media-empty">Your gallery is empty</div>
          ) : (
            <div className="event-media-gallery-grid">
              {gallery.map((item, index) => (
                <article className="event-media-thumb" key={item.mediaAsset.id}>
                  {item.mediaAsset.resourceType === "VIDEO" ? (
                    <video src={item.mediaAsset.secureUrl ?? undefined} muted preload="metadata" />
                  ) : (
                    <img src={item.mediaAsset.secureUrl ?? undefined} alt={`Event gallery item ${index + 1}`} />
                  )}
                  <div className="event-media-thumb-actions">
                    <button
                      className="button-secondary"
                      type="button"
                      aria-label={`Move gallery item ${index + 1} earlier`}
                      disabled={busy || index === 0}
                      onClick={() => void moveGalleryItem(item.mediaAsset.id, -1)}
                    >
                      ↑
                    </button>
                    <button
                      className="button-secondary"
                      type="button"
                      aria-label={`Move gallery item ${index + 1} later`}
                      disabled={busy || index === gallery.length - 1}
                      onClick={() => void moveGalleryItem(item.mediaAsset.id, 1)}
                    >
                      ↓
                    </button>
                    <button
                      className="button-secondary"
                      type="button"
                      onClick={() => void removeAttachment(item.mediaAsset.id)}
                      disabled={busy}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {pending && (
        <div className="event-media-pending" aria-live="polite">
          <div>
            <strong>{pending.file.name}</strong>
            <span>{pending.asset ? "Uploaded · waiting to attach" : "Ready to upload"}</span>
          </div>
          <div className="event-media-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <div className="event-media-pending-actions">
            <button type="button" onClick={() => void uploadAndAttach()} disabled={busy}>
              {busy ? "Uploading…" : pending.asset ? "Retry attachment" : "Upload and attach"}
            </button>
            {busy && (
              <button className="button-secondary" type="button" onClick={() => abortRef.current?.abort()}>
                Cancel upload
              </button>
            )}
            {!busy && (
              <button
                className="button-secondary"
                type="button"
                onClick={() => {
                  setPending(null);
                  setProgress(0);
                  setError("");
                }}
              >
                Discard
              </button>
            )}
          </div>
        </div>
      )}

      {error && <p className="auth-error" role="alert">{error}</p>}
    </section>
  );
}
