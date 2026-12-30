import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import {
  listMyProviderEntities,
  listProviderEntityApplications,
  respondToProviderEntityApplication,
  submitProviderEntityApplications,
  uploadProviderVerificationMaterial,
  type ProviderEntity,
  type ProviderEntityApplication,
  type SubmitProviderEntityApplicationsInput,
  type VybeProviderCategory,
} from "./provider-entity.api";
import "./provider-entity.css";

type CategoryDraft = {
  category: VybeProviderCategory;
  serviceDescription: string;
  supplyAuthorityStatement: string;
  city: string;
  state: string;
  country: string;
  evidenceType: string;
  requirementReason: string;
  evidenceFile: File | null;
  evidenceAssetId: string | null;
};

const categoryLabels: Record<VybeProviderCategory, string> = {
  ACCOMMODATION: "Accommodation",
  DINING: "Dining",
  DRINKS: "Drinks",
  TABLES_LOUNGES: "Tables and lounges",
  VIP_EXPERIENCES: "VIP experiences",
  OTHER_SERVICES: "Other services",
};

const allCategories = Object.keys(categoryLabels) as VybeProviderCategory[];
const PROVIDER_APPLICATION_TERMS_VERSION = "vybe-provider-v1";
const applicationKey = (id: string) => ["provider-entity-applications", id] as const;

function emptyCategory(category: VybeProviderCategory): CategoryDraft {
  return {
    category,
    serviceDescription: "",
    supplyAuthorityStatement: "",
    city: "",
    state: "",
    country: "Nigeria",
    evidenceType: "",
    requirementReason: "",
    evidenceFile: null,
    evidenceAssetId: null,
  };
}

function messageFor(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === "VYBE_PROVIDER_APPLICATION_ALREADY_OPEN") {
      return "An application for one or more selected categories is already being processed. Refresh the application list.";
    }
    if (error.code === "VYBE_PROVIDER_EVIDENCE_ASSET_INVALID") {
      return "A Verification Material is no longer available. Upload it again before resubmitting.";
    }
    return error.message;
  }
  return "The request could not be completed. Try again.";
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
}

function ApplicationCard({
  application,
  onRespond,
  isResponding,
}: {
  application: ProviderEntityApplication;
  onRespond: (applicationId: string, message: string) => void;
  isResponding: boolean;
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function submitResponse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (message.trim().length < 20) {
      setError("Your response must contain at least 20 characters.");
      return;
    }
    onRespond(application.id, message.trim());
  }

  return (
    <article className="provider-application-card">
      <div className="provider-application-card-heading">
        <div>
          <p className="eyebrow">{categoryLabels[application.category]}</p>
          <h3>{statusLabel(application.status)}</h3>
        </div>
        <span className={`provider-entity-status provider-entity-status--${application.status.toLowerCase()}`}>
          {statusLabel(application.status)}
        </span>
      </div>
      <p className="provider-application-description">{application.serviceDescription}</p>
      <p className="provider-entity-muted">
        Submitted {new Date(application.submittedAt).toLocaleDateString()} · {application.locations.map((location) => [location.city, location.state, location.country].join(", ")).join(" · ")}
      </p>
      {application.decisionReason && (
        <div className="provider-application-review">
          <strong>Latest review note</strong>
          <p>{application.decisionReason}</p>
        </div>
      )}
      {application.evidence.length > 0 && (
        <div className="provider-application-evidence">
          <strong>Verification Materials</strong>
          {application.evidence.map((item) => (
            <div className="provider-application-evidence-row" key={item.id}>
              <span>{item.evidenceType}</span>
              <span>{statusLabel(item.status)}</span>
              {item.reviewReason && <p>{item.reviewReason}</p>}
            </div>
          ))}
        </div>
      )}
      {application.responses.length > 0 && (
        <div className="provider-application-review">
          <strong>Responses</strong>
          {application.responses.map((item) => (
            <p key={item.id}>{item.message}</p>
          ))}
        </div>
      )}
      {application.status === "NEEDS_INFORMATION" && (
        <form className="provider-application-response" onSubmit={submitResponse}>
          <label>
            Reply to the review team
            <textarea value={message} onChange={(event) => setMessage(event.target.value)} minLength={20} maxLength={3000} rows={4} required placeholder="Address the information requested in the review note." />
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" disabled={isResponding}>{isResponding ? "Sending response…" : "Send response"}</button>
        </form>
      )}
    </article>
  );
}

export function ProviderEntityApplicationsPage() {
  const { providerEntityId = "" } = useParams();
  const { status: authStatus, accessToken } = useAuth();
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<CategoryDraft[]>([emptyCategory("DINING"), emptyCategory("DRINKS")]);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [supplyAuthorityAttested, setSupplyAuthorityAttested] = useState(false);
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");

  const entitiesQuery = useQuery({
    queryKey: ["my-provider-entities"],
    queryFn: () => listMyProviderEntities(accessToken!),
    enabled: authStatus === "authenticated" && Boolean(accessToken),
  });
  const entity: ProviderEntity | undefined = entitiesQuery.data?.find((item) => item.id === providerEntityId);

  const applicationsQuery = useQuery({
    queryKey: applicationKey(providerEntityId),
    queryFn: () => listProviderEntityApplications(accessToken!, providerEntityId),
    enabled: authStatus === "authenticated" && Boolean(accessToken) && Boolean(providerEntityId),
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!termsAccepted || !supplyAuthorityAttested) {
        throw new Error("Accept the provider terms and confirm supply authority before submitting.");
      }
      if (!entity?.profile?.id) throw new Error("The provider profile is not ready. Reload this page and try again.");
      const categories: SubmitProviderEntityApplicationsInput["categories"] = [];
      for (const draft of drafts) {
        let mediaAssetId = draft.evidenceAssetId;
        if (draft.evidenceFile && !mediaAssetId) {
          const uploaded = await uploadProviderVerificationMaterial(accessToken!, entity.profile.id, draft.evidenceFile);
          if (uploaded.status !== "ACTIVE" || uploaded.scanStatus !== "CLEAN") {
            throw new Error("The uploaded Verification Material did not pass finalization.");
          }
          mediaAssetId = uploaded.id;
          setDrafts((current) => current.map((item) => item.category === draft.category ? { ...item, evidenceAssetId: mediaAssetId } : item));
        }
        categories.push({
          category: draft.category,
          serviceDescription: draft.serviceDescription.trim(),
          supplyAuthorityStatement: draft.supplyAuthorityStatement.trim(),
          locations: [{ city: draft.city.trim(), state: draft.state.trim(), country: draft.country.trim() }],
          ...(mediaAssetId ? {
            evidence: [{
              evidenceType: draft.evidenceType.trim(),
              requirementReason: draft.requirementReason.trim(),
              mediaAssetId,
            }],
          } : {}),
        });
      }
      return submitProviderEntityApplications(accessToken!, providerEntityId, {
        categories,
        supplyAuthorityAttested,
        termsAccepted,
      });
    },
    onSuccess: async (result) => {
      setFormError("");
      setFormNotice(`Submitted ${result.applications.length} category application(s). Reference: ${result.applicationGroupId}`);
      setDrafts([emptyCategory("DINING"), emptyCategory("DRINKS")]);
      setTermsAccepted(false);
      setSupplyAuthorityAttested(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: applicationKey(providerEntityId) }),
        queryClient.invalidateQueries({ queryKey: ["my-provider-entities"] }),
      ]);
    },
    onError: (error) => setFormError(messageFor(error)),
  });

  const respondMutation = useMutation({
    mutationFn: ({ applicationId, message }: { applicationId: string; message: string }) =>
      respondToProviderEntityApplication(accessToken!, applicationId, message),
    onSuccess: async () => {
      setFormError("");
      setFormNotice("Your response was sent. The application has returned to the submitted queue.");
      await queryClient.invalidateQueries({ queryKey: applicationKey(providerEntityId) });
    },
    onError: (error) => setFormError(messageFor(error)),
  });

  function updateDraft(index: number, patch: Partial<CategoryDraft>) {
    setDrafts((current) => current.map((draft, draftIndex) => draftIndex === index ? { ...draft, ...patch } : draft));
  }

  function addCategory(category: VybeProviderCategory) {
    if (drafts.length >= 3 || drafts.some((item) => item.category === category)) return;
    setDrafts((current) => [...current, emptyCategory(category)]);
  }

  if (authStatus !== "authenticated" || !accessToken) {
    return <section className="provider-entity-page"><h1>Sign in to manage provider applications.</h1><Link to="/login">Sign in</Link></section>;
  }

  if (entitiesQuery.isLoading) {
    return <main className="provider-entity-page"><p>Loading Provider Entity…</p></main>;
  }

  if (!entity) {
    return <main className="provider-entity-page"><h1>Provider Entity not found</h1><p className="provider-entity-muted">This entity is unavailable or you do not have access.</p><Link to="/vybe/provider">Back to provider workspace</Link></main>;
  }

  const canApply = ["DRAFT", "SUBMITTED", "ACTIVE"].includes(entity.status);
  const availableCategories = allCategories.filter((category) => !drafts.some((draft) => draft.category === category));

  return (
    <main className="provider-entity-page">
      <header className="provider-entity-hero">
        <div>
          <p className="eyebrow">VYBE · CATEGORY APPLICATIONS</p>
          <h1>Apply to offer services.</h1>
          <p>{entity.displayName} · Provider Entity status: {statusLabel(entity.status)}. Select two or three distinct categories in one submission.</p>
        </div>
        <Link className="provider-entity-back" to="/vybe/provider">Provider workspace</Link>
      </header>

      {canApply && (
        <section className="provider-entity-panel">
          <div className="provider-entity-section-heading">
            <div><p className="eyebrow">NEW APPLICATION</p><h2>Choose service categories</h2></div>
            <span>{drafts.length} of 3 selected · minimum 2</span>
          </div>
          {drafts.map((draft, index) => (
            <div className="provider-category-draft" key={draft.category}>
              <div className="provider-category-draft-heading">
                <h3>{categoryLabels[draft.category]}</h3>
                {drafts.length > 2 && <button type="button" className="button-secondary" onClick={() => setDrafts((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove category</button>}
              </div>
              <div className="provider-entity-form">
                <label className="provider-field-wide">Describe the service you will provide
                  <textarea value={draft.serviceDescription} onChange={(event) => updateDraft(index, { serviceDescription: event.target.value })} minLength={20} maxLength={1500} rows={4} required placeholder="Describe the actual services, scope and customer experience." />
                </label>
                <label className="provider-field-wide">Supply authority statement
                  <textarea value={draft.supplyAuthorityStatement} onChange={(event) => updateDraft(index, { supplyAuthorityStatement: event.target.value })} minLength={20} maxLength={2000} rows={3} required placeholder="Explain your authority to supply or arrange these services." />
                </label>
                <label>City
                  <input value={draft.city} onChange={(event) => updateDraft(index, { city: event.target.value })} minLength={2} maxLength={100} required />
                </label>
                <label>State
                  <input value={draft.state} onChange={(event) => updateDraft(index, { state: event.target.value })} minLength={2} maxLength={100} required />
                </label>
                <label>Country
                  <input value={draft.country} onChange={(event) => updateDraft(index, { country: event.target.value })} minLength={2} maxLength={100} required />
                </label>
                <div className="provider-category-evidence">
                  <div><strong>Verification Materials</strong><p className="provider-entity-muted">Optional unless the review team requires category-specific material. PDF, JPG or PNG; maximum 10 MiB.</p></div>
                  <label>Material type
                    <input value={draft.evidenceType} onChange={(event) => updateDraft(index, { evidenceType: event.target.value })} maxLength={100} placeholder="e.g. Operating permit" />
                  </label>
                  <label>Why this material is relevant
                    <textarea value={draft.requirementReason} onChange={(event) => updateDraft(index, { requirementReason: event.target.value })} minLength={10} maxLength={1000} rows={2} placeholder="Explain what this document demonstrates." />
                  </label>
                  <label>Choose file
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      if (file && file.size > 10 * 1024 * 1024) {
                        setFormError("Verification Materials files must not exceed 10 MiB.");
                        event.target.value = "";
                        return;
                      }
                      setFormError("");
                      updateDraft(index, { evidenceFile: file, evidenceAssetId: null });
                    }} />
                  </label>
                  {draft.evidenceAssetId && <p className="provider-entity-notice">File uploaded and ready to attach. It will be reused if submission needs a retry.</p>}
                  {draft.evidenceFile && <p className="provider-entity-muted">Selected: {draft.evidenceFile.name}</p>}
                </div>
              </div>
            </div>
          ))}
          {drafts.length < 3 && availableCategories.length > 0 && (
            <div className="provider-add-category">
              <label>Add another category
                <select value="" onChange={(event) => {
                  if (event.target.value) addCategory(event.target.value as VybeProviderCategory);
                }}>
                  <option value="">Select a category</option>
                  {availableCategories.map((category) => <option key={category} value={category}>{categoryLabels[category]}</option>)}
                </select>
              </label>
            </div>
          )}
          <label className="provider-consent-row">
            <input type="checkbox" checked={supplyAuthorityAttested} onChange={(event) => setSupplyAuthorityAttested(event.target.checked)} required />
            I confirm that I have the authority to provide or arrange the services described above.
          </label>
          <section className="provider-application-terms" aria-labelledby="provider-application-terms-heading">
            <h3 id="provider-application-terms-heading">Vybe provider application terms</h3>
            <p className="provider-entity-muted">Version {PROVIDER_APPLICATION_TERMS_VERSION}</p>
            <ul>
              <li>You must provide accurate, complete and current information about your business, services and operating locations.</li>
              <li>You confirm that you have the authority to provide or arrange the services in each category you select.</li>
              <li>Vybe may review each category separately and may request proportionate, category- or jurisdiction-specific Verification Materials where reasonably relevant.</li>
              <li>Submitting an application does not guarantee approval. A category may be approved, declined or returned for more information based on its review.</li>
              <li>You must keep your application information current and tell Vybe about material changes that affect your ability to provide the listed services.</li>
              <li>Verification Materials are used for application review and are not public showcase content. Provider Showcase content is handled separately and does not replace required verification.</li>
              <li>You must comply with applicable laws, permits and platform rules when offering and delivering services.</li>
              <li>Approval or subscription does not guarantee bookings, revenue, customer demand or any particular business outcome.</li>
            </ul>
          </section>
          <label className="provider-consent-row">
            <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} required />
            I have read and accept the Vybe provider application terms, version {PROVIDER_APPLICATION_TERMS_VERSION}.
          </label>
          {formError && <p className="auth-error" role="alert">{formError}</p>}
          {formNotice && <p className="provider-entity-notice" role="status">{formNotice}</p>}
          <button type="button" disabled={!termsAccepted || !supplyAuthorityAttested || submitMutation.isPending} onClick={() => {
            setFormError("");
            setFormNotice("");
            if (drafts.length < 2) {
              setFormError("Select at least two service categories for this application.");
              return;
            }
            if (drafts.some((draft) => Boolean(draft.evidenceFile || draft.evidenceAssetId) && (!draft.evidenceType.trim() || draft.requirementReason.trim().length < 10))) {
              setFormError("For each attached file, provide a material type and a relevance explanation of at least 10 characters.");
              return;
            }
            if (drafts.some((draft) => draft.serviceDescription.trim().length < 20 || draft.supplyAuthorityStatement.trim().length < 20 || !draft.city.trim() || !draft.state.trim() || !draft.country.trim())) {
              setFormError("Complete the service description, authority statement and service location for every selected category.");
              return;
            }
            submitMutation.mutate();
          }}>{submitMutation.isPending ? "Uploading and submitting…" : "Submit category application(s)"}</button>
        </section>
      )}

      <section className="provider-entity-panel">
        <div className="provider-entity-section-heading">
          <div><p className="eyebrow">APPLICATION HISTORY</p><h2>Review status</h2></div>
          <button type="button" className="button-secondary" onClick={() => void applicationsQuery.refetch()}>Refresh</button>
        </div>
        {applicationsQuery.isLoading && <p className="provider-entity-muted">Loading applications…</p>}
        {applicationsQuery.isError && <div className="provider-entity-error"><p>{messageFor(applicationsQuery.error)}</p><button type="button" onClick={() => void applicationsQuery.refetch()}>Retry</button></div>}
        {applicationsQuery.data?.length === 0 && <p className="provider-entity-muted">No category applications have been submitted for this Provider Entity.</p>}
        <div className="provider-application-list">
          {applicationsQuery.data?.map((application) => (
            <ApplicationCard
              key={application.id}
              application={application}
              onRespond={(applicationId, message) => respondMutation.mutate({ applicationId, message })}
              isResponding={respondMutation.isPending}
            />
          ))}
        </div>
        {formError && applicationsQuery.data?.length ? <p className="auth-error" role="alert">{formError}</p> : null}
        {formNotice && applicationsQuery.data?.length ? <p className="provider-entity-notice" role="status">{formNotice}</p> : null}
      </section>
    </main>
  );
}
