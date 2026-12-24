import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "../../components/Icon";
import { TradesView } from "../../components/TradesView";
import { useApp } from "../../context/AppContext";
import { fetchAllRows } from "../../lib/fetchAll";
import { pick, tr } from "../../lib/i18n";
import { supabase, type Journal, type Trade } from "../../lib/supabase";

export default function TradesPage() {
  const { plan, locale, refreshPlan } = useApp();
  const navigate = useNavigate();
  const { search } = useLocation();
  const [journals, setJournals] = useState<Journal[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      supabase.from("journals").select("*").order("created_at", { ascending: true }),
      fetchAllRows((from, to) =>
        supabase
          .from("trades")
          .select("*", { count: "exact" })
          .order("closed_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
    ])
      .then(([jRes, tRes]) => {
        if (!active) return;
        if (jRes.error) setError(jRes.error.message);
        else if (tRes.error) setError(tRes.error.message);
        else {
          setJournals(jRes.data ?? []);
          setTrades(tRes.data ?? []);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(tr(locale, "error_generic"));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  const handleDelete = async (trade: Trade) => {
    const ok = window.confirm(
      pick(
        locale,
        `Supprimer définitivement le trade ${trade.symbol} ?`,
        `Permanently delete trade ${trade.symbol}?`,
      ),
    );
    if (!ok) return;

    setDeletingId(trade.id);
    setError(null);
    try {
      if (trade.screenshot_path) {
        await supabase.storage.from("screenshots").remove([trade.screenshot_path]);
      }
      const { error: delErr } = await supabase.from("trades").delete().eq("id", trade.id);
      if (delErr) {
        setError(delErr.message);
      } else {
        setTrades((prev) => prev.filter((item) => item.id !== trade.id));
        await refreshPlan();
      }
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setDeletingId(null);
    }
  };

  const tradesThisMonth = plan?.trades_this_month ?? 0;

  if (loading) {
    return (
      <div className="wrap page">
        <p className="muted">{tr(locale, "loading")}</p>
      </div>
    );
  }

  return (
    <TradesView
      key={search}
      trades={trades}
      journals={journals}
      notice={
        error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )
      }
      status={
        plan &&
        !plan.pro && (
          <span
            className={`chip ${tradesThisMonth >= 30 ? "loss" : ""}`}
            title={pick(locale, "Quota du plan Gratuit", "Free plan quota")}
          >
            {tradesThisMonth} / 30 {pick(locale, "opérations ce mois", "trades this month")}
          </span>
        )
      }
      action={
        <Link to="/app/trades/nouveau" className="btn btn-primary">
          <Icon name="plus" /> {pick(locale, "Ajouter", "Add")}
        </Link>
      }
      tools={
        <Link to="/app/import" className="text-btn">
          <Icon name="upload" size={17} /> {pick(locale, "Importer", "Import")}
        </Link>
      }
      onOpen={(t) => navigate(`/app/trades/${t.id}`)}
      onDelete={(t) => void handleDelete(t)}
      deletingId={deletingId}
    />
  );
}
