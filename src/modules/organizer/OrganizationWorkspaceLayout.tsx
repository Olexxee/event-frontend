import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { getMyOrganizations } from "./organizer.api";

export function OrganizationWorkspaceLayout() {
  const { organizationId = "" } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";

  const organizations = useQuery({
    queryKey: ["my-organizations", userId],
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view organizations.");
      return getMyOrganizations(accessToken);
    },
    enabled: Boolean(accessToken),
  });

  if (organizations.isPending) return <p className="state-message">Loading organization workspace…</p>;
  if (organizations.isError) {
    const message = organizations.error instanceof ApiError ? organizations.error.message : "Your organizations could not be loaded.";
    return <section className="state-panel"><h1>Organization workspace unavailable</h1><p>{message}</p><button type="button" onClick={() => void organizations.refetch()}>Try again</button></section>;
  }

  const organization = organizations.data.find((item) => item.id === organizationId);
  if (!organization) {
    return <section className="state-panel"><h1>Organization not found</h1><p>This organization is not available under your active memberships.</p><Link to="/organizer">Back to organizations</Link></section>;
  }

  const role = organization.memberships[0]?.role;
  const canManageEvents = role === "OWNER" || role === "ADMIN";
  const manageableOrganizations = organizations.data.filter((item) => {
    const membershipRole = item.memberships[0]?.role;
    return membershipRole === "OWNER" || membershipRole === "ADMIN";
  });
  if (!canManageEvents) {
    return <section className="state-panel"><h1>Event management is restricted</h1><p>You are a member of {organization.name}, but event management requires an active owner or admin membership.</p><Link to="/organizer">Choose another organization</Link></section>;
  }

  return (
    <section className="organization-workspace">
      <header className="organization-context-header">
        <div><p className="eyebrow">ACTIVE ORGANIZATION</p><h1>{organization.name}</h1></div>
        <label>Switch organization<select value={organization.id} onChange={(event) => navigate(`/organizer/${encodeURIComponent(event.target.value)}`)}>{manageableOrganizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      </header>
      <nav className="organization-subnav" aria-label="Organization workspace navigation">
        <Link to={`/organizer/${organization.id}`}>Events</Link>
        <Link to={`/organizer/${organization.id}/events/new`}>Create event</Link>
        <Link to="/organizer/applications">Organizer applications</Link>
      </nav>
      <Outlet context={{ organization }} />
    </section>
  );
}

