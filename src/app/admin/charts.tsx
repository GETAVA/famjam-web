// Small, dependency-free charts for the admin dashboard (server-rendered SVG/HTML).
// One hue (FamJam orange) for magnitude; values always available as text/tables.

const INK = "#431407";
const MUTED = "#7A4B35";
const GRID = "#F3D9C6";
const BAR = "#C2410C";

// Sequential ramp, light → dark (cream → lid brown).
const RAMP = ["#FFF6EE", "#FFE6D5", "#FBC9A6", "#F59A61", "#E8590C", "#C2410C", "#7C2D12"];

/** Background + readable text color for a value between 0 and max. */
export function heat(value: number, max: number): { background: string; color: string } {
  if (!max || value <= 0) return { background: "#FFFFFF", color: MUTED };
  const i = Math.min(RAMP.length - 1, 1 + Math.floor((value / max) * (RAMP.length - 2)));
  return { background: RAMP[i]!, color: i >= 4 ? "#FFFFFF" : INK };
}

export const fmt = (n: number | null | undefined, digits = 0) =>
  n == null || Number.isNaN(n) ? "—" : Number(n).toLocaleString("en-US", { maximumFractionDigits: digits });

function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Vertical bars over time (one series). Hover a bar for its exact value. */
export function ColumnChart({
  points,
  label,
}: {
  points: { x: string; y: number; tip: string }[];
  label: string;
}) {
  const W = 760;
  const H = 230;
  const L = 40;
  const B = 28;
  const T = 10;
  const plotW = W - L - 8;
  const plotH = H - B - T;
  const max = niceMax(Math.max(0, ...points.map((p) => p.y)));
  const step = plotW / Math.max(points.length, 1);
  const barW = Math.max(2, Math.min(36, step - 2));
  const ticks = [0, max / 2, max];
  const every = Math.ceil(points.length / 8);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
      {ticks.map((t) => {
        const y = T + plotH - (t / max) * plotH;
        return (
          <g key={t}>
            <line x1={L} x2={W - 8} y1={y} y2={y} stroke={GRID} strokeWidth={1} />
            <text x={L - 6} y={y + 4} textAnchor="end" fontSize="11" fill={MUTED}>
              {fmt(t)}
            </text>
          </g>
        );
      })}
      {points.map((p, i) => {
        const h = (p.y / max) * plotH;
        const x = L + i * step + (step - barW) / 2;
        const y = T + plotH - h;
        const r = Math.min(4, barW / 2, h);
        return (
          <g key={p.x}>
            <title>{p.tip}</title>
            <rect x={L + i * step} y={T} width={step} height={plotH} fill="transparent" />
            {h > 0 && (
              <path
                d={`M${x},${T + plotH} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${T + plotH} Z`}
                fill={BAR}
              />
            )}
            {i % every === 0 && (
              <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize="11" fill={MUTED}>
                {p.x}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Horizontal bars for "how many people in each group". */
export function GroupBars({ rows, unit = "people" }: { rows: { label: string; value: number }[]; unit?: string }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="text-[15px] text-muted">No data yet.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,12rem)_1fr_auto] items-center gap-3 text-[15px]" title={`${r.label}: ${fmt(r.value)} ${unit}`}>
          <span className="truncate font-bold">{r.label}</span>
          <span className="h-3.5 rounded-r bg-cream">
            <span className="block h-full rounded-r-[4px] bg-ember" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="w-24 text-right tabular-nums text-muted">
            {fmt(r.value)} · {total ? Math.round((r.value / total) * 100) : 0}%
          </span>
        </li>
      ))}
    </ul>
  );
}
