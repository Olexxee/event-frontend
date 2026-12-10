import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

export function OrganizerLayout() {
  const location = useLocation();
  const auth = useAuth();
  const accountLabel = auth.status === "authenticated" ? auth.user.profile?.displayName || "Account" : "Account";
  const [navigationOpen, setNavigationOpen] = useState(false);

  useEffect(() => {
    setNavigationOpen(false);
  }, [location.pathname]);

  return (
    <div className="organizer-frame">
      <a className="skip-link" href="#organizer-main">Skip to content</a>
      <header className="organizer-header">
        <NavLink className="wordmark" to="/" aria-label="Events home">
          <span className="wordmark-mark" aria-hidden="true">e</span>
          <span>events<span className="wordmark-period">.</span></span>
        </NavLink>
        <span className="workspace-label">ORGANIZER WORKSPACE</span>
        <div className="organizer-header-actions"><NavLink className="organizer-account-link" to="/account" aria-label="Open account settings">{accountLabel}<span>Account & settings</span></NavLink><NavLink className="organizer-back-link" to="/events"><span aria-hidden="true">←</span> Back to platform</NavLink></div>
        <button className="organizer-navigation-toggle" type="button" aria-expanded={navigationOpen} aria-controls="organizer-workspace-navigation" onClick={() => setNavigationOpen((open) => !open)}>
          <span aria-hidden="true">☰</span><span className="sr-only">Toggle organizer navigation</span>
        </button>
      </header>
      <div className="organizer-body">
        {navigationOpen && <button className="organizer-navigation-backdrop" type="button" aria-label="Close organizer navigation" onClick={() => setNavigationOpen(false)} />}
        <aside id="organizer-workspace-navigation" className={navigationOpen ? "organizer-sidebar is-open" : "organizer-sidebar"} aria-label="Organizer navigation">
          <p className="organizer-sidebar-label">YOUR WORKSPACE</p>
          <NavLink end to="/organizer" className={({ isActive }) => isActive ? "organizer-nav-link is-active" : "organizer-nav-link"}>
            <span aria-hidden="true">▦</span> Organizations
          </NavLink>
          <NavLink to="/organizer/applications" className={({ isActive }) => isActive ? "organizer-nav-link is-active" : "organizer-nav-link"}>
            <span aria-hidden="true">↗</span> Applications
          </NavLink>
          <div className="organizer-sidebar-note">
            <span aria-hidden="true">✳</span>
            <p>Good things happen when people bring people together.</p>
          </div>
        </aside>
        <main className="organizer-content" id="organizer-main"><Outlet /></main>
      </div>
    </div>
  );
}
