import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { callEdge } from "../../lib/supabase";
import { pick, tr } from "../../lib/i18n";

interface AdminOverview {
  counts: {
    entries: number | null;
    journals_with_entries: number | null;
    accounts_with_templates: number | null;
    profiles: number | null;
    screenshots: number | null;
  } | null;
  saas: {
    users: number | null;
    profiles: number | null;
    active_pros: number | null;
    trades: number | null;
    journals: number | null;
    pageviews_7d: number | null;
    errors_7d: number | null;
  };
  recent_errors: {
    path: string;
    detail: string | null;
    created_at: string;
  }[];
  google: string;
  github: string;
  apple: string;
  azure: string;
  mistral: boolean;
  updated: string;
}

function StatusBadge({ value }: { value: string | boolean }) {
  const isOk = value === "redirect" || value === true;
  const isWarn = value === "secret";
  const label =
    value === true
      ? "online"
      : value === false
        ? "offline"
        : String(value);

  const style: React.CSSProperties = isOk
    ? {
        background: "rgba(34, 197, 94, 0.14)",
        color: "#86efac",
        border: "1px solid rgba(34, 197, 94, 0.35)",
      }
    : isWarn
      ? {
          background: "rgba(245, 158, 11, 0.14)",
          color: "#fde68a",
          border: "1px solid rgba(245, 158, 11, 0.35)",
        }
      : {
          background: "rgba(244, 63, 94, 0.12)",
          color: "#fda4af",
          border: "1px solid rgba(244, 63, 94, 0.35)",
        };

  return (
    <span className="badge" style={style}>
      {label}
    </span>
  );
}

export default function AdminPage() {
  const { session, isStaff, locale } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    if (!session?.access_token || !isStaff) return;
    setLoading(true);
    setError("");
    try {
      const res = await callEdge<AdminOverview & { error?: string }>(
        "pulse-services",
        { action: "overview" },
        session.access_token,
      );
      if (!res.ok) {
        setError(
          res.data?.error === "denied"
            ? pick(locale, "Accès refusé.", "Access denied.")
            : tr(locale, "error_generic"),
        );
        return;
      }
      setData(res.data);
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setLoading(false);
    }
  }, [session?.access_token, isStaff, locale]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (!isStaff) {
    return (
      <div className="card stack" style={{ maxWidth: 520 }}>
        <h2>{pick(locale, "Accès refusé", "Access denied")}</h2>
        <p className="muted small">
          {pick(
            locale,
            "Cette page est réservée à l'équipe d'administration PulseJournal.",
            "This page is restricted to PulseJournal administrators.",
          )}
        </p>
        <div className="row">
          <Link to="/app" className="btn">
            {tr(locale, "nav_dashboard")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h1>{tr(locale, "nav_admin")}</h1>
          {data?.updated && (
            <p className="muted tiny" style={{ margin: 0 }}>
              {pick(locale, "Mis à jour le", "Updated")}{" "}
              {new Date(data.updated).toLocaleString(locale === "en" ? "en-GB" : "fr-FR")}
            </p>
          )}
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={loadOverview}
          disabled={loading}
        >
          {loading ? tr(locale, "loading") : pick(locale, "Actualiser", "Refresh")}
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading && !data && <p className="muted">{tr(locale, "loading")}</p>}

      {data && (
        <>
          <div className="grid-4">
            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "Utilisateurs", "Users")}</div>
              <div className="kpi-value">{data.saas?.users ?? 0}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "Profils", "Profiles")}</div>
              <div className="kpi-value">{data.saas?.profiles ?? 0}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "Pros actifs", "Active Pros")}</div>
              <div className="kpi-value gain">{data.saas?.active_pros ?? 0}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Trades</div>
              <div className="kpi-value">{data.saas?.trades ?? 0}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "Journaux", "Journals")}</div>
              <div className="kpi-value">{data.saas?.journals ?? 0}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "Pages vues (7j)", "Pageviews (7d)")}</div>
              <div className="kpi-value">{data.saas?.pageviews_7d ?? 0}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">{pick(locale, "Erreurs (7j)", "Errors (7d)")}</div>
              <div className={`kpi-value ${(data.saas?.errors_7d ?? 0) > 0 ? "loss" : ""}`}>
                {data.saas?.errors_7d ?? 0}
              </div>
            </div>
          </div>

          <div className="card stack">
            <h3>{pick(locale, "Statut des fournisseurs & services", "Providers & services status")}</h3>
            <div className="row" style={{ gap: "1rem" }}>
              <div className="chip">
                <span>Google</span>
                <StatusBadge value={data.google} />
              </div>
              <div className="chip">
                <span>GitHub</span>
                <StatusBadge value={data.github} />
              </div>
              <div className="chip">
                <span>Apple</span>
                <StatusBadge value={data.apple} />
              </div>
              <div className="chip">
                <span>Azure / Microsoft</span>
                <StatusBadge value={data.azure} />
              </div>
              <div className="chip">
                <span>Mistral AI</span>
                <StatusBadge value={data.mistral} />
              </div>
            </div>
          </div>

          {data.counts && (
            <div className="card stack">
              <h3>{pick(locale, "Compteurs legacy (pj_overview)", "Legacy counts (pj_overview)")}</h3>
              <div className="grid-4">
                <div className="kpi-card">
                  <div className="kpi-label">entries</div>
                  <div className="kpi-value">{data.counts.entries ?? 0}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">journals_with_entries</div>
                  <div className="kpi-value">{data.counts.journals_with_entries ?? 0}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">accounts_with_templates</div>
                  <div className="kpi-value">{data.counts.accounts_with_templates ?? 0}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">profiles</div>
                  <div className="kpi-value">{data.counts.profiles ?? 0}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">screenshots</div>
                  <div className="kpi-value">{data.counts.screenshots ?? 0}</div>
                </div>
              </div>
            </div>
          )}

          <div className="card stack">
            <h3>
              {pick(locale, "20 dernières erreurs", "20 most recent errors")}
            </h3>
            {data.recent_errors.length === 0 ? (
              <p className="muted small">
                {pick(locale, "Aucune erreur récente enregistrée.", "No recent errors recorded.")}
              </p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>{pick(locale, "Date", "Date")}</th>
                      <th>{pick(locale, "Chemin", "Path")}</th>
                      <th>{pick(locale, "Détail", "Detail")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent_errors.map((err, i) => (
                      <tr key={`${err.created_at}-${i}`}>
                        <td>
                          {new Date(err.created_at).toLocaleString(
                            locale === "en" ? "en-GB" : "fr-FR",
                          )}
                        </td>
                        <td>
                          <code>{err.path}</code>
                        </td>
                        <td style={{ whiteSpace: "normal", minWidth: 260, wordBreak: "break-word" }}>
                          {err.detail || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
