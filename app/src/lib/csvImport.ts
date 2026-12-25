export type DecimalSeparator = "." | ",";
export type DateOrder = "dmy" | "mdy";

export interface Detected<T> {
  value: T;
  /** True when the file holds values that read differently under the other format. */
  ambiguous: boolean;
}

/** Strips currency, spaces and sign notation. Returns null if this is not a number. */
function cleanNumber(raw: unknown): { negative: boolean; digits: string } | null {
  let str = String(raw ?? "")
    .replace(/[\s\u00a0\u202f'’€$£¥]/g, "")
    .replace(/[\u2212\u2012\u2013]/g, "-")
    .replace(/^([+-]?)[a-z]{2,4}(?=[-+\d.,(])/i, "$1")
    .replace(/([\d.,)-])[a-z]{3,4}$/i, "$1");
  let negative = false;

  // Accounting notation: (50.00)
  const parens = str.match(/^\((.+)\)$/);
  if (parens) {
    negative = true;
    str = parens[1];
  }
  const signed = str.match(/^([+-]?)(.*?)(-?)$/);
  if (signed) {
    if (signed[1] === "-" || signed[3] === "-") negative = true;
    str = signed[2];
  }
  return /^[\d.,]+(e[+-]?\d+)?$/i.test(str) && /\d/.test(str) ? { negative, digits: str } : null;
}

/** Decimal separator proven by a single value, or "ambiguous" for "1,234" / "1.234". */
function separatorEvidence(digits: string): DecimalSeparator | "ambiguous" | null {
  const comma = digits.lastIndexOf(",");
  const dot = digits.lastIndexOf(".");
  if (comma < 0 && dot < 0) return null;
  if (comma >= 0 && dot >= 0) return comma > dot ? "," : ".";

  const sep: DecimalSeparator = comma >= 0 ? "," : ".";
  const other: DecimalSeparator = sep === "," ? "." : ",";
  const parts = digits.split(sep);
  if (parts.length > 2) return other;
  return /^[1-9]\d{0,2}$/.test(parts[0]) && /^\d{3}$/.test(parts[1]) ? "ambiguous" : sep;
}

/** Picks one convention for the whole file, since "1,234" alone cannot be resolved. */
export function detectDecimalSeparator(values: Iterable<unknown>): Detected<DecimalSeparator> {
  let commas = 0;
  let dots = 0;
  let ambiguous = false;
  for (const raw of values) {
    const cleaned = cleanNumber(raw);
    if (!cleaned) continue;
    const evidence = separatorEvidence(cleaned.digits);
    if (evidence === ",") commas++;
    else if (evidence === ".") dots++;
    else if (evidence === "ambiguous") ambiguous = true;
  }
  return {
    value: commas > dots ? "," : ".",
    ambiguous: ambiguous && (commas === dots || (commas > 0 && dots > 0)),
  };
}

export function parseNumber(raw: unknown, decimal: DecimalSeparator = "."): number | null {
  const cleaned = cleanNumber(raw);
  if (!cleaned) return null;
  const evidence = separatorEvidence(cleaned.digits);
  const separator = evidence === "ambiguous" || evidence === null ? decimal : evidence;
  const thousands = separator === "," ? "." : ",";
  const num = Number(cleaned.digits.split(thousands).join("").replace(separator, "."));
  if (!Number.isFinite(num)) return null;
  return cleaned.negative && num !== 0 ? -num : num;
}

/**
 * MT4/MT5 and others export costs as negative amounts, while fees are stored as positive
 * costs. The sign is decided for the whole file so that credits (positive swaps) stay credits.
 */
export function feesAreNegative(values: Iterable<number | null>): boolean {
  let negative = 0;
  let positive = 0;
  for (const v of values) {
    if (v === null) continue;
    if (v < 0) negative++;
    else if (v > 0) positive++;
  }
  return negative > positive;
}

export function parseSide(raw: unknown): "long" | "short" {
  const val = String(raw ?? "").trim().toLowerCase();
  if (["short", "sell", "vente", "s", "bear", "-1", "sh"].includes(val)) {
    return "short";
  }
  return "long";
}

const NUMERIC_DATE =
  /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?:[T,\s]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*([ap]m)?)?$/i;

/** Picks one day/month order for the whole file instead of guessing row by row. */
export function detectDateOrder(values: Iterable<unknown>): Detected<DateOrder> {
  let dmy = 0;
  let mdy = 0;
  let ambiguous = false;
  for (const raw of values) {
    const match = String(raw ?? "").trim().match(NUMERIC_DATE);
    if (!match) continue;
    const first = Number(match[1]);
    const second = Number(match[2]);
    if (first > 12 && second <= 12) dmy++;
    else if (second > 12 && first <= 12) mdy++;
    else if (first !== second) ambiguous = true;
  }
  return {
    value: mdy > dmy ? "mdy" : "dmy",
    ambiguous: ambiguous && (dmy === mdy || (dmy > 0 && mdy > 0)),
  };
}

export function parseDateIso(raw: unknown, order: DateOrder = "dmy"): string | null {
  const str = String(raw ?? "").trim();
  if (!str) return null;

  const match = str.match(NUMERIC_DATE);
  if (match) {
    const [, a, b, y, hh = "12", mm = "00", ss = "00", meridiem] = match;
    const day = Number(order === "dmy" ? a : b);
    const month = Number(order === "dmy" ? b : a);
    const year = y.length === 2 ? 2000 + Number(y) : Number(y);
    let hour = Number(hh);
    if (meridiem) {
      if (hour < 1 || hour > 12) return null;
      hour = (hour % 12) + (meridiem.toLowerCase() === "pm" ? 12 : 0);
    }
    if (hour > 23 || Number(mm) > 59 || Number(ss) > 59) return null;
    const dt = new Date(Date.UTC(year, month - 1, day, hour, Number(mm), Number(ss)));
    // Rejects overflow such as 31/02 or a month above 12: the row is skipped, never swapped.
    if (dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) return null;
    return dt.toISOString();
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export interface TradeIdentity {
  symbol: string;
  side: string;
  closed_at: string;
  pnl: number;
  fees?: number | null;
  entry_price?: number | null;
  exit_price?: number | null;
  quantity?: number | null;
}

function tradeKey(t: TradeIdentity): string {
  const num = (v: number | null | undefined) => (v === null || v === undefined ? "" : Number(v));
  return JSON.stringify([
    t.symbol.trim().toUpperCase(),
    t.side,
    new Date(t.closed_at).getTime(),
    Number(t.pnl),
    Number(t.fees ?? 0),
    num(t.entry_price),
    num(t.exit_price),
    num(t.quantity),
  ]);
}

/**
 * Drops trades already in the journal. Each existing trade cancels one incoming row, so
 * identical rows within one file (partial fills) are kept on the first import.
 */
export function excludeExisting<T extends TradeIdentity>(incoming: T[], existing: TradeIdentity[]): T[] {
  const remaining = new Map<string, number>();
  for (const t of existing) {
    const key = tradeKey(t);
    remaining.set(key, (remaining.get(key) ?? 0) + 1);
  }
  return incoming.filter((t) => {
    const key = tradeKey(t);
    const count = remaining.get(key) ?? 0;
    if (count === 0) return true;
    remaining.set(key, count - 1);
    return false;
  });
}
