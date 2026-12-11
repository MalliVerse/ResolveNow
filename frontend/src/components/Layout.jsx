import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import Icon from "./Icon";
import NotificationBell from "./NotificationBell";
import { basePath, initials, session } from "../utils/format";

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const { role, name } = session();
  const prefix = basePath(role);
  const isAdmin = role === "ADMIN";

  const links = [
    { to: prefix, label: "Dashboard", icon: "dashboard", end: true },
    { to: `${prefix}/complaints`, label: isAdmin ? "All complaints" : "My complaints", icon: "list" },
    ...(isAdmin ? [] : [{ to: `${prefix}/new`, label: "New complaint", icon: "plus" }]),
    { to: `${prefix}/notifications`, label: "Notifications", icon: "bell" },
  ];

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    navigate(`${prefix}/complaints${query ? `?q=${encodeURIComponent(query)}` : ""}`);
    setMenuOpen(false);
  };

  return (
    <div className="app">
      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} />}

      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">
            <Icon name="check" size={18} />
          </span>
          <span>ResolveNow</span>
        </div>

        <nav>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon name={link.icon} />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="user-chip">
            <span className="avatar">{initials(name)}</span>
            <div>
              <strong>{name}</strong>
              <span>{isAdmin ? "Administrator" : "Employee"}</span>
            </div>
          </div>
          <button className="nav-link logout" onClick={logout}>
            <Icon name="logout" />
            Log out
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Icon name="menu" size={22} />
          </button>

          <form className="topbar-search" onSubmit={submitSearch} role="search">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search complaints by title, text or #ID"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search complaints"
            />
          </form>

          <div className="topbar-right">
            <NotificationBell />
            <span className="avatar small-avatar" title={name}>
              {initials(name)}
            </span>
          </div>
        </header>

        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
