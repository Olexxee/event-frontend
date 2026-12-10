import { useAuth } from "../../app/providers/AuthProvider";

type AdminModule = {
  title: string;
  description: string;
  permission?: string;
  state: "api-ready" | "backend-gap" | "not-ready";
  stateLabel: string;
};

const modules: AdminModule[] = [
  {
    title: "Organizer applications",
    description: "Review and decide organizer applications. The backend review API exists; the Admin review interface is not connected yet.",
    permission: "platform:organizers:review",
    state: "api-ready",
    stateLabel: "API available · UI pending",
  },
  {
    title: "Vybe provider applications",
    description: "Review provider applications and approval status. The backend review API exists; the Admin review interface is not connected yet.",
    permission: "platform:vybe:providers:review",
    state: "api-ready",
    stateLabel: "API available · UI pending",
  },
  {
    title: "Event moderation",
    description: "A moderation queue and decision endpoint are still required. No moderation actions are exposed here.",
    permission: "platform:moderation:manage",
    state: "backend-gap",
    stateLabel: "Backend work required",
  },
  {
    title: "Event access interventions",
    description: "Backend intervention routes exist. The Admin interface, reason capture and audit presentation are not connected yet.",
    permission: "platform:events:access:intervene",
    state: "api-ready",
    stateLabel: "API available · UI pending",
  },
  {
    title: "Reservation recovery",
    description: "Backend dead-letter reservation listing and retry routes exist. The Admin interface is not connected yet.",
    permission: "platform:commerce:reservation-recover",
    state: "api-ready",
    stateLabel: "API available · UI pending",
  },
  {
    title: "Audit history",
    description: "The append-only audit model exists, but a permission-scoped read and search API is not yet available.",
    state: "backend-gap",
    stateLabel: "Read API required",
  },
  {
    title: "Role governance",
    description: "Role assignment and first-super-admin recovery safeguards are not verified. Role changes are intentionally unavailable.",
    permission: "platform:roles:manage",
    state: "not-ready",
    stateLabel: "Safeguards required",
  },
];

export function AdminOverviewPage() {
  const { user } = useAuth();

  if (!user) return null;

  const visibleModules = modules.filter(
    (module) => !module.permission || user.permissions.includes(module.permission),
  );

  return (
    <section className="admin-overview">
      <p className="eyebrow">PLATFORM CONTROL</p>
      <h1>Admin overview</h1>
      <p className="admin-overview-intro">
        A platform-level workspace for operational review and controlled
        interventions. Organizer tools remain separate from platform
        administration.
      </p>

      <div className="admin-readonly-note" role="note">
        This first release is a read-only foundation. It does not display
        unverified queue counts or fabricated activity. Review interfaces,
        moderation controls and intervention workflows will be connected only
        after their backend contracts and audit requirements are verified.
      </div>

      <section aria-labelledby="admin-access-heading">
        <div className="admin-section-heading">
          <h2 id="admin-access-heading">Your platform access</h2>
          <p>Resolved by the server for this session</p>
        </div>
        <div className="admin-role-list" aria-label="Assigned platform roles">
          {user.platformRoles.length > 0 ? user.platformRoles.map((role) => (
            <span className="admin-role-chip" key={role}>{role.replaceAll("_", " ")}</span>
          )) : <span className="admin-empty-access">No platform roles assigned.</span>}
        </div>
      </section>

      <section aria-labelledby="admin-modules-heading">
        <div className="admin-section-heading">
          <h2 id="admin-modules-heading">Platform modules</h2>
          <p>{visibleModules.length} capabilities visible to this account</p>
        </div>
        <div className="admin-module-grid">
          {visibleModules.map((module) => (
            <article className="admin-module-card" key={module.title}>
              <h3>{module.title}</h3>
              <p>{module.description}</p>
              <span className={module.state === "api-ready" ? "admin-module-status is-enabled" : "admin-module-status"}>
                {module.stateLabel}
              </span>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
