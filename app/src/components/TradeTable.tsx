import { useApp } from "../context/AppContext";
import { closedLabel, plainNumber, sign, signedMoney } from "../lib/format";
import { pick, tr } from "../lib/i18n";
import type { Journal, Trade } from "../lib/supabase";
import { AssetBadge } from "./AssetBadge";
import { Icon } from "./Icon";

export const netOf = (t: Trade) => Number(t.pnl) - Number(t.fees || 0);

export function TradeTable({
  trades,
  journals,
  full = false,
  onOpen,
  onDelete,
  deletingId,
}: {
  trades: Trade[];
  journals: Journal[];
  /** Every column (journal page) instead of the short list. */
  full?: boolean;
  onOpen: (trade: Trade) => void;
  onDelete?: (trade: Trade) => void;
  deletingId?: string | null;
}) {
  const { locale, profile } = useApp();
  const byId = new Map(journals.map((j) => [j.id, j]));
  const showJournal = full && journals.length > 1;
  const num = (v: number | null) => (v === null ? "—" : plainNumber(Number(v), locale, 6));

  return (
    <div className="table-wrap">
      <table className="trade-table">
        <thead>
          <tr>
            <th>{pick(locale, "Clôture", "Closed")}</th>
            <th>{pick(locale, "Actif", "Asset")}</th>
            <th>{pick(locale, "Sens", "Side")}</th>
            {full && (
              <>
                <th>{pick(locale, "Entrée", "Entry")}</th>
                <th>{pick(locale, "Sortie", "Exit")}</th>
                <th>{pick(locale, "Quantité", "Quantity")}</th>
                {showJournal && <th>{pick(locale, "Journal", "Journal")}</th>}
                <th>{pick(locale, "Setup et tags", "Setup and tags")}</th>
              </>
            )}
            <th>{pick(locale, "État", "State")}</th>
            <th>{pick(locale, "Net", "Net")}</th>
            <th aria-label={pick(locale, "Actions", "Actions")} />
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => {
            const journal = byId.get(t.journal_id);
            const net = netOf(t);
            const labels = [t.setup?.trim(), ...(t.tags ?? [])].filter(Boolean);
            return (
              <tr key={t.id} onClick={() => onOpen(t)}>
                <td className="t-date">{closedLabel(t.closed_at, locale)}</td>
                <td className="t-asset">
                  <span className="asset-name">
                    <AssetBadge symbol={t.symbol} />
                    {t.symbol}
                  </span>
                </td>
                <td className="t-side">{t.side.toLowerCase() === "long" ? "Long" : "Short"}</td>
                {full && (
                  <>
                    <td className="t-extra">{num(t.entry_price)}</td>
                    <td className="t-extra">{num(t.exit_price)}</td>
                    <td className="t-extra">{num(t.quantity)}</td>
                    {showJournal && <td className="t-extra">{journal?.name ?? "—"}</td>}
                    <td className="t-extra">{labels.length ? labels.join(", ") : "—"}</td>
                  </>
                )}
                <td className="t-extra">{t.emotion || "—"}</td>
                <td className={`t-net ${sign(net)}`}>
                  {signedMoney(net, journal?.currency || profile?.currency || "EUR", locale)}
                </td>
                <td className="t-actions">
                  <span>
                    {onDelete && (
                      <button
                        type="button"
                        className="icon-btn t-delete"
                        disabled={deletingId === t.id}
                        aria-label={`${tr(locale, "delete")} ${t.symbol}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(t);
                        }}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`${pick(locale, "Ouvrir", "Open")} ${t.symbol}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpen(t);
                      }}
                    >
                      <Icon name="arrow-right" size={16} />
                    </button>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
