import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { supabase, type Journal, type Trade } from "../../lib/supabase";
import {
  computeStats,
  convertAmount,
  fetchFxRates,
  formatMoney,
} from "../../lib/stats";
import { fetchAllRows } from "../../lib/fetchAll";
import { pick, tr } from "../../lib/i18n";

type PeriodType = "monthly" | "yearly";

function pdfMoney(value: number, currency: string, locale: string): string {
  // jsPDF's built-in Helvetica font garbles narrow/non-breaking spaces from fr-FR Intl.NumberFormat
  return formatMoney(value, currency, locale).replace(/[\u00a0\u202f]/g, " ");
}

function currentMonthValue(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export default function ReportsPage() {
  const { session, profile, plan, locale } = useApp();
  const [journals, setJournals] = useState<Journal[]>([]);
  const [periodType, setPeriodType] = useState<PeriodType>("monthly");
  const [month, setMonth] = useState(currentMonthValue);
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [journalId, setJournalId] = useState("");
  const [trades, setTrades] = useState<Trade[]>([]);
  const [fxRates, setFxRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const baseCurrency = useMemo(() => {
    if (journalId) {
      const selected = journals.find((j) => j.id === journalId);
      if (selected?.currency) return selected.currency.toUpperCase();
    }
    return (profile?.currency || "EUR").toUpperCase();
  }, [journalId, journals, profile?.currency]);

  useEffect(() => {
    if (!session?.user || !plan?.pro) return;
    supabase
      .from("journals")
      .select("*")
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        setJournals(data ?? []);
      });
  }, [session?.user, plan?.pro]);

  useEffect(() => {
    if (!plan?.pro) return;
    fetchFxRates(baseCurrency).then(setFxRates);
  }, [baseCurrency, plan?.pro]);

  const periodRange = useMemo(() => {
    if (periodType === "monthly") {
      const [yStr, mStr] = month.split("-");
      const y = Number(yStr);
      const m = Number(mStr);
      if (!y || !m || m < 1 || m > 12) return null;
      const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
      const end = new Date(Date.UTC(y, m, 1, 0, 0, 0));
      const label = start.toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
      return {
        startIso: start.toISOString(),
        endIso: end.toISOString(),
        label,
        slug: `${y}-${String(m).padStart(2, "0")}`,
      };
    }
    const y = Number(year);
    if (!y || y < 2000 || y > 2100) return null;
    const start = new Date(Date.UTC(y, 0, 1, 0, 0, 0));
    const end = new Date(Date.UTC(y + 1, 0, 1, 0, 0, 0));
    return {
      startIso: start.toISOString(),
      endIso: end.toISOString(),
      label: String(y),
      slug: String(y),
    };
  }, [periodType, month, year, locale]);

  useEffect(() => {
    if (!session?.user || !plan?.pro || !periodRange) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setNotice("");

    fetchAllRows((from, to) => {
      const query = supabase
        .from("trades")
        .select("*", { count: "exact" })
        .gte("closed_at", periodRange.startIso)
        .lt("closed_at", periodRange.endIso);
      return (journalId ? query.eq("journal_id", journalId) : query)
        .order("closed_at", { ascending: true })
        .order("id")
        .range(from, to);
    }).then(({ data, error: err }) => {
      if (cancelled) return;
      if (err) {
        setError(err.message || tr(locale, "error_generic"));
        setTrades([]);
      } else {
        setTrades(data);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [session?.user, plan?.pro, periodRange, journalId, locale]);

  const journalCurrencies = useMemo(() => {
    const map: Record<string, string> = {};
    for (const j of journals) map[j.id] = j.currency;
    return map;
  }, [journals]);

  const stats = useMemo(
    () =>
      computeStats(
        trades,
        (v, from) => convertAmount(v, from, baseCurrency, fxRates),
        journalCurrencies,
      ),
    [trades, baseCurrency, fxRates, journalCurrencies],
  );

  const selectedJournalName = useMemo(() => {
    if (!journalId) return pick(locale, "Tous les journaux", "All journals");
    return journals.find((j) => j.id === journalId)?.name ?? pick(locale, "Journal", "Journal");
  }, [journalId, journals, locale]);

  const handleGeneratePdf = async () => {
    if (!periodRange) return;
    setError("");
    setNotice("");
    setGenerating(true);

    try {
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);

      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();

      // Header band
      doc.setFillColor(11, 14, 19);
      doc.rect(0, 0, pageW, 28, "F");
      doc.setTextColor(238, 242, 247);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("PulseJournal", 14, 13);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(148, 163, 184);
      const reportTitle =
        periodType === "monthly"
          ? pick(locale, "Rapport mensuel de trading", "Monthly trading report")
          : pick(locale, "Rapport annuel de trading", "Yearly trading report");
      doc.text(reportTitle, 14, 21);

      const generatedAt = new Date().toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR");
      doc.text(`${pick(locale, "Généré le", "Generated on")} ${generatedAt}`, pageW - 14, 13, {
        align: "right",
      });
      doc.text(`${periodRange.label} | ${selectedJournalName}`, pageW - 14, 21, {
        align: "right",
      });

      // Reset text color for body
      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(pick(locale, "Synthèse des performances", "Performance summary"), 14, 39);

      const pfText =
        stats.profitFactor === null ? "∞" : stats.profitFactor.toFixed(2);
      const avgRText =
        stats.avgR === null ? "—" : `${stats.avgR.toFixed(2)}R`;

      autoTable(doc, {
        startY: 43,
        theme: "grid",
        headStyles: { fillColor: [30, 38, 51], textColor: [255, 255, 255] },
        styles: { fontSize: 9, cellPadding: 3 },
        head: [[pick(locale, "Indicateur", "Metric"), pick(locale, "Valeur", "Value"), pick(locale, "Indicateur", "Metric"), pick(locale, "Valeur", "Value")]],
        body: [
          [
            pick(locale, "PnL Net", "Net PnL"),
            pdfMoney(stats.netPnl, baseCurrency, locale),
            pick(locale, "Trades clôturés", "Closed trades"),
            `${stats.totalTrades} (${stats.wins}W / ${stats.losses}L / ${stats.breakeven}BE)`,
          ],
          [
            pick(locale, "Taux de réussite", "Winrate"),
            `${stats.winrate.toFixed(1)}%`,
            "Profit Factor",
            pfText,
          ],
          [
            pick(locale, "Espérance / trade", "Expectancy / trade"),
            pdfMoney(stats.expectancy, baseCurrency, locale),
            pick(locale, "Drawdown max", "Max drawdown"),
            pdfMoney(stats.maxDrawdown, baseCurrency, locale),
          ],
          [
            pick(locale, "Gain moyen", "Avg win"),
            pdfMoney(stats.avgWin, baseCurrency, locale),
            pick(locale, "Perte moyenne", "Avg loss"),
            pdfMoney(stats.avgLoss, baseCurrency, locale),
          ],
          [
            pick(locale, "R moyen", "Avg R"),
            avgRText,
            pick(locale, "Devise d'affichage", "Display currency"),
            baseCurrency,
          ],
        ],
      });

      const afterKpiY =
        ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 95) + 10;

      // Setup breakdown
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(pick(locale, "Répartition par setup", "Breakdown by setup"), 14, afterKpiY);

      autoTable(doc, {
        startY: afterKpiY + 4,
        theme: "striped",
        headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255] },
        styles: { fontSize: 9, cellPadding: 2.5 },
        head: [[
          "Setup",
          "Trades",
          pick(locale, "Winrate", "Winrate"),
          pick(locale, "PnL Net", "Net PnL"),
        ]],
        body:
          stats.bySetup.length > 0
            ? stats.bySetup.map((s) => [
                s.setup,
                String(s.count),
                `${s.winrate.toFixed(1)}%`,
                pdfMoney(s.pnl, baseCurrency, locale),
              ])
            : [[pick(locale, "Aucune donnée", "No data"), "0", "0%", pdfMoney(0, baseCurrency, locale)]],
      });

      const afterSetupY =
        ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? afterKpiY + 25) + 10;

      // Trades table
      if (afterSetupY > 250) doc.addPage();
      const tradesStartTitleY = afterSetupY > 250 ? 20 : afterSetupY;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(pick(locale, "Détail des trades", "Trades detail"), 14, tradesStartTitleY);

      autoTable(doc, {
        startY: tradesStartTitleY + 4,
        theme: "striped",
        headStyles: { fillColor: [30, 38, 51], textColor: [255, 255, 255] },
        styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: {
          5: { cellWidth: 26, halign: "right" },
          6: { cellWidth: 50 },
        },
        head: [[
          pick(locale, "Date", "Date"),
          pick(locale, "Symbole", "Symbol"),
          pick(locale, "Sens", "Side"),
          "Setup",
          pick(locale, "Frais", "Fees"),
          pick(locale, "PnL Net", "Net PnL"),
          "Notes",
        ]],
        body:
          trades.length > 0
            ? trades.map((t) => {
                const fromCur = journalCurrencies[t.journal_id];
                const net = convertAmount(Number(t.pnl) - Number(t.fees || 0), fromCur, baseCurrency, fxRates);
                const feesConv = convertAmount(Number(t.fees || 0), fromCur, baseCurrency, fxRates);
                const noteSnippet = (t.notes || "").replace(/\s+/g, " ").trim().slice(0, 70);
                return [
                  t.closed_at.slice(0, 10),
                  t.symbol,
                  t.side.toUpperCase(),
                  t.setup || "—",
                  pdfMoney(feesConv, baseCurrency, locale),
                  pdfMoney(net, baseCurrency, locale),
                  noteSnippet || "—",
                ];
              })
            : [[pick(locale, "Aucun trade sur cette période.", "No trades in this period."), "", "", "", "", "", ""]],
      });

      const fileName = `pulsejournal-rapport-${periodRange.slug}.pdf`;
      doc.save(fileName);
      setNotice(
        pick(
          locale,
          `PDF téléchargé : ${fileName}`,
          `PDF downloaded: ${fileName}`,
        ),
      );
    } catch {
      setError(
        pick(
          locale,
          "Impossible de générer le PDF pour le moment.",
          "Could not generate the PDF right now.",
        ),
      );
    } finally {
      setGenerating(false);
    }
  };

  if (!plan) {
    return <p className="muted">{tr(locale, "loading")}</p>;
  }

  if (!plan.pro) {
    return (
      <div className="stack">
        <div>
          <h1>{tr(locale, "nav_reports")}</h1>
          <p className="muted">
            {pick(
              locale,
              "Génère des bilans mensuels et annuels propres au format PDF.",
              "Generate clean monthly and yearly PDF trading reports.",
            )}
          </p>
        </div>
        <div className="card card-highlight stack" style={{ maxWidth: 620 }}>
          <div className="row-between">
            <h3>{pick(locale, "Fonctionnalité réservée au plan Pro", "Pro plan feature")}</h3>
            <span className="badge badge-pro">{tr(locale, "pro_badge")}</span>
          </div>
          <p className="muted small">
            {pick(
              locale,
              "Les rapports PDF mensuels et annuels (KPIs, répartition par setup et détail des trades) sont inclus dans le plan Pro.",
              "Monthly and yearly PDF reports (KPIs, setup breakdown, and trades detail) are included in the Pro plan.",
            )}
          </p>
          <div className="row">
            <Link to="/tarifs" className="btn btn-primary">
              {tr(locale, "upgrade_cta")}
            </Link>
            <Link to="/app" className="btn">
              {tr(locale, "nav_dashboard")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => String(currentYear - i));

  return (
    <div className="stack">
      <div>
        <h1>{tr(locale, "nav_reports")}</h1>
        <p className="muted small">
          {pick(
            locale,
            "Sélectionne une période et un journal pour exporter un rapport PDF complet généré localement dans ton navigateur.",
            "Choose a period and journal to export a complete PDF report generated locally in your browser.",
          )}
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="alert alert-ok" role="status">
          {notice}
        </div>
      )}

      <div className="card stack">
        <div className="grid-3">
          <div className="field">
            <label htmlFor="report-type">
              {pick(locale, "Type de période", "Period type")}
            </label>
            <select
              id="report-type"
              value={periodType}
              onChange={(e) => setPeriodType(e.target.value as PeriodType)}
            >
              <option value="monthly">{pick(locale, "Mensuel", "Monthly")}</option>
              <option value="yearly">{pick(locale, "Annuel", "Yearly")}</option>
            </select>
          </div>

          {periodType === "monthly" ? (
            <div className="field">
              <label htmlFor="report-month">{pick(locale, "Mois", "Month")}</label>
              <input
                id="report-month"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </div>
          ) : (
            <div className="field">
              <label htmlFor="report-year">{pick(locale, "Année", "Year")}</label>
              <select
                id="report-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="field">
            <label htmlFor="report-journal">
              {pick(locale, "Journal (optionnel)", "Journal (optional)")}
            </label>
            <select
              id="report-journal"
              value={journalId}
              onChange={(e) => setJournalId(e.target.value)}
            >
              <option value="">{pick(locale, "Tous les journaux", "All journals")}</option>
              {journals.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name} ({j.currency})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="row-between">
          <span className="muted small">
            {loading
              ? tr(locale, "loading")
              : pick(
                  locale,
                  `${trades.length} trade(s) trouvé(s) pour ${periodRange?.label ?? "—"} (${baseCurrency})`,
                  `${trades.length} trade(s) found for ${periodRange?.label ?? "—"} (${baseCurrency})`,
                )}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGeneratePdf}
            disabled={loading || generating || !periodRange}
          >
            {generating
              ? pick(locale, "Génération du PDF…", "Generating PDF…")
              : pick(locale, "Télécharger le rapport PDF", "Download PDF report")}
          </button>
        </div>
      </div>

      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">{pick(locale, "PnL Net", "Net PnL")}</div>
          <div className={`kpi-value ${stats.netPnl >= 0 ? "gain" : "loss"}`}>
            {formatMoney(stats.netPnl, baseCurrency, locale)}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{pick(locale, "Trades", "Trades")}</div>
          <div className="kpi-value">{stats.totalTrades}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{pick(locale, "Winrate", "Winrate")}</div>
          <div className="kpi-value">{stats.winrate.toFixed(1)}%</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Profit Factor</div>
          <div className="kpi-value">
            {stats.profitFactor === null ? "∞" : stats.profitFactor.toFixed(2)}
          </div>
        </div>
      </div>

      <div className="card stack">
        <h3>{pick(locale, "Aperçu par setup", "Setup breakdown preview")}</h3>
        {stats.bySetup.length === 0 ? (
          <p className="muted small">
            {pick(
              locale,
              "Aucun trade clôturé sur cette période.",
              "No closed trades in this period.",
            )}
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Setup</th>
                  <th>Trades</th>
                  <th>Winrate</th>
                  <th>{pick(locale, "PnL Net", "Net PnL")}</th>
                </tr>
              </thead>
              <tbody>
                {stats.bySetup.map((s) => (
                  <tr key={s.setup}>
                    <td>{s.setup}</td>
                    <td>{s.count}</td>
                    <td>{s.winrate.toFixed(1)}%</td>
                    <td className={s.pnl >= 0 ? "gain" : "loss"}>
                      {formatMoney(s.pnl, baseCurrency, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
