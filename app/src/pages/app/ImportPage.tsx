import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import {
  supabase,
  isPlanLimitError,
  type Journal,
} from "../../lib/supabase";
import type { Database } from "../../lib/database.types";
import { pick, tr } from "../../lib/i18n";

type TradeInsert = Database["public"]["Tables"]["trades"]["Insert"];

type MapKey =
  | "symbol"
  | "side"
  | "closed_at"
  | "pnl"
  | "fees"
  | "entry_price"
  | "exit_price"
  | "quantity"
  | "risk"
  | "setup"
  | "notes";

type ColumnMapping = Record<MapKey, string>;

const EMPTY_MAPPING: ColumnMapping = {
  symbol: "",
  side: "",
  closed_at: "",
  pnl: "",
  fees: "",
  entry_price: "",
  exit_price: "",
  quantity: "",
  risk: "",
  setup: "",
  notes: "",
};

const FIELD_DEFS: {
  key: MapKey;
  required?: boolean;
  fr: string;
  en: string;
  aliases: string[];
}[] = [
  {
    key: "symbol",
    required: true,
    fr: "Symbole *",
    en: "Symbol *",
    aliases: ["symbol", "symbole", "ticker", "pair", "paire", "instrument", "asset", "actif", "market"],
  },
  {
    key: "side",
    fr: "Sens (long/short)",
    en: "Side (long/short)",
    aliases: ["side", "direction", "sens", "type", "action", "position"],
  },
  {
    key: "closed_at",
    required: true,
    fr: "Date de clôture *",
    en: "Closed date *",
    aliases: ["closed_at", "close_date", "closed", "date", "close_time", "exit_date", "exit_time", "cloture", "clôture", "timestamp", "time"],
  },
  {
    key: "pnl",
    required: true,
    fr: "PnL *",
    en: "PnL *",
    aliases: ["pnl", "profit", "pl", "p&l", "net_pnl", "gain", "result", "resultat", "résultat", "realized_pnl"],
  },
  {
    key: "fees",
    fr: "Frais",
    en: "Fees",
    aliases: ["fees", "fee", "frais", "commission", "commissions", "cost", "swap"],
  },
  {
    key: "entry_price",
    fr: "Prix d'entrée",
    en: "Entry price",
    aliases: ["entry_price", "entry", "open_price", "prix_entree", "entree", "entrée", "buy_price"],
  },
  {
    key: "exit_price",
    fr: "Prix de sortie",
    en: "Exit price",
    aliases: ["exit_price", "exit", "close_price", "prix_sortie", "sortie", "sell_price"],
  },
  {
    key: "quantity",
    fr: "Quantité",
    en: "Quantity",
    aliases: ["quantity", "qty", "quantite", "quantité", "size", "taille", "volume", "lots", "units"],
  },
  {
    key: "risk",
    fr: "Risque (1R)",
    en: "Risk (1R)",
    aliases: ["risk", "risque", "r_value", "initial_risk", "risk_amount"],
  },
  {
    key: "setup",
    fr: "Setup",
    en: "Setup",
    aliases: ["setup", "strategy", "strategie", "stratégie", "pattern", "playbook"],
  },
  {
    key: "notes",
    fr: "Notes",
    en: "Notes",
    aliases: ["notes", "note", "comment", "comments", "commentaire", "description", "memo"],
  },
];

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .replace(/[\s\-./]+/g, "_");
}

function autoDetectMapping(headers: string[]): ColumnMapping {
  const next: ColumnMapping = { ...EMPTY_MAPPING };
  const normalized = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));

  for (const field of FIELD_DEFS) {
    // Exact alias match first
    let found = normalized.find((h) => field.aliases.includes(h.norm));
    // Substring match second
    if (!found) {
      found = normalized.find((h) =>
        field.aliases.some((alias) => alias.length >= 3 && h.norm.includes(alias)),
      );
    }
    if (found) next[field.key] = found.raw;
  }
  return next;
}

function parseNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  let str = String(raw).trim();
  if (!str) return null;
  // Remove currency symbols and spaces (including narrow NBSP)
  str = str.replace(/[\s\u00a0\u202f€$£CHF]/gi, "");
  // Handle European decimal comma vs thousands separator
  const hasComma = str.includes(",");
  const hasDot = str.includes(".");
  if (hasComma && hasDot) {
    if (str.lastIndexOf(",") > str.lastIndexOf(".")) {
      str = str.replace(/\./g, "").replace(",", ".");
    } else {
      str = str.replace(/,/g, "");
    }
  } else if (hasComma) {
    str = str.replace(",", ".");
  }
  const num = Number(str);
  return Number.isFinite(num) ? num : null;
}

function parseSide(raw: unknown): "long" | "short" {
  const val = String(raw ?? "").trim().toLowerCase();
  if (["short", "sell", "vente", "s", "bear", "-1", "sh"].includes(val)) {
    return "short";
  }
  return "long";
}

function parseDateIso(raw: unknown): string | null {
  const str = String(raw ?? "").trim();
  if (!str) return null;

  // Match DD/MM/YYYY or DD-MM-YYYY with optional HH:mm(:ss)
  const frMatch = str.match(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (frMatch) {
    const [, d, m, y, hh = "12", mm = "00", ss = "00"] = frMatch;
    const day = Number(d);
    const month = Number(m);
    const year = Number(y);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const dt = new Date(
        Date.UTC(year, month - 1, day, Number(hh), Number(mm), Number(ss)),
      );
      if (!Number.isNaN(dt.getTime())) return dt.toISOString();
    }
  }

  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  return null;
}

export default function ImportPage() {
  const { session, plan, locale, refreshPlan } = useApp();
  const [journals, setJournals] = useState<Journal[]>([]);
  const [journalId, setJournalId] = useState("");
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>(EMPTY_MAPPING);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [planLimited, setPlanLimited] = useState(false);
  const [summary, setSummary] = useState<{ imported: number; skipped: number } | null>(null);

  useEffect(() => {
    if (!session?.user || !plan?.pro) return;
    supabase
      .from("journals")
      .select("*")
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        const list = data ?? [];
        setJournals(list);
        const active = list.find((j) => !j.archived) ?? list[0];
        if (active) setJournalId((prev) => prev || active.id);
      });
  }, [session?.user, plan?.pro]);

  const mappedTrades = useMemo(() => {
    if (!mapping.symbol || !mapping.closed_at || !mapping.pnl || !journalId || !session?.user) {
      return { valid: [] as TradeInsert[], skipped: rows.length };
    }
    const valid: TradeInsert[] = [];
    let skipped = 0;

    for (const row of rows) {
      const symbol = String(row[mapping.symbol] ?? "").trim().slice(0, 24);
      const closedAt = parseDateIso(row[mapping.closed_at]);
      const pnl = parseNumber(row[mapping.pnl]);

      if (!symbol || !closedAt || pnl === null) {
        skipped++;
        continue;
      }

      const fees = mapping.fees ? parseNumber(row[mapping.fees]) ?? 0 : 0;
      const entryPrice = mapping.entry_price ? parseNumber(row[mapping.entry_price]) : null;
      const exitPrice = mapping.exit_price ? parseNumber(row[mapping.exit_price]) : null;
      const quantity = mapping.quantity ? parseNumber(row[mapping.quantity]) : null;
      const risk = mapping.risk ? parseNumber(row[mapping.risk]) : null;
      const setupRaw = mapping.setup ? String(row[mapping.setup] ?? "").trim().slice(0, 60) : "";
      const notesRaw = mapping.notes ? String(row[mapping.notes] ?? "").trim().slice(0, 8000) : "";

      valid.push({
        owner_id: session.user.id,
        journal_id: journalId,
        symbol,
        side: mapping.side ? parseSide(row[mapping.side]) : "long",
        closed_at: closedAt,
        pnl,
        fees,
        entry_price: entryPrice,
        exit_price: exitPrice,
        quantity,
        risk,
        setup: setupRaw || null,
        notes: notesRaw || null,
      });
    }
    return { valid, skipped };
  }, [rows, mapping, journalId, session?.user]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setPlanLimited(false);
    setSummary(null);
    setParsing(true);
    setFileName(file.name);

    try {
      const Papa = (await import("papaparse")).default;
      const result = await new Promise<{
        data: Record<string, string>[];
        meta: { fields?: string[] };
        errors: { message: string }[];
      }>((resolve, reject) => {
        Papa.parse<Record<string, string>>(file, {
          header: true,
          skipEmptyLines: "greedy",
          complete: (res) => resolve(res),
          error: (err) => reject(err),
        });
      });

      const fields = (result.meta.fields ?? []).filter((f) => f && f.trim().length > 0);
      if (fields.length === 0 || result.data.length === 0) {
        setError(
          pick(
            locale,
            "Le fichier CSV semble vide ou ne contient pas d'en-têtes valides.",
            "The CSV file appears empty or has no valid headers.",
          ),
        );
        setHeaders([]);
        setRows([]);
        setMapping(EMPTY_MAPPING);
        return;
      }

      setHeaders(fields);
      setRows(result.data);
      setMapping(autoDetectMapping(fields));
    } catch {
      setError(
        pick(
          locale,
          "Impossible de lire ce fichier CSV.",
          "Could not parse this CSV file.",
        ),
      );
    } finally {
      setParsing(false);
      e.target.value = "";
    }
  };

  const handleImport = async () => {
    setError("");
    setPlanLimited(false);
    setSummary(null);

    if (!journalId) {
      setError(pick(locale, "Choisis un journal de destination.", "Choose a destination journal."));
      return;
    }
    if (!mapping.symbol || !mapping.closed_at || !mapping.pnl) {
      setError(
        pick(
          locale,
          "Associe les colonnes obligatoires : Symbole, Date de clôture et PnL.",
          "Map the required columns: Symbol, Closed date and PnL.",
        ),
      );
      return;
    }
    if (mappedTrades.valid.length === 0) {
      setError(
        pick(
          locale,
          "Aucune ligne valide à importer avec ce mappage.",
          "No valid rows to import with this column mapping.",
        ),
      );
      return;
    }

    setImporting(true);
    let imported = 0;
    try {
      const CHUNK_SIZE = 50;
      for (let i = 0; i < mappedTrades.valid.length; i += CHUNK_SIZE) {
        const chunk = mappedTrades.valid.slice(i, i + CHUNK_SIZE);
        const { error: insertErr } = await supabase.from("trades").insert(chunk);
        if (insertErr) {
          if (isPlanLimitError(insertErr)) {
            setPlanLimited(true);
            setError(tr(locale, "plan_limit_msg"));
          } else {
            setError(insertErr.message || tr(locale, "error_generic"));
          }
          break;
        }
        imported += chunk.length;
      }
      if (imported > 0) {
        setSummary({ imported, skipped: mappedTrades.skipped });
        await refreshPlan();
      }
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setImporting(false);
    }
  };

  if (!plan) {
    return <p className="muted">{tr(locale, "loading")}</p>;
  }

  if (!plan.pro) {
    return (
      <div className="stack">
        <div>
          <h1>{tr(locale, "nav_import")}</h1>
          <p className="muted">
            {pick(
              locale,
              "Importe l'historique de ton broker au format CSV en quelques secondes.",
              "Import your broker history as a CSV file in seconds.",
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
              "Le plan Pro débloque l'import CSV par lots avec détection automatique des colonnes, ainsi que les journaux illimités, trades illimités, captures d'écran et rapports PDF.",
              "Pro unlocks batch CSV imports with automatic column detection, along with unlimited journals, unlimited trades, screenshots, and PDF reports.",
            )}
          </p>
          <div className="row">
            <Link to="/tarifs" className="btn btn-primary">
              {tr(locale, "upgrade_cta")}
            </Link>
            <Link to="/app/trades/nouveau" className="btn">
              {tr(locale, "nav_new_trade")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const previewRows = rows.slice(0, 5);
  const canImport =
    !importing &&
    !parsing &&
    Boolean(journalId) &&
    Boolean(mapping.symbol && mapping.closed_at && mapping.pnl) &&
    mappedTrades.valid.length > 0;

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h1>{tr(locale, "nav_import")}</h1>
          <p className="muted small">
            {pick(
              locale,
              "Charge un fichier CSV, vérifie la correspondance des colonnes puis importe tes trades clôturés.",
              "Upload a CSV file, verify column mapping, and import your closed trades.",
            )}
          </p>
        </div>
        <Link to="/app/trades" className="btn btn-sm">
          {tr(locale, "nav_trades")}
        </Link>
      </div>

      {error && (
        <div className="alert alert-error row-between" role="alert">
          <span>{error}</span>
          {planLimited && (
            <Link to="/tarifs" className="btn btn-primary btn-sm">
              {tr(locale, "upgrade_cta")}
            </Link>
          )}
        </div>
      )}

      {summary && (
        <div className="alert alert-ok row-between" role="status">
          <span>
            {pick(
              locale,
              `${summary.imported} trade(s) importé(s) avec succès${summary.skipped > 0 ? ` (${summary.skipped} ligne(s) ignorée(s))` : ""}.`,
              `${summary.imported} trade(s) imported successfully${summary.skipped > 0 ? ` (${summary.skipped} row(s) skipped)` : ""}.`,
            )}
          </span>
          <Link to="/app/trades" className="btn btn-sm">
            {pick(locale, "Voir les trades", "View trades")}
          </Link>
        </div>
      )}

      {journals.length === 0 ? (
        <div className="alert alert-warn row-between">
          <span>
            {pick(
              locale,
              "Crée d'abord un journal avant d'importer des trades.",
              "Create a journal first before importing trades.",
            )}
          </span>
          <Link to="/app/journaux" className="btn btn-sm btn-primary">
            {tr(locale, "nav_journals")}
          </Link>
        </div>
      ) : (
        <div className="card stack">
          <div className="grid-2">
            <div className="field">
              <label htmlFor="import-journal">
                {pick(locale, "Journal de destination", "Destination journal")}
              </label>
              <select
                id="import-journal"
                value={journalId}
                onChange={(e) => setJournalId(e.target.value)}
              >
                {journals.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name} ({j.currency}){j.archived ? ` — ${pick(locale, "archivé", "archived")}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="import-file">
                {pick(locale, "Fichier CSV", "CSV file")}
              </label>
              <input
                id="import-file"
                type="file"
                accept=".csv,text/csv"
                onChange={handleFile}
                disabled={parsing || importing}
              />
            </div>
          </div>
          {fileName && (
            <p className="muted tiny" style={{ margin: 0 }}>
              {pick(locale, "Fichier chargé :", "Loaded file:")} <strong>{fileName}</strong> —{" "}
              {rows.length} {pick(locale, "ligne(s)", "row(s)")}
            </p>
          )}
          <p className="muted tiny" style={{ margin: 0 }}>
            {pick(
              locale,
              "Colonnes requises : Symbole, Date de clôture (ISO ou JJ/MM/AAAA) et PnL. Séparateurs virgule ou point-virgule détectés automatiquement. Import par lots de 50 trades.",
              "Required columns: Symbol, Closed date (ISO or DD/MM/YYYY), and PnL. Comma or semicolon delimiters are auto-detected. Imported in batches of 50 trades.",
            )}
          </p>
        </div>
      )}

      {headers.length > 0 && (
        <>
          <div className="card stack">
            <div className="row-between">
              <h3>{pick(locale, "Correspondance des colonnes", "Column mapping")}</h3>
              <span className="chip">
                {mappedTrades.valid.length} / {rows.length}{" "}
                {pick(locale, "lignes valides", "valid rows")}
              </span>
            </div>

            <div className="grid-3">
              {FIELD_DEFS.map((field) => (
                <div className="field" key={field.key}>
                  <label htmlFor={`map-${field.key}`}>
                    {pick(locale, field.fr, field.en)}
                  </label>
                  <select
                    id={`map-${field.key}`}
                    value={mapping[field.key]}
                    onChange={(e) =>
                      setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                  >
                    <option value="">
                      {field.required
                        ? pick(locale, "— Choisir —", "— Select —")
                        : pick(locale, "— Ignorer —", "— Ignore —")}
                    </option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="card stack">
            <div className="row-between">
              <h3>
                {pick(locale, "Aperçu (5 premières lignes)", "Preview (first 5 rows)")}
              </h3>
              <span className="muted small">
                {rows.length} {pick(locale, "ligne(s) au total", "total row(s)")}
              </span>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{pick(locale, "Symbole", "Symbol")}</th>
                    <th>{pick(locale, "Sens", "Side")}</th>
                    <th>{pick(locale, "Date", "Date")}</th>
                    <th>PnL</th>
                    <th>{pick(locale, "Frais", "Fees")}</th>
                    <th>{pick(locale, "Entrée", "Entry")}</th>
                    <th>{pick(locale, "Sortie", "Exit")}</th>
                    <th>{pick(locale, "Qté", "Qty")}</th>
                    <th>{pick(locale, "Risque", "Risk")}</th>
                    <th>Setup</th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, idx) => {
                    const sym = mapping.symbol ? row[mapping.symbol] : "";
                    const dt = mapping.closed_at ? parseDateIso(row[mapping.closed_at]) : null;
                    const pnl = mapping.pnl ? parseNumber(row[mapping.pnl]) : null;
                    const fees = mapping.fees ? parseNumber(row[mapping.fees]) : null;
                    const entry = mapping.entry_price ? parseNumber(row[mapping.entry_price]) : null;
                    const exit = mapping.exit_price ? parseNumber(row[mapping.exit_price]) : null;
                    const qty = mapping.quantity ? parseNumber(row[mapping.quantity]) : null;
                    const risk = mapping.risk ? parseNumber(row[mapping.risk]) : null;
                    const setup = mapping.setup ? row[mapping.setup] : "";
                    return (
                      <tr key={idx}>
                        <td className="muted">{idx + 1}</td>
                        <td>{sym || <span className="loss">—</span>}</td>
                        <td>{mapping.side ? parseSide(row[mapping.side]) : "long"}</td>
                        <td>{dt ? dt.slice(0, 10) : <span className="loss">—</span>}</td>
                        <td className={pnl === null ? "loss" : pnl >= 0 ? "gain" : "loss"}>
                          {pnl !== null ? pnl.toFixed(2) : "—"}
                        </td>
                        <td>{fees !== null ? fees.toFixed(2) : "0"}</td>
                        <td>{entry !== null ? entry : "—"}</td>
                        <td>{exit !== null ? exit : "—"}</td>
                        <td>{qty !== null ? qty : "—"}</td>
                        <td>{risk !== null ? risk : "—"}</td>
                        <td>{setup || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleImport}
                disabled={!canImport}
              >
                {importing
                  ? pick(locale, "Import en cours…", "Importing…")
                  : pick(
                      locale,
                      `Importer ${mappedTrades.valid.length} trade(s)`,
                      `Import ${mappedTrades.valid.length} trade(s)`,
                    )}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setHeaders([]);
                  setRows([]);
                  setFileName("");
                  setMapping(EMPTY_MAPPING);
                  setSummary(null);
                  setError("");
                }}
                disabled={importing}
              >
                {pick(locale, "Réinitialiser", "Reset")}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
