// Small dependency-free SVG bar chart that follows Monodot chart rules (docs/charts.md):
// grey bars, one red highlight, chart chrome tokens, and a data table for screen readers.
import { useEffect, useId, useRef, useState } from 'react';
import { monoStyle, highlight, chrome } from '@studio/monodot-react/chart';

export interface BarDatum { label: string; value: number }

interface Props {
  title: string;
  data: BarDatum[];
  format: (v: number) => string;
  /** Index of the bar to highlight in red. Default: the last bar. */
  highlightIndex?: number;
}

const H = 220, PAD = { top: 24, right: 8, bottom: 28, left: 8 };

export function BarChart({ title, data, format, highlightIndex = data.length - 1 }: Props) {
  const id = useId();
  // Draw at the real pixel width (no viewBox scaling) so 12 px labels stay 12 px on phones.
  const ref = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const max = Math.max(...data.map((d) => d.value)) || 1;
  const innerW = W - PAD.left - PAD.right, innerH = H - PAD.top - PAD.bottom;
  const step = innerW / data.length, barW = Math.min(56, step * 0.56);
  const grey = monoStyle(1).color;
  return (
    <figure className="app-chart">
      <figcaption id={`${id}-t`} className="app-chart-title">{title}</figcaption>
      <div ref={ref} className="app-chart-plot">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`}>
        <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} stroke={chrome.axis} strokeWidth={1} />
        {[0.5, 1].map((f) => (
          <line key={f} x1={PAD.left} x2={W - PAD.right} y1={PAD.top + innerH * (1 - f)} y2={PAD.top + innerH * (1 - f)} stroke={chrome.grid} strokeWidth={1} />
        ))}
        {data.map((d, i) => {
          const h = (d.value / max) * innerH;
          const x = PAD.left + i * step + (step - barW) / 2;
          const y = PAD.top + innerH - h;
          const on = i === highlightIndex;
          return (
            <g key={d.label}>
              <rect x={x} y={y} width={barW} height={h} rx={2} fill={on ? highlight : grey} />
              {on && <text x={x + barW / 2} y={y - 6} textAnchor="middle" fill={chrome.label} className="app-chart-value">{format(d.value)}</text>}
              <text x={x + barW / 2} y={H - 8} textAnchor="middle" fill={chrome.label} className="app-chart-tick">{d.label}</text>
            </g>
          );
        })}
      </svg>
      </div>
      <table id={`${id}-d`} className="md-visually-hidden">
        <caption>{title}</caption>
        <tbody>{data.map((d) => <tr key={d.label}><th scope="row">{d.label}</th><td>{format(d.value)}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
