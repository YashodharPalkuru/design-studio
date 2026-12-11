// Geometry marks in screen px (1080 reference): curly brace, angle arc / right angle, dimension line. All draw on.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { useVideo, useStart, tokens } from '../video-core/index.ts';
import type { At } from '../video-core/index.ts';
import { smooth, span } from './rate.ts';
import { MATH, toneColor, type MathTone } from './colors.ts';
const SW = (k: keyof typeof MATH.stroke) => tokens.stroke[MATH.stroke[k]];
import { Tex } from './Equation.tsx';

import { bracePath, type Pt } from './marks-math.ts';
export { bracePath } from './marks-math.ts';

const Svg = ({ children }: { children: React.ReactNode }) => { const t = useVideo(); return <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{children}</svg>; };

/** Brace under/over a span. side 'left' of the from->to direction (from left to right = brace above; swap for below). */
export function Brace({ from, to, label, tone = 'ink2', at, ms = 800, depth = 36 }: { from: Pt; to: Pt; label?: string; tone?: MathTone; at?: At; ms?: number; depth?: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const s = useStart(at);
  const p = span(frame, s, t.ms(ms)); if (p <= 0) return null;
  const b = bracePath({ x: t.px(from.x), y: t.px(from.y) }, { x: t.px(to.x), y: t.px(to.y) }, t.px(depth));
  const col = toneColor(tone, t.mode, t.c);
  return (<>
    <Svg><path d={b.d} fill="none" stroke={col} strokeWidth={t.px(SW('mark'))} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - smooth(p)} /></Svg>
    {label && <Tex tex={label} x={b.tip.x / t.s + b.normal.x * 56} y={b.tip.y / t.s + b.normal.y * 56} size={MATH.size.label} color={tone} opacity={smooth((p - 0.5) / 0.5)} />}
  </>);
}

/** Angle at a vertex between rays to a and b (the smaller angle). right = square corner mark. rays = draw the two sides. */
export function AngleMark({ vertex, a, b, r = 70, label, tone = 'v3', right = false, rays = false, at, ms = 800 }: { vertex: Pt; a: Pt; b: Pt; r?: number; label?: string; tone?: MathTone; right?: boolean; rays?: boolean; at?: At; ms?: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const s = useStart(at);
  const p = span(frame, s, t.ms(ms)); if (p <= 0) return null;
  const V = { x: t.px(vertex.x), y: t.px(vertex.y) }; const R = t.px(r);
  let a1 = Math.atan2(a.y - vertex.y, a.x - vertex.x), a2 = Math.atan2(b.y - vertex.y, b.x - vertex.x);
  let dA = a2 - a1; while (dA > Math.PI) dA -= 2 * Math.PI; while (dA < -Math.PI) dA += 2 * Math.PI;
  const col = toneColor(tone, t.mode, t.c); const sw = t.px(SW('mark'));
  const pt = (ang: number, rr: number) => ({ x: V.x + rr * Math.cos(ang), y: V.y + rr * Math.sin(ang) });
  const end = a1 + dA * smooth(p); const p1 = pt(a1, R), p2 = pt(end, R);
  const mid = a1 + dA / 2; const lab = pt(mid, R + t.px(56));
  const k = R * 0.7; const c1 = pt(a1, k), c3 = pt(a1 + dA, k);
  const corner = { x: c1.x + c3.x - V.x, y: c1.y + c3.y - V.y };
  return (<>
    <Svg>
      {rays && <g stroke={t.c.ink} strokeWidth={t.px(SW('outline'))} strokeLinecap="round"><line x1={V.x} y1={V.y} x2={t.px(a.x)} y2={t.px(a.y)} /><line x1={V.x} y1={V.y} x2={t.px(b.x)} y2={t.px(b.y)} /></g>}
      {right
        ? <path d={`M${c1.x} ${c1.y}L${corner.x} ${corner.y}L${c3.x} ${c3.y}`} fill="none" stroke={col} strokeWidth={sw} opacity={smooth(p)} />
        : <path d={`M${V.x} ${V.y}L${p1.x} ${p1.y}A${R} ${R} 0 0 ${dA > 0 ? 1 : 0} ${p2.x} ${p2.y}Z`} fill={col} fillOpacity={0.18} stroke="none" />}
      {!right && <path d={`M${p1.x} ${p1.y}A${R} ${R} 0 0 ${dA > 0 ? 1 : 0} ${p2.x} ${p2.y}`} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" />}
    </Svg>
    {label && <Tex tex={label} x={lab.x / t.s} y={lab.y / t.s} size={MATH.size.label} color={tone} opacity={smooth((p - 0.5) / 0.5)} />}
  </>);
}

/** Dimension line: offset from the measured edge, end ticks, label in the middle. */
export function Dimension({ from, to, label, offset = 50, tone = 'ink2', at, ms = 700 }: { from: Pt; to: Pt; label?: string; offset?: number; tone?: MathTone; at?: At; ms?: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const s = useStart(at);
  const p = span(frame, s, t.ms(ms)); if (p <= 0) return null;
  const ang = Math.atan2(to.y - from.y, to.x - from.x); const n = { x: Math.sin(ang), y: -Math.cos(ang) };
  const A = { x: t.px(from.x + n.x * offset), y: t.px(from.y + n.y * offset) }, B = { x: t.px(to.x + n.x * offset), y: t.px(to.y + n.y * offset) };
  const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }; const q = smooth(p);
  const a2 = { x: M.x + (A.x - M.x) * q, y: M.y + (A.y - M.y) * q }, b2 = { x: M.x + (B.x - M.x) * q, y: M.y + (B.y - M.y) * q };
  const tk = t.px(16); const col = toneColor(tone, t.mode, t.c);
  return (<>
    <Svg><g stroke={col} strokeWidth={t.px(SW('guide'))} strokeLinecap="round">
      <line x1={a2.x} y1={a2.y} x2={b2.x} y2={b2.y} />
      {q > 0.95 && <><line x1={A.x - n.x * tk} y1={A.y - n.y * tk} x2={A.x + n.x * tk} y2={A.y + n.y * tk} /><line x1={B.x - n.x * tk} y1={B.y - n.y * tk} x2={B.x + n.x * tk} y2={B.y + n.y * tk} /></>}
    </g></Svg>
    {label && <Tex tex={label} x={M.x / t.s + n.x * 52} y={M.y / t.s + n.y * 52} size={MATH.size.label} color={tone} opacity={smooth((p - 0.4) / 0.6)} />}
  </>);
}
