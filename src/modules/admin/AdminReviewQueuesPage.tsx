import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import {
  downloadAdminVybeEvidence,
  getAdminOrganizerApplications,
  getAdminVybeApplications,
  reviewAdminOrganizerApplication,
  reviewAdminVybeApplication,
  type AdminOrganizerApplication,
  type AdminVybeApplication,
} from "./admin-review.api";
import "./admin-review.css";

type Queue = "organizers" | "vybe";
type View = "grid" | "list" | "table";
type EvidenceDecision = { status: "ACCEPTED" | "REJECTED"; reason: string };

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? `${error.message} (HTTP ${error.status}${error.code ? `, ${error.code}` : ""})`
    : error instanceof Error ? error.message : "The request failed. Try again.";
}

function ReviewReason({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="admin-review-field">Decision reason
    <textarea value={value} onChange={(event) => onChange(event.target.value)} minLength={10} maxLength={1000} required placeholder="Record the evidence-based reason for this decision." />
  </label>;
}

export function AdminReviewQueuesPage() {
  const auth = useAuth();
  const token = auth.status === "authenticated" ? auth.accessToken : "";
  const queryClient = useQueryClient();
  const [queue, setQueue] = useState<Queue>("organizers");
  const [view, setView] = useState<View>("list");
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState<Record<string, string>>({});
  const [decision, setDecision] = useState<Record<string, string>>({});
  const [evidenceDecisions, setEvidenceDecisions] = useState<Record<string, EvidenceDecision>>({});
  const [conditions, setConditions] = useState<Record<string, string>>({});
  const organizerQuery = useInfiniteQuery({
    queryKey: ["admin-review", "organizers"],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => getAdminOrganizerApplications(token, { cursor: pageParam, limit: 50 }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(token) && queue === "organizers",
  });
  const vybeQuery = useInfiniteQuery({
    queryKey: ["admin-review", "vybe"],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => getAdminVybeApplications(token, { cursor: pageParam, limit: 50 }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(token) && queue === "vybe",
  });

  const organizerItems = organizerQuery.data?.pages.flatMap((page) => page.applications) ?? [];
  const vybeItems = vybeQuery.data?.pages.flatMap((page) => page.applications) ?? [];
  const filteredOrganizers = useMemo(() => organizerItems.filter((item) =>
    [item.organization.name, item.applicant.email, item.applicant.profile?.displayName ?? "", item.status]
      .join(" ").toLowerCase().includes(search.toLowerCase())), [organizerItems, search]);
  const filteredVybe = useMemo(() => vybeItems.filter((item) =>
    [item.category, item.serviceDescription, item.status, ...item.locations.map((location) => location.city)]
      .join(" ").toLowerCase().includes(search.toLowerCase())), [vybeItems, search]);

  const organizerMutation = useMutation({
    mutationFn: ({ item, action }: { item: AdminOrganizerApplication; action: "APPROVED" | "REJECTED" }) =>
      reviewAdminOrganizerApplication(token, item.id, { decision: action, reason: reason[item.id] ?? "" }),
    onSuccess: async (_data, variables) => {
      setReason((current) => ({ ...current, [variables.item.id]: "" }));
      await queryClient.invalidateQueries({ queryKey: ["admin-review", "organizers"] });
    },
  });
  const vybeMutation = useMutation({
    mutationFn: ({ item, action }: { item: AdminVybeApplication; action: "UNDER_REVIEW" | "NEEDS_INFORMATION" | "APPROVED" | "REJECTED" }) => {
      const evidence = item.evidence.flatMap((entry) => {
        const selected = evidenceDecisions[entry.id];
        return selected ? [{ evidenceId: entry.id, status: selected.status, reason: selected.reason }] : [];
      });
      const conditionList = (conditions[item.id] ?? "").split("\n").map((value) => value.trim()).filter(Boolean);
      return reviewAdminVybeApplication(token, item.id, {
        decision: action,
        reason: reason[item.id] ?? "",
        ...(conditionList.length ? { conditions: conditionList } : {}),
        ...(evidence.length ? { evidenceDecisions: evidence } : {}),
      });
    },
    onSuccess: async (_data, variables) => {
      setReason((current) => ({ ...current, [variables.item.id]: "" }));
      await queryClient.invalidateQueries({ queryKey: ["admin-review", "vybe"] });
    },
  });

  const isLoading = queue === "organizers" ? organizerQuery.isPending : vybeQuery.isPending;
  const error = queue === "organizers" ? organizerQuery.error : vybeQuery.error;
  const isError = queue === "organizers" ? organizerQuery.isError : vybeQuery.isError;
  const hasNext = queue === "organizers" ? organizerQuery.hasNextPage : vybeQuery.hasNextPage;
  const isFetchingNext = queue === "organizers" ? organizerQuery.isFetchingNextPage : vybeQuery.isFetchingNextPage;
  const loadNext = () => queue === "organizers" ? organizerQuery.fetchNextPage() : vybeQuery.fetchNextPage();
  const retry = () => queue === "organizers" ? organizerQuery.refetch() : vybeQuery.refetch();

  function changeQueue(next: Queue) {
    setQueue(next);
    setSearch("");
  }

  return <section className="admin-review-page">
    <p className="eyebrow">PLATFORM REVIEW</p>
    <h1>Application queues</h1>
    <p className="admin-review-intro">Review applications using the owning domain's decision rules. Every decision requires a reason and is recorded by the backend.</p>

    <div className="admin-review-toolbar">
      <div className="admin-review-tabs" role="tablist" aria-label="Application queues">
        <button type="button" role="tab" aria-selected={queue === "organizers"} onClick={() => changeQueue("organizers")}>Organizer applications</button>
        <button type="button" role="tab" aria-selected={queue === "vybe"} onClick={() => changeQueue("vybe")}>Vybe providers</button>
      </div>
      <input aria-label="Search loaded applications" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search loaded applications" />
      <div className="admin-review-views" aria-label="Collection view">
        {(["grid", "list", "table"] as const).map((mode) => <button key={mode} type="button" aria-pressed={view === mode} onClick={() => setView(mode)}>{mode}</button>)}
      </div>
    </div>
    <p className="admin-review-note">Search applies to records already loaded. Load more to search later pages.</p>
    {isLoading && <p role="status">Loading application queue…</p>}
    {isError && <div className="admin-review-state" role="alert"><h2>Queue unavailable</h2><p>{errorMessage(error)}</p><button type="button" onClick={() => void retry()}>Retry</button></div>}

    {!isLoading && !isError && queue === "organizers" && filteredOrganizers.length === 0 && <div className="admin-review-state"><h2>No matching organizer applications</h2><p>{organizerItems.length ? "Change the search term or load another page." : "There are no open applications in the records returned."}</p></div>}
    {!isLoading && !isError && queue === "vybe" && filteredVybe.length === 0 && <div className="admin-review-state"><h2>No matching Vybe applications</h2><p>{vybeItems.length ? "Change the search term or load another page." : "There are no open applications in the records returned."}</p></div>}

    {queue === "organizers" && filteredOrganizers.length > 0 && <div className={`admin-review-collection is-${view}`}>
      {view === "table" ? <div className="admin-review-table-wrap"><table><caption>Open organizer applications</caption><thead><tr><th>Organization</th><th>Applicant</th><th>Status</th><th>Submitted</th><th>Decision</th></tr></thead><tbody>{filteredOrganizers.map((item) => <tr key={item.id}><td>{item.organization.name}</td><td>{item.applicant.profile?.displayName || item.applicant.email}<small>{item.applicant.email}</small></td><td>{item.status.replaceAll("_", " ")}</td><td>{new Date(item.submittedAt).toLocaleDateString()}</td><td><button type="button" onClick={() => document.getElementById(`review-${item.id}`)?.scrollIntoView({ behavior: "smooth" })}>Open review</button></td></tr>)}</tbody></table></div> : filteredOrganizers.map((item) => <article className="admin-review-card" key={item.id} id={`review-${item.id}`}>
        <div className="admin-review-card-top"><span className="admin-review-status">{item.status.replaceAll("_", " ")}</span><time>{new Date(item.submittedAt).toLocaleDateString()}</time></div>
        <h2>{item.organization.name}</h2><p className="admin-review-subtitle">{item.applicant.profile?.displayName || item.applicant.email} · {item.applicant.email}</p>
        <p>{item.applicationMessage}</p>{item.websiteUrl && <a href={item.websiteUrl} target="_blank" rel="noreferrer">Applicant website</a>}
        <ReviewReason value={reason[item.id] ?? ""} onChange={(value) => setReason((current) => ({ ...current, [item.id]: value }))} />
        <div className="admin-review-actions"><button type="button" disabled={(reason[item.id] ?? "").trim().length < 10 || organizerMutation.isPending} onClick={() => { if (window.confirm(`Approve organizer access for ${item.organization.name}?`)) organizerMutation.mutate({ item, action: "APPROVED" }); }}>Approve</button><button type="button" className="is-danger" disabled={(reason[item.id] ?? "").trim().length < 10 || organizerMutation.isPending} onClick={() => { if (window.confirm(`Reject the application from ${item.organization.name}?`)) organizerMutation.mutate({ item, action: "REJECTED" }); }}>Reject</button></div>
        {organizerMutation.isError && <p role="alert">{errorMessage(organizerMutation.error)}</p>}
      </article>)}
    </div>}

    {queue === "vybe" && filteredVybe.length > 0 && <div className={`admin-review-collection is-${view}`}>
      {view === "table" ? <div className="admin-review-table-wrap"><table><caption>Open Vybe provider applications</caption><thead><tr><th>Category</th><th>Locations</th><th>Status</th><th>Evidence</th><th>Submitted</th><th>Decision</th></tr></thead><tbody>{filteredVybe.map((item) => <tr key={item.id}><td>{item.category.replaceAll("_", " ")}</td><td>{item.locations.map((location) => location.city).join(", ")}</td><td>{item.status.replaceAll("_", " ")}</td><td>{item.evidence.length}</td><td>{new Date(item.submittedAt).toLocaleDateString()}</td><td><button type="button" onClick={() => document.getElementById(`review-${item.id}`)?.scrollIntoView({ behavior: "smooth" })}>Open review</button></td></tr>)}</tbody></table></div> : filteredVybe.map((item) => <article className="admin-review-card" key={item.id} id={`review-${item.id}`}>
        <div className="admin-review-card-top"><span className="admin-review-status">{item.status.replaceAll("_", " ")}</span><time>{new Date(item.submittedAt).toLocaleDateString()}</time></div>
        <h2>{item.category.replaceAll("_", " ")}</h2><p className="admin-review-subtitle">{item.locations.map((location) => `${location.city}, ${location.state}, ${location.country}`).join(" · ")}</p>
        <p>{item.serviceDescription}</p><details><summary>Supply authority statement</summary><p>{item.supplyAuthorityStatement}</p></details>
        <section className="admin-review-evidence"><h3>Private evidence ({item.evidence.length})</h3>{item.evidence.map((entry) => <div className="admin-review-evidence-row" key={entry.id}>
          <div><strong>{entry.evidenceType}</strong><p>{entry.requirementReason}</p><small>{entry.status.replaceAll("_", " ")}</small></div>
          <button type="button" onClick={() => void downloadAdminVybeEvidence(token, item.id, entry.id).catch((downloadError) => window.alert(errorMessage(downloadError)))}>View private evidence</button>
          {entry.status !== "SUPERSEDED" && <div className="admin-review-evidence-decision"><select aria-label={`Evidence decision for ${entry.evidenceType}`} value={evidenceDecisions[entry.id]?.status ?? ""} onChange={(event) => setEvidenceDecisions((current) => ({ ...current, [entry.id]: { status: event.target.value as "ACCEPTED" | "REJECTED", reason: current[entry.id]?.reason ?? "" } }))}><option value="">No change</option><option value="ACCEPTED">Accept evidence</option><option value="REJECTED">Reject evidence</option></select><input aria-label={`Evidence review reason for ${entry.evidenceType}`} placeholder="Evidence reason (10+ chars)" value={evidenceDecisions[entry.id]?.reason ?? ""} onChange={(event) => setEvidenceDecisions((current) => ({ ...current, [entry.id]: { status: current[entry.id]?.status ?? "REJECTED", reason: event.target.value } }))} /></div>}
        </div>)}</section>
        <label className="admin-review-field">Approval conditions (one per line)<textarea value={conditions[item.id] ?? ""} onChange={(event) => setConditions((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Optional conditions for approval" /></label>
        <ReviewReason value={reason[item.id] ?? ""} onChange={(value) => setReason((current) => ({ ...current, [item.id]: value }))} />
        <div className="admin-review-actions"><label>Next state<select value={decision[item.id] ?? "UNDER_REVIEW"} onChange={(event) => setDecision((current) => ({ ...current, [item.id]: event.target.value }))}><option value="UNDER_REVIEW">Start review</option><option value="NEEDS_INFORMATION">Request information</option><option value="APPROVED">Approve</option><option value="REJECTED">Reject</option></select></label><button type="button" disabled={(reason[item.id] ?? "").trim().length < 10 || vybeMutation.isPending || Object.values(evidenceDecisions).some((entry) => entry.reason.trim().length > 0 && entry.reason.trim().length < 10)} onClick={() => { const action = (decision[item.id] ?? "UNDER_REVIEW") as "UNDER_REVIEW" | "NEEDS_INFORMATION" | "APPROVED" | "REJECTED"; if (window.confirm(`Submit ${action.replaceAll("_", " ").toLowerCase()} for this provider application?`)) vybeMutation.mutate({ item, action }); }}>Submit review</button></div>
        {vybeMutation.isError && <p role="alert">{errorMessage(vybeMutation.error)}</p>}
      </article>)}
    </div>}

    {!isError && hasNext && <div className="admin-review-load-more"><button type="button" disabled={isFetchingNext} onClick={() => void loadNext()}>{isFetchingNext ? "Loading…" : "Load more applications"}</button></div>}
  </section>;
}
