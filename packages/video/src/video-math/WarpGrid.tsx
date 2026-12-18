// A plane whose grid lines bend under ANY map, linear or not (x + sin(y), z², a swirl): every line is sampled,
// so straight lines become curves. Shapes on the plane (circles, polylines) move with it. Faint ghost grid stays put.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { useVideo, useStart, tokens } from '../video-core/index.ts';
import type { At } from '../video-core/index.ts';
import { smooth, span } from './rate.ts';
import { MATH, toneColor, type MathTone } from './colors.ts';
import { fn2Of } from './expr.ts';
import type { Mat } from './linear.ts';
import { matMap, warpAt, warpPoints, type PlaneMap } from './warp.ts';
const SW = (k: keyof typeof MATH.stroke) => tokens.stroke[MATH.stroke[k]];

/** One move: a matrix [a, b, c, d], or formulas for where (x, y) goes (mathjs, in x and y). Absolute, not chained. */
export type WarpStep = ({ m: Mat } | { fx: string; fy: string }) & { at: At; ms?: number };
export type WarpShape = { circle?: { cx: number; cy: number; r: number }; points?: Array<[number, number]>; closed?: boolean; tone?: MathTone; at?: At };
export type WarpGridProps = {
  /** Centre in 1080-reference px and px per unit. */
  x?: number; y?: number; unit?: number;
  /** Half-extent of the grid in units: [x, y]. Default fills the frame. */
  range?: [number, number];
  steps?: WarpStep[]; shapes?: WarpShape[]; ghost?: boolean; at?: At; ms?: number;
};

export const stepMap = (s: WarpStep): PlaneMap => ('m' in s ? matMap(s.m) : ((fx, fy) => (x: number, y: number) => [fx(x, y), fy(x, y)] as [number, number])(fn2Of(s.fx), fn2Of(s.fy)));

export function WarpGrid({ x = 960, y = 540, unit = 90, range, steps = [], shapes = [], ghost = true, at, ms = 1200 }: WarpGridProps) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at);
  const sts = steps.map((s) => ({ map: stepMap(s), start: useStart(s.at), dur: t.ms(s.ms ?? 2000) })); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length
  const shapeStarts = shapes.map((s) => useStart(s.at ?? at)); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length
  const draw = span(frame, start, t.ms(ms));
  if (draw <= 0) return null;
  const [RX, RY] = range ?? [Math.ceil(960 / unit) + 1, Math.ceil(540 / unit) + 1];
  const map = warpAt(frame, sts, smooth);
  const o = { cx: t.px(x), cy: t.px(y), unit: t.px(unit) };
  const lines: React.ReactNode[] = [], ghosts: React.ReactNode[] = [];
  const line = (key: string, curve: (k: number) => [number, number], axis: boolean) => {
    lines.push(<polyline key={key} points={warpPoints(curve, map, o)} stroke={axis ? t.c.ink2 : t.c.lineStrong} strokeOpacity={axis ? 1 : 0.55} strokeWidth={t.px(axis ? SW('axis') : SW('grid'))} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />);
    if (ghost) ghosts.push(<polyline key={`g${key}`} points={warpPoints(curve, (a, b) => [a, b], o, 1)} />);
  };
  for (let i = -RX; i <= RX; i++) line(`v${i}`, (k) => [i, -RY + 2 * RY * k], i === 0);
  for (let j = -RY; j <= RY; j++) line(`h${j}`, (k) => [-RX + 2 * RX * k, j], j === 0);
  return (
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {ghost && <g stroke={t.c.line} strokeWidth={t.px(SW('grid'))} opacity={0.6 * smooth(draw)}>{ghosts}</g>}
      {lines}
      {shapes.map((s, i) => {
        const p = span(frame, shapeStarts[i], t.ms(700)); if (p <= 0) return null;
        const c = s.circle;
        const curve = c ? (k: number) => [c.cx + c.r * Math.cos(2 * Math.PI * k), c.cy + c.r * Math.sin(2 * Math.PI * k)] as [number, number]
          : polyCurve(s.points ?? [], !!s.closed);
        return <polyline key={`s${i}`} points={warpPoints(curve, map, o, c ? 160 : 40 * Math.max(1, (s.points?.length ?? 2) - 1))} stroke={toneColor(s.tone ?? 'v1', t.mode, t.c)} strokeWidth={t.px(SW('plot'))} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - smooth(p)} />;
      })}
    </svg>
  );
}

/** Point at fraction k along a polyline (closed: back to the start). */
function polyCurve(pts: Array<[number, number]>, closed: boolean) {
  const P = closed && pts.length ? [...pts, pts[0]] : pts; const n = P.length - 1;
  return (k: number): [number, number] => {
    if (n < 1) return P[0] ?? [0, 0];
    const u = Math.min(n - 1e-9, k * n); const i = Math.floor(u), f = u - i;
    return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
  };
}
