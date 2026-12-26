import { NavLink } from "react-router";
import {
  Send,
  House,
  History,
  Clock3,
  Settings,
  LogOut,
  ChevronUp,
} from "lucide-react";

import "../styles/sidebar.css";

function Sidebar({ user, onLogout, onOpenSettings }) {
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <Send size={26} />
        <h1>PrepPilot</h1>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" end className="sidebar-link">
          <House size={20} />
          Home
        </NavLink>

        <NavLink to="/past-interviews" className="sidebar-link">
          <History size={20} />
          Past Interviews
        </NavLink>

        <NavLink to="/incomplete-interviews" className="sidebar-link">
          <Clock3 size={20} />
          Incomplete Interviews
        </NavLink>
      </nav>

      <details className="sidebar-profile">
        <summary className="profile-button">
          <div className="profile-avatar">{initials}</div>

          <div className="profile-info">
            <h4>{user.name}</h4>
            <p>{user.email}</p>
          </div>

          <ChevronUp size={18} />
        </summary>

        <div className="profile-menu">
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.closest("details").open = false;
              onOpenSettings();
            }}
          >
            <Settings size={18} />
            Account Settings
          </button>

          <button type="button" className="profile-logout" onClick={onLogout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </details>
    </aside>
  );
}

export default Sidebar;
