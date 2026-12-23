import React, { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import { pick, tr } from "../../lib/i18n";
import { supabase, type NoteTemplate } from "../../lib/supabase";

export default function TemplatesPage() {
  const { locale } = useApp();
  const [templates, setTemplates] = useState<NoteTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("note_templates")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error: err }) => {
        if (!active) return;
        if (err) setError(err.message);
        else setTemplates(data ?? []);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setBody("");
  };

  const startEdit = (tpl: NoteTemplate) => {
    setEditingId(tpl.id);
    setName(tpl.name);
    setBody(tpl.body);
    setError(null);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanBody = body.trim();
    if (!cleanName || !cleanBody) return;

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      if (editingId) {
        const { data, error: updErr } = await supabase
          .from("note_templates")
          .update({ name: cleanName, body: cleanBody })
          .eq("id", editingId)
          .select("*")
          .single();
        if (updErr) {
          setError(updErr.message);
          return;
        }
        setTemplates((prev) => prev.map((t) => (t.id === editingId ? data : t)));
        setNotice(tr(locale, "saved"));
        resetForm();
      } else {
        const { data, error: insErr } = await supabase
          .from("note_templates")
          .insert({ name: cleanName, body: cleanBody })
          .select("*")
          .single();
        if (insErr) {
          setError(insErr.message);
          return;
        }
        setTemplates((prev) => [data, ...prev]);
        setNotice(tr(locale, "saved"));
        resetForm();
      }
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tpl: NoteTemplate) => {
    const ok = window.confirm(
      pick(
        locale,
        `Supprimer le modèle « ${tpl.name} » ?`,
        `Delete template "${tpl.name}"?`,
      ),
    );
    if (!ok) return;

    setDeletingId(tpl.id);
    setError(null);
    setNotice(null);
    try {
      const { error: delErr } = await supabase
        .from("note_templates")
        .delete()
        .eq("id", tpl.id);
      if (delErr) {
        setError(delErr.message);
        return;
      }
      setTemplates((prev) => prev.filter((item) => item.id !== tpl.id));
      if (editingId === tpl.id) resetForm();
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="stack">
      <div>
        <h1>{tr(locale, "nav_templates")}</h1>
        <p className="muted small">
          {pick(
            locale,
            "Crée des trames de notes réutilisables à insérer en un clic dans tes trades.",
            "Create reusable note templates you can insert into your trades in one click.",
          )}
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-ok">{notice}</div>}

      <form className="card stack" onSubmit={handleSubmit}>
        <h2 style={{ margin: 0 }}>
          {editingId
            ? pick(locale, "Modifier le modèle", "Edit template")
            : pick(locale, "Nouveau modèle", "New template")}
        </h2>

        <div className="field">
          <label htmlFor="tpl-name">{pick(locale, "Nom", "Name")} *</label>
          <input
            id="tpl-name"
            type="text"
            placeholder={pick(locale, "ex: Checklist pré-trade", "e.g. Pre-trade checklist")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="tpl-body">{pick(locale, "Contenu", "Body")} *</label>
          <textarea
            id="tpl-body"
            placeholder={pick(
              locale,
              "- Tendance HTF :\n- Catalyseur :\n- Invalidation :\n- Gestion du risque :",
              "- HTF trend:\n- Catalyst:\n- Invalidation:\n- Risk management:",
            )}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
          />
        </div>

        <div className="row">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving
              ? tr(locale, "loading")
              : editingId
                ? tr(locale, "save")
                : pick(locale, "Ajouter le modèle", "Add template")}
          </button>
          {editingId && (
            <button type="button" className="btn btn-ghost" onClick={resetForm}>
              {tr(locale, "cancel")}
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <div className="card">
          <p className="muted">{tr(locale, "loading")}</p>
        </div>
      ) : templates.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            {pick(
              locale,
              "Aucun modèle enregistré pour le moment.",
              "No note templates yet.",
            )}
          </p>
        </div>
      ) : (
        <div className="stack">
          {templates.map((tpl) => (
            <div key={tpl.id} className="card stack">
              <div className="row-between">
                <div>
                  <strong style={{ fontSize: "1.05rem" }}>{tpl.name}</strong>
                  <div className="tiny muted">
                    {new Date(tpl.created_at).toLocaleDateString(
                      locale === "en" ? "en-GB" : "fr-FR",
                    )}
                  </div>
                </div>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => startEdit(tpl)}
                  >
                    {tr(locale, "edit")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={deletingId === tpl.id}
                    onClick={() => handleDelete(tpl)}
                  >
                    {tr(locale, "delete")}
                  </button>
                </div>
              </div>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: "pre-wrap",
                  fontFamily: "inherit",
                  fontSize: "0.9rem",
                  color: "var(--muted)",
                  background: "var(--bg)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  padding: "0.75rem",
                }}
              >
                {tpl.body}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
