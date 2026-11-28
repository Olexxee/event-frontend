import { NavLink, Outlet } from "react-router-dom";

export function OrganizerLayout() {
  return (
    <div className="organizer-frame">
      <header className="organizer-header">
        <NavLink className="wordmark" to="/">
          <span className="wordmark-mark">e</span>
          <span>events<span className="wordmark-period">.</span></span>
        </NavLink>
        <span className="workspace-label">ORGANIZER WORKSPACE</span>
        <NavLink to="/events">Back to platform</NavLink>
      </header>
      <div className="organizer-body">
        <aside className="organizer-sidebar" aria-label="Organizer navigation">
          <NavLink end to="/organizer">Overview</NavLink>
          <span className="nav-disabled">My events · coming later</span>
          <span className="nav-disabled">Applications · coming later</span>
        </aside>
        <main className="organizer-content"><Outlet /></main>
      </div>
    </div>
  );
}
