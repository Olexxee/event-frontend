import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useBlocker, useNavigate, useParams, useSearchParams, useOutletContext } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import type { Organization } from "../organizer/organizer.api";
import {
  getOrganizationVybeProviderApprovals,
  type VybeProviderApproval,
} from "./vybe-provider.api";
import type { VybeCategory } from "./vybe.api";
import {
  createVybeOffering,
  getOrganizationManagedVybeOffering,
  getVybeCategoryActivations,
  updateVybeOfferingDraft,
  type VybeOfferingAttributes,
  type VybeCancellationPolicy,
  type VybeOfferingContent,
  type VybeManagedOfferingContent,
  type VybePriceUnit,
} from "./vybe-offering-editor.api";
import {
  defaultVybeAttributes,
  joinLines,
  minorUnitsToNaira,
  nairaToMinorUnits,
  splitLines,
} from "./vybe-offering-editor.utils.mjs";
import { VybeOfferingMediaManager } from "./VybeOfferingMediaManager";
import "./vybe-offering-editor.css";

type EditorMode = "create" | "edit";
type ApprovedLocation = { city: string; state: string; country: string };
type AttributeForm = Record<string, string | boolean>;
type DraftForm = {
  title: string;
  description: string;
  address: string;
  priceAmount: string;
  priceUnit: VybePriceUnit;
  inclusions: string;
  exclusions: string;
  cancellationTerms: string;
  cancellationPolicy?: VybeCancellationPolicy;
  fulfilmentTerms: string;
  city: string;
  state: string;
  country: string;
  attributes: AttributeForm;
};

const categories: Array<{ id: VybeCategory; label: string }> = [
  { id: "ACCOMMODATION", label: "Accommodation" },
  { id: "DINING", label: "Dining" },
  { id: "DRINKS", label: "Drinks" },
  { id: "TABLES_LOUNGES", label: "Tables & lounges" },
  { id: "VIP_EXPERIENCES", label: "VIP experiences" },
  { id: "OTHER_SERVICES", label: "Other services" },
];

const priceUnits: Array<{ value: VybePriceUnit; label: string }> = [
  { value: "PER_PERSON", label: "Per person" },
  { value: "PER_ITEM", label: "Per item" },
  { value: "PER_PACKAGE", label: "Per package" },
  { value: "PER_NIGHT", label: "Per night" },
  { value: "PER_SESSION", label: "Per session" },
  { value: "PER_TABLE", label: "Per table" },
];

const defaultUnits: Record<VybeCategory, VybePriceUnit> = {
  ACCOMMODATION: "PER_NIGHT",
  DINING: "PER_PERSON",
  DRINKS: "PER_PACKAGE",
  TABLES_LOUNGES: "PER_TABLE",
  VIP_EXPERIENCES: "PER_SESSION",
  OTHER_SERVICES: "PER_ITEM",
};

const categoryLabels = Object.fromEntries(categories.map((item) => [item.id, item.label])) as Record<VybeCategory, string>;
const detailKey = (organizationId: string, offeringId: string) => ["managed-vybe-offering", organizationId, offeringId] as const;
const approvalsKey = (organizationId: string) => ["vybe-provider-approvals", organizationId] as const;

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : error instanceof Error
      ? error.message
      : "The request could not be completed. Try again.";
}

function approvedLocations(value: unknown): ApprovedLocation[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is ApprovedLocation => {
    return typeof item === "object" && item !== null &&
      "city" in item && typeof item.city === "string" &&
      "state" in item && typeof item.state === "string" &&
      "country" in item && typeof item.country === "string";
  });
}

function latestActiveApproval(approvals: VybeProviderApproval[], category: VybeCategory) {
  return approvals
    .filter((item) => item.category === category && item.effectiveStatus === "ACTIVE")
    .sort((a, b) => Date.parse(b.approvedAt) - Date.parse(a.approvedAt))[0] ?? null;
}

function emptyDraft(category: VybeCategory, location?: ApprovedLocation): DraftForm {
  const attributes = defaultVybeAttributes(category);
  return {
    title: "",
    description: "",
    address: "",
    priceAmount: "0.00",
    priceUnit: defaultUnits[category],
    inclusions: "",
    exclusions: "",
    cancellationTerms: "",
    fulfilmentTerms: "",
    city: location?.city ?? "",
    state: location?.state ?? "",
    country: location?.country ?? "",
    attributes: Object.fromEntries(
      Object.entries(attributes).map(([key, value]) => [
        key,
        typeof value === "boolean" ? value : String(value),
      ]),
    ),
  };
}

function formFromContent(content: VybeManagedOfferingContent): DraftForm {
  const attributes = content.attributes as VybeOfferingAttributes;
  const attributeValues = Object.fromEntries(
    Object.entries(attributes).map(([key, value]) => [
      key,
      Array.isArray(value)
        ? joinLines(value as string[])
        : typeof value === "boolean"
          ? value
          : String(value),
    ]),
  );
  return {
    title: content.title,
    description: content.description,
    address: content.location.address ?? "",
    priceAmount: minorUnitsToNaira(content.price.amountMinor),
    priceUnit: content.price.unit,
    inclusions: joinLines(content.inclusions),
    exclusions: joinLines(content.exclusions),
    cancellationTerms: content.cancellationTerms,
    ...(content.cancellationPolicy ? { cancellationPolicy: content.cancellationPolicy } : {}),
    fulfilmentTerms: content.fulfilmentTerms,
    city: content.location.city,
    state: content.location.state,
    country: content.location.country,
    attributes: attributeValues,
  };
}

function requiredText(value: string | boolean | undefined, label: string, min: number, max: number) {
  const normalized = String(value ?? "").trim();
  if (normalized.length < min || normalized.length > max) {
    throw new Error(`${label} must contain ${min}–${max} characters.`);
  }
  return normalized;
}

function requiredInteger(value: string | boolean | undefined, label: string, min: number, max: number) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`${label} must be a whole number between ${min} and ${max}.`);
  }
  return parsed;
}

function requiredClockTime(value: string | boolean | undefined, label: string) {
  const normalized = String(value ?? "").trim();
  if (!/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(normalized)) {
    throw new Error(label + " must use 24-hour HH:mm time.");
  }
  return normalized;
}

function buildContent(draft: DraftForm, category: VybeCategory, location: ApprovedLocation): VybeOfferingContent {
  const inclusions = splitLines(draft.inclusions);
  const exclusions = splitLines(draft.exclusions);
  if (inclusions.length > 30 || inclusions.some((item) => item.length < 2 || item.length > 200)) {
    throw new Error("Inclusions must contain up to 30 lines, each 2–200 characters.");
  }
  if (exclusions.length > 30 || exclusions.some((item) => item.length < 2 || item.length > 200)) {
    throw new Error("Exclusions must contain up to 30 lines, each 2–200 characters.");
  }

  const amountMinor = nairaToMinorUnits(draft.priceAmount);
  const address = draft.address.trim();
  if (address.length > 300) throw new Error("Address must be 300 characters or fewer.");
  if (category === "ACCOMMODATION" && draft.priceUnit !== "PER_NIGHT") {
    throw new Error("Accommodation prices must use Per night.");
  }

  let attributes: VybeOfferingAttributes;
  switch (category) {
    case "ACCOMMODATION":
      attributes = {
        category,
        propertyType: requiredText(draft.attributes.propertyType, "Property type", 2, 20) as "HOTEL" | "APARTMENT" | "GUESTHOUSE" | "HOSTEL" | "VILLA",
        roomCategory: requiredText(draft.attributes.roomCategory, "Room category", 2, 100),
        maxOccupancy: requiredInteger(draft.attributes.maxOccupancy, "Maximum occupancy", 1, 30),
        checkInTime: requiredClockTime(draft.attributes.checkInTime, "Check-in time"),
        checkOutTime: requiredClockTime(draft.attributes.checkOutTime, "Check-out time"),
      };
      break;
    case "DINING": {
      const servicePeriods = splitLines(String(draft.attributes.servicePeriods ?? ""));
      if (servicePeriods.length < 1 || servicePeriods.length > 8 || servicePeriods.some((item) => item.length < 2 || item.length > 80)) {
        throw new Error("Add 1–8 service periods, each 2–80 characters.");
      }
      const minPartySize = requiredInteger(draft.attributes.minPartySize, "Minimum party size", 1, 50);
      const maxPartySize = requiredInteger(draft.attributes.maxPartySize, "Maximum party size", 1, 100);
      if (maxPartySize < minPartySize) throw new Error("Maximum party size must be at least the minimum.");
      attributes = {
        category,
        cuisine: requiredText(draft.attributes.cuisine, "Cuisine", 2, 100),
        servicePeriods,
        minPartySize,
        maxPartySize,
        reservationDurationMinutes: requiredInteger(draft.attributes.reservationDurationMinutes, "Reservation duration", 15, 600),
      };
      break;
    }
    case "DRINKS":
      attributes = {
        category,
        packageType: requiredText(draft.attributes.packageType, "Package type", 2, 100),
        quantity: requiredInteger(draft.attributes.quantity, "Package quantity", 1, 10000),
        serviceWindow: requiredText(draft.attributes.serviceWindow, "Service window", 2, 160),
        ageRestricted: Boolean(draft.attributes.ageRestricted),
      };
      break;
    case "TABLES_LOUNGES": {
      const minOccupancy = requiredInteger(draft.attributes.minOccupancy, "Minimum occupancy", 1, 100);
      const maxOccupancy = requiredInteger(draft.attributes.maxOccupancy, "Maximum occupancy", 1, 300);
      if (maxOccupancy < minOccupancy) throw new Error("Maximum occupancy must be at least the minimum.");
      attributes = {
        category,
        resourceType: requiredText(draft.attributes.resourceType, "Resource type", 2, 100),
        minOccupancy,
        maxOccupancy,
        durationMinutes: requiredInteger(draft.attributes.durationMinutes, "Duration", 15, 1440),
      };
      break;
    }
    case "VIP_EXPERIENCES":
      attributes = {
        category,
        experienceType: requiredText(draft.attributes.experienceType, "Experience type", 2, 100),
        capacity: requiredInteger(draft.attributes.capacity, "Capacity", 1, 10000),
        eligibility: requiredText(draft.attributes.eligibility, "Eligibility", 10, 1000),
      };
      break;
    case "OTHER_SERVICES":
      attributes = {
        category,
        serviceType: requiredText(draft.attributes.serviceType, "Service type", 2, 100),
        scarceResource: requiredText(draft.attributes.scarceResource, "Scarce resource description", 10, 500),
        fulfilmentEvidence: requiredText(draft.attributes.fulfilmentEvidence, "Fulfilment evidence description", 10, 500),
      };
      break;
  }

  return {
    title: requiredText(draft.title, "Title", 3, 140),
    description: requiredText(draft.description, "Description", 30, 3000),
    mediaRefs: [],
    inclusions,
    exclusions,
    location: {
      city: location.city,
      state: location.state,
      country: location.country,
      ...(address ? { address } : {}),
    },
    eventAssociation: "PROVIDER_WIDE",
    price: { amountMinor, currency: "NGN", unit: draft.priceUnit },
    cancellationTerms: requiredText(draft.cancellationTerms, "Cancellation terms", 20, 2000),
    ...(draft.cancellationPolicy ? { cancellationPolicy: draft.cancellationPolicy } : {}),
    fulfilmentTerms: requiredText(draft.fulfilmentTerms, "Fulfilment terms", 20, 2000),
    attributes,
  };
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  min,
  max,
  step,
  required = true,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "number" | "time";
  min?: number;
  max?: number;
  step?: number;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="vybe-editor-field">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        min={min}
        max={max}
        step={step}
        required={required}
        placeholder={placeholder}
      />
    </label>
  );
}

export function VybeOfferingEditorPage({ mode }: { mode: EditorMode }) {
  const { organization } = useOutletContext<{ organization: Organization }>();
  const { offeringId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const queryClient = useQueryClient();
  const initialCategoryParam = searchParams.get("category");
  const initialCategory = categories.some((item) => item.id === initialCategoryParam)
    ? initialCategoryParam as VybeCategory
    : null;

  const [category, setCategory] = useState<VybeCategory | "">(initialCategory ?? "");
  const [draft, setDraft] = useState<DraftForm>(() => emptyDraft(initialCategory ?? "DINING"));
  const [isDirty, setIsDirty] = useState(false);
  const [isMediaBusy, setIsMediaBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const hydratedKeyRef = useRef<string | null>(null);
  const blocker = useBlocker(isDirty || isMediaBusy);

  const approvals = useQuery({
    queryKey: approvalsKey(organization.id),
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to edit provider offerings.");
      return getOrganizationVybeProviderApprovals(accessToken, organization.id);
    },
    enabled: Boolean(accessToken),
    staleTime: 30_000,
  });

  const activations = useQuery({
    queryKey: ["vybe-category-activations"],
    queryFn: getVybeCategoryActivations,
    staleTime: 60_000,
  });

  const offering = useQuery({
    queryKey: detailKey(organization.id, offeringId),
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to edit this offering.");
      return getOrganizationManagedVybeOffering(accessToken, organization.id, offeringId);
    },
    enabled: mode === "edit" && Boolean(accessToken && offeringId),
    staleTime: 15_000,
  });

  const activeApprovals = approvals.data?.filter((item) => item.effectiveStatus === "ACTIVE") ?? [];
  const availableCategories = categories
    .map((item) => item.id)
    .filter((id) => activeApprovals.some((approval) => approval.category === id));
  const selectedApproval = category
    ? latestActiveApproval(activeApprovals, category)
    : null;
  const locations = approvedLocations(selectedApproval?.locations);
  const selectedLocation = locations.find((location) =>
    location.city === draft.city && location.state === draft.state && location.country === draft.country
  ) ?? null;
  const categoryActivation = activations.data?.find((item) => item.category === category) ?? null;

  useEffect(() => {
    if (mode === "create" && approvals.isSuccess && hydratedKeyRef.current !== "create") {
      const selectedCategory = initialCategory && availableCategories.includes(initialCategory)
        ? initialCategory
        : availableCategories[0] ?? "";
      setCategory(selectedCategory);
      if (selectedCategory) {
        const approval = latestActiveApproval(approvals.data, selectedCategory);
        const firstLocation = approvedLocations(approval?.locations)[0];
        setDraft(emptyDraft(selectedCategory, firstLocation));
      }
      hydratedKeyRef.current = "create";
      setIsDirty(false);
    }
  }, [mode, approvals.isSuccess, approvals.data, initialCategory, availableCategories]);

  useEffect(() => {
    if (mode !== "edit" || !offering.data || hydratedKeyRef.current === `edit:${offeringId}`) return;
    const source = offering.data.draftVersion ?? offering.data.publishedVersion;
    if (!source) return;
    setCategory(offering.data.offering.category);
    setDraft(formFromContent(source.content));
    hydratedKeyRef.current = `edit:${offeringId}`;
    setIsDirty(false);
  }, [mode, offering.data, offeringId]);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    const discard = window.confirm("You have unsaved Vybe offering changes. Leave this page and discard them?");
    if (discard) blocker.proceed();
    else blocker.reset();
  }, [blocker.state, blocker.proceed, blocker.reset]);

  useEffect(() => {
    if (!isDirty && !isMediaBusy) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [isDirty, isMediaBusy]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!accessToken) throw new Error("Sign in to save this offering.");
      if (!category) throw new Error("Choose a provider category.");
      if (!selectedApproval) throw new Error("An active provider approval is required for this category.");
      if (!selectedLocation) throw new Error("Choose a location covered by the active provider approval.");
      const content = buildContent(draft, category, selectedLocation);
      if (mode === "create") {
        const created = await createVybeOffering(accessToken, organization.id, category, content);
        return { offeringId: created.id };
      }
      const updated = await updateVybeOfferingDraft(accessToken, offeringId, content);
      return { offeringId: updated.offeringId };
    },
    onSuccess: async (saved) => {
      setFormError("");
      setIsDirty(false);
      await queryClient.invalidateQueries({ queryKey: ["managed-vybe-offerings", organization.id] });
      if (mode === "create") {
        navigate(
          `/organizer/${encodeURIComponent(organization.id)}/vybe/offerings/${encodeURIComponent(saved.offeringId)}/edit`,
          { replace: true },
        );
        return;
      }
      await queryClient.invalidateQueries({ queryKey: detailKey(organization.id, offeringId) });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  function updateDraft<K extends keyof DraftForm>(field: K, value: DraftForm[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    setIsDirty(true);
    setFormError("");
  }

  function updateAttribute(field: string, value: string | boolean) {
    setDraft((current) => ({
      ...current,
      attributes: { ...current.attributes, [field]: value },
    }));
    setIsDirty(true);
    setFormError("");
  }

  function changeCategory(value: VybeCategory) {
    const approval = latestActiveApproval(activeApprovals, value);
    const firstLocation = approvedLocations(approval?.locations)[0];
    setCategory(value);
    setDraft(emptyDraft(value, firstLocation));
    setIsDirty(true);
    setFormError("");
  }

  function chooseLocation(indexValue: string) {
    const location = locations[Number(indexValue)];
    if (!location) return;
    setDraft((current) => ({
      ...current,
      city: location.city,
      state: location.state,
      country: location.country,
    }));
    setIsDirty(true);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    saveMutation.mutate();
  }

  const loading = approvals.isPending || (mode === "edit" && offering.isPending);
  const loadError = approvals.isError
    ? errorMessage(approvals.error)
    : mode === "edit" && offering.isError
      ? errorMessage(offering.error)
      : "";
  const sourceVersion = mode === "edit"
    ? offering.data?.draftVersion ?? offering.data?.publishedVersion ?? null
    : null;
  const unsupportedExistingOffering = mode === "edit" && Boolean(
    (sourceVersion && sourceVersion.content.eventAssociation !== "PROVIDER_WIDE") ||
    offering.data?.offering.status === "ARCHIVED"
  );
  const canSave = Boolean(accessToken && category && selectedApproval && selectedLocation && !saveMutation.isPending && !isMediaBusy);
  const title = mode === "create" ? "Create a Vybe draft" : "Edit Vybe draft";

  return (
    <section className="vybe-offering-editor-page">
      <header className="vybe-editor-header">
        <div>
          <p className="eyebrow">VYBE PROVIDER / OFFERING EDITOR</p>
          <h2>{title}</h2>
          <p>Build the offering details and media for {organization.name}. This phase saves drafts only; inventory setup and publishing are not yet available.</p>
        </div>
        <Link className="button-secondary" to={`/organizer/${encodeURIComponent(organization.id)}/vybe`}>Back to Vybe</Link>
      </header>

      {loading && <p className="state-message">Loading provider approvals and offering draft…</p>}
      {loadError && (
        <div className="state-panel">
          <h3>Offering editor could not be loaded</h3>
          <p>{loadError}</p>
          <button type="button" onClick={() => { void approvals.refetch(); if (mode === "edit") void offering.refetch(); }}>Retry</button>
        </div>
      )}

      {!loading && !loadError && approvals.isSuccess && (
        <>
          {mode === "edit" && !offering.data && <p className="state-message">Offering not found in this organization.</p>}
          {mode === "edit" && offering.data && !sourceVersion && <p className="state-message">This offering has no draft or published version to edit.</p>}
          {unsupportedExistingOffering && (
            <div className="state-panel">
              <h3>This offering cannot be edited in this draft flow</h3>
              <p>
                {sourceVersion?.content.eventAssociation !== "PROVIDER_WIDE"
                  ? "This offering uses an event-linked association mode. Event-linked visibility rules are not supported by the current provider editor."
                  : "This offering is archived and cannot be edited."}
              </p>
              <Link to={`/organizer/${encodeURIComponent(organization.id)}/vybe`}>Return to provider workspace</Link>
            </div>
          )}
          {mode === "create" && availableCategories.length === 0 && (
            <div className="state-panel">
              <h3>No active provider approvals</h3>
              <p>Apply for a Vybe category and receive approval before creating an offering draft.</p>
              <Link to={`/organizer/${encodeURIComponent(organization.id)}/vybe`}>Return to provider workspace</Link>
            </div>
          )}
          {(mode === "create" ? availableCategories.length > 0 : Boolean(offering.data && sourceVersion)) && category && !unsupportedExistingOffering && (
            <div className="vybe-editor-layout">
              <form className="vybe-editor-form" onSubmit={submit}>
                <section className="vybe-editor-section">
                  <div className="vybe-editor-section-heading">
                    <div><p className="eyebrow">01 / OVERVIEW</p><h3>What are you offering?</h3></div>
                    {mode === "edit" && sourceVersion && <span className="vybe-editor-version">{offering.data?.draftVersion ? `Draft v${offering.data.draftVersion.version}` : `Starting from published v${sourceVersion.version}`}</span>}
                  </div>
                  {mode === "create" ? (
                    <label className="vybe-editor-field">
                      Provider category
                      <select value={category} onChange={(event) => changeCategory(event.target.value as VybeCategory)}>
                        {availableCategories.map((id) => <option key={id} value={id}>{categoryLabels[id]}</option>)}
                      </select>
                    </label>
                  ) : (
                    <div className="vybe-editor-locked-category">
                      <span>Category</span><strong>{categoryLabels[category]}</strong><small>Category cannot be changed after offering creation.</small>
                    </div>
                  )}
                  <p className="vybe-editor-inline-note">Listing scope: provider-wide. Event-linked offering modes remain unavailable until public discovery enforces their visibility rules.</p>
                  <Field label="Offering title" value={draft.title} onChange={(value) => updateDraft("title", value)} placeholder="e.g. Private rooftop dining" />
                  <label className="vybe-editor-field">
                    Description
                    <textarea value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} minLength={30} maxLength={3000} rows={5} required placeholder="Describe the experience, who it suits and what the customer receives." />
                  </label>
                </section>

                <section className="vybe-editor-section">
                  <div className="vybe-editor-section-heading"><div><p className="eyebrow">02 / LOCATION</p><h3>Approved service location</h3></div></div>
                  {locations.length > 0 ? (
                    <label className="vybe-editor-field">
                      Service location
                      <select
                        value={selectedLocation ? String(locations.findIndex((location) => location.city === selectedLocation.city && location.state === selectedLocation.state && location.country === selectedLocation.country)) : ""}
                        onChange={(event) => chooseLocation(event.target.value)}
                      >
                        <option value="" disabled>Select an approved location</option>
                        {locations.map((location, index) => <option key={`${location.city}-${location.state}-${index}`} value={index}>{location.city}, {location.state}, {location.country}</option>)}
                      </select>
                    </label>
                  ) : (
                    <p className="vybe-editor-inline-warning">No active approved location is available for this category. Saving is disabled until approval covers a service location.</p>
                  )}
                  <Field label="Optional address or area detail" value={draft.address} onChange={(value) => updateDraft("address", value)} required={false} placeholder="Street, estate or area (optional)" />
                  {selectedApproval && (
                    <p className="vybe-editor-inline-note">The backend validates category and city/state/country against the current provider approval. This location is not free-text.</p>
                  )}
                </section>

                <section className="vybe-editor-section">
                  <div className="vybe-editor-section-heading"><div><p className="eyebrow">03 / PRICING</p><h3>Set the price</h3></div></div>
                  <div className="vybe-editor-field-grid">
                    <Field label="Price in naira (₦)" type="number" min={0} step={0.01} value={draft.priceAmount} onChange={(value) => updateDraft("priceAmount", value)} placeholder="25000.00" />
                    <label className="vybe-editor-field">
                      Price unit
                      <select value={draft.priceUnit} disabled={category === "ACCOMMODATION"} onChange={(event) => updateDraft("priceUnit", event.target.value as VybePriceUnit)}>
                        {priceUnits.map((unit) => <option key={unit.value} value={unit.value}>{unit.label}</option>)}
                      </select>
                    </label>
                  </div>
                  <p className="vybe-editor-inline-note">Prices are stored in NGN minor units (kobo). Accommodation is fixed to Per night.</p>
                </section>

                <section className="vybe-editor-section">
                  <div className="vybe-editor-section-heading"><div><p className="eyebrow">04 / CATEGORY DETAILS</p><h3>{categoryLabels[category]} details</h3></div></div>
                  {category === "ACCOMMODATION" && (
                    <div className="vybe-editor-field-grid">
                      <label className="vybe-editor-field">Property type
                        <select value={String(draft.attributes.propertyType ?? "HOTEL")} onChange={(event) => updateAttribute("propertyType", event.target.value)}>
                          {["HOTEL","APARTMENT","GUESTHOUSE","HOSTEL","VILLA"].map((item) => <option key={item} value={item}>{item[0] + item.slice(1).toLowerCase()}</option>)}
                        </select>
                      </label>
                      <Field label="Room category" value={String(draft.attributes.roomCategory ?? "")} onChange={(value) => updateAttribute("roomCategory", value)} placeholder="Deluxe king room" />
                      <Field label="Maximum occupancy" type="number" min={1} max={30} value={String(draft.attributes.maxOccupancy ?? "2")} onChange={(value) => updateAttribute("maxOccupancy", value)} />
                      <Field label="Check-in time" type="time" value={String(draft.attributes.checkInTime ?? "14:00")} onChange={(value) => updateAttribute("checkInTime", value)} />
                      <Field label="Check-out time" type="time" value={String(draft.attributes.checkOutTime ?? "11:00")} onChange={(value) => updateAttribute("checkOutTime", value)} />
                    </div>
                  )}
                  {category === "DINING" && (
                    <div className="vybe-editor-field-grid">
                      <Field label="Cuisine" value={String(draft.attributes.cuisine ?? "")} onChange={(value) => updateAttribute("cuisine", value)} placeholder="Nigerian, Italian, fusion…" />
                      <label className="vybe-editor-field vybe-editor-field-wide">Service periods (one per line)
                        <textarea rows={3} value={String(draft.attributes.servicePeriods ?? "")} onChange={(event) => updateAttribute("servicePeriods", event.target.value)} placeholder={"Lunch\nDinner"} />
                      </label>
                      <Field label="Minimum party size" type="number" min={1} max={50} value={String(draft.attributes.minPartySize ?? "1")} onChange={(value) => updateAttribute("minPartySize", value)} />
                      <Field label="Maximum party size" type="number" min={1} max={100} value={String(draft.attributes.maxPartySize ?? "20")} onChange={(value) => updateAttribute("maxPartySize", value)} />
                      <Field label="Reservation duration (minutes)" type="number" min={15} max={600} value={String(draft.attributes.reservationDurationMinutes ?? "90")} onChange={(value) => updateAttribute("reservationDurationMinutes", value)} />
                    </div>
                  )}
                  {category === "DRINKS" && (
                    <div className="vybe-editor-field-grid">
                      <Field label="Package type" value={String(draft.attributes.packageType ?? "")} onChange={(value) => updateAttribute("packageType", value)} placeholder="Soft drink package" />
                      <Field label="Quantity per package" type="number" min={1} max={10000} value={String(draft.attributes.quantity ?? "1")} onChange={(value) => updateAttribute("quantity", value)} />
                      <Field label="Service window" value={String(draft.attributes.serviceWindow ?? "")} onChange={(value) => updateAttribute("serviceWindow", value)} placeholder="e.g. 7pm–11pm" />
                      <label className="vybe-editor-checkbox"><input type="checkbox" checked={Boolean(draft.attributes.ageRestricted)} onChange={(event) => updateAttribute("ageRestricted", event.target.checked)} /><span>Age-restricted service</span></label>
                    </div>
                  )}
                  {category === "TABLES_LOUNGES" && (
                    <div className="vybe-editor-field-grid">
                      <Field label="Resource type" value={String(draft.attributes.resourceType ?? "")} onChange={(value) => updateAttribute("resourceType", value)} placeholder="VIP table, lounge booth…" />
                      <Field label="Minimum occupancy" type="number" min={1} max={100} value={String(draft.attributes.minOccupancy ?? "2")} onChange={(value) => updateAttribute("minOccupancy", value)} />
                      <Field label="Maximum occupancy" type="number" min={1} max={300} value={String(draft.attributes.maxOccupancy ?? "8")} onChange={(value) => updateAttribute("maxOccupancy", value)} />
                      <Field label="Duration (minutes)" type="number" min={15} max={1440} value={String(draft.attributes.durationMinutes ?? "120")} onChange={(value) => updateAttribute("durationMinutes", value)} />
                    </div>
                  )}
                  {category === "VIP_EXPERIENCES" && (
                    <div className="vybe-editor-field-grid">
                      <Field label="Experience type" value={String(draft.attributes.experienceType ?? "")} onChange={(value) => updateAttribute("experienceType", value)} placeholder="Backstage access, hosted arrival…" />
                      <Field label="Capacity" type="number" min={1} max={10000} value={String(draft.attributes.capacity ?? "1")} onChange={(value) => updateAttribute("capacity", value)} />
                      <label className="vybe-editor-field vybe-editor-field-wide">Eligibility
                        <textarea rows={3} value={String(draft.attributes.eligibility ?? "")} onChange={(event) => updateAttribute("eligibility", event.target.value)} placeholder="Describe who can access this experience and any restrictions." />
                      </label>
                    </div>
                  )}
                  {category === "OTHER_SERVICES" && (
                    <div className="vybe-editor-field-grid">
                      <Field label="Service type" value={String(draft.attributes.serviceType ?? "")} onChange={(value) => updateAttribute("serviceType", value)} placeholder="Security, transport, equipment…" />
                      <label className="vybe-editor-field vybe-editor-field-wide">Scarce resource description
                        <textarea rows={3} value={String(draft.attributes.scarceResource ?? "")} onChange={(event) => updateAttribute("scarceResource", event.target.value)} placeholder="Describe the limited resource or capacity." />
                      </label>
                      <label className="vybe-editor-field vybe-editor-field-wide">Fulfilment evidence description
                        <textarea rows={3} value={String(draft.attributes.fulfilmentEvidence ?? "")} onChange={(event) => updateAttribute("fulfilmentEvidence", event.target.value)} placeholder="Describe what demonstrates the service was fulfilled. Do not upload private documents here." />
                      </label>
                    </div>
                  )}
                </section>

                <section className="vybe-editor-section">
                  <div className="vybe-editor-section-heading"><div><p className="eyebrow">05 / TERMS</p><h3>Set customer expectations</h3></div></div>
                  <div className="vybe-editor-field-grid">
                    <label className="vybe-editor-field">Inclusions (one per line)
                      <textarea rows={3} value={draft.inclusions} onChange={(event) => updateDraft("inclusions", event.target.value)} placeholder={"What is included?\nOne item per line."} />
                    </label>
                    <label className="vybe-editor-field">Exclusions (one per line)
                      <textarea rows={3} value={draft.exclusions} onChange={(event) => updateDraft("exclusions", event.target.value)} placeholder={"What is not included?\nOne item per line."} />
                    </label>
                    <label className="vybe-editor-field vybe-editor-field-wide">Cancellation terms
                      <textarea rows={4} minLength={20} maxLength={2000} value={draft.cancellationTerms} onChange={(event) => updateDraft("cancellationTerms", event.target.value)} placeholder="Explain cancellation conditions in customer-readable language." />
                    </label>
                    <label className="vybe-editor-field vybe-editor-field-wide">Fulfilment terms
                      <textarea rows={4} minLength={20} maxLength={2000} value={draft.fulfilmentTerms} onChange={(event) => updateDraft("fulfilmentTerms", event.target.value)} placeholder="Explain how and when the provider delivers the service." />
                    </label>
                  </div>
                  {draft.cancellationPolicy && (
                    <div className="vybe-editor-existing-policy">
                      <strong>Structured cancellation policy v{draft.cancellationPolicy.policyVersion}</strong>
                      <span>{draft.cancellationPolicy.customerCancellation.displayText}</span>
                      <small>
                        Customer cancellation is {draft.cancellationPolicy.customerCancellation.allowed ? "allowed" : "not allowed"}.
                        {draft.cancellationPolicy.customerCancellation.cutoffMinutesBeforeService !== null
                          ? ` Cutoff: ${draft.cancellationPolicy.customerCancellation.cutoffMinutesBeforeService} minutes before service.`
                          : ""}
                        {" "}Timezone: {draft.cancellationPolicy.customerCancellation.timezone}.
                      </small>
                      <small>This existing structured policy is preserved when the draft is saved. Policy editing is not part of this slice.</small>
                    </div>
                  )}
                </section>

                {mode === "edit" && offering.data?.draftVersion && (
                  <VybeOfferingMediaManager
                    accessToken={accessToken!}
                    organizationId={organization.id}
                    offeringId={offeringId}
                    initialAttachments={offering.data.draftVersion.mediaAttachments}
                    onBusyChange={setIsMediaBusy}
                  />
                )}

                <div className="vybe-editor-readiness-note">
                  <strong>Draft only — publishing is not available yet.</strong>
                  <span>
                    {activations.isError
                      ? "Platform category activation status is unavailable. Save the draft; publishing remains unavailable."
                      : activations.isPending
                        ? "Checking platform category activation. Save the draft; publishing remains unavailable."
                        : categoryActivation?.isActive
                          ? "This category is active on the platform, but inventory readiness is not yet verified. Save and manage the draft; no publish control is exposed."
                          : "This category is not active on the platform. You can save a draft, but publishing remains unavailable."}
                  </span>
                </div>

                {formError && <p className="auth-error" role="alert">{formError}</p>}
                {saveMutation.isError && !formError && <p className="auth-error" role="alert">{errorMessage(saveMutation.error)}</p>}
                <div className="vybe-editor-actions">
                  <button type="submit" disabled={!canSave}>{saveMutation.isPending ? "Saving draft…" : mode === "create" ? "Create draft" : "Save draft"}</button>
                  <Link className="button-secondary" to={`/organizer/${encodeURIComponent(organization.id)}/vybe`}>Cancel</Link>
                </div>
              </form>

              <aside className="vybe-editor-preview">
                <div className="vybe-editor-preview-card">
                  <p className="eyebrow">LIVE DRAFT PREVIEW</p>
                  <span className="vybe-editor-preview-category">{categoryLabels[category]}</span>
                  <h3>{draft.title.trim() || "Your offering title"}</h3>
                  <p>{draft.description.trim() || "Your offering description will appear here."}</p>
                  <div className="vybe-editor-preview-meta">
                    <span>{selectedLocation ? `${selectedLocation.city}, ${selectedLocation.state}` : "Choose an approved location"}</span>
                    <strong>₦{draft.priceAmount || "0.00"} / {priceUnits.find((unit) => unit.value === draft.priceUnit)?.label.toLowerCase()}</strong>
                  </div>
                  {draft.cancellationTerms.trim() && <div><small>Cancellation</small><p>{draft.cancellationTerms}</p></div>}
                  <span className="vybe-editor-draft-status">Unpublished draft</span>
                </div>
              </aside>
            </div>
          )}
        </>
      )}
    </section>
  );
}
