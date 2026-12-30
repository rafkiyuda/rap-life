import { prettyDate } from "@/lib/date";
import type { WeightLog } from "@/lib/types";

/** Grafik berat badan sederhana (SVG), garis putus-putus = target. */
export function WeightChart({ logs, target }: { logs: WeightLog[]; target: number | null }) {
  const pts = [...logs].sort((a, b) => a.logged_on.localeCompare(b.logged_on)).slice(-20);
  if (pts.length < 2) {
    return (
      <div className="grid h-40 place-items-center rounded-2xl border-2 border-dashed border-neutral-300 text-sm text-neutral-500">
        Grafik muncul setelah 2 kali timbang.
      </div>
    );
  }
  const W = 320;
  const H = 160;
  const pad = { l: 34, r: 10, t: 12, b: 22 };
  const vals = pts.map((p) => p.weight_kg).concat(target ? [target] : []);
  const min = Math.floor(Math.min(...vals) - 0.5);
  const max = Math.ceil(Math.max(...vals) + 0.5);
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / (pts.length - 1);
  const y = (v: number) => pad.t + ((max - v) * (H - pad.t - pad.b)) / (max - min || 1);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.weight_kg).toFixed(1)}`).join(" ");
  const area = `${line} L${x(pts.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;
  const ticks = [min, (min + max) / 2, max];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Grafik berat badan">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e5e5e5" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#737373">
            {Number.isInteger(t) ? t : t.toFixed(1)}
          </text>
        </g>
      ))}
      {target && (
        <>
          <line x1={pad.l} x2={W - pad.r} y1={y(target)} y2={y(target)} stroke="#000" strokeDasharray="5 4" strokeWidth="1.5" />
          <text x={W - pad.r} y={y(target) - 5} textAnchor="end" fontSize="10" fontWeight="700">
            target {target}
          </text>
        </>
      )}
      <path d={area} fill="#000" opacity="0.06" />
      <path d={line} fill="none" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle key={p.id} cx={x(i)} cy={y(p.weight_kg)} r="3.5" fill="#fff" stroke="#000" strokeWidth="2" />
      ))}
      <text x={x(0)} y={H - 6} fontSize="10" fill="#737373">
        {prettyDate(pts[0].logged_on)}
      </text>
      <text x={x(pts.length - 1)} y={H - 6} fontSize="10" fill="#737373" textAnchor="end">
        {prettyDate(pts[pts.length - 1].logged_on)}
      </text>
    </svg>
  );
}
