import type { Trade } from "./supabase";

export interface StatsSummary {
  totalTrades: number;
  wins: number;
  losses: number;
  breakeven: number;
  netPnl: number;
  winrate: number;
  expectancy: number;
  profitFactor: number | null;
  maxDrawdown: number;
  avgR: number | null;
  avgWin: number;
  avgLoss: number;
  equityCurve: { date: string; equity: number; pnl: number; symbol: string }[];
  dailyPnl: Record<string, number>;
  bySetup: { setup: string; count: number; winrate: number; pnl: number }[];
}

export function computeStats(trades: Trade[], convert: (v: number, from?: string) => number = (v) => v, journalCurrencies?: Record<string, string>): StatsSummary {
  const sorted = [...trades].sort(
    (a, b) => new Date(a.closed_at).getTime() - new Date(b.closed_at).getTime(),
  );

  let wins = 0;
  let losses = 0;
  let breakeven = 0;
  let grossWin = 0;
  let grossLoss = 0;
  let netPnl = 0;
  let equity = 0;
  let peak = 0;
  let maxDrawdown = 0;
  let rSum = 0;
  let rCount = 0;

  const equityCurve: StatsSummary["equityCurve"] = [];
  const dailyPnl: Record<string, number> = {};
  const setupMap = new Map<string, { count: number; wins: number; pnl: number }>();

  for (const t of sorted) {
    const fromCur = journalCurrencies?.[t.journal_id];
    const pnl = convert(Number(t.pnl) - Number(t.fees || 0), fromCur);
    netPnl += pnl;
    equity += pnl;
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDrawdown) maxDrawdown = dd;

    if (pnl > 0) {
      wins++;
      grossWin += pnl;
    } else if (pnl < 0) {
      losses++;
      grossLoss += Math.abs(pnl);
    } else {
      breakeven++;
    }

    const risk = t.risk ? Math.abs(convert(Number(t.risk), fromCur)) : 0;
    if (risk > 0) {
      rSum += pnl / risk;
      rCount++;
    }

    const day = t.closed_at.slice(0, 10);
    dailyPnl[day] = (dailyPnl[day] ?? 0) + pnl;
    equityCurve.push({
      date: day,
      equity: Number(equity.toFixed(2)),
      pnl: Number(pnl.toFixed(2)),
      symbol: t.symbol,
    });

    const setupKey = t.setup?.trim() || "(Sans setup)";
    const cur = setupMap.get(setupKey) ?? { count: 0, wins: 0, pnl: 0 };
    cur.count++;
    if (pnl > 0) cur.wins++;
    cur.pnl += pnl;
    setupMap.set(setupKey, cur);
  }

  const totalTrades = sorted.length;
  const winrate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
  const expectancy = totalTrades > 0 ? netPnl / totalTrades : 0;
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? null : 0;
  const avgWin = wins > 0 ? grossWin / wins : 0;
  const avgLoss = losses > 0 ? grossLoss / losses : 0;
  const avgR = rCount > 0 ? rSum / rCount : null;

  const bySetup = Array.from(setupMap.entries())
    .map(([setup, s]) => ({
      setup,
      count: s.count,
      winrate: s.count > 0 ? (s.wins / s.count) * 100 : 0,
      pnl: s.pnl,
    }))
    .sort((a, b) => b.pnl - a.pnl);

  return {
    totalTrades,
    wins,
    losses,
    breakeven,
    netPnl,
    winrate,
    expectancy,
    profitFactor,
    maxDrawdown,
    avgR,
    avgWin,
    avgLoss,
    equityCurve,
    dailyPnl,
    bySetup,
  };
}

export function formatMoney(value: number, currency = "EUR", locale = "fr"): string {
  try {
    return new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

const RATE_CACHE_KEY = "pj_fx_rates";
export async function fetchFxRates(base = "EUR"): Promise<Record<string, number>> {
  const upBase = base.toUpperCase();
  try {
    const raw = localStorage.getItem(RATE_CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw) as { base: string; ts: number; rates: Record<string, number> };
      if (cached.base === upBase && Date.now() - cached.ts < 6 * 3600 * 1000) {
        return cached.rates;
      }
    }
  } catch {
    // ignore storage errors
  }
  try {
    const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(upBase)}`);
    if (!res.ok) return { [upBase]: 1 };
    const json = await res.json();
    const rates: Record<string, number> = { ...(json?.rates ?? {}), [upBase]: 1 };
    try {
      localStorage.setItem(RATE_CACHE_KEY, JSON.stringify({ base: upBase, ts: Date.now(), rates }));
    } catch {
      // ignore
    }
    return rates;
  } catch {
    return { [upBase]: 1 };
  }
}

export function convertAmount(
  amount: number,
  fromCurrency: string | undefined,
  targetCurrency: string,
  ratesFromTarget: Record<string, number>,
): number {
  const from = (fromCurrency || targetCurrency).toUpperCase();
  const to = targetCurrency.toUpperCase();
  if (from === to) return amount;
  const rate = ratesFromTarget[from];
  if (!rate || rate <= 0) return amount;
  return amount / rate;
}
