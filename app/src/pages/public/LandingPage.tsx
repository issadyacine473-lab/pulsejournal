import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { pick } from "../../lib/i18n";

const SAMPLE_POINTS = [
  { x: 0, y: 112 },
  { x: 52, y: 102 },
  { x: 104, y: 108 },
  { x: 156, y: 86 },
  { x: 208, y: 92 },
  { x: 260, y: 68 },
  { x: 312, y: 74 },
  { x: 364, y: 50 },
  { x: 416, y: 56 },
  { x: 468, y: 34 },
  { x: 520, y: 20 },
];

const CURVE_PATH = SAMPLE_POINTS.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
const AREA_PATH = `${CURVE_PATH} L 520 130 L 0 130 Z`;

export default function LandingPage() {
  const { locale, session, config } = useApp();

  const features = [
    {
      title: pick(locale, "Multi-journaux", "Multi-journals"),
      desc: pick(
        locale,
        "Sépare tes stratégies (swing, intraday, crypto, prop firm ou démo) dans des journaux indépendants avec leurs propres devises et règles.",
        "Separate your strategies (swing, intraday, crypto, prop firm, or demo) into independent journals with their own currencies and rules.",
      ),
    },
    {
      title: pick(locale, "Statistiques avancées", "Advanced analytics"),
      desc: pick(
        locale,
        "Courbe de capital, win rate, profit factor, ratio R moyen, drawdown et calendrier PnL mensuel calculés automatiquement.",
        "Equity curve, win rate, profit factor, average R-multiple, drawdown, and monthly PnL calendar calculated automatically.",
      ),
    },
    {
      title: pick(locale, "Captures privées", "Private screenshots"),
      desc: pick(
        locale,
        "Attache tes graphiques avant et après exécution. Tes images sont stockées dans un bucket privé chiffré, accessibles uniquement via URL signée.",
        "Attach before and after charts. Your images live in an encrypted private bucket, accessible only via signed URLs.",
      ),
    },
    {
      title: pick(locale, "Import CSV", "CSV Import"),
      desc: pick(
        locale,
        "Importe rapidement l'historique de ton courtier ou plateforme avec correspondance des colonnes assistée et aperçu avant validation.",
        "Quickly bring in your broker or platform history with assisted column mapping and a preview before saving.",
      ),
    },
    {
      title: pick(locale, "Rapports PDF", "PDF Reports"),
      desc: pick(
        locale,
        "Génère des bilans mensuels et annuels propres et lisibles en un clic pour archiver tes performances ou préparer tes revues.",
        "Generate clean, readable monthly and annual summaries in one click to archive your performance or prepare reviews.",
      ),
    },
    {
      title: pick(locale, "Confidentialité", "Privacy first"),
      desc: pick(
        locale,
        "Hébergement en Union européenne (eu-west-3), aucune publicité, aucun cookie de suivi, isolation stricte de tes données et export intégral à tout moment.",
        "Hosted in the EU (eu-west-3), zero ads, no tracking cookies, strict tenant isolation, and full data export at any time.",
      ),
    },
  ];

  const faqs = [
    {
      q: pick(
        locale,
        "Puis-je me connecter avec Google ou GitHub ?",
        "Can I sign in with Google or GitHub?",
      ),
      a: pick(
        locale,
        "Oui. PulseJournal prend en charge la connexion OAuth sécurisée via Google et GitHub (ainsi que Apple, Microsoft ou identifiant/mot de passe lorsqu'ils sont activés). Aucun mot de passe tiers n'est stocké par nos soins.",
        "Yes. PulseJournal supports secure OAuth sign-in with Google and GitHub (plus Apple, Microsoft, or email/password when enabled). We never store third-party passwords.",
      ),
    },
    {
      q: pick(
        locale,
        "Mes données de trading restent-elles privées ?",
        "Does my trading data stay private?",
      ),
      a: pick(
        locale,
        "Absolument. Tes journaux, trades, notes et captures sont isolés par sécurité au niveau ligne (RLS) sur Supabase (région UE eu-west-3). Nous n'affichons aucune publicité, n'utilisons aucun cookie publicitaire et ne revendons aucune donnée.",
        "Absolutely. Your journals, trades, notes, and screenshots are isolated with Row Level Security (RLS) on Supabase (EU region eu-west-3). We show zero ads, use no ad cookies, and never sell your data.",
      ),
    },
    {
      q: pick(
        locale,
        "Quelles sont les limites du plan Gratuit ?",
        "What are the limits of the Free plan?",
      ),
      a: pick(
        locale,
        "Le plan Gratuit permet de créer 1 journal actif et d'enregistrer jusqu'à 30 trades par mois, avec accès aux statistiques complètes et à l'export JSON/CSV. Il est idéal pour démarrer sans engagement.",
        "The Free plan includes 1 active journal and up to 30 trades per month, with full analytics and JSON/CSV export. It's ideal for getting started with no commitment.",
      ),
    },
    {
      q: pick(
        locale,
        "Comment annuler mon abonnement Pro ?",
        "How do I cancel my Pro subscription?",
      ),
      a: pick(
        locale,
        "Tu peux annuler à tout moment depuis la page Compte via le portail client Stripe en deux clics. Ton accès Pro reste actif jusqu'à la fin de la période déjà facturée, puis ton compte repasse automatiquement en Gratuit sans perte de données.",
        "You can cancel anytime from the Account page via the Stripe customer portal in two clicks. Your Pro access stays active until the end of the current billing period, then automatically reverts to Free without losing your data.",
      ),
    },
  ];

  return (
    <>
      <section className="hero">
        <div className="container">
          <span className="badge badge-pro">
            {pick(locale, "Journal de trading privé", "Private trading journal")}
          </span>
          <h1>
            {pick(
              locale,
              "Analyse tes trades avec rigueur, en toute confidentialité.",
              "Review your trades with discipline, in complete privacy.",
            )}
          </h1>
          <p className="lead">
            {pick(
              locale,
              "PulseJournal centralise tes journaux, statistiques, captures d'écran privées et rapports PDF dans une interface sobre, rapide et sans cookies publicitaires.",
              "PulseJournal brings together your journals, analytics, private chart screenshots, and PDF reports in a clean, fast interface with zero ad cookies.",
            )}
          </p>
          <div className="row" style={{ justifyContent: "center" }}>
            <Link
              to={session ? "/app" : "/inscription"}
              className="btn btn-primary btn-lg"
            >
              {session
                ? pick(locale, "Ouvrir l'application", "Open the app")
                : pick(locale, "Commencer gratuitement", "Start for free")}
            </Link>
            <Link to="/tarifs" className="btn btn-lg">
              {pick(locale, "Voir les tarifs", "View pricing")}
            </Link>
          </div>

          <div
            className="preview-mock"
            aria-label={pick(
              locale,
              "Aperçu de tableau de bord PulseJournal (données d'exemple)",
              "PulseJournal dashboard preview (sample data)",
            )}
          >
            <div className="row-between mb-2">
              <div className="row" style={{ gap: "0.5rem" }}>
                <span className="chip">
                  {pick(locale, "Journal principal · EUR", "Main journal · EUR")}
                </span>
                <span className="tiny muted">
                  {pick(locale, "Données d'exemple", "Sample data")}
                </span>
              </div>
              <span className="badge badge-pro">
                {pick(locale, "30 derniers jours", "Last 30 days")}
              </span>
            </div>

            <div className="grid-4">
              <div className="kpi-card">
                <div className="kpi-label">{pick(locale, "PnL net", "Net PnL")}</div>
                <div className="kpi-value gain">+2 480 €</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">{pick(locale, "Win rate", "Win rate")}</div>
                <div className="kpi-value">61,4 %</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">
                  {pick(locale, "Profit factor", "Profit factor")}
                </div>
                <div className="kpi-value">2,18</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">
                  {pick(locale, "Ratio R moyen", "Average R")}
                </div>
                <div className="kpi-value gain">+1,42 R</div>
              </div>
            </div>

            <div className="card mt-2" style={{ background: "rgba(3, 4, 5, 0.55)" }}>
              <div className="row-between mb-2">
                <span className="small muted">
                  {pick(locale, "Courbe de capital simulée", "Simulated equity curve")}
                </span>
                <span className="small gain">+12,4 %</span>
              </div>
              <svg
                viewBox="0 0 520 130"
                width="100%"
                height="130"
                role="img"
                aria-label={pick(
                  locale,
                  "Graphique illustrant une courbe de capital en hausse",
                  "Illustration chart showing an upward equity curve",
                )}
                style={{ display: "block" }}
              >
                <defs>
                  <linearGradient id="pjCurveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="32" x2="520" y2="32" stroke="#1e2633" strokeDasharray="4 4" />
                <line x1="0" y1="68" x2="520" y2="68" stroke="#1e2633" strokeDasharray="4 4" />
                <line x1="0" y1="104" x2="520" y2="104" stroke="#1e2633" strokeDasharray="4 4" />
                <path d={AREA_PATH} fill="url(#pjCurveGrad)" />
                <path
                  d={CURVE_PATH}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {SAMPLE_POINTS.map((p, idx) => (
                  <circle
                    key={idx}
                    cx={p.x}
                    cy={p.y}
                    r={idx === SAMPLE_POINTS.length - 1 ? 4.5 : 2.5}
                    fill={idx === SAMPLE_POINTS.length - 1 ? "#22c55e" : "#22d3ee"}
                  />
                ))}
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section id="fonctionnalites" className="section">
        <div className="container">
          <div style={{ maxWidth: 640, marginBottom: "1.75rem" }}>
            <h2>
              {pick(
                locale,
                "Tout ce qu'il faut pour progresser avec méthode",
                "Everything you need to improve systematically",
              )}
            </h2>
            <p className="muted">
              {pick(
                locale,
                "Conçu pour aller droit à l'essentiel : saisir vite, analyser juste, protéger tes données.",
                "Built to stay focused: log fast, analyze accurately, and protect your data.",
              )}
            </p>
          </div>
          <div className="grid-3">
            {features.map((f) => (
              <div key={f.title} className="card">
                <h3>{f.title}</h3>
                <p className="muted small" style={{ marginBottom: 0 }}>
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row-between mb-2">
            <div>
              <h2>{pick(locale, "Des tarifs simples et transparents", "Simple, transparent pricing")}</h2>
              <p className="muted" style={{ marginBottom: 0 }}>
                {pick(
                  locale,
                  "Commence gratuitement et passe à Pro quand tu as besoin d'aller plus loin.",
                  "Start for free and upgrade to Pro whenever you need more capacity.",
                )}
              </p>
            </div>
            <Link to="/tarifs" className="link small">
              {pick(locale, "Comparer les offres en détail →", "Compare plans in detail →")}
            </Link>
          </div>

          <div className="grid-2 mt-2">
            <div className="card">
              <span className="badge badge-free">{pick(locale, "GRATUIT", "FREE")}</span>
              <div className="price-big mt-1">
                0 € <span className="muted small" style={{ fontWeight: 400 }}>{pick(locale, "/mois", "/mo")}</span>
              </div>
              <ul className="check-list small">
                <li>{pick(locale, "1 journal actif", "1 active journal")}</li>
                <li>{pick(locale, "Jusqu'à 30 trades par mois", "Up to 30 trades per month")}</li>
                <li>{pick(locale, "Statistiques complètes & export JSON/CSV", "Full analytics & JSON/CSV export")}</li>
              </ul>
              <Link to="/tarifs" className="btn full mt-1">
                {pick(locale, "Découvrir l'offre Gratuite", "Explore Free plan")}
              </Link>
            </div>

            <div className="card card-highlight">
              <div className="row-between">
                <span className="badge badge-pro">PRO</span>
                <span className="tiny muted">
                  {pick(
                    locale,
                    `Essai ${config.trial_days} jours gratuit`,
                    `${config.trial_days}-day free trial`,
                  )}
                </span>
              </div>
              <div className="price-big mt-1">
                {config.pro_price_eur} €{" "}
                <span className="muted small" style={{ fontWeight: 400 }}>
                  {pick(locale, "/mois", "/mo")}
                </span>
              </div>
              <ul className="check-list small">
                <li>{pick(locale, "Journaux et trades illimités", "Unlimited journals & trades")}</li>
                <li>{pick(locale, "Captures d'écran privées chiffrées", "Encrypted private screenshots")}</li>
                <li>{pick(locale, "Import CSV assisté & rapports PDF", "Assisted CSV import & PDF reports")}</li>
              </ul>
              <Link to="/tarifs" className="btn btn-primary full mt-1">
                {pick(locale, "Voir l'offre Pro", "See Pro plan")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: 820 }}>
          <h2>{pick(locale, "Questions fréquentes", "Frequently asked questions")}</h2>
          <div className="mt-2">
            {faqs.map((item) => (
              <details key={item.q} className="faq-item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div
            className="card card-highlight"
            style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}
          >
            <h2>
              {pick(
                locale,
                "Prêt à structurer ton journal de trading ?",
                "Ready to structure your trading journal?",
              )}
            </h2>
            <p className="muted" style={{ maxWidth: 520, margin: "0 auto 1.5rem" }}>
              {pick(
                locale,
                "Crée ton compte gratuitement en moins d'une minute avec Google ou GitHub et enregistre ton premier trade.",
                "Create your free account in under a minute with Google or GitHub and log your first trade.",
              )}
            </p>
            <div className="row" style={{ justifyContent: "center" }}>
              <Link
                to={session ? "/app" : "/inscription"}
                className="btn btn-primary btn-lg"
              >
                {session
                  ? pick(locale, "Accéder à mon tableau de bord", "Go to my dashboard")
                  : pick(locale, "Créer mon compte gratuit", "Create my free account")}
              </Link>
              <Link to="/tarifs" className="btn btn-lg">
                {pick(locale, "Tarifs", "Pricing")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
