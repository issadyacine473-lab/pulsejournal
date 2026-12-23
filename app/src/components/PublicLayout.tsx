import React from "react";
import { Link, Outlet } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { tr } from "../lib/i18n";

export function PublicLayout() {
  const { session, locale, setLocale } = useApp();

  return (
    <div className="pub-shell">
      <header className="pub-header">
        <div className="container pub-nav">
          <Link to="/" className="brand-link">
            <img src="/logo.png" alt="PulseJournal" width="28" height="28" className="brand-logo" />
            <span>{tr(locale, "brand")}</span>
          </Link>
          <nav className="pub-links">
            <Link to="/#fonctionnalites">{tr(locale, "nav_features")}</Link>
            <Link to="/tarifs">{tr(locale, "nav_pricing")}</Link>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
              aria-label="Changer de langue"
            >
              {locale === "fr" ? "EN" : "FR"}
            </button>
            {session ? (
              <Link to="/app" className="btn btn-primary btn-sm">
                {tr(locale, "nav_open_app")}
              </Link>
            ) : (
              <>
                <Link to="/connexion" className="btn btn-ghost btn-sm">
                  {tr(locale, "nav_login")}
                </Link>
                <Link to="/inscription" className="btn btn-primary btn-sm">
                  {tr(locale, "nav_signup")}
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="pub-main">
        <Outlet />
      </main>

      <footer className="pub-footer">
        <div className="container footer-inner">
          <div>
            <div className="brand-link">
              <img src="/logo.png" alt="" width="22" height="22" className="brand-logo" />
              <span>PulseJournal</span>
            </div>
            <p className="muted small">{tr(locale, "footer_tagline")}</p>
          </div>
          <div className="footer-links">
            <Link to="/tarifs">{tr(locale, "footer_pricing")}</Link>
            <Link to="/cgu">{tr(locale, "footer_terms")}</Link>
            <Link to="/confidentialite">{tr(locale, "footer_privacy")}</Link>
            <Link to="/mentions-legales">{tr(locale, "footer_legal")}</Link>
          </div>
          <p className="muted small">© {new Date().getFullYear()} PulseJournal</p>
        </div>
      </footer>
    </div>
  );
}
