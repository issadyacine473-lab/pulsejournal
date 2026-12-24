import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { pick, tr } from "../lib/i18n";
import { Icon, type IconName } from "./Icon";
import { Logo } from "./Logo";
import { Dialog, SidePanel } from "./SidePanel";

export interface MenuItem {
  to: string;
  label: string;
  icon?: IconName;
  pro?: boolean;
}

function Finder({
  items,
  journalPath,
  onClose,
}: {
  items: MenuItem[];
  journalPath: string;
  onClose: () => void;
}) {
  const { locale } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const q = query.trim();
  const matches = items.filter((i) => i.label.toLowerCase().includes(q.toLowerCase()));
  const rows: MenuItem[] = q
    ? [
        ...matches,
        {
          to: `${journalPath}?q=${encodeURIComponent(q)}`,
          label: pick(locale, `Chercher « ${q} » dans le journal`, `Search “${q}” in the journal`),
          icon: "search",
        },
      ]
    : matches;
  const open = (row?: MenuItem) => {
    if (!row) return;
    onClose();
    navigate(row.to);
  };

  return (
    <Dialog className="finder" label={pick(locale, "Recherche", "Search")} onClose={onClose}>
      <form
        className="finder-body"
        onSubmit={(e) => {
          e.preventDefault();
          open(rows[index]);
        }}
      >
        <div className="search-field">
          <Icon name="search" />
          <input
            autoFocus
            value={query}
            aria-label={pick(locale, "Page ou actif", "Page or asset")}
            placeholder={pick(locale, "Page ou actif…", "Page or asset…")}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              const delta = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
              if (!delta) return;
              e.preventDefault();
              setIndex((i) => (i + delta + rows.length) % rows.length);
            }}
          />
        </div>
        {rows.map((row, i) => (
          <button
            key={row.to}
            type="button"
            className={i === index ? "focus-row" : ""}
            onClick={() => open(row)}
          >
            {row.icon && <Icon name={row.icon} />}
            {row.label}
          </button>
        ))}
      </form>
    </Dialog>
  );
}

/** Floating bar, bottom dock on small screens, side menu and ⌘K search. */
export function AppShell({
  base,
  label,
  menuTitle,
  menuItems,
  menuFooter,
  addTo,
  children,
}: {
  base: "/app" | "/demo";
  label: ReactNode;
  menuTitle: string;
  menuItems: MenuItem[];
  menuFooter: ReactNode;
  addTo: string;
  children: ReactNode;
}) {
  const { locale } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMenuOpen(false);
        setFinderOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const journalPath = base === "/app" ? "/app/trades" : "/demo/journal";
  const main = [
    { to: journalPath, label: pick(locale, "Journal", "Journal"), art: "0%" },
    { to: `${base}/calendrier`, label: pick(locale, "Calendrier", "Calendar"), art: "100%" },
    { to: `${base}/analyses`, label: pick(locale, "Analyses", "Analytics"), art: "50%" },
  ];
  const home = { to: base, label: pick(locale, "Bilan", "Overview") };
  const links = main.map((item) => (
    <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? "current" : "")}>
      <span className="art" style={{ backgroundPosition: `${item.art} center` }} />
      {item.label}
    </NavLink>
  ));

  return (
    <div className="shell">
      <header className="floating">
        <Link to={base} className="logo">
          <Logo />
        </Link>
        <nav aria-label={pick(locale, "Navigation principale", "Main navigation")}>{links}</nav>
        <div className="floating-tools">
          {label}
          <button
            type="button"
            className="quick"
            aria-label={pick(locale, "Recherche", "Search")}
            onClick={() => setFinderOpen(true)}
          >
            <Icon name="search" />
            <kbd>⌘ K</kbd>
          </button>
          <button type="button" className="avatar" aria-label="Menu" onClick={() => setMenuOpen(true)}>
            <Icon name="menu" size={18} />
          </button>
        </div>
      </header>

      <main className="shell-main">{children}</main>

      <nav className="dock" aria-label={pick(locale, "Navigation mobile", "Mobile navigation")}>
        <NavLink to={home.to} end className={({ isActive }) => (isActive ? "current" : "")}>
          <Icon name="home" size={20} />
          {home.label}
        </NavLink>
        {links}
        <Link to={addTo} className="new" aria-label={pick(locale, "Ajouter", "Add")}>
          <Icon name="plus" size={24} />
        </Link>
      </nav>

      {menuOpen && (
        <SidePanel title={menuTitle} onClose={() => setMenuOpen(false)}>
          <div
            className="menu"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setMenuOpen(false);
            }}
          >
            {menuItems.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.icon && <Icon name={item.icon} />}
                {item.label}
                {item.pro && <span className="pill-pro">PRO</span>}
              </Link>
            ))}
            {[home, ...main].map((item) => (
              <Link key={`m${item.to}`} to={item.to}>
                {item.label}
              </Link>
            ))}
            {menuFooter}
          </div>
        </SidePanel>
      )}
      {finderOpen && (
        <Finder
          items={[home, ...main, ...menuItems]}
          journalPath={journalPath}
          onClose={() => setFinderOpen(false)}
        />
      )}
    </div>
  );
}
