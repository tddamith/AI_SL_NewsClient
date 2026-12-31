import type { HistoryPoint } from "@/lib/dashboard-types";

/**
 * Local extension: dependency-free SVG line chart of a trend's approximate searches over time.
 * Pure/presentational (server-safe). Values are lower-bound buckets, so points are drawn as steps-with-markers, not a smooth curve.
 * `label` is the accessible summary; the numbers are also listed in a visually hidden table.
 */
export function HistoryChart({ points, label, empty, valueLabel = "Approx. searches", monthly = false }: { points: HistoryPoint[]; label: string; empty: string; valueLabel?: string; monthly?: boolean }) {
  const pts = points.filter((p) => p.approx_traffic !== null) as (HistoryPoint & { approx_traffic: number })[];
  if (pts.length === 0) return <p className="tl-dash-muted">{empty}</p>;

  const W = 560, H = 200, L = 52, R = 12, T = 12, B = 28;
  const xs = pts.map((p) => new Date(p.observed_at).getTime());
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const max = Math.max(...pts.map((p) => p.approx_traffic)), min = Math.min(...pts.map((p) => p.approx_traffic));
  const lo = pts.length > 1 && max !== min ? Math.max(0, min - (max - min) * 0.1) : 0, hi = max === lo ? lo + 1 : max;
  const px = (t: number) => (x1 === x0 ? (L + W - R) / 2 : L + ((t - x0) / (x1 - x0)) * (W - L - R));
  const py = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${px(xs[i]).toFixed(1)} ${py(p.approx_traffic).toFixed(1)}`).join(" ");
  // compact ("12K") hides real variation when the range is small, so use full numbers unless values are in the millions
  const fmt = new Intl.NumberFormat("en", max >= 1_000_000 ? { notation: "compact" } : {});
  const day = new Intl.DateTimeFormat("en", monthly ? { month: "short", year: "numeric", timeZone: "UTC" } : { month: "short", day: "numeric", hour: "numeric" });
  const ticks = [lo, (lo + hi) / 2, hi];

  return (
    <figure className="tl-dash-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
        {ticks.map((t) => (
          <g key={t}>
            <line className="tl-dash-grid" x1={L} x2={W - R} y1={py(t)} y2={py(t)} />
            <text className="tl-dash-axis" x={L - 6} y={py(t) + 4} textAnchor="end">{fmt.format(Math.round(t))}</text>
          </g>
        ))}
        <path className="tl-dash-line" d={d} fill="none" />
        {pts.map((p, i) => <circle key={p.observed_at + p.source} className="tl-dash-dot" cx={px(xs[i])} cy={py(p.approx_traffic)} r={3.5} />)}
        <text className="tl-dash-axis" x={L} y={H - 8} textAnchor="start">{day.format(new Date(x0))}</text>
        {x1 !== x0 ? <text className="tl-dash-axis" x={W - R} y={H - 8} textAnchor="end">{day.format(new Date(x1))}</text> : null}
      </svg>
      {/* sr-only wrapper (not the table itself: a table ignores width:1px and widens the page) */}
      <div className="tl-dash-sr"><table>
        <caption>{label}</caption>
        <thead><tr><th scope="col">Time</th><th scope="col">{valueLabel}</th></tr></thead>
        <tbody>{pts.map((p) => <tr key={p.observed_at + p.source}><td>{day.format(new Date(p.observed_at))}</td><td>{p.traffic_label ?? p.approx_traffic}</td></tr>)}</tbody>
      </table></div>
    </figure>
  );
}
