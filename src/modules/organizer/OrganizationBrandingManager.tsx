import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import {
  getOrganizationBrandingMedia,
  replaceMediaAttachments,
  uploadMedia,
  type MediaAsset,
  type MediaAttachment
} from "../media/media.api";

type BrandingRole = "BRAND_LOGO" | "BRAND_COVER";

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : error instanceof Error
      ? error.message
      : "The branding update could not be completed.";
}

export function OrganizationBrandingManager({
  organizationId
}: {
  organizationId: string;
}) {
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["organization-branding-media", organizationId],
    queryFn: () => getOrganizationBrandingMedia(organizationId),
    enabled: Boolean(organizationId)
  });
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const [pending, setPending] = useState<{
    role: BrandingRole;
    file: File;
    asset: MediaAsset | null;
  } | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (query.data) setAttachments(query.data);
  }, [query.data]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function chooseFile(role: BrandingRole, file?: File) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Organization branding must be an image.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError("Branding images must be 12 MB or smaller.");
      return;
    }
    setPending({ role, file, asset: null });
    setProgress(0);
  }

  async function uploadAndAttach() {
    if (!pending || !accessToken || busy || !query.isSuccess) return;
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
          purpose: "ORGANIZATION_BRANDING",
          signal: controller.signal,
          onProgress: setProgress
        });
        setPending((current) =>
          current && current.file === pending.file
            ? { ...current, asset }
            : current
        );
      }

      setAttaching(true);
      const next = [
        ...attachments
          .filter((item) => item.role !== pending.role)
          .map((item) => ({
            mediaAssetId: item.mediaAsset.id,
            role: item.role
          })),
        { mediaAssetId: asset.id, role: pending.role }
      ];
      const saved = await replaceMediaAttachments(
        accessToken,
        "organizations",
        organizationId,
        next
      );
      setAttachments(saved);
      setPending(null);
      setProgress(0);
      await queryClient.invalidateQueries({
        queryKey: ["organization-branding-media", organizationId]
      });
    } catch (uploadError) {
      if (uploadError instanceof DOMException && uploadError.name === "AbortError") {
        setError("Upload cancelled. Retry when ready.");
      } else {
        setError(errorMessage(uploadError));
      }
    } finally {
      abortRef.current = null;
      setAttaching(false);
      setBusy(false);
    }
  }

  async function remove(role: BrandingRole) {
    if (!accessToken || busy || !query.isSuccess) return;
    setBusy(true);
    setError("");
    try {
      const next = attachments
        .filter((item) => item.role !== role)
        .map((item) => ({
          mediaAssetId: item.mediaAsset.id,
          role: item.role
        }));
      const saved = await replaceMediaAttachments(
        accessToken,
        "organizations",
        organizationId,
        next
      );
      setAttachments(saved);
      await queryClient.invalidateQueries({
        queryKey: ["organization-branding-media", organizationId]
      });
    } catch (removeError) {
      setError(errorMessage(removeError));
    } finally {
      setBusy(false);
    }
  }

  const logo = attachments.find((item) => item.role === "BRAND_LOGO");
  const cover = attachments.find((item) => item.role === "BRAND_COVER");

  return (
    <section className="organizer-tool-section organization-branding-manager">
      <p className="eyebrow">ORGANIZATION BRANDING</p>
      <h3>Logo and cover image</h3>
      <p>These images identify your organization across public event and organization surfaces.</p>

      {query.isPending && <p>Loading current branding…</p>}
      {query.isError && (
        <div role="alert">
          <p>Current branding could not be loaded. Do not replace assets until the existing set is available.</p>
          <button type="button" className="button-secondary" onClick={() => void query.refetch()}>Retry branding lookup</button>
        </div>
      )}

      <div className="organization-branding-grid">
        <section className="organization-branding-card">
          <h4>Organization logo</h4>
          {logo?.mediaAsset.secureUrl ? (
            <img src={logo.mediaAsset.secureUrl} alt="Current organization logo" />
          ) : (
            <div className="organization-branding-empty">No logo uploaded</div>
          )}
          <label>
            Choose logo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={busy || !query.isSuccess}
              onChange={(event) => {
                chooseFile("BRAND_LOGO", event.target.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
          </label>
          {logo && (
            <button type="button" className="button-secondary" disabled={busy || !query.isSuccess} onClick={() => void remove("BRAND_LOGO")}>
              Remove logo
            </button>
          )}
        </section>

        <section className="organization-branding-card">
          <h4>Organization cover</h4>
          {cover?.mediaAsset.secureUrl ? (
            <img src={cover.mediaAsset.secureUrl} alt="Current organization cover" />
          ) : (
            <div className="organization-branding-empty">No cover uploaded</div>
          )}
          <label>
            Choose cover
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={busy || !query.isSuccess}
              onChange={(event) => {
                chooseFile("BRAND_COVER", event.target.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
          </label>
          {cover && (
            <button type="button" className="button-secondary" disabled={busy || !query.isSuccess} onClick={() => void remove("BRAND_COVER")}>
              Remove cover
            </button>
          )}
        </section>
      </div>

      {pending && (
        <div className="event-media-pending">
          <div>
            <strong>{pending.file.name}</strong>
            <span>{pending.asset ? "Uploaded · waiting to attach" : "Ready to upload"}</span>
          </div>
          <div className="event-media-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <div className="event-media-pending-actions">
            <button type="button" disabled={busy} onClick={() => void uploadAndAttach()}>
              {busy ? "Uploading…" : pending.asset ? "Retry attachment" : "Upload and attach"}
            </button>
            {busy && !attaching && (
              <button className="button-secondary" type="button" onClick={() => abortRef.current?.abort()}>
                Cancel upload
              </button>
            )}
            {busy && attaching && <span>Attaching branding…</span>}
            {!busy && (
              <button className="button-secondary" type="button" onClick={() => setPending(null)}>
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
