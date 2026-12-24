import { Link, Outlet } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { pick, tr } from "../lib/i18n";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

export function AuthLayout() {
  const { locale } = useApp();
  return (
    <main className="access">
      <section className="cover">
        <Link to="/" className="logo">
          <Logo />
        </Link>
        <p className="cover-title">
          {pick(locale, "Ton journal", "Your trading")}
          <br />
          {pick(locale, "de trading.", "journal.")}
        </p>
      </section>
      <section className="auth-panel">
        <Link to="/" className="back">
          <Icon name="arrow-left" /> {tr(locale, "back")}
        </Link>
        <Outlet />
      </section>
    </main>
  );
}
