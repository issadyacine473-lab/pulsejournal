import React, { Suspense, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { plainNumber, sign, signedMoney } from "../lib/format";
import { pick, tr } from "../lib/i18n";
import { computeStats, convertAmount, type StatsSummary } from "../lib/stats";
import type { Journal, Trade } from "../lib/supabase";
import { EquityLine } from "./EquityLine";
import { Icon } from "./Icon";
import { MonthCalendar, MonthNav } from "./MonthCalendar";
import { Scene } from "./Scene";
import { netOf, TradeTable } from "./TradeTable";

const EquityChart = React.lazy(() => import("./EquityChart"));

export type DashboardViewName = "bilan" | "calendrier" | "analyses";
type Period = "month" | "30d" | "90d" | "ytd" | "1y" | "all";

const PERIODS: { key: Period; fr: string; en: string }[] = [
  { key: "month", fr: "Mois", en: "Month" },
  { key: "30d", fr: "30 jours", en: "30 days" },
  { key: "90d", fr: "90 jours", en: "90 days" },
  { key: "ytd", fr: "Cette année", en: "This year" },
  { key: "1y", fr: "1 an", en: "1 year" },
  { key: "all", fr: "Tout l’historique", en: "All time" },
];

function periodStart(period: Period): number | null {
  const now = new Date();
  if (period === "30d") return now.getTime() - 30 * 86400_000;
  if (period === "90d") return now.getTime() - 90 * 86400_000;
  if (period === "ytd") return new Date(now.getFullYear(), 0, 1).getTime();
  if (period === "1y") {
    return new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()).getTime();
  }
  return null;
}

/** Month shown first: the current one, or the latest one that has trades. */
function initialMonth(trades: Trade[]): string {
  const now = new Date().toISOString().slice(0, 7);
  let latest = "";
  for (const t of trades) {
    const m = t.closed_at.slice(0, 7);
    if (m === now) return now;
    if (m > latest) latest = m;
  }
  return latest || now;
}

export function Metrics({
  stats,
  currency,
  full = false,
}: {
  stats: StatsSummary;
  currency: string;
  full?: boolean;
}) {
  const { locale } = useApp();
  const items: [string, string, string?][] = [
    [pick(locale, "P&L net", "Net P&L"), signedMoney(stats.netPnl, currency, locale)],
    [
      "Win rate",
      stats.totalTrades ? `${plainNumber(stats.winrate, locale, 1)} %` : "—",
      `${stats.wins} ${pick(locale, "gagnantes", "wins")} · ${stats.losses} ${pick(locale, "perdantes", "losses")}`,
    ],
    [
      "Profit factor",
      stats.totalTrades === 0
        ? "—"
        : stats.profitFactor === null
          ? "∞"
          : plainNumber(stats.profitFactor, locale),
    ],
    [
      pick(locale, "Drawdown max", "Max drawdown"),
      signedMoney(-stats.maxDrawdown, currency, locale),
    ],
    [pick(locale, "Opérations", "Trades"), plainNumber(stats.totalTrades, locale)],
  ];
  if (full) {
    items.push(
      [
        pick(locale, "Espérance", "Expectancy"),
        signedMoney(stats.expectancy, currency, locale),
        pick(locale, "par opération", "per trade"),
      ],
      [
        pick(locale, "R moyen", "Average R"),
        stats.avgR === null
          ? "—"
          : `${stats.avgR > 0 ? "+" : ""}${plainNumber(stats.avgR, locale)} R`,
        pick(locale, "avec risque renseigné", "with risk set"),
      ],
      [
        pick(locale, "Gain moyen", "Average win"),
        stats.wins ? signedMoney(stats.avgWin, currency, locale) : "—",
      ],
      [
        pick(locale, "Perte moyenne", "Average loss"),
        stats.losses ? signedMoney(-stats.avgLoss, currency, locale) : "—",
      ],
    );
  }
  return (
    <div className="metrics">
      {items.map(([label, value, hint]) => (
        <div key={label}>
          <small>{label}</small>
          <h3>{value}</h3>
          {full && hint && <small className="hint">{hint}</small>}
        </div>
      ))}
    </div>
  );
}

function groupBy(
  trades: Trade[],
  key: (t: Trade) => string,
  net: (t: Trade) => number,
): { name: string; count: number; wins: number; pnl: number; days: Record<number, number> }[] {
  const map = new Map<
    string,
    { name: string; count: number; wins: number; pnl: number; days: Record<number, number> }
  >();
  for (const t of trades) {
    const name = key(t);
    const row = map.get(name) ?? { name, count: 0, wins: 0, pnl: 0, days: {} };
    const value = net(t);
    row.count++;
    if (value > 0) row.wins++;
    row.pnl += value;
    const day = Number(t.closed_at.slice(8, 10));
    row.days[day] = (row.days[day] ?? 0) + 1;
    map.set(name, row);
  }
  return Array.from(map.values());
}

export function AssetBars({
  rows,
  currency,
  onOpen,
}: {
  rows: { name: string; pnl: number }[];
  currency: string;
  onOpen: (symbol: string) => void;
}) {
  const { locale } = useApp();
  const max = Math.max(...rows.map((r) => Math.abs(r.pnl)), 1);
  return (
    <>
      {rows.map((r) => (
        <div className="bar" key={r.name}>
          <button type="button" className="symbol" onClick={() => onOpen(r.name)}>
            <span>{r.name}</span>
            <Icon name="arrow-right" size={14} />
          </button>
          <div className="bar-track">
            <div className={sign(r.pnl)} style={{ width: `${(Math.abs(r.pnl) / max) * 100}%` }} />
          </div>
          <b className={sign(r.pnl)}>{signedMoney(r.pnl, currency, locale)}</b>
        </div>
      ))}
    </>
  );
}

export function DashboardView({
  view,
  base,
  trades,
  journals,
  currency,
  rates,
  notice,
  onOpen,
}: {
  view: DashboardViewName;
  base: "/app" | "/demo";
  trades: Trade[];
  journals: Journal[];
  currency: string;
  rates: Record<string, number>;
  notice?: ReactNode;
  onOpen: (trade: Trade) => void;
}) {
  const { locale } = useApp();
  const navigate = useNavigate();
  const [journalFilter, setJournalFilter] = useState("all");
  const [period, setPeriod] = useState<Period>("month");
  const [month, setMonth] = useState(() => initialMonth(trades));

  const journalPath = base === "/app" ? "/app/trades" : "/demo/journal";
  const openDay = (day: string) => navigate(`${journalPath}?from=${day}&to=${day}`);
  const openSymbol = (symbol: string) => navigate(`${journalPath}?q=${encodeURIComponent(symbol)}`);

  const currencies = useMemo(
    () => Object.fromEntries(journals.map((j) => [j.id, j.currency])),
    [journals],
  );
  const scoped = useMemo(() => {
    const active = view === "analyses" ? period : "month";
    const start = periodStart(active);
    return trades.filter(
      (t) =>
        (journalFilter === "all" || t.journal_id === journalFilter) &&
        (active !== "month" || t.closed_at.startsWith(month)) &&
        (start === null || new Date(t.closed_at).getTime() >= start),
    );
  }, [trades, journalFilter, month, period, view]);

  const convert = (value: number, from?: string) => convertAmount(value, from, currency, rates);
  const net = (t: Trade) => convert(netOf(t), currencies[t.journal_id]);
  const stats = useMemo(
    () => computeStats(scoped, (v, from) => convertAmount(v, from, currency, rates), currencies),
    [scoped, currency, rates, currencies],
  );
  const converted = scoped.some(
    (t) => (currencies[t.journal_id] ?? currency).toUpperCase() !== currency,
  );
  const assets = groupBy(scoped, (t) => t.symbol, net).sort((a, b) => b.pnl - a.pnl);
  const recent = [...scoped].sort((a, b) => b.closed_at.localeCompare(a.closed_at)).slice(0, 5);

  const amount = signedMoney(stats.netPnl, currency, locale);
  const dailyCount: Record<string, number> = {};
  if (view === "calendrier") {
    for (const t of scoped) {
      const day = t.closed_at.slice(0, 10);
      dailyCount[day] = (dailyCount[day] ?? 0) + 1;
    }
  }

  const bar = (
    <div className="workspace-bar">
      <label className="journal-pick">
        <Icon name="book" size={17} />
        {journals.length > 1 ? (
          <select
            value={journalFilter}
            aria-label={pick(locale, "Choisir le journal", "Choose the journal")}
            onChange={(e) => setJournalFilter(e.target.value)}
          >
            <option value="all">{pick(locale, "Tous les journaux", "All journals")}</option>
            {journals.map((j) => (
              <option key={j.id} value={j.id}>
                {j.name} ({j.currency})
                {j.archived ? pick(locale, " — archivé", " — archived") : ""}
              </option>
            ))}
          </select>
        ) : (
          <span>{journals[0]?.name ?? pick(locale, "Aucun journal", "No journal")}</span>
        )}
      </label>
      {base === "/app" && (
        <Link to="/app/rapports">
          <Icon name="file" size={17} /> {pick(locale, "Rapports", "Reports")}
        </Link>
      )}
    </div>
  );

  const addButton = (
    <Link to={base === "/app" ? "/app/trades/nouveau" : "/inscription"} className="btn btn-primary">
      {base === "/app" ? (
        <>
          <Icon name="plus" /> {pick(locale, "Ajouter", "Add")}
        </>
      ) : (
        tr(locale, "nav_signup")
      )}
    </Link>
  );

  const fxNote = converted && (
    <p className="muted small">
      {pick(
        locale,
        `Montants convertis en ${currency} (taux de change Frankfurter).`,
        `Amounts converted to ${currency} (Frankfurter FX rates).`,
      )}
    </p>
  );
  const nothing = (
    <p className="muted empty-note">
      {pick(locale, "Aucune opération clôturée sur cette période.", "No closed trades in this period.")}
    </p>
  );

  if (view === "bilan") {
    const empty = trades.length === 0;
    return (
      <>
        <section className="hero">
          <Scene />
          <div className="intro">
            {empty ? (
              <>
                <h1 className="words">{pick(locale, "Ton journal est prêt.", "Your journal is ready.")}</h1>
                <p>
                  {pick(
                    locale,
                    "Ajoute ta première opération clôturée pour voir ton bilan.",
                    "Add your first closed trade to see your overview.",
                  )}
                </p>
                <Link
                  to={journals.length ? "/app/trades/nouveau" : "/app/journaux"}
                  className="btn btn-primary"
                >
                  {journals.length
                    ? pick(locale, "Ajouter une opération", "Add a trade")
                    : pick(locale, "Créer mon journal", "Create my journal")}
                  <Icon name="arrow-right" />
                </Link>
              </>
            ) : (
              <>
                <MonthNav month={month} onChange={setMonth} />
                <h1 className={amount.length > 9 ? "long" : ""}>{amount}</h1>
                <p>
                  {pick(locale, "P&L net", "Net P&L")} · {stats.totalTrades}{" "}
                  {stats.totalTrades === 1
                    ? pick(locale, "opération clôturée", "closed trade")
                    : pick(locale, "opérations clôturées", "closed trades")}
                </p>
                <Link to={journalPath} className="btn btn-primary">
                  {pick(locale, "Ouvrir le journal", "Open the journal")}
                  <Icon name="arrow-right" />
                </Link>
              </>
            )}
          </div>
          <div className="hero-graph">
            <EquityLine
              key={`${month}${journalFilter}`}
              values={stats.equityCurve.map((p) => p.equity)}
              label={pick(locale, "Résultat net cumulé par opération", "Cumulative net result per trade")}
            />
          </div>
          {!empty && (
            <button
              type="button"
              className="explore"
              aria-label={pick(locale, "Détails", "Details")}
              onClick={() => document.getElementById("details")?.scrollIntoView({ behavior: "smooth" })}
            >
              <Icon name="arrow-down" />
            </button>
          )}
        </section>
        <section className="wrap after-hero" id="details">
          {notice}
          {!empty && (
            <>
              {bar}
              <Metrics stats={stats} currency={currency} />
              {fxNote}
              <div className="dual">
                <div>
                  <Link to={`${base}/calendrier`} className="title-link">
                    <h3>{pick(locale, "Calendrier", "Calendar")}</h3>
                    <Icon name="arrow-right" />
                  </Link>
                  <MonthCalendar
                    month={month}
                    dailyPnl={stats.dailyPnl}
                    currency={currency}
                    onDay={openDay}
                  />
                </div>
                <div>
                  <h3>{pick(locale, "Résultats par actif", "Results by asset")}</h3>
                  {assets.length ? (
                    <AssetBars rows={assets.slice(0, 8)} currency={currency} onOpen={openSymbol} />
                  ) : (
                    nothing
                  )}
                </div>
              </div>
              <div className="row-between">
                <h3>{pick(locale, "Dernières opérations", "Latest trades")}</h3>
                <Link to={journalPath} className="title-link">
                  {pick(locale, "Tout voir", "See all")} <Icon name="arrow-right" />
                </Link>
              </div>
              {recent.length ? (
                <TradeTable trades={recent} journals={journals} onOpen={onOpen} />
              ) : (
                nothing
              )}
            </>
          )}
        </section>
      </>
    );
  }

  if (view === "calendrier") {
    return (
      <section className="wrap page">
        {notice}
        {bar}
        <div className="row-between heading">
          <h1>{pick(locale, "Calendrier", "Calendar")}</h1>
          {addButton}
        </div>
        <div className="row-between filters">
          <MonthNav month={month} onChange={setMonth} />
          <span className={`month-total ${sign(stats.netPnl)}`}>{amount}</span>
        </div>
        {fxNote}
        <MonthCalendar
          month={month}
          dailyPnl={stats.dailyPnl}
          dailyCount={dailyCount}
          currency={currency}
          onDay={openDay}
        />
      </section>
    );
  }

  const states = groupBy(
    scoped,
    (t) => t.emotion?.trim() || pick(locale, "Non renseigné", "Not specified"),
    net,
  ).sort((a, b) => b.count - a.count);
  const noSetup = pick(locale, "Sans setup", "No setup");
  const setups = groupBy(scoped, (t) => t.setup?.trim() || noSetup, net).sort((a, b) => b.pnl - a.pnl);
  const maxPerDay = Math.max(1, ...states.flatMap((s) => Object.values(s.days)));

  return (
    <section className="wrap page">
      {notice}
      {bar}
      <div className="row-between heading">
        <h1>{pick(locale, "Analyses", "Analytics")}</h1>
        {addButton}
      </div>
      <div className="tabs" role="group" aria-label={pick(locale, "Période", "Period")}>
        {PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            className={period === p.key ? "active" : ""}
            aria-pressed={period === p.key}
            onClick={() => setPeriod(p.key)}
          >
            {locale === "en" ? p.en : p.fr}
          </button>
        ))}
      </div>
      {period === "month" && (
        <div className="filters">
          <MonthNav month={month} onChange={setMonth} />
        </div>
      )}
      <Metrics stats={stats} currency={currency} full />
      {fxNote}
      {scoped.length === 0 ? (
        nothing
      ) : (
        <>
          <h3>{pick(locale, "P&L cumulé", "Cumulative P&L")}</h3>
          <Suspense fallback={<div className="chart-box" />}>
            <EquityChart data={stats.equityCurve} currency={currency} />
          </Suspense>

          <h2 className="section-title">{pick(locale, "États observés", "Observed states")}</h2>
          <p className="muted">
            {pick(
              locale,
              "Une case par jour du mois. Plus le bleu est soutenu, plus cet état a été noté.",
              "One cell per day of the month. The stronger the blue, the more often the state was noted.",
            )}
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{pick(locale, "État", "State")}</th>
                  <th>{pick(locale, "Fréquence", "Frequency")}</th>
                  <th>{pick(locale, "P&L net", "Net P&L")}</th>
                  <th>Win rate</th>
                  <th>{pick(locale, "Jours 1 → 31", "Days 1 → 31")}</th>
                </tr>
              </thead>
              <tbody>
                {states.map((s) => (
                  <tr key={s.name}>
                    <td>{s.name}</td>
                    <td>
                      {s.count} · {plainNumber((s.count / scoped.length) * 100, locale)} %
                      <div className="freq">
                        <i style={{ width: `${(s.count / scoped.length) * 100}%` }} />
                      </div>
                    </td>
                    <td className={sign(s.pnl)}>{signedMoney(s.pnl, currency, locale)}</td>
                    <td>{plainNumber((s.wins / s.count) * 100, locale)} %</td>
                    <td>
                      <div className="heat" aria-hidden="true">
                        {Array.from({ length: 31 }, (_, i) => (
                          <i
                            key={i}
                            style={
                              s.days[i + 1]
                                ? { background: "#2870ff", opacity: 0.4 + (0.6 * s.days[i + 1]) / maxPerDay }
                                : undefined
                            }
                          />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="dual">
            <div>
              <h3>{pick(locale, "Répartition par setup", "Breakdown by setup")}</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Setup</th>
                      <th>{pick(locale, "Opérations", "Trades")}</th>
                      <th>Win rate</th>
                      <th>{pick(locale, "P&L net", "Net P&L")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {setups.map((s) => (
                      <tr key={s.name}>
                        <td>{s.name}</td>
                        <td>{s.count}</td>
                        <td>{plainNumber((s.wins / s.count) * 100, locale, 1)} %</td>
                        <td className={sign(s.pnl)}>{signedMoney(s.pnl, currency, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h3>{pick(locale, "Résultats par actif", "Results by asset")}</h3>
              <AssetBars rows={assets} currency={currency} onOpen={openSymbol} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
