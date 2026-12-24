import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { pick } from "../lib/i18n";
import type { Journal, Trade } from "../lib/supabase";
import { Icon } from "./Icon";
import { TradeTable } from "./TradeTable";

/** Filters start from the URL (?q, ?from, ?to). Give it a key to follow later URL changes. */
export function TradesView({
  trades,
  journals,
  action,
  tools,
  status,
  notice,
  onOpen,
  onDelete,
  deletingId,
}: {
  trades: Trade[];
  journals: Journal[];
  action: ReactNode;
  tools?: ReactNode;
  status?: ReactNode;
  notice?: ReactNode;
  onOpen: (trade: Trade) => void;
  onDelete?: (trade: Trade) => void;
  deletingId?: string | null;
}) {
  const { locale } = useApp();
  const [params] = useSearchParams();
  const [symbolQuery, setSymbolQuery] = useState(() => params.get("q") ?? "");
  const [sideFilter, setSideFilter] = useState<"all" | "long" | "short">("all");
  const [journalFilter, setJournalFilter] = useState("all");
  const [setupFilter, setSetupFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState(() => params.get("from") ?? "");
  const [dateTo, setDateTo] = useState(() => params.get("to") ?? "");

  const availableSetups = useMemo(() => {
    const set = new Set<string>();
    for (const t of trades) {
      if (t.setup?.trim()) set.add(t.setup.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [trades]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const t of trades) {
      for (const tag of t.tags ?? []) {
        if (tag.trim()) set.add(tag.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [trades]);

  const filteredTrades = useMemo(() => {
    const q = symbolQuery.trim().toLowerCase();
    return trades.filter((t) => {
      if (q && !t.symbol.toLowerCase().includes(q)) return false;
      if (sideFilter !== "all" && t.side.toLowerCase() !== sideFilter) return false;
      if (journalFilter !== "all" && t.journal_id !== journalFilter) return false;
      if (setupFilter !== "all" && (t.setup?.trim() || "") !== setupFilter) return false;
      if (tagFilter !== "all" && !(t.tags ?? []).map((x) => x.trim()).includes(tagFilter)) {
        return false;
      }
      const day = t.closed_at.slice(0, 10);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;
      return true;
    });
  }, [trades, symbolQuery, sideFilter, journalFilter, setupFilter, tagFilter, dateFrom, dateTo]);

  const hasFilters =
    Boolean(symbolQuery.trim()) ||
    sideFilter !== "all" ||
    journalFilter !== "all" ||
    setupFilter !== "all" ||
    tagFilter !== "all" ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const extraFilters = [sideFilter, journalFilter, setupFilter, tagFilter].filter(
    (v) => v !== "all",
  ).length + (dateFrom || dateTo ? 1 : 0);

  const resetFilters = () => {
    setSymbolQuery("");
    setSideFilter("all");
    setJournalFilter("all");
    setSetupFilter("all");
    setTagFilter("all");
    setDateFrom("");
    setDateTo("");
  };

  return (
    <section className="wrap page">
      {notice}
      <div className="row-between heading">
        <h1>{pick(locale, "Journal", "Journal")}</h1>
        {action}
      </div>
      <div className="row status-line">
        <span className="muted small">
          {filteredTrades.length} / {trades.length} {pick(locale, "opérations", "trades")}
        </span>
        {status}
      </div>

      <div className="tools">
        <input
          type="search"
          aria-label={pick(locale, "Rechercher un actif", "Search an asset")}
          placeholder={pick(locale, "Rechercher un actif…", "Search an asset…")}
          value={symbolQuery}
          onChange={(e) => setSymbolQuery(e.target.value)}
        />
        {hasFilters && (
          <button type="button" className="text-btn" onClick={resetFilters}>
            <Icon name="x" size={17} /> {pick(locale, "Réinitialiser", "Reset")}
          </button>
        )}
        {tools}
      </div>

      <details className="filter-box" open={extraFilters > 0 || undefined}>
        <summary>
          <Icon name="sliders" size={17} /> {pick(locale, "Filtres", "Filters")}
          {extraFilters > 0 && ` (${extraFilters})`}
        </summary>
        <div className="grid-3">
          <div className="field">
            <label htmlFor="f-side">{pick(locale, "Sens", "Side")}</label>
            <select
              id="f-side"
              value={sideFilter}
              onChange={(e) => setSideFilter(e.target.value as "all" | "long" | "short")}
            >
              <option value="all">{pick(locale, "Tous", "All")}</option>
              <option value="long">Long</option>
              <option value="short">Short</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="f-journal">{pick(locale, "Journal", "Journal")}</label>
            <select
              id="f-journal"
              value={journalFilter}
              onChange={(e) => setJournalFilter(e.target.value)}
            >
              <option value="all">{pick(locale, "Tous", "All")}</option>
              {journals.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="f-setup">{pick(locale, "Setup", "Setup")}</label>
            <select
              id="f-setup"
              value={setupFilter}
              onChange={(e) => setSetupFilter(e.target.value)}
            >
              <option value="all">{pick(locale, "Tous", "All")}</option>
              {availableSetups.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="f-tag">{pick(locale, "Tag", "Tag")}</label>
            <select
              id="f-tag"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
            >
              <option value="all">{pick(locale, "Tous", "All")}</option>
              {availableTags.map((tg) => (
                <option key={tg} value={tg}>
                  {tg}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="f-from">{pick(locale, "Du", "From")}</label>
            <input
              id="f-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="f-to">{pick(locale, "Au", "To")}</label>
            <input
              id="f-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>

        </div>
      </details>

      {filteredTrades.length === 0 ? (
        <p className="muted empty-note">
          {trades.length === 0
            ? pick(locale, "Tu n’as pas encore enregistré d’opération.", "You haven’t logged any trades yet.")
            : pick(locale, "Aucune opération trouvée avec ces filtres.", "No trades match these filters.")}
        </p>
      ) : (
        <TradeTable
          full
          trades={filteredTrades}
          journals={journals}
          onOpen={onOpen}
          onDelete={onDelete}
          deletingId={deletingId}
        />
      )}
    </section>
  );
}
