import React, { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { tr } from "../lib/i18n";

export function AppLayout() {
  const { session, authReady, profile, plan, isStaff, locale, signOut } = useApp();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="container center-card">
        <p className="muted">{tr(locale, "loading")}</p>
      </div>
    );
  }

  if (!session) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/connexion?next=${next}`} replace />;
  }

  const navItems = [
    { to: "/app", label: tr(locale, "nav_dashboard"), end: true },
    { to: "/app/trades", label: tr(locale, "nav_trades") },
    { to: "/app/trades/nouveau", label: "+ " + tr(locale, "nav_new_trade") },
    { to: "/app/journaux", label: tr(locale, "nav_journals") },
    { to: "/app/modeles", label: tr(locale, "nav_templates") },
    { to: "/app/import", label: tr(locale, "nav_import"), pro: true },
    { to: "/app/rapports", label: tr(locale, "nav_reports"), pro: true },
    { to: "/app/compte", label: tr(locale, "nav_account") },
    { to: "/app/aide", label: tr(locale, "nav_help") },
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="sidebar-top">
          <Link to="/app" className="brand-link" onClick={() => setMenuOpen(false)}>
            <img src="/logo.png" alt="PulseJournal" width="26" height="26" className="brand-logo" />
            <span>PulseJournal</span>
          </Link>
          <span className={`badge ${plan?.pro ? "badge-pro" : "badge-free"}`}>
            {plan?.pro ? tr(locale, "pro_badge") : tr(locale, "free_badge")}
          </span>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <span>{item.label}</span>
              {item.pro && !plan?.pro && <span className="pill-pro">PRO</span>}
            </NavLink>
          ))}
          {isStaff && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <span>{tr(locale, "nav_admin")}</span>
            </NavLink>
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-mini">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="avatar-sm" />
            ) : (
              <div className="avatar-sm avatar-fallback">
                {(profile?.display_name || session.user.email || "T").charAt(0).toUpperCase()}
              </div>
            )}
            <div className="user-meta">
              <div className="user-name">{profile?.display_name || "Trader"}</div>
              <div className="muted tiny">
                {session.user.email?.endsWith("@accounts.pulsejournal.invalid")
                  ? session.user.email.split("@")[0]
                  : session.user.email}
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm full" onClick={signOut}>
            {tr(locale, "nav_logout")}
          </button>
        </div>
      </aside>

      <div className="app-content">
        <header className="mobile-bar">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Menu"
          >
            ☰
          </button>
          <span className="brand-link">PulseJournal</span>
          <Link to="/app/trades/nouveau" className="btn btn-primary btn-sm">
            + Trade
          </Link>
        </header>
        <main className="app-main">
          <Outlet />
        </main>
      </div>
      {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} />}
    </div>
  );
}
