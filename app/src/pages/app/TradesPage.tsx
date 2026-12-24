import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { fetchAllRows } from "../../lib/fetchAll";
import { pick, tr } from "../../lib/i18n";
import { formatMoney } from "../../lib/stats";
import { supabase, type Journal, type Trade } from "../../lib/supabase";

export default function TradesPage() {
  const { plan, profile, locale, refreshPlan } = useApp();
  const [journals, setJournals] = useState<Journal[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [symbolQuery, setSymbolQuery] = useState("");
  const [sideFilter, setSideFilter] = useState<"all" | "long" | "short">("all");
  const [journalFilter, setJournalFilter] = useState("all");
  const [setupFilter, setSetupFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      supabase.from("journals").select("*").order("created_at", { ascending: true }),
      fetchAllRows((from, to) =>
        supabase
          .from("trades")
          .select("*", { count: "exact" })
          .order("closed_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
    ])
      .then(([jRes, tRes]) => {
        if (!active) return;
        if (jRes.error) setError(jRes.error.message);
        else if (tRes.error) setError(tRes.error.message);
        else {
          setJournals(jRes.data ?? []);
          setTrades(tRes.data ?? []);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(tr(locale, "error_generic"));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  const journalMap = useMemo(() => {
    const map = new Map<string, Journal>();
    for (const j of journals) map.set(j.id, j);
    return map;
  }, [journals]);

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

  const resetFilters = () => {
    setSymbolQuery("");
    setSideFilter("all");
    setJournalFilter("all");
    setSetupFilter("all");
    setTagFilter("all");
    setDateFrom("");
    setDateTo("");
  };

  const handleDelete = async (trade: Trade) => {
    const ok = window.confirm(
      pick(
        locale,
        `Supprimer définitivement le trade ${trade.symbol} ?`,
        `Permanently delete trade ${trade.symbol}?`,
      ),
    );
    if (!ok) return;

    setDeletingId(trade.id);
    setError(null);
    try {
      if (trade.screenshot_path) {
        await supabase.storage.from("screenshots").remove([trade.screenshot_path]);
      }
      const { error: delErr } = await supabase.from("trades").delete().eq("id", trade.id);
      if (delErr) {
        setError(delErr.message);
      } else {
        setTrades((prev) => prev.filter((item) => item.id !== trade.id));
        await refreshPlan();
      }
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  const tradesThisMonth = plan?.trades_this_month ?? 0;

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h1>{tr(locale, "nav_trades")}</h1>
          <div className="row mt-1">
            <span className="muted small">
              {filteredTrades.length} / {trades.length}{" "}
              {pick(locale, "trades affichés", "trades shown")}
            </span>
            {!plan?.pro && (
              <span
                className={`chip ${tradesThisMonth >= 30 ? "loss" : ""}`}
                title={pick(locale, "Quota du plan Gratuit", "Free plan quota")}
              >
                {tradesThisMonth} / 30{" "}
                {pick(locale, "trades ce mois", "trades this month")}
              </span>
            )}
          </div>
        </div>
        <Link to="/app/trades/nouveau" className="btn btn-primary">
          + {tr(locale, "nav_new_trade")}
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="grid-4">
          <div className="field">
            <label htmlFor="f-symbol">{pick(locale, "Symbole", "Symbol")}</label>
            <input
              id="f-symbol"
              type="text"
              placeholder="EURUSD, BTC, AAPL…"
              value={symbolQuery}
              onChange={(e) => setSymbolQuery(e.target.value)}
            />
          </div>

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

          <div className="field" style={{ justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={!hasFilters}
              onClick={resetFilters}
            >
              {pick(locale, "Réinitialiser", "Reset filters")}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card">
          <p className="muted">{tr(locale, "loading")}</p>
        </div>
      ) : trades.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "2.5rem 1.25rem" }}>
          <p className="muted">
            {pick(
              locale,
              "Tu n'as pas encore enregistré de trade.",
              "You haven't logged any trades yet.",
            )}
          </p>
          <Link to="/app/trades/nouveau" className="btn btn-primary">
            + {tr(locale, "nav_new_trade")}
          </Link>
        </div>
      ) : filteredTrades.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "2rem 1.25rem" }}>
          <p className="muted">
            {pick(locale, "Aucun trade trouvé avec ces filtres.", "No trades match these filters.")}
          </p>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{pick(locale, "Clôture", "Closed")}</th>
                  <th>{pick(locale, "Symbole", "Symbol")}</th>
                  <th>{pick(locale, "Sens", "Side")}</th>
                  <th>{pick(locale, "Journal", "Journal")}</th>
                  <th>{pick(locale, "Setup", "Setup")}</th>
                  <th>{pick(locale, "Tags", "Tags")}</th>
                  <th>{pick(locale, "Émotion", "Emotion")}</th>
                  <th>{pick(locale, "P&L net", "Net P&L")}</th>
                  <th>{pick(locale, "Actions", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredTrades.map((t) => {
                  const j = journalMap.get(t.journal_id);
                  const currency = j?.currency || profile?.currency || "EUR";
                  const netPnl = Number(t.pnl) - Number(t.fees || 0);
                  const isLong = t.side.toLowerCase() === "long";
                  return (
                    <tr key={t.id}>
                      <td>{formatDate(t.closed_at)}</td>
                      <td>
                        <strong>{t.symbol}</strong>
                      </td>
                      <td>
                        <span className={`chip ${isLong ? "gain" : "loss"}`}>
                          {isLong ? "LONG" : "SHORT"}
                        </span>
                      </td>
                      <td className="muted">{j?.name ?? "—"}</td>
                      <td>{t.setup || "—"}</td>
                      <td>
                        {t.tags && t.tags.length > 0 ? (
                          <div className="row" style={{ gap: "0.3rem" }}>
                            {t.tags.map((tag) => (
                              <span key={tag} className="chip tiny">
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>{t.emotion || "—"}</td>
                      <td className={netPnl > 0 ? "gain" : netPnl < 0 ? "loss" : ""}>
                        <strong>{formatMoney(netPnl, currency, locale)}</strong>
                      </td>
                      <td>
                        <div className="row" style={{ gap: "0.4rem" }}>
                          <Link
                            to={`/app/trades/${t.id}`}
                            className="btn btn-sm"
                          >
                            {tr(locale, "edit")}
                          </Link>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={deletingId === t.id}
                            onClick={() => handleDelete(t)}
                          >
                            {tr(locale, "delete")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
