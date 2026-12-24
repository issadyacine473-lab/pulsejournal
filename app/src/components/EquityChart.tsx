import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApp } from "../context/AppContext";
import { intlLocale, plainNumber, signedMoney } from "../lib/format";
import { pick } from "../lib/i18n";
import type { StatsSummary } from "../lib/stats";

export default function EquityChart({
  data,
  currency,
}: {
  data: StatsSummary["equityCurve"];
  currency: string;
}) {
  const { locale } = useApp();
  const dayLabel = (day: string) =>
    new Date(`${day}T12:00:00Z`).toLocaleDateString(intlLocale(locale), {
      day: "numeric",
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    });
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="pjEquityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2870ff" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#2870ff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#ffffff18" vertical={false} />
          <XAxis dataKey="date" stroke="#a3a7b1" fontSize={12} tickLine={false} axisLine={false} minTickGap={40} tickFormatter={dayLabel} />
          <YAxis
            stroke="#a3a7b1"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            width={64}
            tickFormatter={(v) => plainNumber(Number(v), locale, 0)}
          />
          <Tooltip
            contentStyle={{
              background: "#111317",
              border: "1px solid #ffffff20",
              borderRadius: 13,
              color: "#f7f8fc",
            }}
            labelFormatter={(day) => dayLabel(String(day))}
            labelStyle={{ color: "#a3a7b1" }}
            itemStyle={{ color: "#f7f8fc" }}
            formatter={(value) => [
              signedMoney(Number(value), currency, locale),
              pick(locale, "P&L cumulé", "Cumulative P&L"),
            ]}
          />
          <Area
            type="linear"
            isAnimationActive={false}
            dataKey="equity"
            stroke="#f7f8fc"
            strokeWidth={2}
            fill="url(#pjEquityFill)"
            activeDot={{ fill: "#216aff", stroke: "none", r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
