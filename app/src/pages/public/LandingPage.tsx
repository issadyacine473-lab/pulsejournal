import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AssetBars, Metrics } from "../../components/DashboardView";
import { EquityLine } from "../../components/EquityLine";
import { Icon } from "../../components/Icon";
import { MonthCalendar } from "../../components/MonthCalendar";
import { Scene } from "../../components/Scene";
import { netOf, TradeTable } from "../../components/TradeTable";
import { useApp } from "../../context/AppContext";
import { DEMO_JOURNAL, DEMO_MONTH, demoTrades } from "../../lib/demo";
import { pick } from "../../lib/i18n";
import { computeStats } from "../../lib/stats";

type Tab = "journal" | "performances" | "calendrier";

export default function LandingPage() {
  const { locale, session, config } = useApp();
  const { hash, key } = useLocation();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("journal");

  const trades = useMemo(() => demoTrades(locale), [locale]);
  const stats = useMemo(() => computeStats(trades), [trades]);
  const assets = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const t of trades) totals[t.symbol] = (totals[t.symbol] ?? 0) + netOf(t);
    return Object.entries(totals)
      .map(([name, pnl]) => ({ name, pnl }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [trades]);

  useEffect(() => {
    if (hash === "#apercu") document.getElementById("apercu")?.scrollIntoView({ behavior: "smooth" });
  }, [hash, key]);

  const tabs: { id: Tab; label: string }[] = [
    { id: "journal", label: "Journal" },
    { id: "performances", label: pick(locale, "Performances", "Performance") },
    { id: "calendrier", label: pick(locale, "Calendrier", "Calendar") },
  ];

  const plans = [
    {
      name: pick(locale, "Gratuit", "Free"),
      price: "0 €",
      note: pick(locale, "Pour démarrer, sans carte bancaire.", "To get started, no card needed."),
      items: [
        pick(locale, "1 journal actif", "1 active journal"),
        pick(locale, "30 opérations par mois", "30 trades per month"),
        pick(locale, "Statistiques complètes et export", "Full analytics and export"),
      ],
    },
    {
      name: "Pro",
      price: `${config.pro_price_eur} €`,
      note: pick(
        locale,
        `${config.trial_days} jours d’essai gratuit.`,
        `${config.trial_days}-day free trial.`,
      ),
      items: [
        pick(locale, "Journaux et opérations illimités", "Unlimited journals and trades"),
        pick(locale, "Captures d’écran privées", "Private screenshots"),
        pick(locale, "Import CSV et rapports PDF", "CSV import and PDF reports"),
      ],
    },
  ];

  const faqs: [string, string][] = [
    [
      pick(locale, "Que devient ma démo si je crée un compte ?", "What happens to my demo when I sign up?"),
      pick(
        locale,
        "La démo est un exemple en lecture seule avec des données fictives. Ton journal personnel démarre vide.",
        "The demo is a read-only example with fictional data. Your personal journal starts empty.",
      ),
    ],
    [
      pick(locale, "Où sont enregistrées mes notes ?", "Where are my notes stored?"),
      pick(
        locale,
        "Tes fiches sont enregistrées dans ton compte, hébergé dans l’Union européenne chez Supabase. Chaque compte n’accède qu’à ses propres données, et tu peux tout exporter depuis la page Compte.",
        "Your entries are saved in your account, hosted in the European Union with Supabase. Each account only sees its own data, and you can export everything from the Account page.",
      ),
    ],
    [
      pick(locale, "Comment récupérer mon accès ?", "How can I recover my account?"),
      pick(
        locale,
        "Avec un identifiant, choisis « Mot de passe oublié ? » et utilise ton code de récupération. Conserve le nouveau code après la réinitialisation. Si tu as perdu à la fois ton mot de passe et ton code, l’accès ne peut pas être rétabli.",
        "For username accounts, select “Forgot password?” and enter your recovery code. Save the new code after resetting. Without both a password and a recovery code, access cannot be restored.",
      ),
    ],
    [
      pick(locale, "Comment annuler mon abonnement Pro ?", "How do I cancel my Pro subscription?"),
      pick(
        locale,
        "Depuis la page Compte, à tout moment. L’accès Pro reste actif jusqu’à la fin de la période payée, puis ton compte repasse en Gratuit sans perte de données.",
        "From the Account page, at any time. Pro stays active until the end of the paid period, then your account goes back to Free without losing data.",
      ),
    ],
    [
      pick(locale, "Puis-je passer un ordre ici ?", "Can I place an order here?"),
      pick(
        locale,
        "Non. PulseJournal sert à relire les opérations déjà clôturées. Il ne se connecte à aucun courtier et n’exécute aucun ordre.",
        "No. PulseJournal records closed trades only. It does not connect to brokers or execute orders.",
      ),
    ],
  ];

  return (
    <>
      <section className="ink">
        <Scene />
        <div className="lead">
          <h1>{pick(locale, "Ton journal de trading.", "Your trading journal.")}</h1>
          <p>
            {pick(
              locale,
              "Garde une trace de chaque opération clôturée, de tes décisions et de tes résultats.",
              "Keep a record of every closed trade, your decisions and your results.",
            )}
          </p>
          <div className="lead-buttons">
            <Link to={session ? "/app" : "/inscription"} className="btn btn-primary">
              {session
                ? pick(locale, "Ouvrir mon journal", "Open my journal")
                : pick(locale, "Créer mon compte", "Create my account")}
              <Icon name="arrow-right" />
            </Link>
            <Link to="/demo" className="btn secondary">
              {pick(locale, "Explorer la démo", "Explore the demo")}
            </Link>
          </div>
          <small>
            {pick(locale, "Démo sans inscription · Données fictives", "No sign-up demo · Fictional data")}
          </small>
        </div>
        <button
          type="button"
          className="explore"
          aria-label={pick(locale, "Voir l’aperçu", "See the preview")}
          onClick={() => document.getElementById("apercu")?.scrollIntoView({ behavior: "smooth" })}
        >
          <Icon name="arrow-down" />
        </button>
      </section>

      <div className="showcase" id="apercu">
        <section className="archive-row">
          <img src="/archive.webp" width="1672" height="941" alt="" loading="lazy" />
          <div>
            <small>{pick(locale, "DÉMONSTRATION   /   NOVEMBRE 2026", "DEMO   /   NOVEMBER 2026")}</small>
            <h2>{pick(locale, "Un mois dans PulseJournal.", "A month in PulseJournal.")}</h2>
            <p>
              {pick(
                locale,
                "Ouvre une fiche, suis l’évolution du résultat net ou sélectionne une journée pour retrouver les notes de séance.",
                "Open an entry, follow the net result or pick a day to find your session notes.",
              )}
            </p>
          </div>
        </section>

        <div className="tabs" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={tab === t.id ? "active" : ""}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="exhibit" role="tabpanel">
          {tab === "journal" && (
            <TradeTable
              trades={[...trades].reverse().slice(0, 4)}
              journals={[DEMO_JOURNAL]}
              onOpen={(t) => navigate(`/demo/journal?q=${t.symbol}`)}
            />
          )}
          {tab === "performances" && (
            <>
              <Metrics stats={stats} currency="EUR" />
              <div className="dual">
                <div className="exhibit-graph">
                  <EquityLine
                    values={stats.equityCurve.map((p) => p.equity)}
                    label={pick(locale, "Résultat net cumulé", "Cumulative net result")}
                  />
                </div>
                <div>
                  <AssetBars
                    rows={assets}
                    currency="EUR"
                    onOpen={(s) => navigate(`/demo/journal?q=${s}`)}
                  />
                </div>
              </div>
            </>
          )}
          {tab === "calendrier" && (
            <MonthCalendar
              month={DEMO_MONTH}
              dailyPnl={stats.dailyPnl}
              currency="EUR"
              onDay={(d) => navigate(`/demo/journal?from=${d}&to=${d}`)}
            />
          )}
        </div>

        <section className="questions plans">
          <div>
            <h2>{pick(locale, "Tarifs", "Pricing")}</h2>
            <Link to="/tarifs" className="title-link">
              {pick(locale, "Voir le détail", "See the details")} <Icon name="arrow-right" />
            </Link>
          </div>
          <div className="plan-list">
            {plans.map((p) => (
              <div key={p.name}>
                <small>{p.name}</small>
                <h3>
                  {p.price} <span>{pick(locale, "/ mois", "/ month")}</span>
                </h3>
                <p>{p.note}</p>
                <ul>
                  {p.items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="questions">
          <h2>{pick(locale, "Questions fréquentes", "Frequently asked questions")}</h2>
          <div>
            {faqs.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q} <Icon name="plus" size={18} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
