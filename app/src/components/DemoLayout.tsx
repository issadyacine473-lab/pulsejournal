import { Outlet } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { pick, tr } from "../lib/i18n";
import { AppShell } from "./AppShell";

export function DemoLayout() {
  const { locale, setLocale, session } = useApp();
  return (
    <AppShell
      base="/demo"
      addTo="/inscription"
      label={<span className="demo-label">{pick(locale, "Démo", "Demo")}</span>}
      menuTitle={pick(locale, "Démonstration", "Demonstration")}
      menuItems={[
        session
          ? { to: "/app", label: tr(locale, "nav_open_app"), icon: "book" }
          : { to: "/inscription", label: tr(locale, "nav_signup"), icon: "user" },
        { to: "/tarifs", label: tr(locale, "nav_pricing"), icon: "star" },
        { to: "/connexion", label: tr(locale, "nav_login") },
        { to: "/", label: pick(locale, "Quitter la démo", "Leave the demo") },
      ]}
      menuFooter={
        <>
          <p className="muted small">
            {pick(
              locale,
              "Données fictives, en lecture seule. Rien n’est transféré vers ton compte.",
              "Fictional, read-only data. Nothing is transferred to your account.",
            )}
          </p>
          <button type="button" onClick={() => setLocale(locale === "fr" ? "en" : "fr")}>
            {locale === "fr" ? "English" : "Français"}
          </button>
        </>
      }
    >
      <Outlet />
    </AppShell>
  );
}
