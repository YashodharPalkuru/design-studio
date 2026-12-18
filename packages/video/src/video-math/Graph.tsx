// Coordinate plane + plots for maths scenes. <Axes> sets up the mapping; children read it with useAxes().
// All sizes are px at 1080 reference, in the same space as <Camera> world.
import React, { createContext, useContext } from 'react';
import { useCurrentFrame } from 'remotion';
import { useVideo, useStart, ticks, tokens } from '../video-core/index.ts';
import type { At } from '../video-core/index.ts';
import { smooth, span, thereAndBack } from './rate.ts';
import { MATH, toneColor, type MathTone } from './colors.ts';
const SW = (k: keyof typeof MATH.stroke) => tokens.stroke[MATH.stroke[k]];
import { Tex } from './Equation.tsx';
import { axesMap, plotPath, axisTicks, type TickStep } from './plot.ts';
import { fillReadout } from './expr.ts';
export { axesMap, plotPath, axisTicks, piTex, stepTicks, type TickStep } from './plot.ts';

type Map = { sx: (v: number) => number; sy: (v: number) => number; ux: (v: number) => number; uy: (v: number) => number; x: [number, number]; y: [number, number] };
const AxesCtx = createContext<Map | null>(null);
export const useAxes = () => { const m = useContext(AxesCtx); if (!m) throw new Error('Put plots inside <Axes>'); return m; };

export function Axes({ x, y, box, at, ms = 1200, grid = true, labels = true, xStep, yStep, children }: { x: [number, number]; y: [number, number]; box: { x: number; y: number; w: number; h: number }; at?: At; ms?: number; grid?: boolean; labels?: boolean;
  /** Tick spacing: a number or 'pi' | 'pi/2' | 'pi/3' | 'pi/4' (labels read π, π/2...). Default: round numbers. */
  xStep?: TickStep; yStep?: TickStep; children?: React.ReactNode }) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at);
  const { ux, uy } = axesMap(x, y, box);
  const map: Map = { ux, uy, sx: (v) => t.px(ux(v)), sy: (v) => t.px(uy(v)), x, y };
  const p = span(frame, start, t.ms(ms));
  const X0 = map.sx(Math.max(x[0], Math.min(0, x[1]))), Y0 = map.sy(Math.max(y[0], Math.min(0, y[1])));
  const TX = axisTicks(x[0], x[1], xStep, (a, b) => ticks(a, b, 8).values), TY = axisTicks(y[0], y[1], yStep, (a, b) => ticks(a, b, 6).values);
  const tx = TX.map((k) => k.v), ty = TY.map((k) => k.v);
  const L = t.px(box.w), H = t.px(box.h);
  const sw = t.px(SW('axis'));
  return (
    <AxesCtx.Provider value={map}>
      <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {grid && <g stroke={t.c.line} strokeWidth={t.px(SW('grid'))} opacity={smooth((p - 0.3) / 0.7)}>
          {tx.map((v) => <line key={`gx${v}`} x1={map.sx(v)} x2={map.sx(v)} y1={map.sy(y[0])} y2={map.sy(y[1])} />)}
          {ty.map((v) => <line key={`gy${v}`} y1={map.sy(v)} y2={map.sy(v)} x1={map.sx(x[0])} x2={map.sx(x[1])} />)}
        </g>}
        <g stroke={t.c.ink2} strokeWidth={sw} strokeLinecap="round">
          <line x1={map.sx(x[0])} y1={Y0} x2={map.sx(x[0]) + L * smooth(p)} y2={Y0} />
          <line x1={X0} y1={map.sy(y[0])} x2={X0} y2={map.sy(y[0]) - H * smooth(p)} />
        </g>
        <g stroke={t.c.ink2} strokeWidth={sw} opacity={smooth((p - 0.5) / 0.5)}>
          {tx.filter((v) => v !== 0).map((v) => <line key={`tx${v}`} x1={map.sx(v)} x2={map.sx(v)} y1={Y0 - t.px(10)} y2={Y0 + t.px(10)} />)}
          {ty.filter((v) => v !== 0).map((v) => <line key={`ty${v}`} y1={map.sy(v)} y2={map.sy(v)} x1={X0 - t.px(10)} x2={X0 + t.px(10)} />)}
        </g>
      </svg>
      {labels && p > 0.5 && <>
        {TX.filter((k) => k.v !== 0).map(({ v, tex }) => <Tex key={`lx${v}`} tex={tex} x={ux(v)} y={uy(Math.max(y[0], Math.min(0, y[1]))) + 48} size={MATH.size.tick} color="ink2" opacity={smooth((p - 0.5) / 0.5)} />)}
        {TY.filter((k) => k.v !== 0).map(({ v, tex }) => <Tex key={`ly${v}`} tex={tex} x={ux(Math.max(x[0], Math.min(0, x[1]))) - 26} y={uy(v)} size={MATH.size.tick} color="ink2" anchor="right" opacity={smooth((p - 0.5) / 0.5)} />)}
      </>}
      {children}
    </AxesCtx.Provider>
  );
}

/** A function graph that draws on from left to right. */
export function Plot({ f, domain, tone = 'v2', at, ms = 1400, width = SW('plot') }: { f: (x: number) => number; domain?: [number, number]; tone?: MathTone; at?: At; ms?: number; width?: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const a = useAxes(); const start = useStart(at);
  const p = span(frame, start, t.ms(ms));
  if (p <= 0) return null;
  const [lo, hi] = domain ?? a.x;
  const d = plotPath(f, lo, hi, a.sx, a.sy);
  return (
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <path d={d} fill="none" stroke={toneColor(tone, t.mode, t.c)} strokeWidth={t.px(width)} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </svg>
  );
}

/** Straight segment in data space, drawn on; dashed for guides. */
export function Segment({ from, to, tone = 'ink2', at, ms = 900, dashed = false, width = SW('guide') }: { from: [number, number]; to: [number, number]; tone?: MathTone; at?: At; ms?: number; dashed?: boolean; width?: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const a = useAxes(); const start = useStart(at);
  const p = span(frame, start, t.ms(ms)); if (p <= 0) return null;
  const x1 = a.sx(from[0]), y1 = a.sy(from[1]); const x2 = x1 + (a.sx(to[0]) - x1) * p, y2 = y1 + (a.sy(to[1]) - y1) * p;
  return (
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={toneColor(tone, t.mode, t.c)} strokeWidth={t.px(width)} strokeLinecap="round" strokeDasharray={dashed ? `${t.px(14)} ${t.px(14)}` : undefined} />
    </svg>
  );
}

/**
 * A dot that rides along f: x goes from `from` to `to` between at and at+ms. Optional live readout (value tracker).
 * pulseAt: a there-and-back scale pulse, e.g. when it lands on the answer.
 */
export function TrackerDot({ f, from, to, at, ms = 1800, tone = 'v1', landTone, readout, decimals = 2, pulseAt, appearMs = 300 }: { f: (x: number) => number; from: number; to: number; at?: At; ms?: number; tone?: MathTone; landTone?: MathTone; readout?: string | ((x: number, y: number) => string); decimals?: number; pulseAt?: At; appearMs?: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const a = useAxes();
  const start = useStart(at); const pulse = useStart(pulseAt ?? -1);
  const appear = span(frame, start - t.ms(appearMs), t.ms(appearMs));
  if (appear <= 0) return null;
  const p = span(frame, start, t.ms(ms));
  const xv = from + (to - from) * p; const yv = f(xv);
  const landed = p >= 1 && landTone;
  const col = toneColor(landed ? landTone! : tone, t.mode, t.c);
  const ps = pulseAt === undefined ? 0 : thereAndBack(span(frame, pulse, t.ms(700), (v) => v));
  const r = t.px(16) * appear * (1 + ps * 0.8);
  const cx = a.sx(xv), cy = a.sy(yv);
  const txt = readout == null ? null : typeof readout === 'string' ? fillReadout(readout, { x: xv, y: yv }, decimals) : readout(Number(xv.toFixed(decimals)), yv);
  return (<>
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {ps > 0 && <circle cx={cx} cy={cy} r={r * 2.2} fill="none" stroke={col} strokeWidth={t.px(SW('mark'))} opacity={1 - ps} />}
      <circle cx={cx} cy={cy} r={r} fill={col} />
    </svg>
    {txt && <Tex tex={txt} x={a.ux(xv) - 30} y={a.uy(yv) - 64} size={MATH.size.label} anchor="right" color={landed ? landTone! : tone} opacity={appear} />}
  </>);
}
