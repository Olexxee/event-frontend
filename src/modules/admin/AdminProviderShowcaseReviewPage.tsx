import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import {
  getAdminProviderPortfolioQueue,
  getAdminProviderPortfolioMediaPreview,
  reviewAdminProviderPortfolioMedia,
  type AdminProviderPortfolioMedia,
  type ProviderPortfolioModerationStatus,
} from "./admin-review.api";
import "./admin-review.css";

function messageFor(error: unknown) {
  return error instanceof ApiError
    ? `${error.message} (HTTP ${error.status}${error.code ? `, ${error.code}` : ""})`
    : error instanceof Error ? error.message : "The request failed. Try again.";
}

function readableSize(bytes: number | null) {
  if (bytes === null) return "Size unavailable";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminProviderShowcaseReviewPage() {
  const auth = useAuth();
  const token = auth.status === "authenticated" ? auth.accessToken : "";
  const queryClient = useQueryClient();
  const [moderationStatus, setModerationStatus] = useState<ProviderPortfolioModerationStatus>("PENDING_REVIEW");
  const [search, setSearch] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<{ id: string; url: string; alt: string } | null>(null);
  const [previewLoading, setPreviewLoading] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState("");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const queue = useQuery({
    queryKey: ["admin-review", "vybe-showcase", moderationStatus],
    queryFn: () => getAdminProviderPortfolioQueue(token, { moderationStatus, limit: 50 }),
    enabled: Boolean(token),
  });

  const review = useMutation({
    mutationFn: ({ item, decision }: { item: AdminProviderPortfolioMedia; decision: "APPROVE" | "REJECT" | "TAKE_DOWN" }) =>
      reviewAdminProviderPortfolioMedia(token, item.id, {
        decision,
        ...(reasons[item.id]?.trim() ? { reason: reasons[item.id].trim() } : {}),
      }),
    onSuccess: async (_result, variables) => {
      setReasons((current) => ({ ...current, [variables.item.id]: "" }));
      await queryClient.invalidateQueries({ queryKey: ["admin-review", "vybe-showcase"] });
    },
  });

  const items = (queue.data ?? []).filter((item) =>
    [
      item.providerEntity.displayName,
      item.caption ?? "",
      item.altText ?? "",
      item.category ?? "",
      item.moderationStatus,
    ].join(" ").toLowerCase().includes(search.toLowerCase()),
  );

  async function openPreview(item: AdminProviderPortfolioMedia) {
    setPreviewError("");
    setPreviewLoading(item.id);
    try {
      const blob = await getAdminProviderPortfolioMediaPreview(token, item.id);
      setPreview({ id: item.id, url: URL.createObjectURL(blob), alt: item.altText || item.caption || "Provider Showcase image under review" });
    } catch (error) {
      setPreviewError(messageFor(error));
    } finally {
      setPreviewLoading(null);
    }
  }

  function submitDecision(item: AdminProviderPortfolioMedia, decision: "APPROVE" | "REJECT" | "TAKE_DOWN") {
    const reason = reasons[item.id]?.trim() ?? "";
    if (decision !== "APPROVE" && reason.length < 3) {
      setPreviewError("A reason of at least 3 characters is required for rejection or takedown.");
      return;
    }
    setPreviewError("");
    review.mutate({ item, decision });
  }

  return (
    <section className="admin-review-page">
      <p className="eyebrow">VYBE · PROVIDER SHOWCASE</p>
      <h1>Showcase moderation</h1>
      <p className="admin-review-intro">
        Inspect submitted images before approving publication. Reviewer access is permission-scoped, excludes self-review and is recorded in the audit log.
      </p>

      <div className="admin-review-toolbar">
        <label className="admin-showcase-filter">Moderation status
          <select value={moderationStatus} onChange={(event) => setModerationStatus(event.target.value as ProviderPortfolioModerationStatus)}>
            <option value="PENDING_REVIEW">Pending review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </label>
        <input aria-label="Search showcase submissions" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search providers, captions or categories" />
        <button type="button" onClick={() => void queue.refetch()} disabled={queue.isFetching}>Refresh queue</button>
      </div>

      {queue.isLoading && <p role="status">Loading Showcase moderation queue…</p>}
      {queue.isError && <div className="admin-review-state" role="alert"><h2>Queue unavailable</h2><p>{messageFor(queue.error)}</p><button type="button" onClick={() => void queue.refetch()}>Retry</button></div>}
      {!queue.isLoading && !queue.isError && items.length === 0 && <div className="admin-review-state"><h2>No matching Showcase submissions</h2><p>There are no records matching the selected status and search.</p></div>}

      {previewError && <p className="admin-review-error" role="alert">{previewError}</p>}
      <div className="admin-review-collection is-list">
        {items.map((item) => (
          <article className="admin-review-card" key={item.id}>
            <div className="admin-review-card-top">
              <span className="admin-review-status">{item.moderationStatus.replaceAll("_", " ")}</span>
              <time>{new Date(item.createdAt).toLocaleString()}</time>
            </div>
            <h2>{item.providerEntity.displayName}</h2>
            <p className="admin-review-subtitle">
              {item.category ? item.category.replaceAll("_", " ") : "General Showcase"} · {item.mediaAsset.format.toUpperCase()} · {readableSize(item.mediaAsset.bytes)}
            </p>
            {item.caption && <p>{item.caption}</p>}
            {item.altText && <p className="admin-review-subtitle">Image description: {item.altText}</p>}
            <p className="admin-review-subtitle">
              Submitted by {item.rightsAttestedBy.profile?.displayName || "Provider account"} · Asset scan: {item.mediaAsset.scanStatus.replaceAll("_", " ")}
            </p>
            <div className="admin-review-actions">
              <button type="button" disabled={previewLoading === item.id} onClick={() => void openPreview(item)}>
                {previewLoading === item.id ? "Loading image…" : "View submitted image"}
              </button>
              {item.moderationStatus === "PENDING_REVIEW" && <>
                <button type="button" disabled={review.isPending} onClick={() => submitDecision(item, "APPROVE")}>Approve</button>
                <button type="button" className="is-danger" disabled={review.isPending || (reasons[item.id]?.trim().length ?? 0) < 3} onClick={() => submitDecision(item, "REJECT")}>Reject</button>
              </>}
              {item.moderationStatus === "APPROVED" && item.publicationStatus === "PUBLISHED" && (
                <button type="button" className="is-danger" disabled={review.isPending || (reasons[item.id]?.trim().length ?? 0) < 3} onClick={() => submitDecision(item, "TAKE_DOWN")}>Take down</button>
              )}
            </div>
            {(item.moderationStatus === "PENDING_REVIEW" || (item.moderationStatus === "APPROVED" && item.publicationStatus === "PUBLISHED")) && (
              <label className="admin-review-field">Decision reason
                <textarea value={reasons[item.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={1000} placeholder="Required for rejection or takedown; optional for approval." />
              </label>
            )}
            {preview?.id === item.id && <div className="admin-showcase-preview">
              <div className="admin-review-actions"><strong>Reviewer preview</strong><button type="button" onClick={() => setPreview(null)}>Close preview</button></div>
              <img src={preview.url} alt={preview.alt} />
            </div>}
          </article>
        ))}
      </div>
      {review.isError && <p className="admin-review-error" role="alert">{messageFor(review.error)}</p>}
      {review.isSuccess && <p className="admin-review-success" role="status">The moderation decision was saved.</p>}
    </section>
  );
}
