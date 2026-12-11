// Equations that write themselves in and then transform step by step: glyphs that exist in both steps glide to their
// new place, the rest fade out / in. Colours follow the quantity (colors: { x: 'v1' }), not the step.
import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { useBit, useStart, type At } from '../context.tsx';
import { texToFormula, placeCss, type Formula } from './tex.ts';
import { matchGlyphs } from './match.ts';
import { lerp, smooth, span } from './rate.ts';
import { toneColor, type MathTone } from './colors.ts';

export type Step = { tex: string; at: At; ms?: number; hints?: Record<string, string> };
export type EquationProps = {
  steps: Step[];
  /** Centre of the equation in px at 1080 reference. */
  x: number; y: number;
  /** Font size in px at 1080 reference (1 em). */
  size?: number;
  /** Line steps up on the '=' sign (default) or centre each step. */
  align?: '=' | 'center';
  /** Colour by TeX token: { x: 'v1', '4': 'accent' }. */
  colors?: Record<string, MathTone>;
  /** Write-in length of the first step (ms) and stagger between glyphs (ms). */
  writeMs?: number; lagMs?: number;
};

type Placed = { f: Formula; k: number; dx: number; dy: number };
function place(f: Formula, k: number, x: number, y: number, align: '=' | 'center'): Placed {
  const eq = align === '=' ? f.glyphs.find((g) => g.key === '3D') : undefined;
  const cx = eq ? eq.cx : f.box.x + f.box.w / 2;
  return { f, k, dx: x - cx * k, dy: y - (f.box.y + f.box.h / 2) * k };
}

function mix(a: string, b: string, t: number) {
  if (a === b || t <= 0) return a; if (t >= 1) return b;
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(',')})`;
}

export function useTone(colors: Record<string, MathTone> = {}) {
  const t = useBit();
  return (tex: string) => toneColor(colors[tex] ?? 'ink', t.mode, t.c);
}

export function Equation({ steps, x, y, size = 96, align = '=', colors, writeMs = 1400, lagMs }: EquationProps) {
  const t = useBit(); const frame = useCurrentFrame(); const tone = useTone(colors);
  const k = t.px(size) / 1000; const X = t.px(x), Y = t.px(y);
  const placed = useMemo(() => steps.map((s) => place(texToFormula(s.tex), k, X, Y, align)), [steps, k, X, Y, align]);
  const starts = steps.map((s) => s.at);
  const startF = starts.map((a) => useStart(a)); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length per render
  const durF = steps.map((s) => t.ms(s.ms ?? 1000));

  // Current step: the last one that has started.
  let i = 0; for (let j = 0; j < steps.length; j++) if (frame >= startF[j]) i = j;
  const svg = (children: React.ReactNode) => (
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{children}</svg>
  );
  if (frame < startF[0]) return null;

  // Step 0 write-in: stroke traces the glyph, then the fill comes in.
  if (i === 0) {
    const p = placed[0]; const n = p.f.glyphs.length; const W = t.ms(writeMs); const lag = lagMs != null ? t.ms(lagMs) : (W * 0.5) / Math.max(1, n);
    const each = Math.max(1, W - lag * (n - 1));
    return svg(p.f.glyphs.map((g, j) => {
      const q = span(frame, startF[0] + j * lag, each, (v) => v);
      if (q <= 0) return null;
      const col = tone(g.tex);
      const draw = smooth(Math.min(1, q / 0.7)); const fill = smooth((q - 0.45) / 0.55);
      return <path key={j} d={g.d} transform={placeCss(g.m, k, p.dx, p.dy)} pathLength={1} fill={col} fillOpacity={fill}
        stroke={col} strokeWidth={24} strokeOpacity={1 - fill * 0.9} strokeDasharray="1 1" strokeDashoffset={1 - draw} />;
    }));
  }

  const to = placed[i]; const tr = span(frame, startF[i], durF[i]);
  if (tr >= 1) return svg(to.f.glyphs.map((g, j) => <path key={j} d={g.d} transform={placeCss(g.m, k, to.dx, to.dy)} fill={tone(g.tex)} />));
  const from = placed[i - 1];
  const m = matchGlyphs(from.f.glyphs, to.f.glyphs, steps[i].hints);
  const out = smooth(Math.min(1, tr / 0.5)); const inn = smooth((tr - 0.4) / 0.6);
  return svg(<>
    {m.out.map((a) => { const g = from.f.glyphs[a]; return <path key={`o${a}`} d={g.d} transform={placeCss(g.m, k, from.dx, from.dy - out * t.px(12))} fill={tone(g.tex)} opacity={1 - out} />; })}
    {m.in.map((b) => { const g = to.f.glyphs[b]; return <path key={`i${b}`} d={g.d} transform={placeCss(g.m, k, to.dx, to.dy + (1 - inn) * t.px(12))} fill={tone(g.tex)} opacity={inn} />; })}
    {m.pairs.map(([a, b]) => {
      const ga = from.f.glyphs[a], gb = to.f.glyphs[b];
      // Interpolate the placed matrices; long horizontal moves arc a little so glyphs don't run through each other.
      const ma = [ga.m[0] * k, ga.m[1] * k, ga.m[2] * k, ga.m[3] * k, ga.m[4] * k + from.dx, ga.m[5] * k + from.dy];
      const mb = [gb.m[0] * k, gb.m[1] * k, gb.m[2] * k, gb.m[3] * k, gb.m[4] * k + to.dx, gb.m[5] * k + to.dy];
      const mm = ma.map((v, z) => lerp(v, mb[z], tr));
      const dist = Math.abs(mb[4] - ma[4]); mm[5] -= Math.sin(Math.PI * tr) * Math.min(dist * 0.25, t.px(90));
      return <path key={`p${a}`} d={ga.d} transform={`matrix(${mm.join(',')})`} fill={mix(tone(ga.tex), tone(gb.tex), tr)} />;
    })}
  </>);
}

/** Bounds (px) of a step as placed by <Equation> — for boxes and arrows around it. */
export function stepBox(tex: string, opts: { x: number; y: number; size?: number; align?: '=' | 'center'; px: (n: number) => number }) {
  const k = opts.px(opts.size ?? 96) / 1000; const p = place(texToFormula(tex), k, opts.px(opts.x), opts.px(opts.y), opts.align ?? '=');
  return { x: p.f.box.x * k + p.dx, y: p.f.box.y * k + p.dy, w: p.f.box.w * k, h: p.f.box.h * k };
}

/** A static (or written-in) formula, e.g. a graph label. */
export function Tex({ tex, x, y, size = 64, color = 'ink', anchor = 'center', at, writeMs = 900, opacity = 1 }: { tex: string; x: number; y: number; size?: number; color?: MathTone; anchor?: 'center' | 'left' | 'right'; at?: At; writeMs?: number; opacity?: number }) {
  const t = useBit(); const frame = useCurrentFrame(); const start = useStart(at);
  const f = texToFormula(tex); const k = t.px(size) / 1000;
  const ax = anchor === 'left' ? f.box.x : anchor === 'right' ? f.box.x + f.box.w : f.box.x + f.box.w / 2;
  const dx = t.px(x) - ax * k, dy = t.px(y) - (f.box.y + f.box.h / 2) * k;
  const col = toneColor(color, t.mode, t.c);
  const p = at === undefined ? 1 : span(frame, start, t.ms(writeMs));
  if (p <= 0) return null;
  return (
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible', opacity }}>
      {f.glyphs.map((g, j) => <path key={j} d={g.d} transform={placeCss(g.m, k, dx, dy)} fill={col} fillOpacity={smooth((p - 0.4) / 0.6)} stroke={col} strokeWidth={24} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - smooth(Math.min(1, p / 0.6))} strokeOpacity={1 - smooth((p - 0.6) / 0.4)} />)}
    </svg>
  );
}
