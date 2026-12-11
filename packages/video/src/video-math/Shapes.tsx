// Morph between shapes (circle -> square -> star ...) or any closed path. Each step starts at `at` and settles over ms.
import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { useVideo, useStart, tokens } from '../video-core/index.ts';
import type { At } from '../video-core/index.ts';
import { align, morphPoints, pointsPath, resample, shapePath, type P, type ShapeName } from './morph.ts';
import { smooth, span } from './rate.ts';
import { MATH, mixHex, toneColor, type MathTone } from './colors.ts';
import { Tex } from './Equation.tsx';

export type MorphStep = { shape?: ShapeName; d?: string; at?: At; ms?: number; tone?: MathTone; label?: string };

export function Morph({ steps, x = 960, y = 540, size = 220, fill = true, at }: { steps: MorphStep[]; x?: number; y?: number; size?: number; fill?: boolean; at?: At }) {
  const t = useVideo(); const frame = useCurrentFrame();
  const r = t.px(size);
  const outlines = useMemo(() => {
    const raw = steps.map((s) => resample(s.d ?? shapePath(s.shape ?? 'circle', r), 160));
    const out: P[][] = [raw[0]]; for (let i = 1; i < raw.length; i++) out.push(align(out[i - 1], raw[i]));
    return out;
  }, [steps, r]);
  const appear = useStart(at ?? steps[0].at);
  const starts = steps.map((s) => useStart(s.at)); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length
  const durs = steps.map((s) => t.ms(s.ms ?? 1200));
  const enter = span(frame, appear, t.ms(700));
  if (enter <= 0) return null;
  let i = 0; for (let j = 1; j < steps.length; j++) if (frame >= starts[j]) i = j;
  const p = i === 0 ? 1 : span(frame, starts[i], durs[i]);
  const pts = i === 0 ? outlines[0] : morphPoints(outlines[i - 1], outlines[i], p);
  const ca = toneColor(steps[Math.max(0, i - 1)].tone ?? 'v1', t.mode, t.c), cb = toneColor(steps[i].tone ?? 'v1', t.mode, t.c);
  const col = i === 0 ? cb : mixHex(ca, cb, p);
  const X = t.px(x), Y = t.px(y);
  const label = steps[i].label;
  return (<>
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <g transform={`translate(${X} ${Y}) rotate(${i === 0 ? 0 : Math.sin(Math.PI * p) * 8})`}>
        <path d={pointsPath(pts)} fill={fill ? col : 'none'} fillOpacity={fill ? 0.22 * smooth(enter) : 0} stroke={col} strokeWidth={t.px(tokens.stroke[MATH.stroke.outline])} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - smooth(enter)} />
      </g>
    </svg>
    {label && <Tex key={`${i}-${label}`} tex={label} x={x} y={y + size + 110} size={MATH.size.formula} color={steps[i].tone ?? 'v1'} opacity={i === 0 ? smooth(enter) : smooth((p - 0.5) / 0.5)} />}
  </>);
}
