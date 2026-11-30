import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import {
  createOrganization,
  getMyOrganizerApplications,
  getMyOrganizations,
  submitOrganizerApplication,
  type OrganizerApplication,
  type OrganizerApplicationStatus,
  type Organization,
} from "./organizer.api";

const organizationsKey = (userId: string) => ["my-organizations", userId] as const;
const applicationsKey = (userId: string) => ["my-organizer-applications", userId] as const;

function queryErrorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "The request could not be completed. Try again.";
}

function applicationStatusLabel(status: OrganizerApplicationStatus) {
  const labels: Record<OrganizerApplicationStatus, string> = {
    SUBMITTED: "Submitted",
    UNDER_REVIEW: "Under review",
    NEEDS_INFORMATION: "More information needed",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    WITHDRAWN: "Withdrawn",
    SUSPENDED: "Suspended",
    REVOKED: "Revoked",
  };
  return labels[status];
}

function canResubmit(status: OrganizerApplicationStatus) {
  return status === "REJECTED" || status === "WITHDRAWN";
}

function OrganizationRole({ organization }: { organization: Organization }) {
  return <span className="organizer-role">{organization.memberships[0]?.role ?? "Member"}</span>;
}

export function OrganizerOverviewPage() {
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";
  const queryClient = useQueryClient();
  const [name, setName] = useState("");

  const organizations = useQuery({
    queryKey: organizationsKey(userId),
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view your organizations.");
      return getMyOrganizations(accessToken);
    },
    enabled: Boolean(accessToken),
  });

  const createMutation = useMutation({
    mutationFn: (organizationName: string) => {
      if (!accessToken) throw new Error("Sign in to create an organization.");
      return createOrganization(accessToken, organizationName);
    },
    onSuccess: async () => {
      setName("");
      await queryClient.invalidateQueries({ queryKey: organizationsKey(userId) });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedName = name.trim();
    if (normalizedName.length < 2) return;
    createMutation.mutate(normalizedName);
  }

  return (
    <section className="organizer-page">
      <header className="organizer-page-heading">
        <p className="eyebrow">ORGANIZER WORKSPACE</p>
        <h1>Build with your organization.</h1>
        <p>Create an organization or manage the ones you already belong to. Organization ownership is separate from organizer approval.</p>
      </header>

      <section className="organizer-section" aria-labelledby="organizations-title">
        <div className="organizer-section-heading">
          <div><p className="eyebrow">YOUR WORKSPACE</p><h2 id="organizations-title">Organizations</h2></div>
          <span className="organizer-count">{organizations.data?.length ?? 0}</span>
        </div>

        {organizations.isPending && <p className="state-message">Loading organizations…</p>}
        {organizations.isError && <div className="state-panel"><h3>Organizations could not be loaded</h3><p>{queryErrorMessage(organizations.error)}</p><button type="button" onClick={() => void organizations.refetch()}>Try again</button></div>}
        {organizations.isSuccess && organizations.data.length === 0 && <div className="state-panel"><h3>No organizations yet</h3><p>Create an organization to start an organizer application. Creating one makes you its owner, but does not automatically approve organizer access.</p></div>}

        {organizations.data && organizations.data.length > 0 && (
          <div className="organizer-organization-list">
            {organizations.data.map((organization) => (
              <article className="organizer-organization-card" key={organization.id}>
                <div><h3>{organization.name}</h3><p>{organization.slug}</p></div>
                <div className="organization-card-actions">
                  <OrganizationRole organization={organization} />
                  {(organization.memberships[0]?.role === "OWNER" || organization.memberships[0]?.role === "ADMIN") && <Link className="manage-organization-link" to={`/organizer/${organization.id}`}>Manage events ↗</Link>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="organizer-section" aria-labelledby="create-organization-title">
        <div className="organizer-section-heading"><div><p className="eyebrow">GET STARTED</p><h2 id="create-organization-title">Create an organization</h2></div></div>
        <form className="organizer-form" onSubmit={submit}>
          <label>Organization name<input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={160} placeholder="e.g. Osogbo Live Events" /></label>
          <p className="organizer-help">You will become the organization owner. You can apply for organizer access after creating it.</p>
          {createMutation.isError && <p className="auth-error" role="alert">{queryErrorMessage(createMutation.error)}</p>}
          <button type="submit" disabled={createMutation.isPending || name.trim().length < 2}>{createMutation.isPending ? "Creating…" : "Create organization"}</button>
        </form>
      </section>

      <section className="organizer-next-step">
        <div><p className="eyebrow">NEXT STEP</p><h2>Apply for organizer access</h2><p>Submit a short description of what your organization plans to organize. A website is optional.</p></div>
        <Link to="/organizer/applications">View applications <span aria-hidden="true">↗</span></Link>
      </section>
    </section>
  );
}

function ApplicationCard({
  organization,
  application,
  onSubmit,
  pending,
  error,
}: {
  organization: Organization;
  application?: OrganizerApplication;
  onSubmit: (input: { organizationId: string; applicationMessage: string; websiteUrl?: string }) => void;
  pending: boolean;
  error: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [formError, setFormError] = useState("");
  const role = organization.memberships[0]?.role;
  const isOwner = role === "OWNER";
  const mayApply = !application || canResubmit(application.status);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const applicationMessage = message.trim();
    const website = websiteUrl.trim();
    if (applicationMessage.length < 20) {
      setFormError("Describe your organization in at least 20 characters.");
      return;
    }
    if (website) {
      try {
        const parsed = new URL(website);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Invalid protocol");
      } catch {
        setFormError("Enter a valid HTTP or HTTPS website address.");
        return;
      }
    }
    setFormError("");
    onSubmit({
      organizationId: organization.id,
      applicationMessage,
      ...(website ? { websiteUrl: website } : {}),
    });
  }

  return (
    <article className="organizer-application-card">
      <div className="organizer-application-heading">
        <div><h3>{organization.name}</h3><p>{organization.slug}</p></div>
        <OrganizationRole organization={organization} />
      </div>

      {application && (
        <div className="organizer-application-status">
          <span className={`application-status status-${application.status.toLowerCase().replaceAll("_", "-")}`}>{applicationStatusLabel(application.status)}</span>
          <span>Submitted {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(application.submittedAt))}</span>
          {application.decisionReason && <p>{application.decisionReason}</p>}
        </div>
      )}

      {!isOwner && <p className="organizer-help">Only an active organization owner can submit an organizer application.</p>}

      {isOwner && mayApply && !expanded && (
        <button className="button-secondary" type="button" onClick={() => setExpanded(true)}>
          {application ? "Submit a new application" : "Apply for organizer access"}
        </button>
      )}

      {isOwner && application && !mayApply && application.status === "APPROVED" && (
        <p className="organizer-approved-note">This organization has organizer approval. Event publishing is still subject to backend event eligibility and moderation rules.</p>
      )}

      {isOwner && mayApply && expanded && (
        <form className="organizer-form application-form" onSubmit={submit}>
          <label>What does your organization organize?<textarea value={message} onChange={(event) => setMessage(event.target.value)} required minLength={20} maxLength={2000} rows={5} placeholder="Tell us about the events or experiences your organization plans to organize." /></label>
          <label>Organization website <span className="optional-label">Optional</span><input type="url" value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} maxLength={500} placeholder="https://example.com" /></label>
          <p className="organizer-help">This is a lightweight application. No business registration documents are requested in this flow.</p>
          {(formError || error) && <p className="auth-error" role="alert">{formError || error}</p>}
          <div className="organizer-form-actions">
            <button type="submit" disabled={pending}>{pending ? "Submitting…" : "Submit application"}</button>
            <button className="button-secondary" type="button" onClick={() => { setExpanded(false); setFormError(""); }}>Cancel</button>
          </div>
        </form>
      )}
    </article>
  );
}

export function OrganizerApplicationsPage() {
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";
  const queryClient = useQueryClient();
  const organizations = useQuery({
    queryKey: organizationsKey(userId),
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view your organizations.");
      return getMyOrganizations(accessToken);
    },
    enabled: Boolean(accessToken),
  });
  const applications = useQuery({
    queryKey: applicationsKey(userId),
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to view organizer applications.");
      return getMyOrganizerApplications(accessToken);
    },
    enabled: Boolean(accessToken),
  });
  const submitMutation = useMutation({
    mutationFn: (input: { organizationId: string; applicationMessage: string; websiteUrl?: string }) => {
      if (!accessToken) throw new Error("Sign in to submit an organizer application.");
      return submitOrganizerApplication(accessToken, input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: applicationsKey(userId) });
    },
  });

  const submitError = submitMutation.isError ? queryErrorMessage(submitMutation.error) : "";

  return (
    <section className="organizer-page">
      <header className="organizer-page-heading">
        <p className="eyebrow">ORGANIZER ONBOARDING</p>
        <h1>Apply to organize.</h1>
        <p>Choose an organization you own and tell us what it plans to organize. The application is lightweight; a website is optional.</p>
      </header>

      {(organizations.isPending || applications.isPending) && <p className="state-message">Loading your organizations and applications…</p>}
      {(organizations.isError || applications.isError) && <div className="state-panel"><h2>Application information could not be loaded</h2><p>{queryErrorMessage(organizations.error ?? applications.error)}</p><button type="button" onClick={() => { void organizations.refetch(); void applications.refetch(); }}>Try again</button></div>}

      {organizations.isSuccess && applications.isSuccess && organizations.data.length === 0 && (
        <div className="state-panel"><h2>Create an organization first</h2><p>Organizer applications are submitted by organization owners.</p><Link to="/organizer">Create an organization</Link></div>
      )}

      {organizations.isSuccess && applications.isSuccess && organizations.data.length > 0 && (
        <div className="organizer-application-list">
          {organizations.data.map((organization) => {
            const application = applications.data.find((item) => item.organizationId === organization.id);
            return <ApplicationCard key={organization.id} organization={organization} application={application} onSubmit={(input) => submitMutation.mutate(input)} pending={submitMutation.isPending} error={submitError} />;
          })}
        </div>
      )}
    </section>
  );
}
