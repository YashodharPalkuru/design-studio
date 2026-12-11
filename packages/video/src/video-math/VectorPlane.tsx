// A plane whose grid bends under a matrix: basis vectors, extra vectors, the unit square (its area = determinant).
// Coordinates: centre (x, y) px, `unit` px per 1; y up in maths space.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { useVideo, useStart, tokens } from '../video-core/index.ts';
import type { At } from '../video-core/index.ts';
import { applyMat, det, matAt, type Mat } from './linear.ts';
import { smooth, span } from './rate.ts';
import { MATH, toneColor, type MathTone } from './colors.ts';
const SW = (k: keyof typeof MATH.stroke) => tokens.stroke[MATH.stroke[k]];
import { Tex } from './Equation.tsx';

export type PlaneVector = { x: number; y: number; tone?: MathTone; label?: string; at?: At };
export type PlaneProps = {
  x?: number; y?: number; unit?: number; range?: number;
  steps?: Array<{ m: Mat; at: At; ms?: number }>;
  basis?: boolean; square?: boolean; showDet?: boolean;
  vectors?: PlaneVector[]; at?: At;
};

export function Arrow({ x1, y1, x2, y2, color, width, p = 1 }: { x1: number; y1: number; x2: number; y2: number; color: string; width: number; p?: number }) {
  const ex = x1 + (x2 - x1) * p, ey = y1 + (y2 - y1) * p; const a = Math.atan2(ey - y1, ex - x1); const L = Math.hypot(ex - x1, ey - y1);
  const h = Math.min(width * 4.2, L * 0.45); const back = { x: ex - h * Math.cos(a), y: ey - h * Math.sin(a) };
  const w = h * 0.55;
  return (<g>
    <line x1={x1} y1={y1} x2={back.x} y2={back.y} stroke={color} strokeWidth={width} strokeLinecap="round" />
    {L > 1 && <path d={`M${ex} ${ey}L${back.x + w * Math.sin(a)} ${back.y - w * Math.cos(a)}L${back.x - w * Math.sin(a)} ${back.y + w * Math.cos(a)}Z`} fill={color} />}
  </g>);
}

export function VectorPlane({ x = 960, y = 540, unit = 120, range = 7, steps = [], basis = true, square = true, showDet = false, vectors = [], at }: PlaneProps) {
  const t = useVideo(); const frame = useCurrentFrame();
  const start = useStart(at);
  const sts = steps.map((s) => ({ m: s.m, start: useStart(s.at), dur: t.ms(s.ms ?? 1600) })); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length
  const vStarts = vectors.map((v) => useStart(v.at ?? at)); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length
  const p = span(frame, start, t.ms(1200));
  if (p <= 0) return null;
  const M = matAt(frame, sts, smooth);
  const X = t.px(x), Y = t.px(y), U = t.px(unit);
  const S = (vx: number, vy: number) => { const q = applyMat(M, vx, vy); return { x: X + q.x * U, y: Y - q.y * U }; };
  const S0 = (vx: number, vy: number) => ({ x: X + vx * U, y: Y - vy * U });
  const lines: React.ReactNode[] = []; const R = range;
  for (let i = -R; i <= R; i++) {
    const a = S(i, -R), b = S(i, R), c = S(-R, i), d = S(R, i);
    const axis = i === 0; const col = axis ? t.c.ink2 : t.c.lineStrong; const op = axis ? 1 : 0.55;
    lines.push(<line key={`v${i}`} x1={a.x} y1={a.y} x2={a.x + (b.x - a.x) * smooth(p)} y2={a.y + (b.y - a.y) * smooth(p)} stroke={col} strokeOpacity={op} strokeWidth={t.px(axis ? SW('axis') : SW('grid'))} />);
    lines.push(<line key={`h${i}`} x1={c.x} y1={c.y} x2={c.x + (d.x - c.x) * smooth(p)} y2={c.y + (d.y - c.y) * smooth(p)} stroke={col} strokeOpacity={op} strokeWidth={t.px(axis ? SW('axis') : SW('grid'))} />);
  }
  const ghost: React.ReactNode[] = [];
  for (let i = -R; i <= R; i++) { const a = S0(i, -R), b = S0(i, R), c = S0(-R, i), d = S0(R, i); ghost.push(<line key={`gv${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />, <line key={`gh${i}`} x1={c.x} y1={c.y} x2={d.x} y2={d.y} />); }
  const o = S(0, 0), e1 = S(1, 0), e2 = S(0, 1), e12 = S(1, 1);
  const bw = t.px(SW('vector')); const c1 = toneColor('v1', t.mode, t.c), c2 = toneColor('v2', t.mode, t.c), c3 = toneColor('v3', t.mode, t.c);
  const bp = smooth((p - 0.5) / 0.5);
  const D = det(M);
  return (<>
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <g stroke={t.c.line} strokeWidth={t.px(SW('grid'))} opacity={0.6 * smooth(p)}>{ghost}</g>
      {lines}
      {square && bp > 0 && <path d={`M${o.x} ${o.y}L${e1.x} ${e1.y}L${e12.x} ${e12.y}L${e2.x} ${e2.y}Z`} fill={c3} fillOpacity={0.28 * bp} stroke={c3} strokeOpacity={0.8 * bp} strokeWidth={t.px(SW('mark'))} />}
      {basis && bp > 0 && <>
        <Arrow x1={o.x} y1={o.y} x2={e1.x} y2={e1.y} color={c1} width={bw} p={bp} />
        <Arrow x1={o.x} y1={o.y} x2={e2.x} y2={e2.y} color={c2} width={bw} p={bp} />
      </>}
      {vectors.map((v, i) => { const q = span(frame, vStarts[i], t.ms(900)); if (q <= 0) return null; const e = S(v.x, v.y); return <Arrow key={i} x1={o.x} y1={o.y} x2={e.x} y2={e.y} color={toneColor(v.tone ?? 'accent', t.mode, t.c)} width={bw} p={q} />; })}
    </svg>
    {basis && bp > 0.6 && <>
      <Tex tex="\hat{\imath}" x={(e1.x + 30) / t.s} y={(e1.y + 40) / t.s} size={MATH.size.label} color="v1" opacity={bp} anchor="left" />
      <Tex tex="\hat{\jmath}" x={(e2.x - 30) / t.s} y={(e2.y - 10) / t.s} size={MATH.size.label} color="v2" opacity={bp} anchor="right" />
    </>}
    {vectors.map((v, i) => { if (!v.label) return null; const q = span(frame, vStarts[i] + t.ms(600), t.ms(500)); if (q <= 0) return null; const e = S(v.x, v.y); return <Tex key={`l${i}`} tex={v.label} x={(e.x + 28) / t.s} y={(e.y - 36) / t.s} size={MATH.size.label} color={v.tone ?? 'accent'} anchor="left" opacity={q} />; })}
    {showDet && square && bp > 0 && <Tex tex={`\\det = ${fmt(D)}`} x={(e12.x + o.x) / 2 / t.s} y={(e12.y + o.y) / 2 / t.s} size={MATH.size.small} color="v3" opacity={bp} />}
  </>);
}
const fmt = (v: number) => { const r = Math.round(v * 100) / 100; return Number.isInteger(r) ? String(r) : r.toFixed(2); };
