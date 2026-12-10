import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

export function PlatformLayout() {
  const { status, user } = useAuth();
  const canAccessAdmin = status === "authenticated" && user.permissions.includes("platform:admin:read");

  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="app-header">
        <NavLink className="wordmark" to="/" aria-label="Events home">
          <span className="wordmark-mark" aria-hidden="true">e</span>
          <span>events<span className="wordmark-period">.</span></span>
        </NavLink>

        <nav className="platform-nav" aria-label="Main navigation">
          <NavLink to="/events" className={({ isActive }) => isActive ? "platform-nav-link is-active events-link" : "platform-nav-link events-link"}>Events</NavLink>
          <NavLink to="/vybe" className={({ isActive }) => isActive ? "platform-nav-link is-active vybe-link" : "platform-nav-link vybe-link"}>Vybe</NavLink>
          <NavLink to="/connect" className={({ isActive }) => isActive ? "platform-nav-link is-active connect-link" : "platform-nav-link connect-link"}>Connect</NavLink>
        </nav>

        <div className="header-actions">
          {canAccessAdmin ? <NavLink className="organizer-entry" to="/admin">Admin</NavLink> : null}
          <NavLink className="organizer-entry" to="/organizer">For organizers</NavLink>
          {status === "authenticated" ? (
            <NavLink className="account-entry" to="/account">{user.profile?.displayName || "Account"}</NavLink>
          ) : status === "loading" ? (
            <span className="account-loading" role="status">Restoring…</span>
          ) : status === "unavailable" ? (
            <NavLink className="account-entry" to="/login">Retry session</NavLink>
          ) : (
            <NavLink className="account-entry" to="/login">Sign in</NavLink>
          )}
        </div>
      </header>

      <main className="app-content" id="main-content">
        <Outlet />
      </main>

      <footer className="app-footer">
        <span className="footer-brand">events<span>.</span></span>
        <span>Made for real-world experiences.</span>
        <span className="footer-modules">EVENTS <i /> VYBE <i /> CONNECT</span>
      </footer>
    </div>
  );
}
