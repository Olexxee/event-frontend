import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { getMyOrganizations } from "./organizer.api";

export function OrganizationWorkspaceLayout() {
  const { organizationId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";

  useEffect(() => {
    setNavigationOpen(false);
  }, [location.pathname]);

  const organizations = useQuery({
    queryKey: ["my-organizations", userId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view organizations.");
      return getMyOrganizations(accessToken);
    },
    enabled: Boolean(accessToken),
  });

  if (organizations.isPending) return <div className="workspace-state"><span className="loading-orbit" /><p>Loading organization workspace…</p></div>;
  if (organizations.isError) {
    const message = organizations.error instanceof ApiError ? organizations.error.message : "Your organizations could not be loaded.";
    return <section className="state-panel workspace-state-panel"><p className="eyebrow">WORKSPACE UNAVAILABLE</p><h1>We couldn't load your organization.</h1><p>{message}</p><button type="button" onClick={() => void organizations.refetch()}>Try again</button></section>;
  }

  const organization = organizations.data.find((item) => item.id === organizationId);
  if (!organization) {
    return <section className="state-panel workspace-state-panel"><p className="eyebrow">NO ACCESS</p><h1>Organization not found.</h1><p>This organization is not available under your active memberships.</p><Link to="/organizer">Back to organizations</Link></section>;
  }

  const role = organization.memberships[0]?.role;
  const canManageEvents = role === "OWNER" || role === "ADMIN";
  const manageableOrganizations = organizations.data.filter((item) => {
    const membershipRole = item.memberships[0]?.role;
    return membershipRole === "OWNER" || membershipRole === "ADMIN";
  });
  if (!canManageEvents) {
    return <section className="state-panel workspace-state-panel"><p className="eyebrow">ACCESS RESTRICTED</p><h1>Event management isn't available to this role.</h1><p>You are a member of {organization.name}, but event management requires an active owner or admin membership.</p><Link to="/organizer">Choose another organization</Link></section>;
  }

  const links = [
    { to: `/organizer/${organization.id}`, label: "Overview", end: true },
    { to: `/organizer/${organization.id}/events`, label: "Events" },
    { to: `/organizer/${organization.id}/vybe`, label: "Vybe" },
    { to: `/organizer/${organization.id}/access`, label: "Guests & access" },
    { to: `/organizer/${organization.id}/ticketing`, label: "Ticketing" },
    { to: `/organizer/${organization.id}/settings`, label: "Settings" },
  ];

  return (
    <section className="organization-workspace">
      <header className="organization-context-header">
        <div className="organization-context-main">
          <p className="eyebrow">MANAGING ORGANIZATION</p>
          <div className="organization-title-row"><h1>{organization.name}</h1><span className="organization-role-badge">{role}</span></div>
          <p className="organization-context-subtitle">Your event operations workspace</p>
        </div>
        <label className="organization-switcher">Switch organization
          <select value={organization.id} onChange={(event) => navigate(`/organizer/${encodeURIComponent(event.target.value)}`)}>
            {manageableOrganizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      </header>
      <div className="organization-navigation-shell">
        <button className="organization-navigation-toggle" type="button" aria-expanded={navigationOpen} aria-controls="organization-workspace-navigation" onClick={() => setNavigationOpen((open) => !open)}>
          <span aria-hidden="true">☰</span> Organization menu
        </button>
        {navigationOpen && <button className="organization-navigation-backdrop" type="button" aria-label="Close organization navigation" onClick={() => setNavigationOpen(false)} />}
        <nav id="organization-workspace-navigation" className={navigationOpen ? "organization-subnav is-open" : "organization-subnav"} aria-label="Organization workspace navigation">
          <p className="organization-navigation-label">ORGANIZATION</p>
          {links.map((item) => (
            <NavLink key={item.to} end={item.end} to={item.to} className={({ isActive }) => isActive ? "organization-nav-link is-active" : "organization-nav-link"}>
              {item.label}
            </NavLink>
          ))}
          <span className="organization-nav-unavailable" aria-disabled="true">Event operations <small>Not available yet</small></span>
          <NavLink to={`/organizer/${organization.id}/events/new`} className={({ isActive }) => isActive ? "organization-nav-link organization-create-link is-active" : "organization-nav-link organization-create-link"}>＋ Create event</NavLink>
        </nav>
      </div>
      <div className="organization-workspace-content"><Outlet context={{ organization }} /></div>
    </section>
  );
}
