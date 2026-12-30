import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import {
  listMyProviderEntities,
  listMyProviderPortfolio,
  reorderProviderPortfolio,
  setProviderPortfolioCover,
  setProviderPortfolioPublication,
  uploadProviderPortfolioMedia,
  withdrawProviderPortfolioMedia,
  type ProviderPortfolioMedia,
  type VybeProviderCategory,
} from "./provider-entity.api";
import "./provider-entity.css";

const categories: { value: VybeProviderCategory; label: string }[] = [
  { value: "ACCOMMODATION", label: "Accommodation" },
  { value: "DINING", label: "Dining" },
  { value: "DRINKS", label: "Drinks" },
  { value: "TABLES_LOUNGES", label: "Tables and lounges" },
  { value: "VIP_EXPERIENCES", label: "VIP experiences" },
  { value: "OTHER_SERVICES", label: "Other services" },
];

function status(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "The request could not be completed. Try again.";
}

function PortfolioCard({ item, onPublish, onUnpublish, onWithdraw, busy, canMoveUp, canMoveDown, onMoveUp, onMoveDown, onSetCover, onClearCover, allowCoverActions }: {
  item: ProviderPortfolioMedia;
  onPublish: () => void;
  onUnpublish: () => void;
  onWithdraw: () => void;
  busy: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSetCover: () => void;
  onClearCover: () => void;
  allowCoverActions: boolean;
}) {
  return (
    <article className="provider-showcase-item">
      <div className="provider-showcase-item-copy">
        <div className="provider-showcase-item-heading">
          <h3>{item.caption || "Untitled showcase image"}</h3>
          <span className={`provider-entity-status provider-entity-status--${item.moderationStatus.toLowerCase()}`}>{status(item.moderationStatus)}</span>
        </div>
        <p>{item.category ? categories.find((category) => category.value === item.category)?.label : "General showcase"} · {item.media?.format?.toUpperCase() ?? "Image"}</p>
        {item.altText && <p className="provider-showcase-alt">Accessibility description: {item.altText}</p>}
        <p className="provider-showcase-publication">Publication: {status(item.publicationStatus)}</p>
        {item.isCover && <span className="provider-showcase-cover">Cover image</span>}
      </div>
      <div className="provider-showcase-actions">
        {item.moderationStatus !== "WITHDRAWN" && <div className="provider-showcase-order" aria-label="Change image order"><button type="button" className="button-secondary" disabled={busy || !canMoveUp} onClick={onMoveUp} aria-label="Move image up">↑</button><button type="button" className="button-secondary" disabled={busy || !canMoveDown} onClick={onMoveDown} aria-label="Move image down">↓</button></div>}
        {allowCoverActions && item.moderationStatus === "APPROVED" && item.publicationStatus === "PUBLISHED" && (item.isCover ? <button type="button" className="button-secondary" disabled={busy} onClick={onClearCover}>Clear cover</button> : <button type="button" className="button-secondary" disabled={busy} onClick={onSetCover}>Set as cover</button>)}
        {item.moderationStatus === "APPROVED" && item.publicationStatus !== "TAKEN_DOWN" && (
          item.publicationStatus === "PUBLISHED"
            ? <button type="button" className="button-secondary" disabled={busy} onClick={onUnpublish}>Unpublish</button>
            : <button type="button" disabled={busy} onClick={onPublish}>Publish</button>
        )}
        {item.moderationStatus !== "WITHDRAWN" && <button type="button" className="button-secondary" disabled={busy} onClick={onWithdraw}>Withdraw</button>}
      </div>
    </article>
  );
}

export function ProviderShowcasePage() {
  const { providerEntityId = "" } = useParams();
  const { status: authStatus, accessToken } = useAuth();
  const client = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState("");
  const [caption, setCaption] = useState("");
  const [altText, setAltText] = useState("");
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const entities = useQuery({
    queryKey: ["my-provider-entities"],
    queryFn: () => listMyProviderEntities(accessToken!),
    enabled: authStatus === "authenticated" && Boolean(accessToken),
  });
  const entity = entities.data?.find((candidate) => candidate.id === providerEntityId);
  const portfolioKey = ["provider-showcase", providerEntityId] as const;
  const portfolio = useQuery({
    queryKey: portfolioKey,
    queryFn: () => listMyProviderPortfolio(accessToken!, providerEntityId),
    enabled: authStatus === "authenticated" && Boolean(accessToken) && Boolean(providerEntityId),
  });

  const refresh = () => client.invalidateQueries({ queryKey: portfolioKey });
  const upload = useMutation({
    mutationFn: () => {
      if (!file) throw new Error("Choose an image first.");
      return uploadProviderPortfolioMedia(accessToken!, providerEntityId, {
        file,
        ...(category ? { category: category as VybeProviderCategory } : {}),
        caption,
        altText,
        rightsAttested: true,
      });
    },
    onSuccess: async () => {
      setFile(null); setCategory(""); setCaption(""); setAltText(""); setRightsConfirmed(false);
      setError(""); setNotice("Image submitted for moderation. It is not public until approved and published.");
      await refresh();
    },
    onError: (reason) => setError(errorMessage(reason)),
  });
  const changePublication = useMutation({
    mutationFn: ({ item, action }: { item: ProviderPortfolioMedia; action: "PUBLISH" | "UNPUBLISH" }) =>
      setProviderPortfolioPublication(accessToken!, providerEntityId, item.id, action),
    onSuccess: async () => { setError(""); setNotice("Showcase publication updated."); await refresh(); },
    onError: (reason) => setError(errorMessage(reason)),
  });
  const reorder = useMutation({
    mutationFn: (orderedIds: string[]) => reorderProviderPortfolio(accessToken!, providerEntityId, orderedIds),
    onSuccess: async () => { setError(""); setNotice("Showcase order saved."); await refresh(); },
    onError: (reason) => setError(errorMessage(reason)),
  });
  const cover = useMutation({
    mutationFn: ({ item, action }: { item: ProviderPortfolioMedia; action: "SET" | "CLEAR" }) => setProviderPortfolioCover(accessToken!, providerEntityId, item.id, action),
    onSuccess: async () => { setError(""); setNotice("Showcase cover updated."); await refresh(); },
    onError: (reason) => setError(errorMessage(reason)),
  });
  const withdraw = useMutation({
    mutationFn: (item: ProviderPortfolioMedia) => withdrawProviderPortfolioMedia(accessToken!, providerEntityId, item.id),
    onSuccess: async () => { setError(""); setNotice("Showcase item withdrawn."); await refresh(); },
    onError: (reason) => setError(errorMessage(reason)),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice(""); upload.mutate();
  }

  if (authStatus !== "authenticated" || !accessToken) {
    return <main className="provider-entity-page"><h1>Sign in to manage your Provider Showcase.</h1><Link to="/login">Sign in</Link></main>;
  }
  if (entities.isLoading) return <main className="provider-entity-page"><p>Loading Provider Entity…</p></main>;
  if (!entity) return <main className="provider-entity-page"><h1>Provider Entity not found</h1><Link to="/vybe/provider">Back to provider workspace</Link></main>;

  const busy = changePublication.isPending || withdraw.isPending || reorder.isPending || cover.isPending;
  const orderedItems = portfolio.data ?? [];
  function moveItem(itemId: string, direction: -1 | 1) {
    const current = orderedItems.filter((item) => item.moderationStatus !== "WITHDRAWN");
    const index = current.findIndex((item) => item.id === itemId);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return;
    const next = [...current];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    reorder.mutate(next.map((item) => item.id));
  }
  return (
    <main className="provider-entity-page">
      <header className="provider-entity-hero">
        <div>
          <p className="eyebrow">PROVIDER SHOWCASE</p>
          <h1>Show what your business brings.</h1>
          <p>Add photos that help customers understand your services and style. Showcase media is separate from Verification Materials used for application review.</p>
        </div>
        <Link className="provider-entity-back" to="/vybe/provider">Provider workspace</Link>
      </header>
      <section className="provider-entity-panel">
        <div className="provider-entity-section-heading"><div><p className="eyebrow">ADD CONTENT</p><h2>Upload a showcase image</h2></div><span>JPEG, PNG, WebP or AVIF · up to 12 MiB</span></div>
        <form className="provider-entity-form" onSubmit={submit}>
          <label className="provider-field-wide">Image file
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" required onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </label>
          <label>Service category
            <select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">General showcase</option>{categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
          </label>
          <label>Caption <span className="provider-entity-optional">(optional)</span>
            <input value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={500} placeholder="Describe the experience" />
          </label>
          <label className="provider-field-wide">Image description <span className="provider-entity-optional">(for accessibility)</span>
            <input value={altText} onChange={(event) => setAltText(event.target.value)} maxLength={250} placeholder="Describe what the image shows" />
          </label>
          <label className="provider-consent-row provider-field-wide"><input type="checkbox" checked={rightsConfirmed} onChange={(event) => setRightsConfirmed(event.target.checked)} required /> I confirm I have the rights and permission needed to submit this image for display on Vybe.</label>
          <p className="provider-entity-note">Uploads are reviewed before publication. Submitting an image does not guarantee approval. Do not upload identity documents or Verification Materials here. Vybe will not reuse showcase content for separate promotional purposes without separate consent.</p>
          {error && <p className="auth-error provider-field-wide" role="alert">{error}</p>}
          {notice && <p className="provider-entity-notice provider-field-wide" role="status">{notice}</p>}
          <button type="submit" disabled={upload.isPending || !file || !rightsConfirmed}>{upload.isPending ? "Uploading…" : "Submit image for review"}</button>
        </form>
      </section>
      <section className="provider-entity-panel">
        <div className="provider-entity-section-heading"><div><p className="eyebrow">YOUR CONTENT</p><h2>Showcase library</h2></div><span>{portfolio.data?.length ?? 0} items</span></div>
        {entity.status !== "ACTIVE" && <p className="provider-entity-note">Your Provider Entity is {status(entity.status)}. Publishing is available only while the entity is active and the relevant category approval is active.</p>}
        {portfolio.isLoading && <p className="provider-entity-muted">Loading showcase items…</p>}
        {portfolio.isError && <div className="provider-entity-error"><p>{errorMessage(portfolio.error)}</p><button type="button" onClick={() => void portfolio.refetch()}>Retry</button></div>}
        {portfolio.data?.length === 0 && <p className="provider-entity-muted">No showcase images have been submitted.</p>}
        <div className="provider-showcase-list">
          {orderedItems.map((item) => {
            const reorderable = orderedItems.filter((candidate) => candidate.moderationStatus !== "WITHDRAWN");
            const index = reorderable.findIndex((candidate) => candidate.id === item.id);
            return <PortfolioCard key={item.id} item={item} busy={busy}
              canMoveUp={index > 0} canMoveDown={index >= 0 && index < reorderable.length - 1}
              onMoveUp={() => moveItem(item.id, -1)} onMoveDown={() => moveItem(item.id, 1)}
              onSetCover={() => cover.mutate({ item, action: "SET" })}
              onClearCover={() => cover.mutate({ item, action: "CLEAR" })} allowCoverActions={entity.status === "ACTIVE"}
              onPublish={() => changePublication.mutate({ item, action: "PUBLISH" })}
              onUnpublish={() => changePublication.mutate({ item, action: "UNPUBLISH" })}
              onWithdraw={() => withdraw.mutate(item)} />;
          })}
        </div>
      </section>
    </main>
  );
}
