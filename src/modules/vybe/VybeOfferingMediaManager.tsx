import { useEffect, useRef, useState } from "react";
import { ApiError } from "../../shared/api/api-client";
import {
  replaceMediaAttachments,
  uploadMedia,
  type MediaAsset,
  type MediaAttachment,
} from "../media/media.api";

type PendingUpload = { file: File; asset: MediaAsset | null };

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
    role: "GALLERY" as const,
  }));
}

export function VybeOfferingMediaManager({
  accessToken,
  organizationId,
  offeringId,
  initialAttachments,
  onBusyChange,
}: {
  accessToken: string;
  organizationId: string;
  offeringId: string;
  initialAttachments: MediaAttachment[];
  onBusyChange?: (busy: boolean) => void;
}) {
  const [attachments, setAttachments] = useState(initialAttachments);
  const [pending, setPending] = useState<PendingUpload | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setAttachments(initialAttachments);
  }, [initialAttachments]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const ordered = [...attachments].sort((a, b) => a.sortOrder - b.sortOrder);

  function selectFile(file?: File) {
    if (!file) return;
    setError("");
    const isImage = ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type);
    const isVideo = ["video/mp4", "video/quicktime", "video/webm"].includes(file.type);
    if (!isImage && !isVideo) {
      setError("Choose an image or video file.");
      return;
    }
    const limit = isVideo ? 100 * 1024 * 1024 : 12 * 1024 * 1024;
    if (file.size > limit) {
      setError(isVideo ? "Videos must be 100 MB or smaller." : "Images must be 12 MB or smaller.");
      return;
    }
    setPending({ file, asset: null });
    onBusyChange?.(true);
    setProgress(0);
  }

  async function uploadAndAttach() {
    if (!pending || busy) return;
    setBusy(true);
    onBusyChange?.(true);
    setError("");
    let attached = false;
    try {
      let asset = pending.asset;
      if (!asset) {
        const controller = new AbortController();
        abortRef.current = controller;
        asset = await uploadMedia(accessToken, {
          organizationId,
          file: pending.file,
          purpose: "VYBE_OFFERING",
          signal: controller.signal,
          onProgress: setProgress,
        });
        setPending((current) =>
          current && current.file === pending.file
            ? { ...current, asset }
            : current,
        );
      }

      const next = [
        ...attachmentInput(ordered),
        { mediaAssetId: asset.id, role: "GALLERY" as const },
      ];
      if (next.length > 12) {
        setError("A Vybe offering can have at most 12 media assets.");
        return;
      }

      setAttaching(true);
      const saved = await replaceMediaAttachments(
        accessToken,
        "vybe-offerings",
        offeringId,
        next,
      );
      setAttachments(saved);
      setPending(null);
      attached = true;
      setProgress(0);
    } catch (uploadError) {
      if (uploadError instanceof DOMException && uploadError.name === "AbortError") {
        setError("Upload cancelled. You can retry without losing the selected file.");
      } else {
        setError(errorMessage(uploadError));
      }
    } finally {
      abortRef.current = null;
      setAttaching(false);
      setBusy(false);
      onBusyChange?.(!attached);
    }
  }

  async function removeAttachment(assetId: string) {
    if (busy) return;
    setBusy(true);
    onBusyChange?.(true);
    setError("");
    try {
      const saved = await replaceMediaAttachments(
        accessToken,
        "vybe-offerings",
        offeringId,
        attachmentInput(ordered.filter((item) => item.mediaAsset.id !== assetId)),
      );
      setAttachments(saved);
    } catch (removeError) {
      setError(errorMessage(removeError));
    } finally {
      setBusy(false);
      onBusyChange?.(Boolean(pending));
    }
  }

  async function moveAttachment(assetId: string, direction: -1 | 1) {
    if (busy) return;
    const index = ordered.findIndex((item) => item.mediaAsset.id === assetId);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;
    const reordered = [...ordered];
    [reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]];

    setBusy(true);
    onBusyChange?.(true);
    setError("");
    try {
      const saved = await replaceMediaAttachments(
        accessToken,
        "vybe-offerings",
        offeringId,
        attachmentInput(reordered),
      );
      setAttachments(saved);
    } catch (reorderError) {
      setError(errorMessage(reorderError));
    } finally {
      setBusy(false);
      onBusyChange?.(Boolean(pending));
    }
  }

  return (
    <section className="vybe-editor-section vybe-editor-media">
      <div className="vybe-editor-section-heading">
        <div>
          <p className="eyebrow">MEDIA GALLERY</p>
          <h2>Show the experience</h2>
          <p>Upload up to 12 images or videos. Media is attached to this draft version and becomes public only with a published offering.</p>
        </div>
        <label className="button-secondary vybe-editor-file-picker">
          Add media
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm"
            disabled={busy || Boolean(pending) || ordered.length >= 12}
            onChange={(event) => {
              selectFile(event.target.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </label>
      </div>

      {ordered.length === 0 ? (
        <div className="vybe-editor-media-empty">No media attached to this draft.</div>
      ) : (
        <div className="vybe-editor-media-grid">
          {ordered.map((item, index) => (
            <article className="vybe-editor-media-card" key={item.mediaAsset.id}>
              {item.mediaAsset.resourceType === "VIDEO" ? (
                item.mediaAsset.secureUrl
                  ? <video src={item.mediaAsset.secureUrl} muted preload="metadata" aria-label={"Vybe offering video " + (index + 1)} />
                  : <span className="vybe-editor-media-missing">Media unavailable</span>
              ) : (
                item.mediaAsset.secureUrl
                  ? <img src={item.mediaAsset.secureUrl} alt={"Vybe offering media " + (index + 1)} />
                  : <span className="vybe-editor-media-missing">Media unavailable</span>
              )}
              <div className="vybe-editor-media-actions">
                <button
                  className="button-secondary"
                  type="button"
                  aria-label={`Move media ${index + 1} earlier`}
                  disabled={busy || Boolean(pending) || index === 0}
                  onClick={() => void moveAttachment(item.mediaAsset.id, -1)}
                >
                  ↑
                </button>
                <button
                  className="button-secondary"
                  type="button"
                  aria-label={`Move media ${index + 1} later`}
                  disabled={busy || Boolean(pending) || index === ordered.length - 1}
                  onClick={() => void moveAttachment(item.mediaAsset.id, 1)}
                >
                  ↓
                </button>
                <button
                  className="button-secondary"
                  type="button"
                  disabled={busy || Boolean(pending)}
                  aria-label={"Remove media " + (index + 1)}
                  onClick={() => void removeAttachment(item.mediaAsset.id)}
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {pending && (
        <div className="vybe-editor-upload-pending" aria-live="polite">
          <div>
            <strong>{pending.file.name}</strong>
            <span>{pending.asset ? "Uploaded · waiting to attach" : "Ready to upload"}</span>
          </div>
          <div className="vybe-editor-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <div className="vybe-editor-upload-actions">
            <button type="button" onClick={() => void uploadAndAttach()} disabled={busy}>
              {busy ? "Uploading…" : pending.asset ? "Retry attachment" : "Upload and attach"}
            </button>
            {busy && !attaching && (
              <button className="button-secondary" type="button" onClick={() => abortRef.current?.abort()}>
                Cancel upload
              </button>
            )}
            {busy && attaching && <span>Attaching media to this draft…</span>}
            {!busy && (
              <button className="button-secondary" type="button" onClick={() => { setPending(null); setProgress(0); setError(""); onBusyChange?.(false); }}>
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
