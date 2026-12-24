import { useApp } from "../context/AppContext";
import { intlLocale, sign, signedMoney } from "../lib/format";
import { pick } from "../lib/i18n";
import { Icon } from "./Icon";

/** Months are "YYYY-MM" strings, the same prefix as the day keys of computeStats. */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

export function monthLabel(month: string, locale: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString(intlLocale(locale), {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function MonthNav({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const { locale } = useApp();
  return (
    <div className="month">
      <button
        type="button"
        className="icon-btn"
        aria-label={pick(locale, "Mois précédent", "Previous month")}
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        <Icon name="chevron-left" size={24} />
      </button>
      <label>
        {monthLabel(month, locale)}
        <input
          type="month"
          value={month}
          aria-label={pick(locale, "Choisir le mois", "Choose the month")}
          onChange={(e) => {
            if (/^\d{4}-\d{2}$/.test(e.target.value)) onChange(e.target.value);
          }}
        />
      </label>
      <button
        type="button"
        className="icon-btn"
        aria-label={pick(locale, "Mois suivant", "Next month")}
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <Icon name="chevron-right" size={24} />
      </button>
    </div>
  );
}

export function MonthCalendar({
  month,
  dailyPnl,
  dailyCount,
  currency,
  onDay,
}: {
  month: string;
  dailyPnl: Record<string, number>;
  /** Given on the calendar page only: larger cells with the number of trades. */
  dailyCount?: Record<string, number>;
  currency: string;
  onDay: (day: string) => void;
}) {
  const { locale } = useApp();
  const [y, m] = month.split("-").map(Number);
  const leading = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const heads = locale === "en" ? "MTWTFSS" : "LMMJVSD";

  return (
    <div className={`cal ${dailyCount ? "expanded" : ""}`}>
      {[...heads].map((h, i) => (
        <small key={i}>{h}</small>
      ))}
      {Array.from({ length: leading }, (_, i) => (
        <div key={`e${i}`} />
      ))}
      {Array.from({ length: days }, (_, i) => {
        const key = `${month}-${String(i + 1).padStart(2, "0")}`;
        const pnl = dailyPnl[key];
        const count = dailyCount?.[key];
        return (
          <button
            key={key}
            type="button"
            disabled={pnl === undefined}
            className={pnl === undefined ? "" : sign(pnl)}
            onClick={() => onDay(key)}
          >
            {i + 1}
            {pnl !== undefined && <strong>{signedMoney(pnl, currency, locale)}</strong>}
            {count !== undefined && (
              <small>
                {count} {pick(locale, count > 1 ? "opérations" : "opération", count > 1 ? "trades" : "trade")}
              </small>
            )}
          </button>
        );
      })}
    </div>
  );
}
