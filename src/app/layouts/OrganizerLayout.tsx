import { NavLink, Outlet } from "react-router-dom";

export function OrganizerLayout() {
  return (
    <div className="organizer-frame">
      <a className="skip-link" href="#organizer-main">Skip to content</a>
      <header className="organizer-header">
        <NavLink className="wordmark" to="/" aria-label="Events home">
          <span className="wordmark-mark" aria-hidden="true">e</span>
          <span>events<span className="wordmark-period">.</span></span>
        </NavLink>
        <span className="workspace-label">ORGANIZER WORKSPACE</span>
        <NavLink className="organizer-back-link" to="/events"><span aria-hidden="true">←</span> Back to platform</NavLink>
      </header>
      <div className="organizer-body">
        <aside className="organizer-sidebar" aria-label="Organizer navigation">
          <p className="organizer-sidebar-label">YOUR WORKSPACE</p>
          <NavLink end to="/organizer" className={({ isActive }) => isActive ? "organizer-nav-link is-active" : "organizer-nav-link"}>
            <span aria-hidden="true">▦</span> Organizations
          </NavLink>
          <NavLink to="/organizer/applications" className={({ isActive }) => isActive ? "organizer-nav-link is-active" : "organizer-nav-link"}>
            <span aria-hidden="true">↗</span> Applications
          </NavLink>
          <div className="organizer-sidebar-note">
            <span>✳</span>
            <p>Good things happen when people bring people together.</p>
          </div>
        </aside>
        <main className="organizer-content" id="organizer-main"><Outlet /></main>
      </div>
    </div>
  );
}
