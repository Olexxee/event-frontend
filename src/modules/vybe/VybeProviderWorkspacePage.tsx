import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { CollectionToolbar } from "../../shared/collections/CollectionToolbar";
import { useCollectionViewPreference } from "../../shared/collections/useCollectionViewPreference";
import type { Organization } from "../organizer/organizer.api";
import type { VybeCategory } from "./vybe.api";
import {
  getOrganizationManagedVybeOfferings,
  getVybeCategoryActivations,
  createVybeOfferingDraft,
  updateVybeOfferingDraft,
  publishVybeOffering,
  getManagedVybeOfferingReadiness,
  type VybeOfferingDraftContent,
  type VybeManagedOffering,
  getOrganizationVybeProviderApplications,
  getOrganizationVybeProviderApprovals,
  submitVybeProviderApplications,
  type VybeProviderApplicationsInput,
} from "./vybe-provider.api";
import {
  getVybeCategoryWorkspaceState,
  getVybeReadinessBlockerLabel,
} from "./vybe-provider.utils.mjs";
import { filterVybeOfferings, type VybeOfferingFilterCategory, type VybeOfferingFilterStatus } from "./vybe-offering-filters.mjs";
import { VybeProviderEvidenceUpload, type UploadedProviderEvidence } from "./VybeProviderEvidenceUpload";
import { VybeAdditionalEvidencePanel } from "./VybeAdditionalEvidencePanel";
import { VybeOfferingEditor } from "./VybeOfferingEditor";
import "./vybe-provider.css";

const categories: Array<{ id: VybeCategory; label: string; description: string }> = [
  { id: "ACCOMMODATION", label: "Accommodation", description: "Hotels, apartments and places to stay." },
  { id: "DINING", label: "Dining", description: "Restaurants, private dining and food experiences." },
  { id: "DRINKS", label: "Drinks", description: "Drink packages, bars and beverage service." },
  { id: "TABLES_LOUNGES", label: "Tables & lounges", description: "Reserved tables, lounges and seating areas." },
  { id: "VIP_EXPERIENCES", label: "VIP experiences", description: "Premium access and hosted experiences." },
  { id: "OTHER_SERVICES", label: "Other services", description: "Other event-related services and resources." },
];

const categoryLabels = Object.fromEntries(categories.map((item) => [item.id, item.label])) as Record<VybeCategory, string>;

const statusLabels: Record<string, string> = {
  NOT_APPLIED: "Not applied",
  IN_REVIEW: "In review",
  NEEDS_INFORMATION: "More information needed",
  APPROVED: "Approved",
  EXPIRED: "Approval expired",
  SUSPENDED: "Suspended",
  REVOKED: "Revoked",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  APPROVAL_MISSING: "Approval record unavailable",
};

const applicationsKey = (organizationId: string) => ["vybe-provider-applications", organizationId] as const;
const approvalsKey = (organizationId: string) => ["vybe-provider-approvals", organizationId] as const;
const offeringsKey = (organizationId: string) => ["managed-vybe-offerings", organizationId] as const;

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "The request could not be completed. Try again.";
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(date);
}

function approvalLocations(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is { city: string; state: string; country: string } => {
    return typeof item === "object" && item !== null &&
      "city" in item && typeof item.city === "string" &&
      "state" in item && typeof item.state === "string" &&
      "country" in item && typeof item.country === "string";
  });
}

function conditionsList(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
}

function VybeApplicationForm({
  initialCategories,
  eligibleCategories,
  accessToken,
  organizationId,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  initialCategories: VybeCategory[];
  eligibleCategories: VybeCategory[];
  accessToken: string;
  organizationId: string;
  pending: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: (input: Omit<VybeProviderApplicationsInput, "organizationId">) => void;
}) {
  const [selectedCategories, setSelectedCategories] = useState<VybeCategory[]>(initialCategories);
  const [serviceDetails, setServiceDetails] = useState<Record<string, {
    serviceDescription: string;
    supplyAuthorityStatement: string;
  }>>({});
  const [evidenceByCategory, setEvidenceByCategory] = useState<Record<string, UploadedProviderEvidence[]>>({});
  const [supplyAuthorityAttested, setSupplyAuthorityAttested] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [locationsByCategory, setLocationsByCategory] = useState<
    Record<string, Array<{ city: string; state: string; country: string }>>
  >({});
  const [formError, setFormError] = useState("");

  function toggleCategory(category: VybeCategory, checked: boolean) {
    setSelectedCategories((current) => {
      if (checked) {
        if (current.includes(category) || current.length >= 3 || !eligibleCategories.includes(category)) return current;
        return [...current, category];
      }
      if (current.length <= 1) return current;
      return current.filter((item) => item !== category);
    });
    if (!checked) {
      setEvidenceByCategory((current) => {
        const next = { ...current };
        delete next[category];
        return next;
      });
    }
  }

  function updateService(category: VybeCategory, field: "serviceDescription" | "supplyAuthorityStatement", value: string) {
    setServiceDetails((current) => ({
      ...current,
      [category]: {
        serviceDescription: current[category]?.serviceDescription ?? "",
        supplyAuthorityStatement: current[category]?.supplyAuthorityStatement ?? "",
        [field]: value,
      },
    }));
  }

  function categoryLocations(category: VybeCategory) {
    return locationsByCategory[category] ?? [{ city: "", state: "", country: "" }];
  }

  function updateLocation(
    category: VybeCategory,
    index: number,
    field: "city" | "state" | "country",
    value: string
  ) {
    setLocationsByCategory((current) => {
      const existing = current[category] ?? [
        { city: "", state: "", country: "" }
      ];
      return {
        ...current,
        [category]: existing.map((location, locationIndex) =>
          locationIndex === index ? { ...location, [field]: value } : location
        )
      };
    });
  }

  function addLocation(category: VybeCategory) {
    setLocationsByCategory((current) => ({
      ...current,
      [category]: [
        ...(current[category] ?? [{ city: "", state: "", country: "" }]),
        { city: "", state: "", country: "" }
      ]
    }));
  }

  function removeLocation(category: VybeCategory, index: number) {
    setLocationsByCategory((current) => {
      const existing = current[category] ?? [{ city: "", state: "", country: "" }];
      if (existing.length <= 1) return current;
      return {
        ...current,
        [category]: existing.filter((_, locationIndex) => locationIndex !== index)
      };
    });
  }

  function copyFirstServiceLocations() {
    const source = categoryLocations(selectedCategories[0]!);
    setLocationsByCategory((current) => ({
      ...current,
      ...Object.fromEntries(
        selectedCategories.slice(1).map((category) => [
          category,
          source.map((location) => ({ ...location }))
        ])
      )
    }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedCategories.length < 1 || selectedCategories.length > 3) {
      setFormError("Select between one and three provider services.");
      return;
    }
    const normalizedLocationsByCategory: Record<
      string,
      Array<{ city: string; state: string; country: string }>
    > = {};
    for (const category of selectedCategories) {
      const details = serviceDetails[category];
      if ((details?.serviceDescription.trim().length ?? 0) < 20) {
        setFormError(`Describe your ${categoryLabels[category].toLowerCase()} service in at least 20 characters.`);
        return;
      }
      if ((details?.supplyAuthorityStatement.trim().length ?? 0) < 20) {
        setFormError(`Explain your authority to supply ${categoryLabels[category].toLowerCase()} in at least 20 characters.`);
        return;
      }
      const locations = categoryLocations(category).map((location) => ({
        city: location.city.trim(),
        state: location.state.trim(),
        country: location.country.trim(),
      }));
      if (locations.some((location) =>
        location.city.length < 2 || location.state.length < 2 || location.country.length < 2
      )) {
        setFormError(`Complete the city, state and country for every ${categoryLabels[category].toLowerCase()} location.`);
        return;
      }
      normalizedLocationsByCategory[category] = locations;
    }
    if (!supplyAuthorityAttested || !termsAccepted) {
      setFormError("Confirm supply authority and accept the provider terms before submitting.");
      return;
    }
    setFormError("");
    onSubmit({
      categories: selectedCategories.map((category) => ({
        category,
        serviceDescription: serviceDetails[category].serviceDescription.trim(),
        supplyAuthorityStatement: serviceDetails[category].supplyAuthorityStatement.trim(),
        locations: normalizedLocationsByCategory[category] ?? [],
        evidence: (evidenceByCategory[category] ?? []).map(({ fileName: _fileName, ...item }) => item),
      })),
      supplyAuthorityAttested: true,
      termsAccepted: true,
    });
  }

  return (
    <form className="vybe-provider-application-form" onSubmit={submit}>
      <div className="vybe-provider-form-heading">
        <div>
          <p className="eyebrow">NEW PROVIDER APPLICATION</p>
          <h3>Apply for Vybe services</h3>
          <p>Submit one application for up to three services under this organization. Each service is reviewed and approved independently.</p>
        </div>
      </div>

      <fieldset className="vybe-provider-category-picker">
        <legend>Select your services ({selectedCategories.length} of 3)</legend>
        <div className="vybe-provider-category-picker-grid">
          {categories.map((item) => {
            const selected = selectedCategories.includes(item.id);
            const eligible = eligibleCategories.includes(item.id);
            return (
              <label className={`vybe-provider-category-choice ${selected ? "is-selected" : ""}`} key={item.id}>
                <input
                  type="checkbox"
                  checked={selected}
                  disabled={!selected && (!eligible || selectedCategories.length >= 3)}
                  onChange={(event) => toggleCategory(item.id, event.target.checked)}
                />
                <span><strong>{item.label}</strong><small>{eligible ? item.description : "An application or approval already exists for this category."}</small></span>
              </label>
            );
          })}
        </div>
        <small>You can select one, two or three eligible services. A category already under review or approved cannot be added.</small>
      </fieldset>

      {selectedCategories.map((category) => {
        const details = serviceDetails[category] ?? { serviceDescription: "", supplyAuthorityStatement: "" };
        return (
          <section className="vybe-provider-service-details" key={category} aria-labelledby={`vybe-service-${category}`}>
            <div className="vybe-provider-section-heading">
              <div><p className="eyebrow">SERVICE DETAILS</p><h4 id={`vybe-service-${category}`}>{categoryLabels[category]}</h4></div>
              <span>Independent review</span>
            </div>
            <div className="vybe-provider-form-fields">
              <label className="vybe-provider-field vybe-provider-field-wide">
                What {categoryLabels[category].toLowerCase()} service will you provide?
                <textarea
                  value={details.serviceDescription}
                  onChange={(event) => updateService(category, "serviceDescription", event.target.value)}
                  minLength={20}
                  maxLength={1500}
                  rows={3}
                  required
                  placeholder="Describe the service, the experience you provide and how it will serve event customers."
                />
              </label>
              <label className="vybe-provider-field vybe-provider-field-wide">
                Why is your organization authorized to supply this service?
                <textarea
                  value={details.supplyAuthorityStatement}
                  onChange={(event) => updateService(category, "supplyAuthorityStatement", event.target.value)}
                  minLength={20}
                  maxLength={2000}
                  rows={3}
                  required
                  placeholder="Explain your ownership, operating authority, partnership or other right to provide this service."
                />
              </label>
            </div>
            <VybeProviderEvidenceUpload
              key={category}
              accessToken={accessToken}
              organizationId={organizationId}
              onChange={(items) => setEvidenceByCategory((current) => ({ ...current, [category]: items }))}
            />
            <div className="vybe-provider-location-editor" aria-labelledby={`vybe-location-${category}`}>
              <div className="vybe-provider-section-heading">
                <div>
                  <p className="eyebrow">SERVICE AREA</p>
                  <h5 id={`vybe-location-${category}`}>{categoryLabels[category]} locations</h5>
                </div>
                <span>{categoryLocations(category).length} of 10</span>
              </div>
              <div className="vybe-provider-location-list">
                {categoryLocations(category).map((location, index) => (
                  <div className="vybe-provider-location-row" key={index}>
                    <label className="vybe-provider-field">
                      City
                      <input
                        value={location.city}
                        onChange={(event) => updateLocation(category, index, "city", event.target.value)}
                        minLength={2}
                        maxLength={100}
                        required
                        placeholder="Ibadan"
                      />
                    </label>
                    <label className="vybe-provider-field">
                      State
                      <input
                        value={location.state}
                        onChange={(event) => updateLocation(category, index, "state", event.target.value)}
                        minLength={2}
                        maxLength={100}
                        required
                        placeholder="Oyo"
                      />
                    </label>
                    <label className="vybe-provider-field">
                      Country
                      <input
                        value={location.country}
                        onChange={(event) => updateLocation(category, index, "country", event.target.value)}
                        minLength={2}
                        maxLength={100}
                        required
                        placeholder="Nigeria"
                      />
                    </label>
                    <button
                      className="vybe-provider-remove-location"
                      type="button"
                      disabled={categoryLocations(category).length === 1}
                      onClick={() => removeLocation(category, index)}
                      aria-label={`Remove ${categoryLabels[category]} location ${index + 1}`}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <button
                className="button-secondary vybe-provider-add-location"
                type="button"
                disabled={categoryLocations(category).length >= 10}
                onClick={() => addLocation(category)}
              >
                + Add another location
              </button>
            </div>
          </section>
        );
      })}

      {selectedCategories.length > 1 && (
        <button
          className="button-secondary"
          type="button"
          onClick={copyFirstServiceLocations}
        >
          Replace other service locations with the first service's locations
        </button>
      )}

      <div className="vybe-provider-attestations">
        <label className="vybe-provider-checkbox">
          <input type="checkbox" checked={supplyAuthorityAttested} onChange={(event) => setSupplyAuthorityAttested(event.target.checked)} required />
          <span>I confirm that this organization has the authority to supply every selected service.</span>
        </label>
        <label className="vybe-provider-checkbox">
          <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} required />
          <span>I accept the Vybe provider terms (version vybe-provider-v1).</span>
        </label>
      </div>
      {(formError || error) && <p className="auth-error" role="alert">{formError || error}</p>}
      <div className="vybe-provider-form-actions">
        <button type="submit" disabled={pending}>{pending ? "Submitting applications…" : `Submit ${selectedCategories.length} service application${selectedCategories.length === 1 ? "" : "s"}`}</button>
        <button className="button-secondary" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function VybeOfferingReadinessControls({
  accessToken,
  organizationId,
  offeringId,
  categoryActive,
  publishing,
  publishError,
  onPublish,
}: {
  accessToken: string;
  organizationId: string;
  offeringId: string;
  categoryActive: boolean;
  publishing: boolean;
  publishError: string;
  onPublish: (offeringId: string) => void;
}) {
  const readiness = useQuery({
    queryKey: ["vybe-offering-readiness", organizationId, offeringId],
    queryFn: () => getManagedVybeOfferingReadiness(accessToken, organizationId, offeringId),
    enabled: false,
    staleTime: 15_000,
  });

  return (
    <div className="vybe-provider-readiness">
      <div className="vybe-provider-readiness-heading">
        <strong>Supply readiness</strong>
        <button
          className="button-secondary"
          type="button"
          onClick={() => void readiness.refetch()}
          disabled={readiness.isFetching}
        >
          {readiness.isFetching
            ? "Checking…"
            : readiness.data
              ? "Refresh check"
              : "Check readiness"}
        </button>
      </div>
      {!readiness.data && !readiness.isError && (
        <p className="vybe-provider-inline-note">
          Check current inventory and service capacity before publishing.
        </p>
      )}
      {readiness.isError && (
        <p className="auth-error" role="alert">
          {errorMessage(readiness.error)}
        </p>
      )}
      {readiness.data && (
        <div
          className={`vybe-provider-readiness-result ${readiness.data.ready ? "is-ready" : "is-blocked"}`}
          role="status"
          aria-live="polite"
        >
          <strong>{readiness.data.ready ? "Supply requirements met" : "Not ready to publish"}</strong>
          {readiness.data.blockers.length > 0 && (
            <ul>
              {readiness.data.blockers.map((blocker) => (
                <li key={blocker}>{getVybeReadinessBlockerLabel(blocker)}</li>
              ))}
            </ul>
          )}
          <small>Last checked {formatDate(readiness.data.checkedAt)}</small>
        </div>
      )}
      {!categoryActive && (
        <p className="vybe-provider-inline-note">
          Publishing is also locked until the platform activates this category.
        </p>
      )}
      <button
        type="button"
        disabled={!categoryActive || !readiness.data?.ready || readiness.isError || readiness.isFetching || publishing}
        title={
          !categoryActive
            ? "This category has not passed platform launch gates."
            : !readiness.data?.ready
              ? "Check readiness and resolve all supply blockers before publishing."
              : "Publish after a fresh backend readiness check."
        }
        onClick={() => {
          if (window.confirm("Publish this offering version? The backend will recheck supply before publishing."))
            onPublish(offeringId);
        }}
      >
        {publishing ? "Publishing…" : "Publish"}
      </button>
      {publishError && <p className="auth-error" role="alert">{publishError}</p>}
      <p className="vybe-provider-inline-note">
        A successful publish does not confirm a customer booking or payment. The backend rechecks supply during publication.
      </p>
    </div>
  );
}

export function VybeProviderWorkspacePage() {
  const { organization } = useOutletContext<{ organization: Organization }>();
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const organizationId = organization.id;
  const queryClient = useQueryClient();
  const [formCategories, setFormCategories] = useState<VybeCategory[] | null>(null);
  const [offeringEditor, setOfferingEditor] = useState<{ category: VybeCategory; offeringId?: string; content?: VybeOfferingDraftContent } | null>(null);
  const [notice, setNotice] = useState("");
  const [offeringSearch, setOfferingSearch] = useState("");
  const [offeringCategoryFilter, setOfferingCategoryFilter] = useState<VybeOfferingFilterCategory>("ALL");
  const [offeringStatusFilter, setOfferingStatusFilter] = useState<VybeOfferingFilterStatus>("ALL");
  const { view: offeringView, setView: setOfferingView } = useCollectionViewPreference({
    scope: `organizer:${organizationId}:vybe-offerings`,
    defaultView: "grid",
  });

  const applications = useQuery({
    queryKey: applicationsKey(organizationId),
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view provider applications.");
      return getOrganizationVybeProviderApplications(accessToken, organizationId);
    },
    enabled: Boolean(accessToken),
    staleTime: 30_000,
  });

  const approvals = useQuery({
    queryKey: approvalsKey(organizationId),
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view provider approvals.");
      return getOrganizationVybeProviderApprovals(accessToken, organizationId);
    },
    enabled: Boolean(accessToken),
    staleTime: 30_000,
  });

  const categoryActivations = useQuery({
    queryKey: ["vybe-category-activations"],
    queryFn: getVybeCategoryActivations,
    staleTime: 60_000,
  });

  const offerings = useInfiniteQuery({
    queryKey: offeringsKey(organizationId),
    queryFn: ({ pageParam }) => {
      if (!accessToken) throw new Error("Sign in to view managed Vybe offerings.");
      return getOrganizationManagedVybeOfferings(accessToken, organizationId, {
        limit: 20,
        ...(pageParam ? { cursor: pageParam } : {}),
      });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(accessToken),
    staleTime: 30_000,
  });

  const submitMutation = useMutation({
    mutationFn: (input: VybeProviderApplicationsInput) => {
      if (!accessToken) throw new Error("Sign in to submit a provider application.");
      return submitVybeProviderApplications(accessToken, input);
    },
    onSuccess: async () => {
      setFormCategories(null);
      setNotice("Your provider application has been submitted.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: applicationsKey(organizationId) }),
        queryClient.invalidateQueries({ queryKey: approvalsKey(organizationId) }),
      ]);
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: applicationsKey(organizationId) }),
          queryClient.invalidateQueries({ queryKey: approvalsKey(organizationId) }),
        ]);
        setNotice("The category status has changed. The latest application and approval records have been refreshed.");
      }
    },
  });

  const createOfferingMutation = useMutation({
    mutationFn: (input: { category: VybeCategory; content: VybeOfferingDraftContent }) => {
      if (!accessToken) throw new Error("Sign in to create an offering.");
      return createVybeOfferingDraft(accessToken, { organizationId, ...input });
    },
    onSuccess: async () => {
      setOfferingEditor(null);
      setNotice("Offering draft saved. It is not published or bookable.");
      await queryClient.invalidateQueries({ queryKey: offeringsKey(organizationId) });
    },
  });

  const updateOfferingMutation = useMutation({
    mutationFn: (input: { offeringId: string; content: VybeOfferingDraftContent }) => {
      if (!accessToken) throw new Error("Sign in to update an offering.");
      return updateVybeOfferingDraft(accessToken, input.offeringId, input.content);
    },
    onSuccess: async () => {
      setOfferingEditor(null);
      setNotice("Offering draft updated. The published version remains unchanged.");
      await queryClient.invalidateQueries({ queryKey: offeringsKey(organizationId) });
    },
  });

  const publishOfferingMutation = useMutation({
    mutationFn: (offeringId: string) => {
      if (!accessToken) throw new Error("Sign in to publish an offering.");
      return publishVybeOffering(accessToken, offeringId);
    },
    onSuccess: async (_result, offeringId) => {
      setNotice("Offering published. Publishing does not confirm a customer booking or payment.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: offeringsKey(organizationId) }),
        queryClient.invalidateQueries({ queryKey: ["vybe-offering-readiness", organizationId, offeringId] }),
      ]);
    },
    onError: (_error, offeringId) => {
      queryClient.removeQueries({
        queryKey: ["vybe-offering-readiness", organizationId, offeringId],
        exact: true,
      });
    },
  });

  const offeringMutationError = [createOfferingMutation, updateOfferingMutation, publishOfferingMutation].find((mutation) => mutation.isError);
  const offeringError = offeringMutationError?.error ? errorMessage(offeringMutationError.error) : "";
  const applicationError = submitMutation.isError ? errorMessage(submitMutation.error) : "";

  const managedOfferings = offerings.data?.pages.flatMap((page) => page.offerings) ?? [];
  const visibleOfferings = useMemo(
    () => filterVybeOfferings(managedOfferings, offeringSearch, offeringCategoryFilter, offeringStatusFilter),
    [managedOfferings, offeringSearch, offeringCategoryFilter, offeringStatusFilter],
  );

  function editOfferingDraft(offering: VybeManagedOffering) {
    if (!offering.draftVersion) return;
    setNotice("");
    setOfferingEditor({
      category: offering.category,
      offeringId: offering.id,
      content: offering.draftVersion.content as unknown as VybeOfferingDraftContent,
    });
  }

  function offeringTitle(offering: VybeManagedOffering) {
    const version = offering.draftVersion ?? offering.publishedVersion;
    return typeof version?.content.title === "string" ? version.content.title : categoryLabels[offering.category];
  }

  function offeringLocation(offering: VybeManagedOffering) {
    const location = (offering.draftVersion ?? offering.publishedVersion)?.content.location;
    if (typeof location !== "object" || location === null) return "Location not set";
    const record = location as Record<string, unknown>;
    return [record.city, record.state, record.country]
      .filter((item): item is string => typeof item === "string" && item.length > 0)
      .join(", ") || "Location not set";
  }

  function offeringStatus(offering: VybeManagedOffering) {
    if (offering.draftVersion) return "Draft changes";
    return offering.status.replaceAll("_", " ").toLowerCase();
  }

  return (
    <section className="vybe-provider-page">
      <header className="vybe-provider-hero">
        <div>
          <p className="eyebrow">VYBE PROVIDER WORKSPACE</p>
          <h2>Offer experiences through {organization.name}.</h2>
          <p>Apply for provider categories, track approval conditions and review the offerings managed by this organization.</p>
        </div>
        <div className="vybe-provider-hero-note">
          <strong>Approval is not publication.</strong>
          <span>Provider approval, category activation and offering publication are separate controls.</span>
        </div>
      </header>

      {notice && <p className="vybe-provider-notice" role="status">{notice}</p>}

      <section className="vybe-provider-section" aria-labelledby="provider-categories-title">
        <div className="vybe-provider-section-heading">
          <div><p className="eyebrow">ELIGIBILITY & APPLICATIONS</p><h3 id="provider-categories-title">Provider categories</h3></div>
          <span>6 categories</span>
        </div>

        {(applications.isPending || approvals.isPending) && (
          <p className="state-message">Loading provider applications and approvals…</p>
        )}
        {applications.isError && (
          <div className="state-panel">
            <h4>Provider applications could not be loaded</h4>
            <p>{errorMessage(applications.error)}</p>
            <button type="button" onClick={() => void applications.refetch()}>Retry applications</button>
          </div>
        )}
        {approvals.isError && (
          <div className="state-panel">
            <h4>Provider approvals could not be loaded</h4>
            <p>{errorMessage(approvals.error)}</p>
            <button type="button" onClick={() => void approvals.refetch()}>Retry approvals</button>
          </div>
        )}

        {applications.isSuccess && approvals.isSuccess && (
          <div className="vybe-provider-category-grid">
            {categories.map((category) => {
              const categoryState = getVybeCategoryWorkspaceState(
                category.id,
                applications.data,
                approvals.data,
              );
              const application = categoryState.application;
              const approval = categoryState.approval;
              const locations = approvalLocations(approval?.locations);
              const conditions = conditionsList(approval?.conditions);
              return (
                <article className="vybe-provider-category-card" key={category.id}>
                  <div className="vybe-provider-category-heading">
                    <div><h4>{category.label}</h4><p>{category.description}</p></div>
                    <span className={`vybe-provider-status status-${categoryState.state.toLowerCase().replaceAll("_", "-")}`}>
                      {statusLabels[categoryState.state]}
                    </span>
                  </div>

                  {application && (
                    <div className="vybe-provider-record">
                      <p>Application submitted {formatDate(application.submittedAt)}</p>
                      {application.reviewedAt && <p>Reviewed {formatDate(application.reviewedAt)}</p>}
                      {application.locations.length > 0 && (
                        <div className="vybe-provider-requested-locations">
                          <strong>Requested locations</strong>
                          <div className="vybe-provider-location-chips">
                            {application.locations.map((location) => (
                              <span key={location.id}>{location.city}, {location.state}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {application.decisionReason && <p className="vybe-provider-reason">{application.decisionReason}</p>}
                      {application.reviews.length > 0 && (
                        <ol className="vybe-provider-review-history">
                          {application.reviews.map((review, index) => (
                            <li key={`${review.createdAt}-${index}`}>
                              <span>{review.action.replaceAll("_", " ").toLowerCase()} · {formatDate(review.createdAt)}</span>
                              <p>{review.reason}</p>
                            </li>
                          ))}
                        </ol>
                      )}
                      {application.evidence.length > 0 && (
                        <ul className="vybe-provider-evidence-list">
                          {application.evidence.map((item) => (
                            <li key={item.id}>
                              <strong>{item.evidenceType}</strong>
                              <span>{item.status.replaceAll("_", " ").toLowerCase()}</span>
                              <small>{item.requirementReason}</small>
                              {item.reviewReason && <small>{item.reviewReason}</small>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {approval && (
                    <div className="vybe-provider-record">
                      <p>Approved {formatDate(approval.approvedAt)}</p>
                      {approval.expiresAt && <p>Expires {formatDate(approval.expiresAt)}</p>}
                      {locations.length > 0 && (
                        <div className="vybe-provider-location-chips" aria-label="Approved service locations">
                          {locations.map((location, index) => (
                            <span key={`${location.city}-${location.state}-${index}`}>{location.city}, {location.state}</span>
                          ))}
                        </div>
                      )}
                      {conditions.length > 0 && (
                        <div className="vybe-provider-conditions">
                          <strong>Approval conditions</strong>
                          <ul>{conditions.map((condition, index) => <li key={index}>{condition}</li>)}</ul>
                        </div>
                      )}
                      {approval.suspensionReason && <p className="vybe-provider-reason">{approval.suspensionReason}</p>}
                      {approval.revocationReason && <p className="vybe-provider-reason">{approval.revocationReason}</p>}
                    </div>
                  )}

                  {categoryState.state === "NEEDS_INFORMATION" && application && accessToken && auth.status === "authenticated" && application.applicantUserId === auth.user.id && (
                    <VybeAdditionalEvidencePanel
                      accessToken={accessToken}
                      organizationId={organizationId}
                      applicationId={application.id}
                    />
                  )}
                  {categoryState.state === "APPROVAL_MISSING" && (
                    <p className="vybe-provider-inline-note">The application is marked approved, but no current approval record was returned. Contact platform support before proceeding.</p>
                  )}

                  {categoryState.canApply && (
                    <button
                      className="button-secondary vybe-provider-apply-button"
                      type="button"
                      onClick={() => { setNotice(""); setFormCategories([category.id]); }}
                    >
                      {categoryState.state === "NOT_APPLIED" ? "Apply for category" : "Apply again"}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {formCategories && applications.isSuccess && approvals.isSuccess && (
        <VybeApplicationForm
          initialCategories={formCategories}
          eligibleCategories={categories
            .filter((item) =>
              getVybeCategoryWorkspaceState(
                item.id,
                applications.data,
                approvals.data
              ).canApply
            )
            .map((item) => item.id)}
          accessToken={accessToken ?? ""}
          organizationId={organizationId}
          pending={submitMutation.isPending}
          error={applicationError}
          onCancel={() => {
            setFormCategories(null);
            submitMutation.reset();
          }}
          onSubmit={(input) => submitMutation.mutate({ ...input, organizationId })}
        />
      )}

      {offeringEditor && (
        <VybeOfferingEditor
          category={offeringEditor.category}
          locations={approvalLocations(approvals.data?.find((item) => item.category === offeringEditor.category && item.effectiveStatus === "ACTIVE")?.locations)}
          initialContent={offeringEditor.content}
          pending={createOfferingMutation.isPending || updateOfferingMutation.isPending}
          error={offeringError}
          onCancel={() => { setOfferingEditor(null); createOfferingMutation.reset(); updateOfferingMutation.reset(); }}
          onSubmit={(content) => {
            if (offeringEditor.offeringId) updateOfferingMutation.mutate({ offeringId: offeringEditor.offeringId, content });
            else createOfferingMutation.mutate({ category: offeringEditor.category, content });
          }}
        />
      )}

      <section className="vybe-provider-section" aria-labelledby="managed-offerings-title">
        <div className="vybe-provider-section-heading">
          <div>
            <p className="eyebrow">MANAGED INVENTORY</p>
            <h3 id="managed-offerings-title">Your Vybe offerings</h3>
            <p>Browse and manage provider-wide drafts and published offering versions.</p>
          </div>
          <span>{managedOfferings.length} loaded</span>
        </div>

        {offerings.isPending && <p className="state-message">Loading managed offerings…</p>}
        {offerings.isError && (
          <div className="state-panel">
            <h4>Managed offerings could not be loaded</h4>
            <p>{errorMessage(offerings.error)}</p>
            <button type="button" onClick={() => void offerings.refetch()}>Retry offerings</button>
          </div>
        )}
        {offerings.isSuccess && managedOfferings.length === 0 && (
          <div className="state-panel">
            <h4>No offerings yet</h4>
            <p>Create your first draft from an active provider category. Drafts are not visible to customers until the category launch gate is active and you publish.</p>
          </div>
        )}
        {managedOfferings.length > 0 && (
          <>
            <CollectionToolbar view={offeringView} onViewChange={setOfferingView} viewLabel="Vybe offerings display">
              <label className="vybe-provider-collection-filter">
                <span>Search loaded offerings</span>
                <input type="search" value={offeringSearch} onChange={(event) => setOfferingSearch(event.target.value)} placeholder="Search title, description or location" />
              </label>
              <label className="vybe-provider-collection-filter">
                <span>Category</span>
                <select value={offeringCategoryFilter} onChange={(event) => setOfferingCategoryFilter(event.target.value as VybeOfferingFilterCategory)}>
                  <option value="ALL">All categories</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
                </select>
              </label>
              <label className="vybe-provider-collection-filter">
                <span>Version status</span>
                <select value={offeringStatusFilter} onChange={(event) => setOfferingStatusFilter(event.target.value as VybeOfferingFilterStatus)}>
                  <option value="ALL">All statuses</option>
                  <option value="DRAFT">Has draft changes</option>
                  <option value="PUBLISHED">Published only</option>
                  <option value="OTHER">Other statuses</option>
                </select>
              </label>
            </CollectionToolbar>
            <p className="vybe-provider-filter-note">Search and filters apply to loaded offerings only. Load more to include older offerings.</p>

            {visibleOfferings.length === 0 ? (
              <div className="vybe-provider-filter-empty" role="status">
                <h4>No offerings match these filters.</h4>
                <p>Try another search or clear the category and status filters.</p>
                <button type="button" onClick={() => { setOfferingSearch(""); setOfferingCategoryFilter("ALL"); setOfferingStatusFilter("ALL"); }}>Clear filters</button>
              </div>
            ) : offeringView === "table" ? (
              <div className="vybe-provider-table-wrap" role="region" aria-label="Vybe offerings table" tabIndex={0}>
                <table className="vybe-provider-table">
                  <caption className="vybe-provider-sr-only">Loaded Vybe offerings, their current versions and management actions</caption>
                  <thead><tr><th scope="col">Offering</th><th scope="col">Status</th><th scope="col">Versions</th><th scope="col">Location</th><th scope="col">Updated</th><th scope="col">Actions</th></tr></thead>
                  <tbody>
                    {visibleOfferings.map((offering) => (
                      <tr key={offering.id}>
                        <th scope="row"><strong>{offeringTitle(offering)}</strong><small>{categoryLabels[offering.category]}</small></th>
                        <td><span className={`vybe-provider-status status-${(offering.draftVersion ? "draft" : offering.status).toLowerCase().replaceAll("_", "-")}`}>{offeringStatus(offering)}</span></td>
                        <td>{offering.publishedVersion ? `Published v${offering.publishedVersion.version}` : "Not published"}{offering.draftVersion && <small>Draft v{offering.draftVersion.version}</small>}</td>
                        <td>{offeringLocation(offering)}</td>
                        <td>{formatDate(offering.updatedAt)}</td>
                        <td>
                          <div className="vybe-provider-table-actions">
                            {offering.draftVersion && <button type="button" onClick={() => editOfferingDraft(offering)}>Edit draft</button>}
                            {offering.draftVersion && accessToken && (
                              <VybeOfferingReadinessControls
                                accessToken={accessToken}
                                organizationId={organizationId}
                                offeringId={offering.id}
                                categoryActive={Boolean(categoryActivations.data?.some((item) => item.category === offering.category && item.isActive))}
                                publishing={publishOfferingMutation.isPending}
                                publishError={publishOfferingMutation.isError ? errorMessage(publishOfferingMutation.error) : ""}
                                onPublish={(offeringId) => { publishOfferingMutation.reset(); publishOfferingMutation.mutate(offeringId); }}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={`vybe-provider-offering-grid vybe-provider-offering-grid--${offeringView}`}>
                {visibleOfferings.map((offering) => (
                  <article className={`vybe-provider-offering-card vybe-provider-offering-card--${offeringView}`} key={offering.id}>
                    <div className="vybe-provider-offering-topline">
                      <span>{categoryLabels[offering.category]}</span>
                      <span className={`vybe-provider-status status-${(offering.draftVersion ? "draft" : offering.status).toLowerCase().replaceAll("_", "-")}`}>{offeringStatus(offering)}</span>
                    </div>
                    <h4>{offeringTitle(offering)}</h4>
                    <p>{offeringLocation(offering)}</p>
                    <div className="vybe-provider-offering-meta">
                      {offering.publishedVersion && <span>Published v{offering.publishedVersion.version}</span>}
                      {offering.draftVersion && <span>Draft v{offering.draftVersion.version}</span>}
                      <span>Updated {formatDate(offering.updatedAt)}</span>
                    </div>
                    {offering.draftVersion && <div className="vybe-provider-offering-actions"><button className="button-secondary" type="button" onClick={() => editOfferingDraft(offering)}>Edit draft</button></div>}
                    {offering.draftVersion && accessToken && (
                      <VybeOfferingReadinessControls
                        accessToken={accessToken}
                        organizationId={organizationId}
                        offeringId={offering.id}
                        categoryActive={Boolean(categoryActivations.data?.some((item) => item.category === offering.category && item.isActive))}
                        publishing={publishOfferingMutation.isPending}
                        publishError={publishOfferingMutation.isError ? errorMessage(publishOfferingMutation.error) : ""}
                        onPublish={(offeringId) => { publishOfferingMutation.reset(); publishOfferingMutation.mutate(offeringId); }}
                      />
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
        {offerings.isSuccess && approvals.isSuccess && approvals.data.filter((item) => item.effectiveStatus === "ACTIVE").length > 0 && (
          <div className="vybe-provider-create-actions">
            {approvals.data.filter((item) => item.effectiveStatus === "ACTIVE").map((approval) => (
              <button className="button-secondary" type="button" key={approval.category} onClick={() => {
                setNotice("");
                createOfferingMutation.reset();
                setOfferingEditor({ category: approval.category });
              }}>Create {categoryLabels[approval.category]} draft</button>
            ))}
          </div>
        )}
        {offerings.hasNextPage && (
          <button className="button-secondary vybe-provider-load-more" type="button" onClick={() => void offerings.fetchNextPage()} disabled={offerings.isFetchingNextPage}>
            {offerings.isFetchingNextPage ? "Loading…" : "Load more offerings"}
          </button>
        )}
      </section>
    </section>
  );
}
