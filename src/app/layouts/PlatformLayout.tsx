import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

export function PlatformLayout() {
  const { status, user } = useAuth();
  return (
    <div className="app-frame">
      <header className="app-header">
        <NavLink className="wordmark" to="/" aria-label="Events home">
          <span className="wordmark-mark">e</span>
          <span>events<span className="wordmark-period">.</span></span>
        </NavLink>
        <nav className="platform-nav" aria-label="Main navigation">
          <NavLink to="/events">Events</NavLink><NavLink to="/vybe">Vybe</NavLink><NavLink to="/connect">Connect</NavLink>
        </nav>
        <div className="header-actions">
          <NavLink className="organizer-entry" to="/organizer">Organizer workspace</NavLink>
          {status === "authenticated" ? <NavLink className="account-entry" to="/account">{user.profile?.displayName || "Account"}</NavLink>
            : status === "loading" ? <span className="account-loading">Restoring…</span>
              : status === "unavailable" ? <NavLink className="account-entry" to="/login">Retry session</NavLink>
                : <NavLink className="account-entry" to="/login">Sign in</NavLink>}
        </div>
      </header>
      <main className="app-content"><Outlet /></main>
      <footer className="app-footer"><span>Events platform</span><span>Made for real-world experiences.</span></footer>
    </div>
  );
}
