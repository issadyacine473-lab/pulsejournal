/** Cumulative result as a plain white line ending on a blue dot. */
export function EquityLine({ values, label }: { values: number[]; label: string }) {
  if (values.length === 0) return null;
  const series = values.length === 1 ? [0, values[0]] : values;
  const min = Math.min(...series);
  const span = Math.max(...series) - min || 1;
  const y = (v: number) => 190 - ((v - min) / span) * 180;
  const points = series
    .map((v, i) => `${((i / (series.length - 1)) * 1000).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");
  return (
    <div className="equity-line">
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label={label}>
        <polyline
          className="trace"
          points={points}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <i className="point" style={{ top: `${y(series[series.length - 1]) / 2}%` }} />
    </div>
  );
}
