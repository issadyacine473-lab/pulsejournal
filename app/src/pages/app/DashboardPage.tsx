import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "../../context/AppContext";
import { fetchAllRows } from "../../lib/fetchAll";
import { pick, tr } from "../../lib/i18n";
import {
  computeStats,
  convertAmount,
  fetchFxRates,
  formatMoney,
} from "../../lib/stats";
import { supabase, type Journal, type Trade } from "../../lib/supabase";

type PeriodKey = "30d" | "90d" | "ytd" | "1y" | "all";

const PERIODS: { key: PeriodKey; fr: string; en: string }[] = [
  { key: "30d", fr: "30j", en: "30d" },
  { key: "90d", fr: "90j", en: "90d" },
  { key: "ytd", fr: "YTD", en: "YTD" },
  { key: "1y", fr: "1an", en: "1y" },
  { key: "all", fr: "Tout", en: "All" },
];

function getPeriodStart(period: PeriodKey): Date | null {
  if (period === "all") return null;
  const now = new Date();
  if (period === "30d") return new Date(now.getTime() - 30 * 86400 * 1000);
  if (period === "90d") return new Date(now.getTime() - 90 * 86400 * 1000);
  if (period === "ytd") return new Date(now.getFullYear(), 0, 1);
  return new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatCompactMoney(value: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR", {
      style: "currency",
      currency,
      maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 1,
      signDisplay: "exceptZero",
    }).format(value);
  } catch {
    return `${value >= 0 ? "+" : ""}${value.toFixed(0)} ${currency}`;
  }
}

export default function DashboardPage() {
  const { profile, locale } = useApp();
  const targetCurrency = (profile?.currency || "EUR").toUpperCase();

  const [journals, setJournals] = useState<Journal[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [rates, setRates] = useState<Record<string, number>>({ [targetCurrency]: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [journalFilter, setJournalFilter] = useState<string>("all");
  const [period, setPeriod] = useState<PeriodKey>("all");
  const [calMonth, setCalMonth] = useState<Date>(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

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
          .order("closed_at", { ascending: true })
          .order("id")
          .range(from, to),
      ),
    ])
      .then(([jRes, tRes]) => {
        if (!active) return;
        if (jRes.error) {
          setError(jRes.error.message);
        } else if (tRes.error) {
          setError(tRes.error.message);
        } else {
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

  useEffect(() => {
    let active = true;
    fetchFxRates(targetCurrency).then((nextRates) => {
      if (active) setRates(nextRates);
    });
    return () => {
      active = false;
    };
  }, [targetCurrency]);

  const journalCurrencies = useMemo(() => {
    const map: Record<string, string> = {};
    for (const j of journals) {
      map[j.id] = j.currency;
    }
    return map;
  }, [journals]);

  const filteredTrades = useMemo(() => {
    const start = getPeriodStart(period);
    const startMs = start ? start.getTime() : null;
    return trades.filter((t) => {
      if (journalFilter !== "all" && t.journal_id !== journalFilter) return false;
      if (startMs !== null && new Date(t.closed_at).getTime() < startMs) return false;
      return true;
    });
  }, [trades, journalFilter, period]);

  const stats = useMemo(
    () =>
      computeStats(
        filteredTrades,
        (value, from) => convertAmount(value, from, targetCurrency, rates),
        journalCurrencies,
      ),
    [filteredTrades, targetCurrency, rates, journalCurrencies],
  );

  const hasMixedCurrencies = useMemo(() => {
    const set = new Set<string>();
    for (const t of filteredTrades) {
      const c = journalCurrencies[t.journal_id];
      if (c) set.add(c.toUpperCase());
    }
    return set.size > 1 || (set.size === 1 && !set.has(targetCurrency));
  }, [filteredTrades, journalCurrencies, targetCurrency]);

  const calendar = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Monday-first index (0 = Mon, 6 = Sun)
    const leadingEmpty = (firstDay.getDay() + 6) % 7;

    let monthTotal = 0;
    const cells: Array<{ key: string; day?: number; pnl?: number }> = [];

    for (let i = 0; i < leadingEmpty; i++) {
      cells.push({ key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${pad2(month + 1)}-${pad2(d)}`;
      const pnl = stats.dailyPnl[iso];
      if (typeof pnl === "number") {
        monthTotal += pnl;
      }
      cells.push({ key: iso, day: d, pnl });
    }

    const label = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", {
      month: "long",
      year: "numeric",
    }).format(firstDay);

    return { cells, label, monthTotal };
  }, [calMonth, stats.dailyPnl, locale]);

  const weekdays =
    locale === "en"
      ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      : ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  const shiftMonth = (delta: number) => {
    setCalMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const profitFactorText =
    stats.totalTrades === 0
      ? "—"
      : stats.profitFactor === null
        ? "∞"
        : stats.profitFactor.toFixed(2);

  if (loading) {
    return (
      <div className="card">
        <p className="muted">{tr(locale, "loading")}</p>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h1>{tr(locale, "nav_dashboard")}</h1>
          <p className="muted small">
            {pick(
              locale,
              `Métriques exprimées en ${targetCurrency}${hasMixedCurrencies ? " (taux de change Frankfurter)" : ""}.`,
              `Metrics displayed in ${targetCurrency}${hasMixedCurrencies ? " (Frankfurter FX rates)" : ""}.`,
            )}
          </p>
        </div>
        <Link to="/app/trades/nouveau" className="btn btn-primary">
          + {tr(locale, "nav_new_trade")}
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="row-between">
          <div className="row">
            <div className="field" style={{ minWidth: 200 }}>
              <label htmlFor="dash-journal">{pick(locale, "Journal", "Journal")}</label>
              <select
                id="dash-journal"
                value={journalFilter}
                onChange={(e) => setJournalFilter(e.target.value)}
              >
                <option value="all">
                  {pick(locale, "Tous les journaux", "All journals")}
                </option>
                {journals.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name} ({j.currency})
                    {j.archived ? pick(locale, " — archivé", " — archived") : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label>{pick(locale, "Période", "Period")}</label>
            <div className="row">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  className={`btn btn-sm ${period === p.key ? "btn-primary" : ""}`}
                  onClick={() => setPeriod(p.key)}
                >
                  {locale === "en" ? p.en : p.fr}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {trades.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
          <h2>{pick(locale, "Aucun trade enregistré", "No trades yet")}</h2>
          <p className="muted">
            {pick(
              locale,
              "Ajoute ton premier trade pour débloquer ta courbe d'équité, ton calendrier P&L et tes statistiques.",
              "Add your first trade to unlock your equity curve, P&L calendar, and stats.",
            )}
          </p>
          <div className="row" style={{ justifyContent: "center" }}>
            <Link to="/app/trades/nouveau" className="btn btn-primary btn-lg">
              + {pick(locale, "Ajouter un trade", "Add a trade")}
            </Link>
            {journals.length === 0 && (
              <Link to="/app/journaux" className="btn btn-lg">
                {pick(locale, "Créer un journal", "Create a journal")}
              </Link>
            )}
          </div>
        </div>
      ) : filteredTrades.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "2.25rem 1.25rem" }}>
          <p className="muted">
            {pick(
              locale,
              "Aucun trade ne correspond aux filtres sélectionnés.",
              "No trades match the selected filters.",
            )}
          </p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setJournalFilter("all");
              setPeriod("all");
            }}
          >
            {pick(locale, "Réinitialiser les filtres", "Reset filters")}
          </button>
        </div>
      ) : (
        <>
          <div className="grid-3">
            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "P&L net", "Net P&L")}</div>
              <div
                className={`kpi-value ${
                  stats.netPnl > 0 ? "gain" : stats.netPnl < 0 ? "loss" : ""
                }`}
              >
                {formatMoney(stats.netPnl, targetCurrency, locale)}
              </div>
              <div className="tiny muted mt-1">
                {stats.totalTrades} {pick(locale, "trades", "trades")}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "Winrate", "Win rate")}</div>
              <div className="kpi-value">{stats.winrate.toFixed(1)}%</div>
              <div className="tiny muted mt-1">
                {stats.wins}W / {stats.losses}L / {stats.breakeven}BE
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "Espérance", "Expectancy")}</div>
              <div
                className={`kpi-value ${
                  stats.expectancy > 0 ? "gain" : stats.expectancy < 0 ? "loss" : ""
                }`}
              >
                {formatMoney(stats.expectancy, targetCurrency, locale)}
              </div>
              <div className="tiny muted mt-1">
                {pick(locale, "par trade", "per trade")}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                {pick(locale, "Profit Factor", "Profit Factor")}
              </div>
              <div className="kpi-value">{profitFactorText}</div>
              <div className="tiny muted mt-1">
                {pick(locale, "Gains / Pertes bruts", "Gross win / loss")}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                {pick(locale, "Drawdown max", "Max drawdown")}
              </div>
              <div className={`kpi-value ${stats.maxDrawdown > 0 ? "loss" : ""}`}>
                {stats.maxDrawdown > 0
                  ? `-${formatMoney(stats.maxDrawdown, targetCurrency, locale)}`
                  : formatMoney(0, targetCurrency, locale)}
              </div>
              <div className="tiny muted mt-1">
                {pick(locale, "Creux depuis le sommet", "Peak-to-trough")}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "R moyen", "Avg R")}</div>
              <div
                className={`kpi-value ${
                  stats.avgR !== null
                    ? stats.avgR > 0
                      ? "gain"
                      : stats.avgR < 0
                        ? "loss"
                        : ""
                    : ""
                }`}
              >
                {stats.avgR === null
                  ? "—"
                  : `${stats.avgR >= 0 ? "+" : ""}${stats.avgR.toFixed(2)} R`}
              </div>
              <div className="tiny muted mt-1">
                {pick(
                  locale,
                  "Calculé sur les trades avec risque",
                  "From trades with risk set",
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="row-between mb-2">
              <h2 style={{ margin: 0 }}>
                {pick(locale, "Courbe d'équité", "Equity curve")}
              </h2>
              <span className="muted tiny">
                {pick(locale, "Cumul net après frais", "Cumulative net after fees")}
              </span>
            </div>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={stats.equityCurve}
                  margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="pjEquityFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1e2633" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    width={72}
                    tickFormatter={(v) => `${Number(v).toFixed(0)}`}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#0b0e13",
                      border: "1px solid #1e2633",
                      borderRadius: 8,
                      color: "#eef2f7",
                    }}
                    labelStyle={{ color: "#94a3b8", marginBottom: 4 }}
                    formatter={(value, name) => {
                      const numeric = Array.isArray(value) ? Number(value[0]) : Number(value);
                      const label =
                        name === "equity"
                          ? pick(locale, "Équité", "Equity")
                          : pick(locale, "Trade P&L", "Trade P&L");
                      return [formatMoney(numeric, targetCurrency, locale), label];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="equity"
                    stroke="#22d3ee"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#pjEquityFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="row-between mb-2">
              <div>
                <h2 style={{ margin: 0 }}>
                  {pick(locale, "Calendrier P&L mensuel", "Monthly P&L calendar")}
                </h2>
                <div className="small muted mt-1">
                  {pick(locale, "Total du mois : ", "Month total: ")}
                  <strong
                    className={
                      calendar.monthTotal > 0
                        ? "gain"
                        : calendar.monthTotal < 0
                          ? "loss"
                          : ""
                    }
                  >
                    {formatMoney(calendar.monthTotal, targetCurrency, locale)}
                  </strong>
                </div>
              </div>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => shiftMonth(-1)}
                  aria-label={pick(locale, "Mois précédent", "Previous month")}
                >
                  &lt;
                </button>
                <span
                  className="small"
                  style={{ minWidth: 140, textAlign: "center", textTransform: "capitalize" }}
                >
                  {calendar.label}
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => shiftMonth(1)}
                  aria-label={pick(locale, "Mois suivant", "Next month")}
                >
                  &gt;
                </button>
              </div>
            </div>

            <div className="cal-grid">
              {weekdays.map((wd) => (
                <div key={wd} className="cal-head">
                  {wd}
                </div>
              ))}
              {calendar.cells.map((cell) => {
                if (cell.day === undefined) {
                  return <div key={cell.key} className="cal-cell empty" />;
                }
                const hasTrade = typeof cell.pnl === "number";
                const cls =
                  hasTrade && cell.pnl! > 0
                    ? "pos"
                    : hasTrade && cell.pnl! < 0
                      ? "neg"
                      : "";
                return (
                  <div key={cell.key} className={`cal-cell ${cls}`}>
                    <span className="muted tiny">{cell.day}</span>
                    {hasTrade && (
                      <span
                        className={`cal-pnl ${
                          cell.pnl! > 0 ? "gain" : cell.pnl! < 0 ? "loss" : "muted"
                        }`}
                      >
                        {formatCompactMoney(cell.pnl!, targetCurrency, locale)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h2 className="mb-2">
              {pick(locale, "Répartition par setup", "Breakdown by setup")}
            </h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{pick(locale, "Setup", "Setup")}</th>
                    <th>{pick(locale, "Trades", "Trades")}</th>
                    <th>{pick(locale, "Winrate", "Win rate")}</th>
                    <th>{pick(locale, "P&L net", "Net P&L")}</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.bySetup.map((row) => (
                    <tr key={row.setup}>
                      <td>{row.setup}</td>
                      <td>{row.count}</td>
                      <td>{row.winrate.toFixed(1)}%</td>
                      <td className={row.pnl > 0 ? "gain" : row.pnl < 0 ? "loss" : ""}>
                        {formatMoney(row.pnl, targetCurrency, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
