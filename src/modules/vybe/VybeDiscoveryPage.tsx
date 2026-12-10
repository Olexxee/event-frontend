import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import "./vybe-responsive.css";
import { type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { getVybeCatalogue, type VybeCategory, type VybeOffering } from "./vybe.api";
import { formatVybePrice, getRepresentedCategories } from "./vybe-discovery.utils.mjs";

const categorySymbols: Record<string, string> = {
  ACCOMMODATION: "⌂",
  DINING: "✳",
  DRINKS: "◒",
  TABLES_LOUNGES: "◇",
  VIP_EXPERIENCES: "✦",
  OTHER_SERVICES: "↗",
};

function cleanText(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

function OfferingCard({ offering }: { offering: VybeOffering }) {
  const content = offering.content ?? {};
  const location = [content.location?.city, content.location?.state, content.location?.country]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join(", ");
  const price = formatVybePrice(content.price);
  const inclusions = Array.isArray(content.inclusions)
    ? content.inclusions.filter((value): value is string => typeof value === "string" && value.trim().length > 0).slice(0, 3)
    : [];

  return (
    <Link className="vybe-card-link" to={"/vybe/" + offering.id}>
    <article className="vybe-card">
      <div className="vybe-card-topline">
        <span className="vybe-card-category">{offering.category.replaceAll("_", " ")}</span>
        <span className="vybe-card-symbol" aria-hidden="true">{categorySymbols[offering.category] ?? "✦"}</span>
      </div>
      <h3>{cleanText(content.title, "Experience")}</h3>
      <p className="vybe-card-description">{cleanText(content.description, "Explore this offering from its provider.")}</p>
      <p className="vybe-card-provider">Provided by {cleanText(offering.providerName, "Provider information unavailable")}</p>
      {location && <div className="vybe-card-meta"><span aria-label="Location">⌖ {location}</span></div>}
      {inclusions.length > 0 && (
        <ul className="vybe-inclusions" aria-label="Included">
          {inclusions.map((item, index) => <li key={offering.id + "-inclusion-" + index}>{item}</li>)}
        </ul>
      )}
      {price && <div className="vybe-card-price">{price.amount}<small>{price.unit}</small></div>}
    </article>
    </Link>
  );
}

function LoadingCards() {
  return (
    <div className="vybe-loading-grid" aria-label="Loading experiences">
      {[0, 1, 2].map((item) => <div className="vybe-skeleton" key={item} />)}
    </div>
  );
}

export function VybeDiscoveryPage() {
  const [params, setParams] = useSearchParams();
  const city = (params.get("city") ?? "").trim();
  const state = (params.get("state") ?? "").trim();
  const rawCategory = (params.get("category") ?? "").trim();
  const category = Object.prototype.hasOwnProperty.call(categorySymbols, rawCategory) ? rawCategory as VybeCategory : "";
  const baseFilters = { city: city || undefined, state: state || undefined };
  const catalogueFilters = { ...baseFilters, category: category || undefined };

  const categorySource = useQuery({
    queryKey: ["vybe-catalogue-categories", baseFilters],
    queryFn: () => getVybeCatalogue(baseFilters),
    staleTime: 60_000,
  });
  const catalogue = useQuery({
    queryKey: ["vybe-catalogue", catalogueFilters],
    queryFn: () => getVybeCatalogue(catalogueFilters),
    staleTime: 60_000,
  });

  const categories = getRepresentedCategories(categorySource.data ?? []);
  const selectedCategoryKnown = categories.some((item) => item.value === category);
  const categoryOptions = selectedCategoryKnown || !category
    ? categories
    : [...categories, { value: category, label: category.replaceAll("_", " ").toLowerCase() }];

  function applyLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    const nextCity = String(form.get("city") ?? "").trim();
    const nextState = String(form.get("state") ?? "").trim();
    if (nextCity) next.set("city", nextCity);
    if (nextState) next.set("state", nextState);
    if (category) next.set("category", category);
    setParams(next);
  }

  function selectCategory(value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set("category", value);
    else next.delete("category");
    setParams(next);
  }

  const offerings = catalogue.data ?? [];
  const hasLocationFilter = Boolean(city || state);

  return (
    <section className="discovery-page vybe-discovery-page" aria-labelledby="vybe-title">
      <header className="vybe-hero">
        <div>
          <p className="eyebrow">VYBE / EXPERIENCES MARKETPLACE</p>
          <h1 id="vybe-title">Make the plan.<br /><span>Find the feeling.</span></h1>
          <p className="vybe-hero-copy">
            From tables and stays to the experiences around your next big moment.
            Find something worth stepping out for.
          </p>
        </div>
        <div className="vybe-hero-art" aria-hidden="true">
          <span className="vybe-hero-orbit" />
          <span className="vybe-hero-mark">V</span>
          <span className="vybe-hero-caption">PLACES / PEOPLE / EXPERIENCES</span>
        </div>
      </header>

      <section className="vybe-provider-invite" aria-labelledby="vybe-provider-invite-title">
        <div className="vybe-provider-invite-copy">
          <p className="eyebrow">FOR EXPERIENCES WORTH SHARING</p>
          <h2 id="vybe-provider-invite-title">Have something to offer?</h2>
          <p>Bring your stay, dining, drinks or other experience to Vybe. Provider applications are submitted through an organization by an owner or admin.</p>
        </div>
        <Link className="vybe-provider-invite-link" to="/organizer">Open organizer workspace <span aria-hidden="true">↗</span></Link>
      </section>

      <form key={params.toString()} className="vybe-filter-panel" onSubmit={applyLocation}>
        <label>
          City
          <input name="city" defaultValue={city} placeholder="e.g. Ibadan" autoComplete="address-level2" minLength={2} maxLength={100} pattern=".*\\S.*\\S.*" title="Enter at least two non-space characters." />
        </label>
        <label>
          State
          <input name="state" defaultValue={state} placeholder="e.g. Oyo" autoComplete="address-level1" minLength={2} maxLength={100} pattern=".*\\S.*\\S.*" title="Enter at least two non-space characters." />
        </label>
        <div className="vybe-filter-actions">
          <button type="submit">Explore location <span aria-hidden="true">↗</span></button>
          <button type="button" className="vybe-clear-button" onClick={() => setParams({})}>Clear</button>
        </div>
      </form>

      <div className="vybe-section-heading">
        <div>
          <p className="eyebrow">CURATED BY REAL PROVIDERS</p>
          <h2>{hasLocationFilter ? "Experiences around " + [city, state].filter(Boolean).join(", ") : "Find your next experience."}</h2>
        </div>
        {catalogue.isFetching && !catalogue.isPending && <span className="vybe-refresh-note" role="status">Updating results…</span>}
      </div>

      {categorySource.isError && (
        <div className="vybe-state-panel" role="alert">
          <p className="eyebrow">CATALOGUE UNAVAILABLE</p>
          <h2>We couldn't load experience categories.</h2>
          <p>Try again. We won't treat a service error as an empty catalogue.</p>
          <button type="button" onClick={() => void categorySource.refetch()}>Retry</button>
        </div>
      )}

      {!categorySource.isError && categories.length > 0 && (
        <nav className="vybe-category-list" aria-label="Filter experiences by category">
          <button type="button" aria-pressed={!category} onClick={() => selectCategory("")}>All experiences</button>
          {categoryOptions.map((item) => (
            <button type="button" key={item.value} aria-pressed={category === item.value} onClick={() => selectCategory(item.value)}>
              {item.label}
            </button>
          ))}
        </nav>
      )}

      {catalogue.isPending && <LoadingCards />}
      {catalogue.isError && (
        <div className="vybe-state-panel" role="alert">
          <p className="eyebrow">A QUICK PAUSE</p>
          <h2>Experiences aren't loading right now.</h2>
          <p>{catalogue.error.message || "The catalogue service could not be reached."}</p>
          <button type="button" onClick={() => void catalogue.refetch()}>Try again</button>
        </div>
      )}
      {catalogue.isSuccess && offerings.length === 0 && (
        <div className="vybe-state-panel" role="status">
          <p className="eyebrow">NOTHING MATCHED THIS TIME</p>
          <h2>No published experiences in this view.</h2>
          <p>Try another city or state, or switch back to all experiences. Listings appear here only when providers and categories are approved for public discovery.</p>
          {(category || hasLocationFilter) && <button type="button" onClick={() => setParams({})}>Clear filters</button>}
        </div>
      )}
      {offerings.length > 0 && (
        <div className="vybe-grid" aria-live="polite" aria-busy={catalogue.isFetching}>
          {offerings.map((offering) => <OfferingCard key={offering.id} offering={offering} />)}
        </div>
      )}
      {catalogue.isSuccess && offerings.length >= 100 && (
        <p className="vybe-limit-note">Showing up to 100 matching listings. The catalogue currently does not support pagination, so more results may exist.</p>
      )}
      <p className="vybe-limit-note">Listings are for discovery only. Availability and booking confirmation are not provided by this page.</p>
    </section>
  );
}
