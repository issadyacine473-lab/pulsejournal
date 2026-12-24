import type { Journal, Trade } from "./supabase";

export const DEMO_MONTH = "2026-11";

// Fictional trades of the public demo: day of November 2026, time, asset, side, entry, exit, state.
const ROWS: [number, string, string, string, number, number, string][] = [
  [2, "10:00", "MSFT", "long", 411, 422.6, "Discipline"],
  [2, "12:25", "TSLA", "long", 320, 331.1, "FOMO"],
  [2, "14:00", "AMZN", "short", 209, 217.9, "Revenge Trading"],
  [3, "10:25", "META", "long", 615, 620.6, "Impatience"],
  [3, "12:00", "AAPL", "long", 222, 236.6, "Discipline"],
  [4, "10:25", "NVDA", "short", 134, 146.9, "Peur"],
  [4, "12:00", "MSFT", "long", 411, 417.6, "Discipline"],
  [5, "10:25", "TSLA", "long", 320, 330.1, "Discipline"],
  [5, "12:00", "AMZN", "short", 209, 211.9, "FOMO"],
  [5, "14:25", "META", "long", 615, 620.6, "Revenge Trading"],
  [6, "10:00", "AAPL", "long", 222, 217.6, "Impatience"],
  [6, "12:25", "NVDA", "short", 134, 123.4, "Excès de confiance"],
  [9, "10:00", "MSFT", "long", 411, 420.1, "Discipline"],
  [9, "12:25", "TSLA", "long", 320, 308.1, "Sortie prématurée"],
  [10, "10:00", "AMZN", "short", 209, 219.9, "Discipline"],
  [10, "12:25", "META", "long", 615, 606.1, "FOMO"],
  [11, "10:00", "AAPL", "long", 222, 232.1, "Discipline"],
  [11, "12:25", "NVDA", "short", 134, 127.4, "Impatience"],
  [11, "14:00", "MSFT", "long", 411, 423.6, "Discipline"],
  [12, "10:25", "TSLA", "long", 320, 314.6, "Peur"],
  [12, "12:00", "AMZN", "short", 209, 199.9, "Discipline"],
  [13, "10:25", "META", "long", 615, 605.6, "Discipline"],
  [13, "12:00", "AAPL", "long", 222, 228.1, "Discipline"],
  [16, "10:25", "NVDA", "short", 134, 124.9, "Revenge Trading"],
  [16, "12:00", "MSFT", "long", 411, 424.1, "Discipline"],
  [16, "14:25", "TSLA", "long", 320, 313.1, "Excès de confiance"],
  [17, "10:00", "AMZN", "short", 209, 203.9, "Discipline"],
  [17, "12:25", "META", "long", 615, 608.6, "Sortie prématurée"],
  [18, "10:00", "AAPL", "long", 222, 233.1, "Discipline"],
  [18, "12:25", "NVDA", "short", 134, 126.4, "FOMO"],
  [19, "10:00", "MSFT", "long", 411, 403.1, "Revenge Trading"],
  [19, "12:25", "TSLA", "long", 320, 329.6, "Impatience"],
  [20, "10:00", "AMZN", "short", 209, 202.4, "Discipline"],
  [20, "12:25", "META", "long", 615, 627.1, "Peur"],
  [20, "14:00", "AAPL", "long", 222, 214.6, "Sortie prématurée"],
  [23, "10:25", "NVDA", "short", 134, 125.4, "Discipline"],
  [23, "12:00", "MSFT", "long", 411, 420.6, "Discipline"],
  [24, "10:25", "TSLA", "long", 320, 305.6, "Revenge Trading"],
  [24, "12:00", "AMZN", "short", 209, 222.4, "Impatience"],
  [25, "10:25", "META", "long", 615, 620.6, "Excès de confiance"],
  [25, "12:00", "AAPL", "long", 222, 235.1, "Discipline"],
  [25, "14:25", "NVDA", "short", 134, 142.4, "Sortie prématurée"],
  [26, "10:00", "MSFT", "long", 411, 418.6, "Discipline"],
  [26, "12:25", "TSLA", "long", 320, 328.6, "FOMO"],
  [27, "10:00", "AMZN", "short", 209, 215.9, "Revenge Trading"],
  [27, "12:25", "META", "long", 615, 624.1, "Impatience"],
  [30, "10:00", "AAPL", "long", 222, 238.1, "Discipline"],
  [30, "12:25", "NVDA", "short", 134, 139.9, "Peur"],
];

const NOTES: Record<string, { fr: string; en: string }> = {
  Discipline: {
    fr: "J’ai relu mes notes après la clôture. Le plan prévu a été suivi.",
    en: "Reviewed my notes after closing. I followed the plan.",
  },
};
const OTHER_NOTE = {
  fr: "État noté pendant la relecture de séance.",
  en: "State noted while reviewing the session.",
};

const QUANTITY = 20;
const FEES = 2;

export const DEMO_JOURNAL: Journal = {
  id: "demo",
  owner_id: "demo",
  name: "Journal principal",
  currency: "EUR",
  archived: false,
  created_at: "2026-11-01T08:00:00.000Z",
};

const STATES_EN: Record<string, string> = {
  "Excès de confiance": "Overconfidence",
  Peur: "Fear",
  "Sortie prématurée": "Early exit",
};

export function demoTrades(locale: "fr" | "en"): Trade[] {
  return ROWS.map(([day, time, symbol, side, entry, exit, emotion], i) => {
    const closed = new Date(`${DEMO_MONTH}-${String(day).padStart(2, "0")}T${time}:00`).toISOString();
    const gross = (exit - entry) * (side === "long" ? 1 : -1) * QUANTITY;
    return {
      id: `demo-${i}`,
      owner_id: "demo",
      journal_id: DEMO_JOURNAL.id,
      symbol,
      side,
      opened_at: null,
      closed_at: closed,
      created_at: closed,
      updated_at: closed,
      entry_price: entry,
      exit_price: exit,
      quantity: QUANTITY,
      fees: FEES,
      pnl: Math.round(gross * 100) / 100,
      risk: 160,
      setup: null,
      emotion: locale === "en" ? (STATES_EN[emotion] ?? emotion) : emotion,
      mistakes: [],
      tags: [],
      notes: (NOTES[emotion] ?? OTHER_NOTE)[locale],
      screenshot_path: null,
    } satisfies Trade;
  });
}
