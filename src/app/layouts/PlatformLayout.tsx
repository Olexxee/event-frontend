import { NavLink, Outlet } from "react-router-dom";

export function PlatformLayout() {
  return (
    <div className="app-frame">
      <header className="app-header">
        <NavLink className="wordmark" to="/" aria-label="Events home">
          <span className="wordmark-mark">e</span>
          <span>events<span className="wordmark-period">.</span></span>
        </NavLink>
        <nav className="platform-nav" aria-label="Main navigation">
          <NavLink to="/events">Events</NavLink>
          <NavLink to="/vybe">Vybe</NavLink>
          <NavLink to="/connect">Connect</NavLink>
        </nav>
        <NavLink className="organizer-entry" to="/organizer">Organizer workspace</NavLink>
      </header>
      <main className="app-content"><Outlet /></main>
      <footer className="app-footer">
        <span>Events platform</span>
        <span>Made for real-world experiences.</span>
      </footer>
    </div>
  );
}
