'use client';

import { useState } from 'react';
import { chartData, type Book, type Chart, type Tab } from './sheet';

// Okabe-Ito: distinguishable with colour-blindness; series always also carry a legend and labels.
const COLORS = ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#56B4E9', '#D55E00'];
const fmt = (n: number) => (Math.abs(n) >= 1000 ? Math.round(n).toLocaleString('en-US') : String(Math.round(n * 10) / 10));

/** A chart inserted in the sheet practice: column, bar, line or pie, drawn from a cell range. */
export function SheetChart({ book, tab, chart, onRemove }: { book: Book; tab: Tab; chart: Chart; onRemove: () => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const data = chartData(book, tab, chart.range);
  const W = 420, H = 260, L = 48, R = 16, T = 16, Bm = 48;
  const frame = (inner: React.ReactNode) => (
    <figure className="rounded-2xl border border-border bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <figcaption className="text-sm font-semibold text-ink">{chart.title || <span className="text-red-700">Untitled chart: add a title</span>}</figcaption>
        <button type="button" onClick={onRemove} className="text-xs font-semibold text-ink/50 hover:text-red-700">Remove</button>
      </div>
      {inner}
      <p className="mt-1 text-xs text-ink/50">
        {chart.type[0].toUpperCase() + chart.type.slice(1)} chart · data {chart.range}
        {hover ? ` · ${hover}` : ''}
      </p>
    </figure>
  );
  if (!data || !data.labels.length || !data.series.length) return frame(<p className="py-8 text-center text-sm text-ink/60">No numbers in {chart.range}. Put labels in the first column and numbers next to them.</p>);
  const { labels, series } = data;
  const legend = series.length > 1 && (
    <div className="mt-1 flex flex-wrap gap-3 text-xs text-ink/70">
      {series.map((s, i) => (
        <span key={s.name} className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} />
          {s.name}
        </span>
      ))}
    </div>
  );

  if (chart.type === 'pie') {
    const vals = series[0].values.map((v) => Math.max(0, v));
    const total = vals.reduce((a, b) => a + b, 0) || 1;
    let a0 = -Math.PI / 2;
    return frame(
      <svg viewBox="0 0 420 240" className="w-full" role="img" aria-label={chart.title}>
        {vals.map((v, i) => {
          const a1 = a0 + (v / total) * Math.PI * 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const p = `M140 120 L${140 + 100 * Math.cos(a0)} ${120 + 100 * Math.sin(a0)} A100 100 0 ${large} 1 ${140 + 100 * Math.cos(a1)} ${120 + 100 * Math.sin(a1)} Z`;
          a0 = a1;
          return <path key={i} d={p} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth={2} onMouseEnter={() => setHover(`${labels[i]}: ${fmt(v)} (${Math.round((v / total) * 100)}%)`)} onMouseLeave={() => setHover(null)} />;
        })}
        {labels.map((l, i) => (
          <g key={l} transform={`translate(270 ${30 + i * 22})`}>
            <rect width={10} height={10} y={-9} rx={2} fill={COLORS[i % COLORS.length]} />
            <text x={16} fontSize={12} fill="#2b2b2b">{`${l}: ${Math.round((vals[i] / total) * 100)}%`}</text>
          </g>
        ))}
      </svg>,
    );
  }

  const all = series.flatMap((s) => s.values);
  const max = Math.max(0, ...all), min = Math.min(0, ...all);
  const span = max - min || 1;
  const nice = (() => {
    const step = 10 ** Math.floor(Math.log10(span / 4));
    const s = [1, 2, 5, 10].map((k) => k * step).find((k) => span / k <= 5) ?? step * 10;
    return { step: s, top: Math.ceil(max / s) * s, bottom: Math.floor(min / s) * s };
  })();
  const ticks: number[] = [];
  for (let v = nice.bottom; v <= nice.top + 1e-9; v += nice.step) ticks.push(v);
  const range = nice.top - nice.bottom || 1;

  if (chart.type === 'bar') {
    const rowH = (H - T - 24) / labels.length;
    const xOf = (v: number) => 90 + ((v - nice.bottom) / range) * (W - 90 - R);
    const bh = Math.min(22, (rowH * 0.7) / series.length);
    return frame(
      <>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={chart.title}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={xOf(t)} x2={xOf(t)} y1={T} y2={H - 24} stroke="#e6e6e6" />
              <text x={xOf(t)} y={H - 8} fontSize={10} textAnchor="middle" fill="#6b6b6b">{fmt(t)}</text>
            </g>
          ))}
          {labels.map((l, i) => (
            <g key={l + i}>
              <text x={84} y={T + rowH * i + rowH / 2 + 4} fontSize={11} textAnchor="end" fill="#2b2b2b">{l.length > 14 ? `${l.slice(0, 13)}…` : l}</text>
              {series.map((s, k) => (
                <rect key={s.name} x={xOf(Math.min(0, s.values[i]))} y={T + rowH * i + (rowH - bh * series.length) / 2 + k * bh} width={Math.abs(xOf(s.values[i]) - xOf(0))} height={bh - 2} rx={3} fill={COLORS[k % COLORS.length]} onMouseEnter={() => setHover(`${l}${series.length > 1 ? `, ${s.name}` : ''}: ${fmt(s.values[i])}`)} onMouseLeave={() => setHover(null)} />
              ))}
            </g>
          ))}
        </svg>
        {legend}
      </>,
    );
  }

  const plotW = W - L - R, plotH = H - T - Bm;
  const yOf = (v: number) => T + plotH - ((v - nice.bottom) / range) * plotH;
  const slot = plotW / labels.length;
  const every = Math.ceil(labels.length / 12);
  return frame(
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={chart.title}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={yOf(t)} y2={yOf(t)} stroke={t === 0 ? '#9a9a9a' : '#e6e6e6'} />
            <text x={L - 6} y={yOf(t) + 3} fontSize={10} textAnchor="end" fill="#6b6b6b">{fmt(t)}</text>
          </g>
        ))}
        {labels.map((l, i) => i % every === 0 && (
          <text key={l + i} x={L + slot * i + slot / 2} y={H - Bm + 16} fontSize={10} textAnchor="middle" fill="#2b2b2b">{l.length > 9 ? `${l.slice(0, 8)}…` : l}</text>
        ))}
        {chart.type === 'column'
          ? series.map((s, k) => {
              const bw = Math.min(36, (slot * 0.7) / series.length);
              return s.values.map((v, i) => (
                <rect key={`${k}-${i}`} x={L + slot * i + (slot - bw * series.length) / 2 + k * bw} y={Math.min(yOf(v), yOf(0))} width={bw - 2} height={Math.abs(yOf(0) - yOf(v))} rx={3} fill={COLORS[k % COLORS.length]} onMouseEnter={() => setHover(`${labels[i]}${series.length > 1 ? `, ${s.name}` : ''}: ${fmt(v)}`)} onMouseLeave={() => setHover(null)} />
              ));
            })
          : series.map((s, k) => (
              <g key={s.name}>
                <polyline points={s.values.map((v, i) => `${L + slot * i + slot / 2},${yOf(v)}`).join(' ')} fill="none" stroke={COLORS[k % COLORS.length]} strokeWidth={2} />
                {s.values.map((v, i) => (
                  <circle key={i} cx={L + slot * i + slot / 2} cy={yOf(v)} r={4} fill={COLORS[k % COLORS.length]} stroke="#fff" strokeWidth={1.5} onMouseEnter={() => setHover(`${labels[i]}${series.length > 1 ? `, ${s.name}` : ''}: ${fmt(v)}`)} onMouseLeave={() => setHover(null)} />
                ))}
              </g>
            ))}
      </svg>
      {legend}
    </>,
  );
}
