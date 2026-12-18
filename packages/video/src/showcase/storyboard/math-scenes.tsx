// Storyboard-facing maths components: plain props (strings for formulas), so a scene JSON can drive them.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import tokens from '../../video-core/tokens.ts';
import { useVideo, useStart, type At } from '../../video-core/context.tsx';
import { Equation, Tex, stepBox, type Step } from '../../video-math/Equation.tsx';
import { Axes, Plot, Segment, TrackerDot, axesMap } from '../../video-math/Graph.tsx';
import { Camera } from '../../video-math/Camera.tsx';
import { Morph, type MorphStep } from '../../video-math/Shapes.tsx';
import { VectorPlane, type PlaneProps } from '../../video-math/VectorPlane.tsx';
import { AngleMark, Brace, Dimension } from '../../video-math/Marks.tsx';
import { fnOf, fn2Of } from '../../video-math/expr.ts';
import { WarpGrid, type WarpGridProps } from '../../video-math/WarpGrid.tsx';
import type { TickStep } from '../../video-math/plot.ts';
import { VAR_COLORS } from '../../video-math/colors.ts';
import { Surface3D } from '../../video-geo/surface.tsx';
import { PhysicsScene, type PhysicsSceneProps } from '../../video-geo/physics.tsx';
import { smooth, span } from '../../video-math/rate.ts';
import { MATH, toneColor, type MathTone } from '../../video-math/colors.ts';

/** Small mono kicker above a maths scene. */
export function Kicker({ text, x = 960, y = 120, at }: { text?: string; x?: number; y?: number; at?: At }) {
  const t = useVideo(); const frame = useCurrentFrame(); const s = useStart(at);
  if (!text) return null;
  const p = span(frame, s, t.ms(tokens.motion.duration.slow));
  return <div style={{ position: 'absolute', left: t.px(x), top: t.px(y), transform: `translate(-50%, ${(1 - p) * t.px(20)}px)`, opacity: p, ...t.text('label'), color: t.c.ink2, whiteSpace: 'nowrap', background: t.c.bg, padding: `${t.px(8)}px ${t.px(16)}px`, borderRadius: t.px(tokens.radius.sm) }}>{text}</div>;
}

/** Box drawn round one step of an equation: the "answer" mark. */
export function StepBox({ tex, x, y, size, align, at, tone = 'accent', delay = 900 }: { tex: string; x: number; y: number; size: number; align: '=' | 'center'; at: At; tone?: MathTone; delay?: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const s = useStart(at) + t.ms(delay); // after the step has landed
  const p = span(frame, s, t.ms(900)); if (p <= 0) return null;
  const b = stepBox(tex, { x, y, size, align, px: t.px }); const pad = t.px(36);
  return (
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <rect x={b.x - pad} y={b.y - pad} width={b.w + 2 * pad} height={b.h + 2 * pad} rx={t.px(tokens.radius.md)} fill="none" stroke={toneColor(tone, t.mode, t.c)} strokeWidth={t.px(tokens.stroke[MATH.stroke.outline])} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - smooth(p)} />
    </svg>
  );
}

export type EquationSceneProps = { steps: Step[]; x?: number; y?: number; size?: number; align?: '=' | 'center'; colors?: Record<string, MathTone>; answer?: { at: At; tone?: MathTone }; title?: string; at?: At };
export function EquationScene({ steps, x = 960, y = 560, size = MATH.size.equation, align = '=', colors, answer, title, at }: EquationSceneProps) {
  return (<>
    <Kicker text={title} y={330} at={at ?? 0} />
    <Equation steps={steps} x={x} y={y} size={size} align={align} colors={colors} />
    {answer && <StepBox tex={steps[steps.length - 1].tex} x={x} y={y} size={size} align={align} at={answer.at} tone={answer.tone} />}
  </>);
}

type DataPt = [number, number];
export type GraphSceneProps = {
  x: [number, number]; y: [number, number]; box?: { x: number; y: number; w: number; h: number }; at?: At; title?: string; grid?: boolean;
  plots?: Array<{ fn: string; tone?: MathTone; at?: At; ms?: number; domain?: [number, number]; label?: { tex: string; at: number; dx?: number; dy?: number } }>;
  lines?: Array<{ from: DataPt; to: DataPt; tone?: MathTone; dashed?: boolean; at?: At; ms?: number }>;
  dots?: Array<{ fn: string; from: number; to: number; at?: At; ms?: number; tone?: MathTone; landTone?: MathTone; readout?: string; decimals?: number; pulseAt?: At }>;
  labels?: Array<{ tex: string; x: number; y: number; tone?: MathTone; anchor?: 'left' | 'center' | 'right'; at?: At }>;
  camera?: Array<{ at: At; ms?: number; x: number; y: number; zoom?: number }>;
  xStep?: TickStep; yStep?: TickStep;
};
export function GraphScene({ x, y, box = { x: 300, y: 170, w: 1320, h: 800 }, at, title, grid, plots = [], lines = [], dots = [], labels = [], camera, xStep, yStep }: GraphSceneProps) {
  const g = axesMap(x, y, box);
  const body = (
    <Axes x={x} y={y} box={box} at={at} grid={grid} xStep={xStep} yStep={yStep}>
      {plots.map((p, i) => <React.Fragment key={`p${i}`}>
        <Plot f={fnOf(p.fn)} tone={p.tone} at={p.at} ms={p.ms} domain={p.domain} />
        {p.label && <Tex tex={p.label.tex} x={g.ux(p.label.at) + (p.label.dx ?? 30)} y={g.uy(fnOf(p.fn)(p.label.at)) + (p.label.dy ?? -40)} size={MATH.size.label} color={p.tone ?? 'v2'} anchor="left" at={p.at} />}
      </React.Fragment>)}
      {lines.map((l, i) => <Segment key={`l${i}`} from={l.from} to={l.to} tone={l.tone} dashed={l.dashed} at={l.at} ms={l.ms} />)}
      {labels.map((l, i) => <Tex key={`t${i}`} tex={l.tex} x={g.ux(l.x)} y={g.uy(l.y)} size={MATH.size.label} color={l.tone ?? 'ink2'} anchor={l.anchor ?? 'left'} at={l.at} />)}
      {dots.map((d, i) => <TrackerDot key={`d${i}`} f={fnOf(d.fn)} from={d.from} to={d.to} at={d.at} ms={d.ms} tone={d.tone} landTone={d.landTone} readout={d.readout} decimals={d.decimals} pulseAt={d.pulseAt} />)}
    </Axes>
  );
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  return (<>
    {camera?.length ? <Camera keys={[{ at: 0, x: 960, y: 540 }, ...camera.map((c) => ({ at: c.at, ms: c.ms, x: 960 + g.ux(c.x) - cx, y: 540 + g.uy(c.y) - cy, zoom: c.zoom }))]}>{body}</Camera> : body}
    <Kicker text={title} y={70} at={at ?? 0} />
  </>);
}

export function MorphScene(p: { steps: MorphStep[]; x?: number; y?: number; size?: number; fill?: boolean; title?: string; at?: At }) {
  return (<><Kicker text={p.title} y={150} at={p.at ?? 0} /><Morph {...p} /></>);
}

export function PlaneScene(p: PlaneProps & { title?: string; matrixLabel?: boolean }) {
  const t = useVideo(); const frame = useCurrentFrame();
  const starts = (p.steps ?? []).map((s) => useStart(s.at)); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length
  let cur = -1; starts.forEach((s, i) => { if (frame >= s) cur = i; });
  const m = cur >= 0 ? p.steps![cur].m : null;
  return (<>
    <VectorPlane {...p} />
    <Kicker text={p.title} y={70} at={p.at ?? 0} />
    {p.matrixLabel !== false && m && <div key={cur} style={{ position: 'absolute', left: t.px(120), top: t.px(130), padding: t.px(20), background: t.c.bg, borderRadius: t.px(tokens.radius.md), opacity: smooth(span(frame, starts[cur], t.ms(500))) }}>
      <div style={{ width: t.px(300), height: t.px(170) }} />
      <Tex tex={`\\begin{bmatrix} ${fmt(m[0])} & ${fmt(m[1])} \\\\ ${fmt(m[2])} & ${fmt(m[3])} \\end{bmatrix}`} x={170} y={105} size={MATH.size.label} />
    </div>}
  </>);
}
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));

/** Formula card top-left: shows the label whose `at` came last (one per warp step). */
function FormulaCard({ items }: { items: Array<{ tex: string; at: At }> }) {
  const t = useVideo(); const frame = useCurrentFrame();
  const starts = items.map((i) => useStart(i.at)); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length
  let cur = -1; starts.forEach((s, i) => { if (frame >= s) cur = i; });
  if (cur < 0) return null;
  // Bottom-left, clear of the kicker; tall enough for a 2x2 matrix.
  return <div key={cur} style={{ position: 'absolute', left: t.px(48), top: t.px(880), padding: `${t.px(10)}px ${t.px(22)}px`, background: t.c.bg, borderRadius: t.px(tokens.radius.md), opacity: smooth(span(frame, starts[cur], t.ms(400))) }}>
    <div style={{ width: t.px(1000), height: t.px(150) }} />
    <Tex tex={items[cur].tex} x={22} y={85} size={MATH.size.label} anchor="left" writeMs={1} />
  </div>;
}

export function WarpScene({ label = [], title, ...p }: WarpGridProps & { label?: Array<{ tex: string; at: At }>; title?: string }) {
  return (<><WarpGrid {...p} /><FormulaCard items={label} /><Kicker text={title} y={70} at={p.at ?? 0} /></>);
}

export function SurfaceScene({ fn, label, title, ...p }: { fn: string; label?: string; title?: string; x?: [number, number]; y?: [number, number]; resolution?: number; at?: At; ms?: number; camera?: { phi?: number; theta?: [number, number]; distance?: number; fov?: number }; axes?: boolean; wire?: number }) {
  const t = useVideo();
  const c = VAR_COLORS[t.mode];
  return (<><Surface3D f={fn2Of(fn)} colors={[c.v2, c.v3, c.v1]} {...p} />{label && <FormulaCard items={[{ tex: label, at: p.at ?? 0 }]} />}<Kicker text={title} y={70} at={p.at ?? 0} /></>);
}

export function PhysicsStoryScene({ tones = {}, title, at, ...p }: PhysicsSceneProps & { tones?: Record<string, MathTone>; title?: string; at?: At }) {
  const t = useVideo();
  const colors = Object.fromEntries(Object.entries(tones).map(([id, tone]) => [id, toneColor(tone, t.mode, t.c)]));
  return (<><PhysicsScene colors={colors} {...p} /><Kicker text={title} y={70} at={at ?? 0} /></>);
}

export const MATH_COMPONENTS = { Equation: EquationScene, Graph: GraphScene, Morph: MorphScene, VectorPlane: PlaneScene, WarpGrid: WarpScene, Surface3D: SurfaceScene, Physics: PhysicsStoryScene, Brace, Angle: AngleMark, Dimension } as const;
export const MATH_TEXT_PROP = { Equation: 'title', Graph: 'title', Morph: 'title', VectorPlane: 'title', WarpGrid: 'title', Surface3D: 'title', Physics: 'title' } as const;
