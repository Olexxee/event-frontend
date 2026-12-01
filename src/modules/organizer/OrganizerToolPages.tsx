import { Link, useOutletContext, useParams } from "react-router-dom";
import type { Organization } from "./organizer.api";
import { OrganizationBrandingManager } from "./OrganizationBrandingManager";

type ToolKey = "access" | "ticketing" | "operations" | "settings";

const toolContent: Record<ToolKey, {
  eyebrow: string;
  title: string;
  description: string;
  backend: string;
  frontend: string;
  available: string[];
  waiting: string[];
  next: string;
}> = {
  access: {
    eyebrow: "GUESTS & ACCESS",
    title: "Control who can access your event.",
    description: "Review access requests and manage invitations without confusing an access grant with a ticket or confirmed admission.",
    backend: "Backend foundation exists",
    frontend: "Organizer interface and endpoint integration pending",
    available: [
      "Event-scoped access requests and organizer decisions",
      "Invitation acceptance and access grants",
      "Grant revocation and decision audit foundations",
    ],
    waiting: [
      "Connect the review queue to the verified production API contract",
      "Invitation creation and delivery states in the organizer UI",
      "Clear separation between access approval and ticket ownership",
    ],
    next: "This section will use the existing Event Access service. It will not create a separate guest-list or attendee database.",
  },
  ticketing: {
    eyebrow: "TICKETING",
    title: "Prepare your event's ticket catalogue.",
    description: "Ticket types and inventory are separate from access approval, orders, payment confirmation and issued admission credentials.",
    backend: "Catalogue and inventory-hold foundations exist",
    frontend: "Organizer catalogue interface pending",
    available: [
      "Ticket-type and immutable version foundations",
      "Concurrency-safe inventory holds",
    ],
    waiting: [
      "Organizer ticket-type configuration and inventory overview",
      "Commerce order coordination and free-registration policy",
      "Verified payment integration, ticket issuance and customer delivery",
      "QR credentials, transfers and admission check-in",
    ],
    next: "Checkout and payment are intentionally excluded from this slice. No sales, revenue or attendance figures will be shown until their source systems exist.",
  },
  operations: {
    eyebrow: "EVENT OPERATIONS",
    title: "Run event day with controlled access.",
    description: "Event staff should receive only the permissions required for the event they are assigned to.",
    backend: "Event-scoped staff and admission workflows not yet implemented",
    frontend: "Placeholder only",
    available: [],
    waiting: [
      "Assign and revoke event-scoped staff",
      "Online QR validation and duplicate-scan prevention",
      "Admission activity log and attendance summary",
      "Audited manual-admission exception policy",
    ],
    next: "Organization membership alone will never grant scanner access. Staff authority must be explicit, scoped and revocable.",
  },
  settings: {
    eyebrow: "ORGANIZATION SETTINGS",
    title: "Manage your organization.",
    description: "Keep organization identity, membership and operational permissions in one place.",
    backend: "Organization identity, branding attachments and membership foundations exist",
    frontend: "Branding manager integrated; profile and member-management interface pending",
    available: [
      "Organization creation and membership context",
      "Owner, admin and member role resolution",
      "Organization switching",
      "Upload and replace organization logo and cover image",
    ],
    waiting: [
      "Edit organization profile and public contact details",
      "Invite members, remove members and change roles",
      "Organization activity history and settings audit",
    ],
    next: "Organization roles and event-specific staff permissions remain separate. We will not expose controls until the backend authorizes them.",
  },
};

export function OrganizerToolPage({ tool }: { tool: ToolKey }) {
  const { organization } = useOutletContext<{ organization: Organization }>();
  const { organizationId = "" } = useParams();
  const content = toolContent[tool];

  return (
    <section className="organizer-tool-page">
      <header className="organizer-tool-heading">
        <p className="eyebrow">{content.eyebrow}</p>
        <h2>{content.title}</h2>
        <p>{content.description}</p>
      </header>

      <section className="organizer-tool-status" aria-label="Implementation status">
        <div>
          <span className="organizer-tool-status-label">Backend</span>
          <strong>{content.backend}</strong>
        </div>
        <div>
          <span className="organizer-tool-status-label">Workspace</span>
          <strong>{content.frontend}</strong>
        </div>
      </section>

      {tool === "settings" && <OrganizationBrandingManager organizationId={organization.id} />}

      {content.available.length > 0 && (
        <section className="organizer-tool-section">
          <p className="eyebrow">EXISTING FOUNDATION</p>
          <h3>What is already supported</h3>
          <ul>{content.available.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      )}

      <section className="organizer-tool-section">
        <p className="eyebrow">IMPLEMENTATION QUEUE</p>
        <h3>What remains</h3>
        <ul>{content.waiting.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>

      <p className="organizer-tool-note">{content.next}</p>
      <div className="organizer-tool-actions">
        <Link to={`/organizer/${encodeURIComponent(organizationId)}`}>Back to {organization.name} events</Link>
      </div>
    </section>
  );
}
