import { useState, type FormEvent } from "react";
import type { VybeCategory } from "./vybe.api";
import type { VybeOfferingDraftContent } from "./vybe-provider.api";

const categoryLabels: Record<VybeCategory, string> = {
  ACCOMMODATION: "Accommodation",
  DINING: "Dining",
  DRINKS: "Drinks",
  TABLES_LOUNGES: "Tables & lounges",
  VIP_EXPERIENCES: "VIP experiences",
  OTHER_SERVICES: "Other services"
};

const units = {
  ACCOMMODATION: ["PER_NIGHT"],
  DINING: ["PER_PERSON", "PER_PACKAGE"],
  DRINKS: ["PER_ITEM", "PER_PACKAGE"],
  TABLES_LOUNGES: ["PER_TABLE", "PER_SESSION"],
  VIP_EXPERIENCES: ["PER_PERSON", "PER_SESSION", "PER_PACKAGE"],
  OTHER_SERVICES: ["PER_ITEM", "PER_SESSION", "PER_PACKAGE"]
} as const;

type Location = { city: string; state: string; country: string; address?: string };

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}
function numberText(value: unknown, fallback: string) {
  return typeof value === "number" ? String(value) : fallback;
}
function toMinorUnits(value: string) {
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  return (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))).toString();
}

export function VybeOfferingEditor({
  category,
  locations,
  initialContent,
  pending,
  error,
  onCancel,
  onSubmit
}: {
  category: VybeCategory;
  locations: Location[];
  initialContent?: VybeOfferingDraftContent | null;
  pending: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: (content: VybeOfferingDraftContent) => void;
}) {
  const initialAttributes = initialContent?.attributes ?? { category };
  const [title, setTitle] = useState(text(initialContent?.title));
  const [description, setDescription] = useState(text(initialContent?.description));
  const [city, setCity] = useState(text(initialContent?.location.city, locations[0]?.city ?? ""));
  const [state, setState] = useState(text(initialContent?.location.state, locations[0]?.state ?? ""));
  const [country, setCountry] = useState(text(initialContent?.location.country, locations[0]?.country ?? ""));
  const [address, setAddress] = useState(text(initialContent?.location.address));
  const [price, setPrice] = useState(initialContent?.price.amountMinor
    ? (Number(initialContent.price.amountMinor) / 100).toFixed(2)
    : "");
  const [unit, setUnit] = useState<string>(text(initialContent?.price.unit, units[category][0]));
  const [cancellationTerms, setCancellationTerms] = useState(text(initialContent?.cancellationTerms));
  const [fulfilmentTerms, setFulfilmentTerms] = useState(text(initialContent?.fulfilmentTerms));
  const [inclusions, setInclusions] = useState((initialContent?.inclusions ?? []).join("\n"));
  const [exclusions, setExclusions] = useState((initialContent?.exclusions ?? []).join("\n"));
  const [attributes, setAttributes] = useState<Record<string, string>>(() => {
    const defaults: Record<string, string> = {};
    for (const [key, value] of Object.entries(initialAttributes)) {
      defaults[key] = typeof value === "boolean" || typeof value === "number" ? String(value) : text(value);
    }
    return defaults;
  });
  const [formError, setFormError] = useState("");

  function field(key: string, label: string, placeholder: string, type = "text") {
    return (
      <label className="vybe-provider-field">
        {label}
        <input
          type={type}
          value={attributes[key] ?? ""}
          onChange={(event) => setAttributes((current) => ({ ...current, [key]: event.target.value }))}
          placeholder={placeholder}
          required
        />
      </label>
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountMinor = toMinorUnits(price);
    if (!amountMinor || BigInt(amountMinor) <= 0n) {
      setFormError("Enter a valid price greater than zero (NGN).");
      return;
    }
    if (description.trim().length < 30 || cancellationTerms.trim().length < 20 || fulfilmentTerms.trim().length < 20) {
      setFormError("Description must be 30 characters; cancellation and fulfilment terms must each be 20 characters.");
      return;
    }
    if (!locations.some((item) => item.city.toLowerCase() === city.toLowerCase() && item.state.toLowerCase() === state.toLowerCase() && item.country.toLowerCase() === country.toLowerCase())) {
      setFormError("Choose a location covered by your active provider approval.");
      return;
    }

    let categoryAttributes: Record<string, unknown>;
    switch (category) {
      case "ACCOMMODATION":
        categoryAttributes = {
          category, propertyType: attributes.propertyType, roomCategory: attributes.roomCategory,
          maxOccupancy: Number(attributes.maxOccupancy), checkInTime: attributes.checkInTime,
          checkOutTime: attributes.checkOutTime
        };
        break;
      case "DINING":
        categoryAttributes = {
          category, cuisine: attributes.cuisine,
          servicePeriods: (attributes.servicePeriods ?? "").split(",").map((item) => item.trim()).filter(Boolean),
          minPartySize: Number(attributes.minPartySize), maxPartySize: Number(attributes.maxPartySize),
          reservationDurationMinutes: Number(attributes.reservationDurationMinutes)
        };
        break;
      case "DRINKS":
        categoryAttributes = {
          category, packageType: attributes.packageType, quantity: Number(attributes.quantity),
          serviceWindow: attributes.serviceWindow, ageRestricted: attributes.ageRestricted === "true"
        };
        break;
      case "TABLES_LOUNGES":
        categoryAttributes = {
          category, resourceType: attributes.resourceType, minOccupancy: Number(attributes.minOccupancy),
          maxOccupancy: Number(attributes.maxOccupancy), durationMinutes: Number(attributes.durationMinutes)
        };
        break;
      case "VIP_EXPERIENCES":
        categoryAttributes = {
          category, experienceType: attributes.experienceType, capacity: Number(attributes.capacity),
          eligibility: attributes.eligibility
        };
        break;
      case "OTHER_SERVICES":
        categoryAttributes = {
          category, serviceType: attributes.serviceType, scarceResource: attributes.scarceResource,
          fulfilmentEvidence: attributes.fulfilmentEvidence
        };
        break;
    }
    const content: VybeOfferingDraftContent = {
      title: title.trim(),
      description: description.trim(),
      mediaRefs: [],
      inclusions: inclusions.split("\n").map((item) => item.trim()).filter(Boolean),
      exclusions: exclusions.split("\n").map((item) => item.trim()).filter(Boolean),
      location: { city, state, country, ...(address.trim() ? { address: address.trim() } : {}) },
      eventAssociation: "PROVIDER_WIDE",
      price: { amountMinor, currency: "NGN", unit: unit as VybeOfferingDraftContent["price"]["unit"] },
      cancellationTerms: cancellationTerms.trim(),
      fulfilmentTerms: fulfilmentTerms.trim(),
      attributes: categoryAttributes as VybeOfferingDraftContent["attributes"]
    };
    setFormError("");
    onSubmit(content);
  }

  return (
    <form className="vybe-provider-offering-editor" onSubmit={submit}>
      <div className="vybe-provider-form-heading">
        <div><p className="eyebrow">MANAGED OFFERING</p><h3>{initialContent ? "Edit draft" : "Create offering"} · {categoryLabels[category]}</h3></div>
      </div>
      <div className="vybe-provider-form-fields">
        <label className="vybe-provider-field vybe-provider-field-wide">Offering title
          <input value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={140} required placeholder="e.g. Executive King Room" />
        </label>
        <label className="vybe-provider-field vybe-provider-field-wide">Description
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} minLength={30} maxLength={3000} rows={4} required />
        </label>
        <label className="vybe-provider-field">Approved service location
          <select value={`${city}| ${state}| ${country}`} onChange={(event) => {
            const selected = locations.find((item) => `${item.city}| ${item.state}| ${item.country}` === event.target.value);
            if (selected) { setCity(selected.city); setState(selected.state); setCountry(selected.country); }
          }}>
            {locations.map((item, index) => <option key={index} value={`${item.city}| ${item.state}| ${item.country}`}>{item.city}, {item.state}, {item.country}</option>)}
          </select>
        </label>
        <label className="vybe-provider-field">Address (optional)
          <input value={address} onChange={(event) => setAddress(event.target.value)} maxLength={300} />
        </label>
        <label className="vybe-provider-field">Price (NGN)
          <input inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="25000.00" required />
        </label>
        <label className="vybe-provider-field">Price unit
          <select value={unit} onChange={(event) => setUnit(event.target.value)}>
            {units[category].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ").toLowerCase()}</option>)}
          </select>
        </label>
        {category === "ACCOMMODATION" && <>
          <label className="vybe-provider-field">Property type<select value={attributes.propertyType ?? "HOTEL"} onChange={(event) => setAttributes((v) => ({ ...v, propertyType: event.target.value }))}>{["HOTEL","APARTMENT","GUESTHOUSE","HOSTEL","VILLA"].map((v) => <option key={v}>{v}</option>)}</select></label>
          {field("roomCategory","Room category","Deluxe King")}
          {field("maxOccupancy","Maximum occupancy","2","number")}
          {field("checkInTime","Check-in time","14:00","time")}
          {field("checkOutTime","Check-out time","11:00","time")}
        </>}
        {category === "DINING" && <>
          {field("cuisine","Cuisine","Nigerian")}
          {field("servicePeriods","Service periods (comma separated)","Lunch, Dinner")}
          {field("minPartySize","Minimum party size","1","number")}
          {field("maxPartySize","Maximum party size","10","number")}
          {field("reservationDurationMinutes","Reservation duration (minutes)","90","number")}
        </>}
        {category === "DRINKS" && <>
          {field("packageType","Package type","Soft drinks package")}
          {field("quantity","Package quantity","20","number")}
          {field("serviceWindow","Service window","18:00–23:00")}
          <label className="vybe-provider-field">Age restricted<select value={attributes.ageRestricted ?? "false"} onChange={(event) => setAttributes((v) => ({ ...v, ageRestricted: event.target.value }))}><option value="false">No</option><option value="true">Yes</option></select></label>
        </>}
        {category === "TABLES_LOUNGES" && <>
          {field("resourceType","Resource type","VIP table")}
          {field("minOccupancy","Minimum occupancy","2","number")}
          {field("maxOccupancy","Maximum occupancy","8","number")}
          {field("durationMinutes","Duration (minutes)","120","number")}
        </>}
        {category === "VIP_EXPERIENCES" && <>
          {field("experienceType","Experience type","Backstage tour")}
          {field("capacity","Capacity","10","number")}
          {field("eligibility","Eligibility","Valid event ticket holders only")}
        </>}
        {category === "OTHER_SERVICES" && <>
          {field("serviceType","Service type","Event photography")}
          {field("scarceResource","Scarce resource","One photographer and camera crew")}
          {field("fulfilmentEvidence","Fulfilment evidence","Delivery of edited photo gallery")}
        </>}
        <label className="vybe-provider-field vybe-provider-field-wide">What's included (one item per line)
          <textarea value={inclusions} onChange={(event) => setInclusions(event.target.value)} rows={3} />
        </label>
        <label className="vybe-provider-field vybe-provider-field-wide">What's excluded (one item per line)
          <textarea value={exclusions} onChange={(event) => setExclusions(event.target.value)} rows={3} />
        </label>
        <label className="vybe-provider-field vybe-provider-field-wide">Cancellation terms
          <textarea value={cancellationTerms} onChange={(event) => setCancellationTerms(event.target.value)} minLength={20} maxLength={2000} rows={3} required />
        </label>
        <label className="vybe-provider-field vybe-provider-field-wide">Fulfilment terms
          <textarea value={fulfilmentTerms} onChange={(event) => setFulfilmentTerms(event.target.value)} minLength={20} maxLength={2000} rows={3} required />
        </label>
      </div>
      <p className="vybe-provider-inline-note">This creates or updates a provider-wide draft. Publishing is a separate action and is blocked until the platform activates this category. Inventory and customer booking are not enabled by saving a draft.</p>
      {(formError || error) && <p className="auth-error" role="alert">{formError || error}</p>}
      <div className="vybe-provider-form-actions">
        <button type="submit" disabled={pending || locations.length === 0}>{pending ? "Saving draft…" : "Save draft"}</button>
        <button className="button-secondary" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
