"use client";

import { useId, useState, type ReactNode } from "react";
import Icon from "./Icon";

export const PALETTE = ["#1F3D2B", "#B8975A", "#2F5D43", "#C8232C", "#6B7A6E", "#8DAA91"];

export function Card({ title, subtitle, sample, right, children, className = "" }: { title: string; subtitle?: string; sample?: boolean; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-sans text-[15px] font-semibold text-green">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {sample && <span className="rounded-full bg-gold/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold">Sample data</span>}
          {right}
        </div>
      </div>
      {children}
    </section>
  );
}

export function Kpi({ label, value, delta, icon, sample, hint }: { label: string; value: string | number; delta?: number | null; icon: Parameters<typeof Icon>[0]["name"]; sample?: boolean; hint?: string }) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <span className="grid size-10 place-items-center rounded-xl bg-green/8 text-green"><Icon name={icon} size={20} /></span>
        {delta != null && (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${up ? "bg-green/10 text-green-hover" : "bg-logo-red/10 text-logo-red"}`}>
            <Icon name={up ? "up" : "down"} size={13} />{Math.abs(delta).toFixed(1)}%
          </span>
        )}
      </div>
      <p className="mt-4 text-sm text-muted">{label}</p>
      <p className="mt-0.5 text-[1.7rem] font-semibold leading-tight text-green">{value}</p>
      <p className="mt-1 text-[11px] text-muted">{hint}{sample && <span className="ml-1 text-gold">· sample</span>}</p>
    </div>
  );
}

const nice = (n: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(n, 1))); return Math.ceil(n / p) * p; };

/** Smooth area chart with hover crosshair. */
export function AreaChart({ data, format = (n) => String(n) }: { data: { label: string; value: number; sub?: string }[]; format?: (n: number) => string }) {
  const gid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 220, L = 44, R = 12, T = 12, B = 26;
  const max = nice(Math.max(...data.map((d) => d.value), 1));
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, data.length - 1);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const pts = data.map((d, i) => [x(i), y(d.value)] as const);
  const line = pts.reduce((p, [px, py], i) => {
    if (i === 0) return `M${px},${py}`;
    const [qx, qy] = pts[i - 1];
    const cx = (qx + px) / 2;
    return `${p} C${cx},${qy} ${cx},${py} ${px},${py}`;
  }, "");
  const area = `${line} L${x(data.length - 1)},${H - B} L${x(0)},${H - B} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const h = hover != null ? data[hover] : null;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Trend chart" onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHover(Math.max(0, Math.min(data.length - 1, Math.round(((px - L) / (W - L - R)) * (data.length - 1))))); }}>
        <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#1F3D2B" stopOpacity="0.28" /><stop offset="100%" stopColor="#1F3D2B" stopOpacity="0" /></linearGradient></defs>
        {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(max * t)} y2={y(max * t)} stroke="#E6E0CE" strokeDasharray={t ? "3 4" : undefined} /><text x={L - 8} y={y(max * t) + 3} textAnchor="end" fontSize="10" fill="#6B7A6E">{format(Math.round(max * t))}</text></g>)}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke="#1F3D2B" strokeWidth="2.2" strokeLinecap="round" />
        {data.map((d, i) => (i % Math.ceil(data.length / 7) === 0 || i === data.length - 1) && <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#6B7A6E">{d.label}</text>)}
        {hover != null && <g><line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#B8975A" strokeDasharray="3 3" /><circle cx={x(hover)} cy={y(data[hover].value)} r="5" fill="#fff" stroke="#1F3D2B" strokeWidth="2.5" /></g>}
      </svg>
      {h && hover != null && (
        <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-green-deep px-3 py-2 text-xs text-white shadow-lg" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <p className="text-cream/60">{h.label}</p><p className="text-sm font-semibold">{format(h.value)}</p>{h.sub && <p className="text-cream/60">{h.sub}</p>}
        </div>
      )}
    </div>
  );
}

/** Rounded vertical columns with hover value. */
export function ColumnChart({ data, color = "#B8975A" }: { data: { label: string; value: number }[]; color?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex h-44 items-end gap-2" role="img" aria-label="Column chart">
      {data.map((d, i) => (
        <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
          <span className={`text-[11px] font-medium text-green transition-opacity ${hover === i ? "opacity-100" : "opacity-0"}`}>{d.value}</span>
          <div className="w-full max-w-9 rounded-t-lg transition-all" style={{ height: `${Math.max(4, (d.value / max) * 100)}%`, background: hover === i ? "#1F3D2B" : color }} />
          <span className="text-[11px] text-muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Donut with centre total and legend. */
export function Donut({ data, centerLabel }: { data: { label: string; value: number; color?: string }[]; centerLabel: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = data.reduce((n, d) => n + d.value, 0) || 1;
  const R = 54, C = 2 * Math.PI * R;
  let acc = 0;
  const hv = hover != null ? data[hover] : null;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 140 140" className="size-40 shrink-0 -rotate-90" role="img" aria-label="Distribution">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#EFE8D6" strokeWidth="16" />
        {data.map((d, i) => {
          const len = (d.value / total) * C;
          const el = <circle key={d.label} cx="70" cy="70" r={R} fill="none" stroke={d.color ?? PALETTE[i % PALETTE.length]} strokeWidth={hover === i ? 19 : 16} strokeDasharray={`${Math.max(0, len - 2)} ${C - Math.max(0, len - 2)}`} strokeDashoffset={-acc} className="transition-all" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />;
          acc += len;
          return el;
        })}
        <g className="rotate-90" style={{ transformOrigin: "70px 70px" }}>
          <text x="70" y="68" textAnchor="middle" fontSize="20" fontWeight="600" fill="#1F3D2B">{hv ? hv.value : total}</text>
          <text x="70" y="84" textAnchor="middle" fontSize="9" fill="#6B7A6E">{hv ? hv.label : centerLabel}</text>
        </g>
      </svg>
      <ul className="min-w-[8rem] flex-1 space-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center justify-between gap-3" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: d.color ?? PALETTE[i % PALETTE.length] }} />{d.label}</span>
            <span className="text-muted">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked horizontal bars. */
export function HBars({ data, format = (n) => String(n) }: { data: { label: string; value: number; sub?: string }[]; format?: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-3.5">
      {data.map((d, i) => (
        <li key={d.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm"><span className="truncate"><span className="mr-2 text-xs text-muted">{i + 1}</span>{d.label}</span><span className="shrink-0 font-medium">{format(d.value)}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-green transition-all" style={{ width: `${(d.value / max) * 100}%`, opacity: 1 - i * 0.12 }} /></div>
          {d.sub && <p className="mt-0.5 text-[11px] text-muted">{d.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Tiny inline trend for lists. */
export function Spark({ values, color = "#1F3D2B" }: { values: number[]; color?: string }) {
  const max = Math.max(...values, 1), min = Math.min(...values);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 100},${28 - ((v - min) / Math.max(1, max - min)) * 24}`).join(" ");
  return <svg viewBox="0 0 100 30" className="h-7 w-20" aria-hidden="true"><polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
