import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { DashboardView, type DashboardViewName } from "../../components/DashboardView";
import { SidePanel } from "../../components/SidePanel";
import { TradesView } from "../../components/TradesView";
import { netOf } from "../../components/TradeTable";
import { useApp } from "../../context/AppContext";
import { DEMO_JOURNAL, demoTrades } from "../../lib/demo";
import { closedLabel, plainNumber, sign, signedMoney } from "../../lib/format";
import { pick, tr } from "../../lib/i18n";
import type { Trade } from "../../lib/supabase";

const JOURNALS = [DEMO_JOURNAL];
const RATES = { EUR: 1 };

function TradeDetail({ trade, onClose }: { trade: Trade; onClose: () => void }) {
  const { locale } = useApp();
  const n = (v: number | null) => plainNumber(Number(v), locale, 6);
  const rows = [
    [pick(locale, "Clôture", "Closed"), closedLabel(trade.closed_at, locale)],
    [pick(locale, "Sens", "Side"), trade.side === "long" ? "Long" : "Short"],
    [pick(locale, "Entrée → sortie", "Entry → exit"), `${n(trade.entry_price)} → ${n(trade.exit_price)}`],
    [pick(locale, "Quantité", "Quantity"), n(trade.quantity)],
    [pick(locale, "Frais", "Fees"), `${n(trade.fees)} €`],
    [pick(locale, "Risque initial", "Initial risk"), `${n(trade.risk)} €`],
    [pick(locale, "Résultat en R", "Result in R"), `${plainNumber(netOf(trade) / Number(trade.risk), locale)} R`],
    [pick(locale, "État", "State"), trade.emotion],
  ];
  return (
    <SidePanel title={trade.symbol} onClose={onClose}>
      <p className={`detail-net ${sign(netOf(trade))}`}>{signedMoney(netOf(trade), "EUR", locale)}</p>
      {rows.map(([label, value]) => (
        <div className="detail" key={label}>
          <small>{label}</small>
          <span>{value}</span>
        </div>
      ))}
      <p className="detail-note">{trade.notes}</p>
    </SidePanel>
  );
}

export default function DemoPage({ view }: { view: DashboardViewName | "journal" }) {
  const { locale } = useApp();
  const { search } = useLocation();
  const [open, setOpen] = useState<Trade | null>(null);
  const trades = useMemo(() => demoTrades(locale), [locale]);
  const latestFirst = useMemo(() => [...trades].reverse(), [trades]);

  return (
    <>
      {view === "journal" ? (
        <TradesView
          key={search}
          trades={latestFirst}
          journals={JOURNALS}
          action={
            <Link to="/inscription" className="btn btn-primary">
              {tr(locale, "nav_signup")}
            </Link>
          }
          status={
            <span className="chip">{pick(locale, "Données fictives", "Fictional data")}</span>
          }
          onOpen={setOpen}
        />
      ) : (
        <DashboardView
          view={view}
          base="/demo"
          trades={trades}
          journals={JOURNALS}
          currency="EUR"
          rates={RATES}
          onOpen={setOpen}
        />
      )}
      {open && <TradeDetail trade={open} onClose={() => setOpen(null)} />}
    </>
  );
}
