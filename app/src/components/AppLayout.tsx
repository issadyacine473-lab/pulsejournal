import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { pick, tr } from "../lib/i18n";
import { AppShell, type MenuItem } from "./AppShell";
import { Icon } from "./Icon";

/** These pages lay themselves out; the others share the centered column. */
const OWN_LAYOUT = new Set(["/app", "/app/calendrier", "/app/analyses", "/app/trades"]);

export function AppLayout() {
  const { session, authReady, profile, plan, isStaff, locale, signOut } = useApp();
  const location = useLocation();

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

  const pro = Boolean(plan?.pro);
  const email = session.user.email ?? "";
  const account = email.endsWith("@accounts.pulsejournal.invalid") ? email.split("@")[0] : email;

  const items: MenuItem[] = [
    { to: "/app/journaux", label: pick(locale, "Mes journaux", "My journals"), icon: "book" },
    { to: "/app/rapports", label: tr(locale, "nav_reports"), icon: "file", pro: !pro },
    { to: "/app/modeles", label: tr(locale, "nav_templates"), icon: "copy" },
    { to: "/app/import", label: tr(locale, "nav_import"), icon: "upload", pro: !pro },
    { to: "/app/compte", label: tr(locale, "nav_account"), icon: "user" },
    { to: "/app/aide", label: tr(locale, "nav_help"), icon: "help" },
    { to: "/app/trades/nouveau", label: pick(locale, "Ajouter une opération", "Add a trade"), icon: "plus" },
  ];
  if (isStaff) items.push({ to: "/admin", label: tr(locale, "nav_admin"), icon: "shield" });

  const path = location.pathname.replace(/\/+$/, "");
  return (
    <AppShell
      base="/app"
      addTo="/app/trades/nouveau"
      label={
        <span className={`badge ${pro ? "badge-pro" : "badge-free"}`}>
          {tr(locale, pro ? "pro_badge" : "free_badge")}
        </span>
      }
      menuTitle={profile?.display_name || "Trader"}
      menuItems={items}
      menuFooter={
        <>
          <p className="muted small">{account}</p>
          <button type="button" onClick={() => void signOut()}>
            <Icon name="logout" /> {tr(locale, "nav_logout")}
          </button>
        </>
      }
    >
      {OWN_LAYOUT.has(path) ? (
        <Outlet />
      ) : (
        <div className="wrap page">
          <Outlet />
        </div>
      )}
    </AppShell>
  );
}
