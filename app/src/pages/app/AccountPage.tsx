import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import {
  callEdge,
  isPlanLimitError,
  supabase,
  type Journal,
  type NoteTemplate,
  type Trade,
} from "../../lib/supabase";
import { fetchAllRows } from "../../lib/fetchAll";
import { pick, tr, type Locale } from "../../lib/i18n";

const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "CAD", "JPY"] as const;

interface BackupPayload {
  version?: number;
  exported_at?: string;
  journals?: Partial<Journal>[];
  trades?: Partial<Trade>[];
  note_templates?: Partial<NoteTemplate>[];
}

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AccountPage() {
  const {
    session,
    profile,
    config,
    plan,
    locale,
    setLocale,
    refreshProfile,
    refreshPlan,
    signOut,
  } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const billingSuccess = searchParams.get("billing") === "success";

  // Profile form state
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [prefLocale, setPrefLocale] = useState<Locale>(locale);
  const [currency, setCurrency] = useState("EUR");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  // Billing state
  const [hasStripeCustomer, setHasStripeCustomer] = useState(false);
  const [billingLoading, setBillingLoading] = useState(false);
  const [billingErr, setBillingErr] = useState("");

  // Export / Restore state
  const [ioBusy, setIoBusy] = useState(false);
  const [ioMsg, setIoMsg] = useState("");
  const [ioErr, setIoErr] = useState("");

  // Delete state
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState("");

  const isEmailPasswordUser =
    session?.user.app_metadata?.provider === "email" && Boolean(session.user.email);

  useEffect(() => {
    if (billingSuccess) {
      void refreshPlan();
    }
  }, [billingSuccess, refreshPlan]);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? "");
    setAvatarUrl(profile.avatar_url ?? "");
    setPrefLocale(profile.locale === "en" ? "en" : "fr");
    setCurrency(profile.currency || "EUR");
    setReducedMotion(Boolean(profile.reduced_motion));
  }, [profile]);

  useEffect(() => {
    if (!session?.user) return;
    supabase
      .from("subscriptions")
      .select("stripe_customer_id, status")
      .eq("owner_id", session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        setHasStripeCustomer(Boolean(data?.stripe_customer_id || data?.status));
      });
  }, [session?.user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;
    setProfileMsg("");
    setProfileErr("");

    const trimmedAvatar = avatarUrl.trim();
    if (trimmedAvatar && !/^https?:\/\//i.test(trimmedAvatar)) {
      setProfileErr(
        pick(
          locale,
          "L'URL de l'avatar doit commencer par https:// ou http://.",
          "Avatar URL must start with https:// or http://.",
        ),
      );
      return;
    }

    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim().slice(0, 80) || null,
          avatar_url: trimmedAvatar.slice(0, 500) || null,
          locale: prefLocale,
          currency,
          reduced_motion: reducedMotion,
        })
        .eq("id", session.user.id);

      if (error) {
        setProfileErr(error.message || tr(locale, "error_generic"));
        return;
      }
      setLocale(prefLocale);
      document.documentElement.classList.toggle("reduce-motion", reducedMotion);
      await refreshProfile();
      setProfileMsg(tr(prefLocale, "saved"));
    } catch {
      setProfileErr(tr(locale, "error_generic"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleBilling = async (action: "checkout" | "portal") => {
    if (!session?.access_token) return;
    setBillingErr("");
    setBillingLoading(true);
    try {
      const res = await callEdge<{ url?: string; error?: string }>(
        "billing",
        { action },
        session.access_token,
      );
      if (res.ok && res.data?.url) {
        window.location.href = res.data.url;
        return;
      }
      if (res.data?.error === "billing_disabled") {
        setBillingErr(
          pick(locale, "Paiement bientôt disponible.", "Billing coming soon."),
        );
      } else {
        setBillingErr(tr(locale, "error_generic"));
      }
    } catch {
      setBillingErr(tr(locale, "error_generic"));
    } finally {
      setBillingLoading(false);
    }
  };

  const handleExportJson = async () => {
    if (!session?.user) return;
    setIoBusy(true);
    setIoMsg("");
    setIoErr("");
    try {
      const [jRes, tRes, nRes] = await Promise.all([
        supabase.from("journals").select("*").order("created_at", { ascending: true }),
        fetchAllRows((from, to) =>
          supabase
            .from("trades")
            .select("*", { count: "exact" })
            .order("closed_at", { ascending: true })
            .order("id")
            .range(from, to),
        ),
        supabase.from("note_templates").select("*").order("created_at", { ascending: true }),
      ]);
      if (jRes.error || tRes.error || nRes.error) {
        setIoErr(tr(locale, "error_generic"));
        return;
      }
      const payload = {
        version: 1,
        exported_at: new Date().toISOString(),
        journals: jRes.data ?? [],
        trades: tRes.data ?? [],
        note_templates: nRes.data ?? [],
      };
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(
        JSON.stringify(payload, null, 2),
        `pulsejournal-backup-${stamp}.json`,
        "application/json",
      );
      setIoMsg(
        pick(
          locale,
          `Export JSON téléchargé (${payload.journals.length} journaux, ${payload.trades.length} trades, ${payload.note_templates.length} modèles).`,
          `JSON backup downloaded (${payload.journals.length} journals, ${payload.trades.length} trades, ${payload.note_templates.length} templates).`,
        ),
      );
    } catch {
      setIoErr(tr(locale, "error_generic"));
    } finally {
      setIoBusy(false);
    }
  };

  const handleExportCsv = async () => {
    if (!session?.user) return;
    setIoBusy(true);
    setIoMsg("");
    setIoErr("");
    try {
      const [jRes, tRes, PapaMod] = await Promise.all([
        supabase.from("journals").select("id, name, currency"),
        fetchAllRows((from, to) =>
          supabase
            .from("trades")
            .select("*", { count: "exact" })
            .order("closed_at", { ascending: true })
            .order("id")
            .range(from, to),
        ),
        import("papaparse"),
      ]);
      if (jRes.error || tRes.error) {
        setIoErr(tr(locale, "error_generic"));
        return;
      }
      const journalMap = new Map((jRes.data ?? []).map((j) => [j.id, j]));
      const rows = (tRes.data ?? []).map((t) => ({
        id: t.id,
        journal: journalMap.get(t.journal_id)?.name ?? t.journal_id,
        currency: journalMap.get(t.journal_id)?.currency ?? "",
        symbol: t.symbol,
        side: t.side,
        opened_at: t.opened_at ?? "",
        closed_at: t.closed_at,
        entry_price: t.entry_price ?? "",
        exit_price: t.exit_price ?? "",
        quantity: t.quantity ?? "",
        fees: t.fees,
        pnl: t.pnl,
        risk: t.risk ?? "",
        setup: t.setup ?? "",
        tags: (t.tags ?? []).join("|"),
        emotion: t.emotion ?? "",
        mistakes: (t.mistakes ?? []).join("|"),
        notes: t.notes ?? "",
      }));
      const csv = PapaMod.default.unparse(rows);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(csv, `pulsejournal-trades-${stamp}.csv`, "text/csv;charset=utf-8;");
      setIoMsg(
        pick(
          locale,
          `Export CSV téléchargé (${rows.length} trades).`,
          `CSV export downloaded (${rows.length} trades).`,
        ),
      );
    } catch {
      setIoErr(tr(locale, "error_generic"));
    } finally {
      setIoBusy(false);
    }
  };

  const handleRestoreJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !session?.user) return;
    setIoBusy(true);
    setIoMsg("");
    setIoErr("");
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      if (!parsed || typeof parsed !== "object") {
        setIoErr(pick(locale, "Fichier JSON invalide.", "Invalid JSON backup file."));
        return;
      }

      const uid = session.user.id;
      let restoredJ = 0;
      let restoredT = 0;
      let restoredN = 0;
      let archivedJ = 0;

      if (Array.isArray(parsed.journals) && parsed.journals.length > 0) {
        const journalsPayload = parsed.journals
          .filter((j) => j && typeof j.name === "string" && j.name.trim())
          .map((j) => ({
            ...(typeof j.id === "string" ? { id: j.id } : {}),
            owner_id: uid,
            name: String(j.name).trim().slice(0, 60),
            currency: String(j.currency || "EUR").toUpperCase().slice(0, 3),
            archived: Boolean(j.archived),
            ...(typeof j.created_at === "string" ? { created_at: j.created_at } : {}),
          }));
        if (journalsPayload.length > 0) {
          if (!plan?.pro) {
            // Free accounts have one active journal: the others are restored as archived,
            // so that no trade is lost.
            const { data: active, error: activeErr } = await supabase
              .from("journals")
              .select("id")
              .eq("archived", false);
            if (activeErr) {
              setIoErr(activeErr.message);
              return;
            }
            const activeIds = new Set(active.map((j) => j.id));
            for (const j of journalsPayload) {
              if (j.archived || (j.id && activeIds.has(j.id))) continue;
              if (activeIds.size === 0) activeIds.add(j.id ?? "");
              else {
                j.archived = true;
                archivedJ++;
              }
            }
          }
          const { error } = await supabase
            .from("journals")
            .upsert(journalsPayload, { onConflict: "id" });
          if (error) {
            setIoErr(isPlanLimitError(error) ? tr(locale, "plan_limit_msg") : error.message);
            return;
          }
          restoredJ = journalsPayload.length;
        }
      }

      if (Array.isArray(parsed.note_templates) && parsed.note_templates.length > 0) {
        const templatesPayload = parsed.note_templates
          .filter((n) => n && typeof n.name === "string" && n.name.trim())
          .map((n) => ({
            ...(typeof n.id === "string" ? { id: n.id } : {}),
            owner_id: uid,
            name: String(n.name).trim().slice(0, 60),
            body: String(n.body ?? "").slice(0, 4000),
            ...(typeof n.created_at === "string" ? { created_at: n.created_at } : {}),
          }));
        if (templatesPayload.length > 0) {
          const { error } = await supabase
            .from("note_templates")
            .upsert(templatesPayload, { onConflict: "id" });
          if (error) {
            setIoErr(error.message);
            return;
          }
          restoredN = templatesPayload.length;
        }
      }

      if (Array.isArray(parsed.trades) && parsed.trades.length > 0) {
        const current = await fetchAllRows((from, to) =>
          supabase
            .from("trades")
            .select("id, screenshot_path", { count: "exact" })
            .order("id")
            .range(from, to),
        );
        if (current.error) {
          setIoErr(current.error.message);
          return;
        }
        const currentScreenshots = new Map(current.data.map((t) => [t.id, t.screenshot_path]));
        // Free accounts keep the screenshots they have but cannot attach others.
        const restorableScreenshot = (t: Partial<Trade>) => {
          if (typeof t.screenshot_path !== "string") return null;
          if (plan?.pro) return t.screenshot_path.slice(0, 200);
          return (t.id && currentScreenshots.get(t.id)) || null;
        };
        const tradesPayload = parsed.trades
          .filter(
            (t) =>
              t &&
              typeof t.journal_id === "string" &&
              typeof t.symbol === "string" &&
              typeof t.closed_at === "string" &&
              Number.isFinite(Number(t.pnl)),
          )
          .map((t) => ({
            ...(typeof t.id === "string" ? { id: t.id } : {}),
            owner_id: uid,
            journal_id: String(t.journal_id),
            symbol: String(t.symbol).trim().slice(0, 24),
            side: t.side === "short" ? "short" : "long",
            opened_at: typeof t.opened_at === "string" ? t.opened_at : null,
            closed_at: String(t.closed_at),
            entry_price: t.entry_price !== null && t.entry_price !== undefined ? Number(t.entry_price) : null,
            exit_price: t.exit_price !== null && t.exit_price !== undefined ? Number(t.exit_price) : null,
            quantity: t.quantity !== null && t.quantity !== undefined ? Number(t.quantity) : null,
            fees: Number(t.fees ?? 0) || 0,
            pnl: Number(t.pnl),
            risk: t.risk !== null && t.risk !== undefined ? Number(t.risk) : null,
            setup: typeof t.setup === "string" ? t.setup.slice(0, 60) : null,
            tags: Array.isArray(t.tags) ? t.tags.map(String) : [],
            emotion: typeof t.emotion === "string" ? t.emotion.slice(0, 40) : null,
            mistakes: Array.isArray(t.mistakes) ? t.mistakes.map(String) : [],
            notes: typeof t.notes === "string" ? t.notes.slice(0, 8000) : null,
            screenshot_path: restorableScreenshot(t),
          }));

        const CHUNK_SIZE = 50;
        for (let i = 0; i < tradesPayload.length; i += CHUNK_SIZE) {
          const chunk = tradesPayload.slice(i, i + CHUNK_SIZE);
          const { error } = await supabase
            .from("trades")
            .upsert(chunk, { onConflict: "id" });
          if (error) {
            const reason = isPlanLimitError(error) ? tr(locale, "plan_limit_msg") : error.message;
            setIoErr(
              pick(
                locale,
                `${reason} (${restoredT} trades restaurés sur ${tradesPayload.length})`,
                `${reason} (${restoredT} of ${tradesPayload.length} trades restored)`,
              ),
            );
            await refreshPlan();
            return;
          }
          restoredT += chunk.length;
        }
      }

      await refreshPlan();
      setIoMsg(
        pick(
          locale,
          `Restauration terminée : ${restoredJ} journal(aux), ${restoredT} trade(s), ${restoredN} modèle(s).`,
          `Restore complete: ${restoredJ} journal(s), ${restoredT} trade(s), ${restoredN} template(s).`,
        ) +
          (archivedJ > 0
            ? pick(
                locale,
                ` ${archivedJ} journal(aux) placé(s) dans les archives (1 journal actif avec l'offre Gratuite).`,
                ` ${archivedJ} journal(s) placed in the archive (1 active journal on the Free plan).`,
              )
            : ""),
      );
    } catch {
      setIoErr(
        pick(
          locale,
          "Impossible de lire ce fichier de sauvegarde JSON.",
          "Could not read this JSON backup file.",
        ),
      );
    } finally {
      setIoBusy(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.access_token) return;
    setDeleteErr("");

    if (!confirmDelete) {
      setDeleteErr(
        isEmailPasswordUser
          ? pick(locale, "Saisis ton mot de passe.", "Enter your password.")
          : pick(locale, 'Tape "SUPPRIMER" pour confirmer.', 'Type "SUPPRIMER" to confirm.'),
      );
      return;
    }

    if (!isEmailPasswordUser && confirmDelete !== "SUPPRIMER") {
      setDeleteErr(pick(locale, 'Tape exactement "SUPPRIMER".', 'Type exactly "SUPPRIMER".'));
      return;
    }

    setDeleting(true);
    try {
      const res = await callEdge<{ code?: string }>(
        "cobalt-account",
        { action: "delete", password: confirmDelete },
        session.access_token,
      );
      if (res.status === 200 && res.data?.code === "deleted") {
        await signOut();
        navigate("/");
        return;
      }
      if (res.data?.code === "credentials") {
        setDeleteErr(
          isEmailPasswordUser
            ? pick(locale, "Mot de passe incorrect.", "Incorrect password.")
            : pick(locale, 'Confirmation invalide. Tape "SUPPRIMER".', 'Invalid confirmation. Type "SUPPRIMER".'),
        );
      } else if (res.data?.code === "billing") {
        setDeleteErr(
          pick(
            locale,
            "Impossible d'annuler ton abonnement pour le moment, donc ton compte n'a pas été supprimé. Réessaie dans quelques minutes.",
            "Your subscription could not be cancelled right now, so your account was not deleted. Try again in a few minutes.",
          ),
        );
      } else if (res.data?.code === "limit") {
        setDeleteErr(
          pick(locale, "Trop de tentatives. Réessaie plus tard.", "Too many attempts. Try again later."),
        );
      } else {
        setDeleteErr(tr(locale, "error_generic"));
      }
    } catch {
      setDeleteErr(tr(locale, "error_generic"));
    } finally {
      setDeleting(false);
    }
  };

  const periodEndLabel = plan?.current_period_end
    ? new Date(plan.current_period_end).toLocaleDateString(
        locale === "en" ? "en-GB" : "fr-FR",
        { dateStyle: "medium" },
      )
    : null;

  const canManagePortal = hasStripeCustomer || Boolean(plan?.status);

  return (
    <div className="stack">
      <div>
        <h1>{tr(locale, "nav_account")}</h1>
        <p className="muted small">
          {pick(
            locale,
            "Gère ton profil, ton abonnement, tes sauvegardes et la suppression du compte.",
            "Manage your profile, subscription, backups, and account deletion.",
          )}
        </p>
      </div>

      {billingSuccess && (
        <div className="alert alert-ok" role="status">
          {pick(
            locale,
            "Merci ! Ton abonnement est bien pris en compte. Ton statut Pro a été actualisé.",
            "Thank you! Your subscription is confirmed and your Pro status has been refreshed.",
          )}
        </div>
      )}

      {/* Profile card */}
      <form className="card stack" onSubmit={handleSaveProfile}>
        <h3>{pick(locale, "Profil et préférences", "Profile & preferences")}</h3>
        {profileErr && (
          <div className="alert alert-error" role="alert">
            {profileErr}
          </div>
        )}
        {profileMsg && (
          <div className="alert alert-ok" role="status">
            {profileMsg}
          </div>
        )}
        <div className="grid-2">
          <div className="field">
            <label htmlFor="acc-name">{pick(locale, "Nom affiché", "Display name")}</label>
            <input
              id="acc-name"
              type="text"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={pick(locale, "Ex. Alex Trader", "e.g. Alex Trader")}
            />
          </div>
          <div className="field">
            <label htmlFor="acc-avatar">{pick(locale, "URL de l'avatar", "Avatar URL")}</label>
            <input
              id="acc-avatar"
              type="url"
              maxLength={500}
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="field">
            <label htmlFor="acc-locale">{pick(locale, "Langue", "Language")}</label>
            <select
              id="acc-locale"
              value={prefLocale}
              onChange={(e) => setPrefLocale(e.target.value === "en" ? "en" : "fr")}
            >
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="acc-currency">
              {pick(locale, "Devise d'affichage", "Display currency")}
            </label>
            <select
              id="acc-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <label className="row small" style={{ cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => setReducedMotion(e.target.checked)}
          />
          <span>{pick(locale, "Réduire les animations", "Reduce motion")}</span>
        </label>
        <div className="row">
          <button type="submit" className="btn btn-primary" disabled={savingProfile}>
            {savingProfile ? tr(locale, "loading") : tr(locale, "save")}
          </button>
        </div>
      </form>

      {/* Subscription card */}
      <div className="card stack">
        <div className="row-between">
          <h3>{pick(locale, "Abonnement", "Subscription")}</h3>
          <span className={`badge ${plan?.pro ? "badge-pro" : "badge-free"}`}>
            {plan?.pro ? tr(locale, "pro_badge") : tr(locale, "free_badge")}
          </span>
        </div>

        {billingErr && (
          <div className="alert alert-error" role="alert">
            {billingErr}
          </div>
        )}

        <div className="grid-4">
          <div className="kpi-card">
            <div className="kpi-label">{pick(locale, "Plan", "Plan")}</div>
            <div className="kpi-value">{plan?.pro ? "Pro" : pick(locale, "Gratuit", "Free")}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">{pick(locale, "Statut", "Status")}</div>
            <div className="kpi-value" style={{ fontSize: "1.1rem" }}>
              {plan?.status ?? (plan?.pro && !config.billing_enabled ? pick(locale, "Accès libre", "Open access") : "—")}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">{pick(locale, "Trades ce mois", "Trades this month")}</div>
            <div className="kpi-value">
              {plan?.trades_this_month ?? 0}
              {!plan?.pro && " / 30"}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">{pick(locale, "Journaux", "Journals")}</div>
            <div className="kpi-value">
              {plan?.journals ?? 0}
              {!plan?.pro && " / 1"}
            </div>
          </div>
        </div>

        {periodEndLabel && (
          <p className="muted small" style={{ margin: 0 }}>
            {plan?.cancel_at_period_end
              ? pick(
                  locale,
                  `Renouvellement annulé — accès maintenu jusqu'au ${periodEndLabel}.`,
                  `Renewal canceled — access continues until ${periodEndLabel}.`,
                )
              : pick(
                  locale,
                  `Période en cours jusqu'au ${periodEndLabel}.`,
                  `Current period ends on ${periodEndLabel}.`,
                )}
          </p>
        )}

        <div className="row">
          {config.billing_enabled ? (
            <>
              {!plan?.pro && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleBilling("checkout")}
                  disabled={billingLoading}
                >
                  {billingLoading
                    ? tr(locale, "loading")
                    : pick(
                        locale,
                        `Passer Pro — ${config.pro_price_eur} €/mois`,
                        `Upgrade to Pro — €${config.pro_price_eur}/mo`,
                      )}
                </button>
              )}
              {canManagePortal && (
                <button
                  type="button"
                  className={plan?.pro ? "btn btn-primary" : "btn"}
                  onClick={() => handleBilling("portal")}
                  disabled={billingLoading}
                >
                  {billingLoading
                    ? tr(locale, "loading")
                    : pick(locale, "Gérer mon abonnement", "Manage subscription")}
                </button>
              )}
            </>
          ) : (
            <button type="button" className="btn" disabled>
              {pick(locale, "Paiement bientôt disponible", "Billing coming soon")}
            </button>
          )}
        </div>
      </div>

      {/* Export / Restore card */}
      <div className="card stack">
        <h3>{pick(locale, "Export et restauration", "Export & restore")}</h3>
        <p className="muted small" style={{ margin: 0 }}>
          {pick(
            locale,
            "Exporte toutes tes données (journaux, trades, modèles) en JSON ou CSV, ou restaure une sauvegarde JSON.",
            "Export all your data (journals, trades, templates) as JSON or CSV, or restore from a JSON backup.",
          )}
        </p>
        {ioErr && (
          <div className="alert alert-error" role="alert">
            {ioErr}
          </div>
        )}
        {ioMsg && (
          <div className="alert alert-ok" role="status">
            {ioMsg}
          </div>
        )}
        <div className="row">
          <button
            type="button"
            className="btn"
            onClick={handleExportJson}
            disabled={ioBusy}
          >
            {pick(locale, "Exporter JSON", "Export JSON")}
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleExportCsv}
            disabled={ioBusy}
          >
            {pick(locale, "Exporter CSV (trades)", "Export CSV (trades)")}
          </button>
          <label className="btn" style={{ cursor: ioBusy ? "not-allowed" : "pointer" }}>
            {pick(locale, "Restaurer JSON", "Restore JSON")}
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleRestoreJson}
              disabled={ioBusy}
              style={{ display: "none" }}
            />
          </label>
        </div>
      </div>

      {/* Danger zone */}
      <form className="card stack" onSubmit={handleDeleteAccount} style={{ borderColor: "rgba(244, 63, 94, 0.35)" }}>
        <h3 className="loss">{pick(locale, "Zone de danger — Supprimer le compte", "Danger zone — Delete account")}</h3>
        <p className="muted small" style={{ margin: 0 }}>
          {pick(
            locale,
            "Cette action est définitive : ton compte, tes journaux, tes trades, tes modèles et tes captures d'écran seront supprimés.",
            "This action is permanent: your account, journals, trades, templates, and screenshots will be deleted.",
          )}
        </p>
        {deleteErr && (
          <div className="alert alert-error" role="alert">
            {deleteErr}
          </div>
        )}
        <div className="field" style={{ maxWidth: 360 }}>
          <label htmlFor="acc-delete-confirm">
            {isEmailPasswordUser
              ? pick(locale, "Confirme avec ton mot de passe", "Confirm with your password")
              : pick(locale, 'Tape "SUPPRIMER" pour confirmer', 'Type "SUPPRIMER" to confirm')}
          </label>
          <input
            id="acc-delete-confirm"
            type={isEmailPasswordUser ? "password" : "text"}
            value={confirmDelete}
            onChange={(e) => setConfirmDelete(e.target.value)}
            placeholder={isEmailPasswordUser ? "••••••••" : "SUPPRIMER"}
            autoComplete={isEmailPasswordUser ? "current-password" : "off"}
          />
        </div>
        <div className="row">
          <button
            type="submit"
            className="btn btn-danger"
            disabled={deleting}
          >
            {deleting
              ? pick(locale, "Suppression…", "Deleting…")
              : pick(locale, "Supprimer définitivement mon compte", "Permanently delete my account")}
          </button>
        </div>
      </form>
    </div>
  );
}
