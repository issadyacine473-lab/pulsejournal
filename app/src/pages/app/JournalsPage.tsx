import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { pick, tr } from "../../lib/i18n";
import { isPlanLimitError, supabase, type Journal } from "../../lib/supabase";

const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "JPY", "CAD"];

export default function JournalsPage() {
  const { plan, locale, refreshPlan } = useApp();
  const [journals, setJournals] = useState<Journal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [planLimitHit, setPlanLimitHit] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newCurrency, setNewCurrency] = useState("EUR");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCurrency, setEditCurrency] = useState("EUR");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadJournals = async () => {
    const { data, error: err } = await supabase
      .from("journals")
      .select("*")
      .order("created_at", { ascending: true });
    if (err) {
      setError(err.message);
    } else {
      setJournals(data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadJournals();
  }, []);

  const activeCount = journals.filter((j) => !j.archived).length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;

    setCreating(true);
    setError(null);
    setPlanLimitHit(false);
    setNotice(null);
    try {
      const { data, error: insErr } = await supabase
        .from("journals")
        .insert({ name, currency: newCurrency, archived: false })
        .select("*")
        .single();
      if (insErr) {
        if (isPlanLimitError(insErr)) setPlanLimitHit(true);
        else setError(insErr.message);
        return;
      }
      setJournals((prev) => [...prev, data]);
      setNewName("");
      setNotice(tr(locale, "saved"));
      await refreshPlan();
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (j: Journal) => {
    setEditingId(j.id);
    setEditName(j.name);
    setEditCurrency(j.currency);
    setError(null);
    setPlanLimitHit(false);
    setNotice(null);
  };

  const handleSaveEdit = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const name = editName.trim();
    if (!name) return;

    setBusyId(id);
    setError(null);
    setPlanLimitHit(false);
    setNotice(null);
    try {
      const { data, error: updErr } = await supabase
        .from("journals")
        .update({ name, currency: editCurrency })
        .eq("id", id)
        .select("*")
        .single();
      if (updErr) {
        if (isPlanLimitError(updErr)) setPlanLimitHit(true);
        else setError(updErr.message);
        return;
      }
      setJournals((prev) => prev.map((j) => (j.id === id ? data : j)));
      setEditingId(null);
      setNotice(tr(locale, "saved"));
      await refreshPlan();
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleArchive = async (j: Journal) => {
    setBusyId(j.id);
    setError(null);
    setPlanLimitHit(false);
    setNotice(null);
    try {
      const { data, error: updErr } = await supabase
        .from("journals")
        .update({ archived: !j.archived })
        .eq("id", j.id)
        .select("*")
        .single();
      if (updErr) {
        if (isPlanLimitError(updErr)) setPlanLimitHit(true);
        else setError(updErr.message);
        return;
      }
      setJournals((prev) => prev.map((item) => (item.id === j.id ? data : item)));
      await refreshPlan();
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (j: Journal) => {
    const ok = window.confirm(
      pick(
        locale,
        `Supprimer le journal « ${j.name} » et tous ses trades associés ?`,
        `Delete journal "${j.name}" and all its associated trades?`,
      ),
    );
    if (!ok) return;

    setBusyId(j.id);
    setError(null);
    setPlanLimitHit(false);
    setNotice(null);
    try {
      const { error: delErr } = await supabase.from("journals").delete().eq("id", j.id);
      if (delErr) {
        setError(delErr.message);
        return;
      }
      setJournals((prev) => prev.filter((item) => item.id !== j.id));
      await refreshPlan();
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h1>{tr(locale, "nav_journals")}</h1>
          <p className="muted small">
            {pick(
              locale,
              "Sépare tes comptes, marchés ou stratégies avec leur propre devise.",
              "Separate your accounts, markets, or strategies with their own currency.",
            )}
          </p>
        </div>
        {!plan?.pro && (
          <span className={`chip ${activeCount >= 1 ? "loss" : ""}`}>
            {activeCount} / 1 {pick(locale, "journal actif (Gratuit)", "active journal (Free)")}
          </span>
        )}
      </div>

      {planLimitHit && (
        <div className="alert alert-warn">
          <div className="row-between">
            <span>{tr(locale, "plan_limit_msg")}</span>
            <Link to="/tarifs" className="btn btn-primary btn-sm">
              {tr(locale, "upgrade_cta")}
            </Link>
          </div>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-ok">{notice}</div>}

      <form className="card" onSubmit={handleCreate}>
        <h2 className="mb-2">{pick(locale, "Nouveau journal", "New journal")}</h2>
        <div className="grid-3">
          <div className="field">
            <label htmlFor="j-name">{pick(locale, "Nom", "Name")} *</label>
            <input
              id="j-name"
              type="text"
              placeholder={pick(locale, "ex: Forex Swing, Crypto Spot…", "e.g. Forex Swing, Crypto Spot…")}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="j-currency">{pick(locale, "Devise", "Currency")}</label>
            <select
              id="j-currency"
              value={newCurrency}
              onChange={(e) => setNewCurrency(e.target.value)}
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? tr(locale, "loading") : pick(locale, "Créer le journal", "Create journal")}
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <div className="card">
          <p className="muted">{tr(locale, "loading")}</p>
        </div>
      ) : journals.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            {pick(
              locale,
              "Aucun journal pour le moment. Crée ton premier journal ci-dessus.",
              "No journals yet. Create your first journal above.",
            )}
          </p>
        </div>
      ) : (
        <div className="stack">
          {journals.map((j) => {
            const isEditing = editingId === j.id;
            const isBusy = busyId === j.id;
            return (
              <div key={j.id} className="card">
                {isEditing ? (
                  <form className="grid-3" onSubmit={(e) => handleSaveEdit(e, j.id)}>
                    <div className="field">
                      <label htmlFor={`je-name-${j.id}`}>{pick(locale, "Nom", "Name")}</label>
                      <input
                        id={`je-name-${j.id}`}
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`je-cur-${j.id}`}>
                        {pick(locale, "Devise", "Currency")}
                      </label>
                      <select
                        id={`je-cur-${j.id}`}
                        value={editCurrency}
                        onChange={(e) => setEditCurrency(e.target.value)}
                      >
                        {CURRENCIES.map((cur) => (
                          <option key={cur} value={cur}>
                            {cur}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="row" style={{ alignItems: "flex-end" }}>
                      <button type="submit" className="btn btn-primary btn-sm" disabled={isBusy}>
                        {tr(locale, "save")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setEditingId(null)}
                      >
                        {tr(locale, "cancel")}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="row-between">
                    <div>
                      <div className="row">
                        <strong style={{ fontSize: "1.05rem" }}>{j.name}</strong>
                        <span className="chip">{j.currency}</span>
                        {j.archived && (
                          <span className="badge badge-free">
                            {pick(locale, "ARCHIVÉ", "ARCHIVED")}
                          </span>
                        )}
                      </div>
                      <div className="tiny muted mt-1">
                        {pick(locale, "Créé le ", "Created ")}
                        {new Date(j.created_at).toLocaleDateString(
                          locale === "en" ? "en-GB" : "fr-FR",
                        )}
                      </div>
                    </div>
                    <div className="row">
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={isBusy}
                        onClick={() => startEdit(j)}
                      >
                        {tr(locale, "edit")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={isBusy}
                        onClick={() => handleToggleArchive(j)}
                      >
                        {j.archived
                          ? pick(locale, "Restaurer", "Unarchive")
                          : pick(locale, "Archiver", "Archive")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={isBusy}
                        onClick={() => handleDelete(j)}
                      >
                        {tr(locale, "delete")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
