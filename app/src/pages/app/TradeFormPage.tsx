import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { pick, tr } from "../../lib/i18n";
import {
  isPlanLimitError,
  supabase,
  type Journal,
  type NoteTemplate,
} from "../../lib/supabase";

const EMOTIONS = [
  "Calme",
  "Confiant",
  "Stressé",
  "FOMO",
  "Revanche",
  "Fatigué",
  "Neutre",
];

function toDatetimeLocal(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDatetimeLocal(value: string): string {
  return new Date(value).toISOString();
}

function parseOptionalNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function compressImageToWebp(file: File): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Invalid image file"));
      el.src = objectUrl;
    });

    const maxSide = 1600;
    let { width, height } = img;
    if (width > maxSide || height > maxSide) {
      if (width >= height) {
        height = Math.round((height * maxSide) / width);
        width = maxSide;
      } else {
        width = Math.round((width * maxSide) / height);
        height = maxSide;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82),
    );
    if (!blob) throw new Error("WebP compression failed");
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function TradeFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { session, plan, locale, refreshPlan } = useApp();

  const [journals, setJournals] = useState<Journal[]>([]);
  const [templates, setTemplates] = useState<NoteTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planLimitHit, setPlanLimitHit] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Form fields
  const [journalId, setJournalId] = useState("");
  const [symbol, setSymbol] = useState("");
  const [side, setSide] = useState<"long" | "short">("long");
  const [openedAt, setOpenedAt] = useState("");
  const [closedAt, setClosedAt] = useState(() => toDatetimeLocal(null));
  const [entryPrice, setEntryPrice] = useState("");
  const [exitPrice, setExitPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [fees, setFees] = useState("0");
  const [pnl, setPnl] = useState("");
  const [risk, setRisk] = useState("");
  const [setup, setSetup] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [emotionSelect, setEmotionSelect] = useState("");
  const [emotionCustom, setEmotionCustom] = useState("");
  const [mistakesText, setMistakesText] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");

  // Screenshot state
  const [screenshotPath, setScreenshotPath] = useState<string | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [removingScreenshot, setRemovingScreenshot] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const load = async () => {
      try {
        const [jRes, tplRes] = await Promise.all([
          supabase.from("journals").select("*").order("created_at", { ascending: true }),
          supabase.from("note_templates").select("*").order("created_at", { ascending: true }),
        ]);

        if (!active) return;
        if (jRes.error) {
          setError(jRes.error.message);
          setLoading(false);
          return;
        }
        const loadedJournals = jRes.data ?? [];
        setJournals(loadedJournals);
        setTemplates(tplRes.data ?? []);

        if (id) {
          const tRes = await supabase
            .from("trades")
            .select("*")
            .eq("id", id)
            .maybeSingle();
          if (!active) return;
          if (tRes.error) {
            setError(tRes.error.message);
          } else if (!tRes.data) {
            setError(pick(locale, "Trade introuvable.", "Trade not found."));
          } else {
            const t = tRes.data;
            setJournalId(t.journal_id);
            setSymbol(t.symbol);
            setSide(t.side.toLowerCase() === "short" ? "short" : "long");
            setOpenedAt(t.opened_at ? toDatetimeLocal(t.opened_at) : "");
            setClosedAt(toDatetimeLocal(t.closed_at));
            setEntryPrice(t.entry_price !== null ? String(t.entry_price) : "");
            setExitPrice(t.exit_price !== null ? String(t.exit_price) : "");
            setQuantity(t.quantity !== null ? String(t.quantity) : "");
            setFees(String(t.fees ?? 0));
            setPnl(String(t.pnl));
            setRisk(t.risk !== null ? String(t.risk) : "");
            setSetup(t.setup ?? "");
            setTagsText((t.tags ?? []).join(", "));
            if (t.emotion) {
              if (EMOTIONS.includes(t.emotion)) {
                setEmotionSelect(t.emotion);
                setEmotionCustom("");
              } else {
                setEmotionSelect("__custom__");
                setEmotionCustom(t.emotion);
              }
            }
            setMistakesText((t.mistakes ?? []).join(", "));
            setNotes(t.notes ?? "");
            setScreenshotPath(t.screenshot_path ?? null);

            if (t.screenshot_path) {
              const signed = await supabase.storage
                .from("screenshots")
                .createSignedUrl(t.screenshot_path, 3600);
              if (active && signed.data?.signedUrl) {
                setScreenshotUrl(signed.data.signedUrl);
              }
            }
          }
        } else {
          const defaultJournal =
            loadedJournals.find((j) => !j.archived) ?? loadedJournals[0];
          if (defaultJournal) setJournalId(defaultJournal.id);
        }
      } catch {
        if (active) setError(tr(locale, "error_generic"));
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [id, locale]);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    };
  }, [pendingPreviewUrl]);

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (!templateId) return;
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    setNotes((prev) => (prev.trim() ? `${prev.trimEnd()}\n\n${tpl.body}` : tpl.body));
    setSelectedTemplateId("");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(
        pick(
          locale,
          "Sélectionne un fichier image valide (PNG, JPEG, WebP…).",
          "Please select a valid image file (PNG, JPEG, WebP…).",
        ),
      );
      return;
    }
    setError(null);
    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingFile(file);
    setPendingPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveScreenshot = async () => {
    if (pendingFile) {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
      setPendingFile(null);
      setPendingPreviewUrl(null);
      return;
    }
    if (!screenshotPath || !id) return;

    setRemovingScreenshot(true);
    setError(null);
    try {
      await supabase.storage.from("screenshots").remove([screenshotPath]);
      const { error: updErr } = await supabase
        .from("trades")
        .update({ screenshot_path: null })
        .eq("id", id);
      if (updErr) {
        setError(updErr.message);
      } else {
        setScreenshotPath(null);
        setScreenshotUrl(null);
        setNotice(pick(locale, "Capture supprimée.", "Screenshot removed."));
      }
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setRemovingScreenshot(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPlanLimitHit(false);
    setNotice(null);

    if (!session?.user) return;
    if (!journalId) {
      setError(pick(locale, "Choisis un journal.", "Please choose a journal."));
      return;
    }
    const cleanSymbol = symbol.trim().toUpperCase();
    if (!cleanSymbol) {
      setError(pick(locale, "Le symbole est requis.", "Symbol is required."));
      return;
    }
    if (!closedAt) {
      setError(pick(locale, "La date de clôture est requise.", "Closed date is required."));
      return;
    }
    const parsedPnl = parseOptionalNumber(pnl);
    if (parsedPnl === null) {
      setError(pick(locale, "Le P&L est requis.", "P&L is required."));
      return;
    }

    const parsedFees = parseOptionalNumber(fees) ?? 0;
    const finalEmotion =
      emotionSelect === "__custom__"
        ? emotionCustom.trim() || null
        : emotionSelect.trim() || null;

    const payload = {
      journal_id: journalId,
      symbol: cleanSymbol,
      side,
      opened_at: openedAt ? fromDatetimeLocal(openedAt) : null,
      closed_at: fromDatetimeLocal(closedAt),
      entry_price: parseOptionalNumber(entryPrice),
      exit_price: parseOptionalNumber(exitPrice),
      quantity: parseOptionalNumber(quantity),
      fees: parsedFees,
      pnl: parsedPnl,
      risk: parseOptionalNumber(risk),
      setup: setup.trim() || null,
      tags: parseList(tagsText),
      emotion: finalEmotion,
      mistakes: parseList(mistakesText),
      notes: notes.trim() || null,
    };

    setSaving(true);
    try {
      let tradeId = id ?? "";
      if (isEdit && id) {
        const { error: updErr } = await supabase
          .from("trades")
          .update(payload)
          .eq("id", id);
        if (updErr) {
          if (isPlanLimitError(updErr)) setPlanLimitHit(true);
          else setError(updErr.message);
          return;
        }
      } else {
        const { data: inserted, error: insErr } = await supabase
          .from("trades")
          .insert(payload)
          .select("id")
          .single();
        if (insErr) {
          if (isPlanLimitError(insErr)) setPlanLimitHit(true);
          else setError(insErr.message);
          return;
        }
        tradeId = inserted.id;
      }

      if (pendingFile && plan?.pro && tradeId) {
        try {
          const webpBlob = await compressImageToWebp(pendingFile);
          const path = `${session.user.id}/${tradeId}.webp`;
          const { error: uploadErr } = await supabase.storage
            .from("screenshots")
            .upload(path, webpBlob, {
              upsert: true,
              contentType: "image/webp",
            });
          if (uploadErr) {
            if (isPlanLimitError(uploadErr)) {
              setPlanLimitHit(true);
              return;
            }
            setError(
              pick(
                locale,
                `Trade enregistré, mais l'envoi de la capture a échoué : ${uploadErr.message}`,
                `Trade saved, but screenshot upload failed: ${uploadErr.message}`,
              ),
            );
            await refreshPlan();
            return;
          }
          const { error: pathErr } = await supabase
            .from("trades")
            .update({ screenshot_path: path })
            .eq("id", tradeId);
          if (pathErr) {
            setError(pathErr.message);
            await refreshPlan();
            return;
          }
          setScreenshotPath(path);
          if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
          setPendingFile(null);
          setPendingPreviewUrl(null);
        } catch (imgErr) {
          setError(
            pick(
              locale,
              `Trade enregistré, mais la compression de l'image a échoué.`,
              `Trade saved, but image compression failed.`,
            ),
          );
          if (imgErr instanceof Error && imgErr.message) {
            console.error(imgErr);
          }
          await refreshPlan();
          return;
        }
      }

      await refreshPlan();
      navigate("/app/trades");
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    const ok = window.confirm(
      pick(
        locale,
        `Supprimer définitivement le trade ${symbol || ""} ?`,
        `Permanently delete trade ${symbol || ""}?`,
      ),
    );
    if (!ok) return;

    setDeleting(true);
    setError(null);
    try {
      if (screenshotPath) {
        await supabase.storage.from("screenshots").remove([screenshotPath]);
      }
      const { error: delErr } = await supabase.from("trades").delete().eq("id", id);
      if (delErr) {
        setError(delErr.message);
        return;
      }
      await refreshPlan();
      navigate("/app/trades");
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setDeleting(false);
    }
  };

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
          <h1>
            {isEdit
              ? pick(locale, "Modifier le trade", "Edit trade")
              : tr(locale, "nav_new_trade")}
          </h1>
          <p className="muted small">
            {isEdit
              ? pick(
                  locale,
                  "Mets à jour les données, les notes et la capture.",
                  "Update trade details, notes, and screenshot.",
                )
              : pick(
                  locale,
                  "Enregistre un trade clôturé pour suivre tes statistiques.",
                  "Log a closed trade to track your performance.",
                )}
          </p>
        </div>
        <Link to="/app/trades" className="btn btn-ghost">
          ← {tr(locale, "back")}
        </Link>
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

      {journals.length === 0 && (
        <div className="alert alert-warn">
          <div className="row-between">
            <span>
              {pick(
                locale,
                "Tu dois d'abord créer un journal avant d'ajouter un trade.",
                "You need to create a journal before adding a trade.",
              )}
            </span>
            <Link to="/app/journaux" className="btn btn-primary btn-sm">
              {pick(locale, "Créer un journal", "Create a journal")}
            </Link>
          </div>
        </div>
      )}

      <form className="stack" onSubmit={handleSubmit}>
        <div className="card stack">
          <h2 style={{ margin: 0 }}>{pick(locale, "Informations principales", "Core details")}</h2>

          <div className="grid-3">
            <div className="field">
              <label htmlFor="t-journal">{pick(locale, "Journal", "Journal")} *</label>
              <select
                id="t-journal"
                value={journalId}
                onChange={(e) => setJournalId(e.target.value)}
                required
              >
                <option value="">{pick(locale, "Sélectionner…", "Select…")}</option>
                {journals.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name} ({j.currency})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="t-symbol">{pick(locale, "Symbole", "Symbol")} *</label>
              <input
                id="t-symbol"
                type="text"
                placeholder="EURUSD, BTCUSDT, AAPL…"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="t-side">{pick(locale, "Sens", "Side")} *</label>
              <select
                id="t-side"
                value={side}
                onChange={(e) => setSide(e.target.value as "long" | "short")}
              >
                <option value="long">Long</option>
                <option value="short">Short</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="t-opened">{pick(locale, "Ouverture", "Opened at")}</label>
              <input
                id="t-opened"
                type="datetime-local"
                value={openedAt}
                onChange={(e) => setOpenedAt(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="t-closed">{pick(locale, "Clôture", "Closed at")} *</label>
              <input
                id="t-closed"
                type="datetime-local"
                value={closedAt}
                onChange={(e) => setClosedAt(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid-4">
            <div className="field">
              <label htmlFor="t-entry">{pick(locale, "Prix d'entrée", "Entry price")}</label>
              <input
                id="t-entry"
                type="number"
                step="any"
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="t-exit">{pick(locale, "Prix de sortie", "Exit price")}</label>
              <input
                id="t-exit"
                type="number"
                step="any"
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="t-qty">{pick(locale, "Quantité", "Quantity")}</label>
              <input
                id="t-qty"
                type="number"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="t-fees">{pick(locale, "Frais", "Fees")}</label>
              <input
                id="t-fees"
                type="number"
                step="any"
                value={fees}
                onChange={(e) => setFees(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-3">
            <div className="field">
              <label htmlFor="t-pnl">{pick(locale, "P&L brut", "Gross P&L")} *</label>
              <input
                id="t-pnl"
                type="number"
                step="any"
                placeholder="ex: 120.50 ou -45"
                value={pnl}
                onChange={(e) => setPnl(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="t-risk">{pick(locale, "Risque initial (1R)", "Initial risk (1R)")}</label>
              <input
                id="t-risk"
                type="number"
                step="any"
                placeholder="ex: 50"
                value={risk}
                onChange={(e) => setRisk(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="t-setup">{pick(locale, "Setup", "Setup")}</label>
              <input
                id="t-setup"
                type="text"
                placeholder="Breakout, Pullback…"
                value={setup}
                onChange={(e) => setSetup(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="card stack">
          <h2 style={{ margin: 0 }}>{pick(locale, "Analyse & psychologie", "Analysis & psychology")}</h2>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="t-tags">
                {pick(locale, "Tags (séparés par des virgules)", "Tags (comma-separated)")}
              </label>
              <input
                id="t-tags"
                type="text"
                placeholder="Londres, Tendance, H1"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="t-mistakes">
                {pick(locale, "Erreurs (séparées par des virgules)", "Mistakes (comma-separated)")}
              </label>
              <input
                id="t-mistakes"
                type="text"
                placeholder={pick(locale, "Entrée trop tôt, SL déplacé", "Early entry, moved SL")}
                value={mistakesText}
                onChange={(e) => setMistakesText(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="t-emotion">{pick(locale, "Émotion", "Emotion")}</label>
              <select
                id="t-emotion"
                value={emotionSelect}
                onChange={(e) => setEmotionSelect(e.target.value)}
              >
                <option value="">{pick(locale, "— Non renseignée —", "— Not set —")}</option>
                {EMOTIONS.map((em) => (
                  <option key={em} value={em}>
                    {em}
                  </option>
                ))}
                <option value="__custom__">
                  {pick(locale, "Autre (texte libre)…", "Other (custom)…")}
                </option>
              </select>
            </div>

            {emotionSelect === "__custom__" && (
              <div className="field">
                <label htmlFor="t-emotion-custom">
                  {pick(locale, "Préciser l'émotion", "Custom emotion")}
                </label>
                <input
                  id="t-emotion-custom"
                  type="text"
                  placeholder={pick(locale, "Impatient, Hésitant…", "Impatient, Hesitant…")}
                  value={emotionCustom}
                  onChange={(e) => setEmotionCustom(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="field">
            <div className="row-between">
              <label htmlFor="t-notes">{pick(locale, "Notes", "Notes")}</label>
              {templates.length > 0 && (
                <select
                  aria-label={pick(locale, "Insérer un modèle", "Insert template")}
                  style={{ width: "auto", minWidth: 200 }}
                  value={selectedTemplateId}
                  onChange={(e) => handleTemplateSelect(e.target.value)}
                >
                  <option value="">
                    {pick(locale, "+ Insérer un modèle…", "+ Insert template…")}
                  </option>
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <textarea
              id="t-notes"
              placeholder={pick(
                locale,
                "Contexte marché, exécution, plan de sortie…",
                "Market context, execution, exit plan…",
              )}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="card stack">
          <div className="row">
            <h2 style={{ margin: 0 }}>{pick(locale, "Capture d'écran", "Screenshot")}</h2>
            {!plan?.pro && <span className="pill-pro">PRO</span>}
          </div>

          {!plan?.pro ? (
            <div className="alert">
              <div className="row-between">
                <span>
                  {pick(
                    locale,
                    "L'ajout de captures d'écran est réservé au plan Pro (compression WebP automatique, stockage privé).",
                    "Screenshot uploads require the Pro plan (automatic WebP compression, private storage).",
                  )}
                </span>
                <Link to="/tarifs" className="btn btn-primary btn-sm">
                  {tr(locale, "upgrade_cta")}
                </Link>
              </div>
            </div>
          ) : (
            <div className="stack">
              <div className="field">
                <label htmlFor="t-shot">
                  {pick(
                    locale,
                    "Ajouter ou remplacer une capture (compressée en WebP, max 1600px)",
                    "Upload or replace a screenshot (compressed to WebP, max 1600px)",
                  )}
                </label>
                <input
                  id="t-shot"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </div>

              {(pendingPreviewUrl || screenshotUrl) && (
                <div className="stack">
                  <img
                    src={pendingPreviewUrl || screenshotUrl || ""}
                    alt={pick(locale, "Capture du trade", "Trade screenshot")}
                    className="screenshot-preview"
                  />
                  <div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={removingScreenshot}
                      onClick={handleRemoveScreenshot}
                    >
                      {pick(locale, "Supprimer la capture", "Remove screenshot")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="row-between">
          <div className="row">
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={saving || journals.length === 0}
            >
              {saving ? tr(locale, "loading") : tr(locale, "save")}
            </button>
            <Link to="/app/trades" className="btn btn-lg">
              {tr(locale, "cancel")}
            </Link>
          </div>

          {isEdit && (
            <button
              type="button"
              className="btn btn-danger"
              disabled={deleting}
              onClick={handleDelete}
            >
              {tr(locale, "delete")}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
