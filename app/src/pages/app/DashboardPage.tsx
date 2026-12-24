import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardView, type DashboardViewName } from "../../components/DashboardView";
import { useApp } from "../../context/AppContext";
import { fetchAllRows } from "../../lib/fetchAll";
import { tr } from "../../lib/i18n";
import { fetchFxRates } from "../../lib/stats";
import { supabase, type Journal, type Trade } from "../../lib/supabase";

export default function DashboardPage({ view }: { view: DashboardViewName }) {
  const { profile, locale } = useApp();
  const navigate = useNavigate();
  const targetCurrency = (profile?.currency || "EUR").toUpperCase();

  const [journals, setJournals] = useState<Journal[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [rates, setRates] = useState<Record<string, number>>({ [targetCurrency]: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          .order("closed_at", { ascending: true })
          .order("id")
          .range(from, to),
      ),
    ])
      .then(([jRes, tRes]) => {
        if (!active) return;
        if (jRes.error) {
          setError(jRes.error.message);
        } else if (tRes.error) {
          setError(tRes.error.message);
        } else {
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

  useEffect(() => {
    let active = true;
    fetchFxRates(targetCurrency).then((nextRates) => {
      if (active) setRates(nextRates);
    });
    return () => {
      active = false;
    };
  }, [targetCurrency]);

  if (loading || error) {
    return (
      <div className="wrap page">
        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : (
          <p className="muted">{tr(locale, "loading")}</p>
        )}
      </div>
    );
  }

  return (
    <DashboardView
      view={view}
      base="/app"
      trades={trades}
      journals={journals}
      currency={targetCurrency}
      rates={rates}
      onOpen={(t) => navigate(`/app/trades/${t.id}`)}
    />
  );
}
