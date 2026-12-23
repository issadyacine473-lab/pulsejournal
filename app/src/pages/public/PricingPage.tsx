import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { callEdge } from "../../lib/supabase";
import { pick } from "../../lib/i18n";

export default function PricingPage() {
  const { session, config, plan, locale } = useApp();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPro = Boolean(plan?.pro);

  async function handleCheckout() {
    setError(null);
    if (!config.billing_enabled) return;
    if (!session) {
      navigate("/connexion?next=/tarifs");
      return;
    }

    setLoading(true);
    try {
      const res = await callEdge<{ url?: string; error?: string }>(
        "billing",
        { action: "checkout" },
        session.access_token,
      );
      if (!res.ok || !res.data?.url) {
        setError(
          res.data?.error ??
            pick(
              locale,
              "Impossible de démarrer le paiement pour le moment. Réessaie dans un instant.",
              "Unable to start checkout right now. Please try again in a moment.",
            ),
        );
        return;
      }
      window.location.assign(res.data.url);
    } catch {
      setError(
        pick(
          locale,
          "Erreur réseau lors de la création de la session de paiement.",
          "Network error while creating the checkout session.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 920 }}>
        <div style={{ textAlign: "center", marginBottom: "2.25rem" }}>
          <span className="badge badge-pro">{pick(locale, "TARIFS", "PRICING")}</span>
          <h1 className="mt-1">
            {pick(
              locale,
              "Une offre claire, sans surprise.",
              "Clear pricing, no surprises.",
            )}
          </h1>
          <p className="muted" style={{ maxWidth: 560, margin: "0 auto" }}>
            {pick(
              locale,
              "Commence gratuitement sans carte bancaire. Passe à Pro quand tu veux débloquer les fonctionnalités avancées.",
              "Start for free with no credit card required. Upgrade to Pro whenever you need the full toolkit.",
            )}
          </p>
        </div>

        {error && (
          <div className="alert alert-error mb-2" role="alert">
            {error}
          </div>
        )}

        <div className="grid-2">
          <div className="card" style={{ display: "flex", flexDirection: "column" }}>
            <div className="row-between">
              <span className="badge badge-free">{pick(locale, "GRATUIT", "FREE")}</span>
              {session && !isPro && (
                <span className="chip">{pick(locale, "Plan actuel", "Current plan")}</span>
              )}
            </div>
            <h2 className="mt-1">{pick(locale, "Gratuit", "Free")}</h2>
            <div className="price-big">
              0 €{" "}
              <span className="muted small" style={{ fontWeight: 400 }}>
                {pick(locale, "/mois", "/mo")}
              </span>
            </div>
            <p className="muted small mt-1">
              {pick(
                locale,
                "Pour débuter et suivre tes trades au quotidien.",
                "To get started and track your daily trades.",
              )}
            </p>
            <ul className="check-list small" style={{ flex: 1 }}>
              <li>{pick(locale, "1 journal actif", "1 active journal")}</li>
              <li>{pick(locale, "30 trades / mois", "30 trades / month")}</li>
              <li>{pick(locale, "Statistiques complètes", "Full analytics")}</li>
              <li>{pick(locale, "Export JSON / CSV", "JSON / CSV export")}</li>
            </ul>
            {session ? (
              <Link to="/app" className="btn full mt-2">
                {pick(locale, "Ouvrir l'application", "Open the app")}
              </Link>
            ) : (
              <Link to="/inscription" className="btn full mt-2">
                {pick(locale, "Créer un compte gratuit", "Create a free account")}
              </Link>
            )}
          </div>

          <div
            className="card card-highlight"
            style={{ display: "flex", flexDirection: "column" }}
          >
            <div className="row-between">
              <span className="badge badge-pro">PRO</span>
              {isPro ? (
                <span className="chip">{pick(locale, "Plan actuel", "Current plan")}</span>
              ) : (
                <span className="tiny muted">
                  {pick(
                    locale,
                    `Essai ${config.trial_days} jours gratuit`,
                    `${config.trial_days}-day free trial`,
                  )}
                </span>
              )}
            </div>
            <h2 className="mt-1">Pro</h2>
            <div className="price-big">
              {config.pro_price_eur} €{" "}
              <span className="muted small" style={{ fontWeight: 400 }}>
                {pick(locale, "/mois", "/mo")}
              </span>
            </div>
            <p className="muted small mt-1">
              {pick(
                locale,
                `Essai ${config.trial_days} jours gratuit, puis ${config.pro_price_eur} €/mois. Sans engagement.`,
                `${config.trial_days}-day free trial, then €${config.pro_price_eur}/month. Cancel anytime.`,
              )}
            </p>
            <ul className="check-list small" style={{ flex: 1 }}>
              <li>
                {pick(
                  locale,
                  "Journaux et trades illimités",
                  "Unlimited journals & trades",
                )}
              </li>
              <li>
                {pick(
                  locale,
                  "Captures d'écran privées (Storage chiffré)",
                  "Private screenshots (encrypted Storage)",
                )}
              </li>
              <li>{pick(locale, "Import CSV assisté", "Assisted CSV import")}</li>
              <li>
                {pick(
                  locale,
                  "Rapports PDF mensuels / annuels",
                  "Monthly / annual PDF reports",
                )}
              </li>
            </ul>

            <div className="mt-2 stack" style={{ gap: "0.55rem" }}>
              {!config.billing_enabled ? (
                <>
                  <button type="button" className="btn btn-primary full" disabled>
                    {pick(
                      locale,
                      "Paiement bientôt disponible",
                      "Payments coming soon",
                    )}
                  </button>
                  <div className="alert small muted">
                    {pick(
                      locale,
                      "La facturation Stripe n'est pas encore activée sur cette instance. Tu peux utiliser l'offre Gratuite dès maintenant.",
                      "Stripe billing is not yet enabled on this instance. You can start using the Free plan right now.",
                    )}
                  </div>
                </>
              ) : isPro ? (
                <Link to="/app/compte" className="btn btn-primary full">
                  {pick(locale, "Gérer mon abonnement", "Manage my subscription")}
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary full"
                  onClick={handleCheckout}
                  disabled={loading}
                >
                  {loading
                    ? pick(locale, "Redirection…", "Redirecting…")
                    : pick(
                        locale,
                        `Essayer Pro (${config.trial_days} jours gratuits)`,
                        `Try Pro (${config.trial_days} days free)`,
                      )}
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="muted tiny mt-3" style={{ textAlign: "center" }}>
          {pick(
            locale,
            "Tous les prix sont exprimés en euros. Consulte les ",
            "All prices are listed in euros. See the ",
          )}
          <Link to="/cgu" className="link">
            {pick(locale, "CGU", "Terms of Service")}
          </Link>
          {pick(locale, " et la ", " and ")}
          <Link to="/confidentialite" className="link">
            {pick(locale, "Politique de confidentialité", "Privacy Policy")}
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
