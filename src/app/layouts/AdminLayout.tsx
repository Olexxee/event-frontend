import { NavLink, Outlet, Link } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

export function AdminLayout() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="admin-frame">
      <header className="admin-header">
        <Link className="admin-brand" to="/admin">
          <span className="admin-brand-mark" aria-hidden="true">e</span>
          <span>Platform Admin</span>
        </Link>
        <div className="admin-header-meta">
          <span>{user.email}</span>
          <Link to="/">Exit Admin</Link>
        </div>
      </header>

      <div className="admin-body">
        <nav className="admin-sidebar" aria-label="Admin navigation">
          <NavLink to="/admin" end>
            Overview
          </NavLink>
          {user.permissions.includes("platform:organizers:review") || user.permissions.includes("platform:vybe:providers:review") ? <NavLink to="/admin/reviews">Application reviews</NavLink> : null}
          {user.permissions.includes("platform:vybe:providers:review") ? <NavLink to="/admin/vybe-showcase">Showcase moderation</NavLink> : null}
        </nav>
        <main className="admin-main" id="admin-main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
