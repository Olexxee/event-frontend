import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import {
  createProviderEntityDraft,
  getMyProviderEntity,
  listMyProviderEntities,
  updateProviderEntityDraft,
  type ProviderEntity,
  type ProviderEntityOwnershipType,
} from "./provider-entity.api";
import "./provider-entity.css";

const entitiesKey = ["my-provider-entities"] as const;

function messageFor(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === "PROVIDER_ENTITY_VERSION_CONFLICT") {
      return "This draft changed elsewhere. Reload the latest version before editing again.";
    }
    if (error.code === "PROVIDER_INDIVIDUAL_ENTITY_ALREADY_EXISTS") {
      return "An individual Provider Entity already exists for this account. Open the existing entity below.";
    }
    return error.message;
  }
  return "The request could not be completed. Try again.";
}

function statusLabel(status: ProviderEntity["status"]) {
  return status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
}

export function ProviderEntityWorkspacePage() {
  const { status: authStatus, accessToken } = useAuth();
  const queryClient = useQueryClient();
  const [ownershipType, setOwnershipType] = useState<ProviderEntityOwnershipType>("INDIVIDUAL");
  const [displayName, setDisplayName] = useState("");
  const [businessLegalName, setBusinessLegalName] = useState("");
  const [businessJurisdiction, setBusinessJurisdiction] = useState("");
  const [businessRegistrationIdentifier, setBusinessRegistrationIdentifier] = useState("");
  const [editing, setEditing] = useState<ProviderEntity | null>(null);
  const [editName, setEditName] = useState("");
  const [editLegalName, setEditLegalName] = useState("");
  const [editJurisdiction, setEditJurisdiction] = useState("");
  const [editRegistration, setEditRegistration] = useState("");
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");

  const entities = useQuery({
    queryKey: entitiesKey,
    queryFn: () => listMyProviderEntities(accessToken!),
    enabled: authStatus === "authenticated" && Boolean(accessToken),
  });

  const createMutation = useMutation({
    mutationFn: () => createProviderEntityDraft(accessToken!, ownershipType === "INDIVIDUAL"
      ? { ownershipType, displayName: displayName.trim() }
      : {
          ownershipType,
          displayName: displayName.trim(),
          businessLegalName: businessLegalName.trim(),
          businessJurisdiction: businessJurisdiction.trim(),
          ...(businessRegistrationIdentifier.trim()
            ? { businessRegistrationIdentifier: businessRegistrationIdentifier.trim() }
            : {}),
        }),
    onSuccess: async () => {
      setDisplayName("");
      setBusinessLegalName("");
      setBusinessJurisdiction("");
      setBusinessRegistrationIdentifier("");
      setFormError("");
      setFormNotice("Provider Entity draft created.");
      await queryClient.invalidateQueries({ queryKey: entitiesKey });
    },
    onError: (error) => setFormError(messageFor(error)),
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editing) throw new Error("Select a Provider Entity draft first.");
      return updateProviderEntityDraft(accessToken!, editing.id, {
        expectedVersion: editing.version,
        displayName: editName.trim(),
        ...(editing.ownershipType === "BUSINESS"
          ? {
              businessLegalName: editLegalName.trim(),
              businessJurisdiction: editJurisdiction.trim(),
              businessRegistrationIdentifier: editRegistration.trim() || null,
            }
          : {}),
      });
    },
    onSuccess: async (updated) => {
      setEditing(updated);
      setFormError("");
      setFormNotice("Draft saved. Your latest version is now loaded.");
      await queryClient.invalidateQueries({ queryKey: entitiesKey });
    },
    onError: (error) => setFormError(messageFor(error)),
  });

  function beginEdit(entity: ProviderEntity) {
    setEditing(entity);
    setEditName(entity.displayName);
    setEditLegalName(entity.businessLegalName ?? "");
    setEditJurisdiction(entity.businessJurisdiction ?? "");
    setEditRegistration(entity.businessRegistrationIdentifier ?? "");
    setFormError("");
    setFormNotice("");
  }

  function reloadEdit() {
    if (!editing) return;
    void queryClient.fetchQuery({
      queryKey: [...entitiesKey, editing.id],
      queryFn: () => getMyProviderEntity(accessToken!, editing.id),
    }).then((latest) => {
      beginEdit(latest);
      setFormNotice("Latest draft loaded. Review the fields before saving.");
    }).catch((error: unknown) => setFormError(messageFor(error)));
  }

  function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormNotice("");
    createMutation.mutate();
  }

  function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormNotice("");
    updateMutation.mutate();
  }

  if (authStatus !== "authenticated" || !accessToken) {
    return <section className="provider-entity-page"><p className="eyebrow">VYBE PROVIDER</p><h1>Sign in to manage your provider profile.</h1><Link to="/login">Sign in</Link></section>;
  }

  return (
    <main className="provider-entity-page">
      <header className="provider-entity-hero">
        <div>
          <p className="eyebrow">VYBE PROVIDER WORKSPACE</p>
          <h1>Set up your provider identity.</h1>
          <p>Create one Provider Entity for the person or business accountable for your services. You can apply for service categories after the draft is saved.</p>
        </div>
        <Link className="provider-entity-back" to="/vybe">Explore Vybe</Link>
      </header>

      <section className="provider-entity-panel">
        <div className="provider-entity-section-heading">
          <div><p className="eyebrow">START HERE</p><h2>Create a Provider Entity</h2></div>
          <span>Draft · no application submitted</span>
        </div>
        <form className="provider-entity-form" onSubmit={submitCreate}>
          <label>Ownership type
            <select value={ownershipType} onChange={(event) => setOwnershipType(event.target.value as ProviderEntityOwnershipType)}>
              <option value="INDIVIDUAL">Individual provider</option>
              <option value="BUSINESS">Business provider</option>
            </select>
          </label>
          <label>Provider display name
            <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} minLength={2} maxLength={160} required placeholder="Name customers will recognise" />
          </label>
          {ownershipType === "BUSINESS" && <>
            <label>Business legal name
              <input value={businessLegalName} onChange={(event) => setBusinessLegalName(event.target.value)} minLength={2} maxLength={200} required />
            </label>
            <label>Business jurisdiction
              <input value={businessJurisdiction} onChange={(event) => setBusinessJurisdiction(event.target.value)} minLength={2} maxLength={100} required placeholder="Country or state of registration" />
            </label>
            <label>Registration identifier <span className="provider-entity-optional">(optional)</span>
              <input value={businessRegistrationIdentifier} onChange={(event) => setBusinessRegistrationIdentifier(event.target.value)} maxLength={120} />
            </label>
          </>}
          <p className="provider-entity-note">The account creating this draft becomes the accountable owner or business representative. Do not enter personal identity documents, home address, date of birth or financial details here.</p>
          {formError && <p className="auth-error" role="alert">{formError}</p>}
          {formNotice && <p className="provider-entity-notice" role="status">{formNotice}</p>}
          <button type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? "Creating draft…" : "Create provider draft"}</button>
        </form>
      </section>

      <section className="provider-entity-panel">
        <div className="provider-entity-section-heading"><div><p className="eyebrow">YOUR PROVIDER ENTITIES</p><h2>Provider workspace</h2></div><span>{entities.data?.length ?? 0} records</span></div>
        {entities.isLoading && <p className="provider-entity-muted">Loading your provider entities…</p>}
        {entities.isError && <div className="provider-entity-error"><p>{messageFor(entities.error)}</p><button type="button" onClick={() => void entities.refetch()}>Retry</button></div>}
        {entities.data?.length === 0 && <p className="provider-entity-muted">No Provider Entity exists yet. Create a draft above to begin.</p>}
        <div className="provider-entity-list">
          {entities.data?.map((entity) => (
            <article className="provider-entity-card" key={entity.id}>
              <div><p className="eyebrow">{entity.ownershipType === "BUSINESS" ? "BUSINESS" : "INDIVIDUAL"}</p><h3>{entity.displayName}</h3><p>{statusLabel(entity.status)} · Version {entity.version}</p></div>
              <div className="provider-entity-card-actions">
                <span className={`provider-entity-status provider-entity-status--${entity.status.toLowerCase()}`}>{statusLabel(entity.status)}</span>
                {entity.status === "DRAFT" && <button type="button" className="button-secondary" onClick={() => beginEdit(entity)}>Edit draft</button>}
                {["DRAFT", "SUBMITTED", "ACTIVE", "SUSPENDED"].includes(entity.status) && <Link className="button-secondary provider-entity-application-link" to={`/vybe/provider/${entity.id}/applications`}>Manage categories</Link>}
                {["DRAFT", "SUBMITTED", "ACTIVE", "SUSPENDED"].includes(entity.status) && <Link className="button-secondary provider-entity-application-link" to={`/vybe/provider/${entity.id}/showcase`}>Provider Showcase</Link>}
                {entity.status !== "DRAFT" && <span className="provider-entity-muted">Identity editing is closed after submission.</span>}
              </div>
            </article>
          ))}
        </div>
      </section>

      {editing && <section className="provider-entity-panel provider-entity-edit-panel">
        <div className="provider-entity-section-heading"><div><p className="eyebrow">EDIT DRAFT</p><h2>{editing.displayName}</h2></div><button type="button" className="button-secondary" onClick={() => setEditing(null)}>Close</button></div>
        <p className="provider-entity-muted">Version {editing.version}. Saving uses an optimistic version check; stale edits are rejected rather than overwriting newer data.</p>
        <form className="provider-entity-form" onSubmit={submitEdit}>
          <label>Provider display name<input value={editName} onChange={(event) => setEditName(event.target.value)} minLength={2} maxLength={160} required /></label>
          {editing.ownershipType === "BUSINESS" && <>
            <label>Business legal name<input value={editLegalName} onChange={(event) => setEditLegalName(event.target.value)} minLength={2} maxLength={200} required /></label>
            <label>Business jurisdiction<input value={editJurisdiction} onChange={(event) => setEditJurisdiction(event.target.value)} minLength={2} maxLength={100} required /></label>
            <label>Registration identifier <span className="provider-entity-optional">(optional)</span><input value={editRegistration} onChange={(event) => setEditRegistration(event.target.value)} maxLength={120} /></label>
          </>}
          {formError && <p className="auth-error" role="alert">{formError}</p>}
          {formNotice && <p className="provider-entity-notice" role="status">{formNotice}</p>}
          <div className="provider-entity-actions">
            <button type="submit" disabled={updateMutation.isPending}>{updateMutation.isPending ? "Saving…" : "Save draft"}</button>
            <button type="button" className="button-secondary" onClick={reloadEdit} disabled={updateMutation.isPending}>Reload latest version</button>
          </div>
        </form>
      </section>}
    </main>
  );
}
