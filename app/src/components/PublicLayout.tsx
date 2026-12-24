import { Link, Outlet } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { pick, tr } from "../lib/i18n";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

export function PublicLayout() {
  const { session, locale, setLocale } = useApp();

  return (
    <div className="pub-shell">
      <header className="pub-header">
        <Link to="/" className="logo">
          <Logo />
        </Link>
        <nav className="pub-links" aria-label={pick(locale, "Navigation", "Navigation")}>
          <button
            type="button"
            onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
            aria-label={pick(locale, "Switch to English", "Passer en français")}
          >
            {locale === "fr" ? "EN" : "FR"}
          </button>
          <Link to="/#apercu" className="wide-only">
            {pick(locale, "Aperçu", "Preview")}
          </Link>
          <Link to="/tarifs">{tr(locale, "nav_pricing")}</Link>
          {session ? (
            <Link to="/app" className="create-btn always">
              {tr(locale, "nav_open_app")}
            </Link>
          ) : (
            <>
              <Link to="/connexion">{tr(locale, "nav_login")}</Link>
              <Link to="/inscription" className="create-btn">
                {tr(locale, "nav_signup")}
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="pub-main">
        <Outlet />
      </main>

      <footer className="signoff">
        <Link to="/" className="logo">
          <Logo />
        </Link>
        <div className="footer-links">
          <Link to="/tarifs">{tr(locale, "footer_pricing")}</Link>
          <Link to="/cgu">{tr(locale, "footer_terms")}</Link>
          <Link to="/confidentialite">{tr(locale, "footer_privacy")}</Link>
          <Link to="/mentions-legales">{tr(locale, "footer_legal")}</Link>
        </div>
        <Link to="/demo">
          {pick(locale, "Ouvrir la démo", "Open the demo")} <Icon name="arrow-right" />
        </Link>
      </footer>
    </div>
  );
}
