// Diagram parts: Layers, SignalWave, Circuit / Pipes (flow network), CrossSection, Cutaway, Split, ZoomIn.
// Coordinates are 1080-reference px on the whole frame (same as Arrow); every part draws in, then animates.
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo, useProgress, useSpring, useStart, type At } from '../context.tsx';
import { Icon } from '../icons/Icon.tsx';
import { polyline, slab, tangents, wavePath, type Pt, type WaveKind } from './math.ts';

/** Full-frame SVG in reference px. */
function Stage({ children }: { children: React.ReactNode }) {
  const t = useVideo();
  return <svg width={t.width} height={t.height} viewBox={`0 0 ${t.width / t.s} ${t.height / t.s}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{children}</svg>;
}
function Label({ x, y, text, align = 'left', tone = 'ink', size = 'labelS', opacity = 1, w = 520, backed = false }: { x: number; y: number; text: string; align?: 'left' | 'center' | 'right'; tone?: 'ink' | 'muted' | 'accent'; size?: 'label' | 'labelS' | 'h3'; opacity?: number; w?: number; backed?: boolean }) {
  const t = useVideo();
  const left = align === 'left' ? x : align === 'center' ? x - w / 2 : x - w;
  return <div style={{ position: 'absolute', left: t.px(left), top: t.px(y) - t.px(tokens.type[size].size * 0.65), width: t.px(w), textAlign: align, ...t.text(size), color: tone === 'accent' ? t.c.accentText : tone === 'muted' ? t.c.ink2 : t.c.ink, opacity }}>{backed ? <span style={{ background: t.c.bg, padding: `${t.px(4)}px ${t.px(10)}px` }}>{text}</span> : text}</div>;
}
const startOf = (t: ReturnType<typeof useVideo>, cue: string | undefined, fallback: number) => (cue && t.cues[cue] != null ? t.cues[cue] : fallback);

// ---------- Layers ----------
export type LayerItem = { label: string; sub?: string; highlight?: boolean; cue?: string };
/** Isometric stack (OSI model, chip layers, road build-up). Index 0 = bottom. explode = gaps open on a cue/delay. */
export function Layers({ layers, x = 760, y = 800, w = 640, depth = 220, thick = 44, gap = 18, explode, at }: { layers: LayerItem[]; x?: number; y?: number; w?: number; depth?: number; thick?: number; gap?: number; explode?: At; at?: At }) {
  const t = useVideo(); const start = useStart(at, 100); const ex = useStart(explode, 1e6);
  const open = useProgress(ex, tokens.motion.duration.slow, 'standard');
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {layers.map((l, i) => <Slab key={i} l={l} i={i} x={x} y={y - i * (thick + gap + open * 40)} w={w} depth={depth} thick={thick} start={startOf(t, l.cue, start + i * t.ms(tokens.motion.stagger * 3))} />)}
    </div>
  );
}
function Slab({ l, i, x, y, w, depth, thick, start }: { l: LayerItem; i: number; x: number; y: number; w: number; depth: number; thick: number; start: number }) {
  const t = useVideo(); const s = useSpring(start, 'pop'); const p = Math.min(1, Math.max(0, s));
  const dy = (1 - p) * -60; const g = slab(x, y + dy, w, depth, thick);
  const top = l.highlight ? t.c.accent : t.c.surface; const side = l.highlight ? t.c.accent : t.c.surface2;
  const sw = tokens.stroke.thin;
  return (
    <>
      <Stage>
        <g opacity={Math.min(1, p * 2)} strokeLinejoin="round">
          <path d={g.left} fill={side} stroke={t.c.ink} strokeWidth={sw} />
          <path d={g.right} fill={l.highlight ? t.c.accent : t.c.line} stroke={t.c.ink} strokeWidth={sw} />
          <path d={g.top} fill={top} stroke={t.c.ink} strokeWidth={sw} />
          <path d={`M ${g.anchor.x + 12} ${g.anchor.y} H ${g.anchor.x + 70}`} stroke={l.highlight ? t.c.accent : t.c.ink3} strokeWidth={sw} strokeLinecap="round" />
        </g>
      </Stage>
      <Label x={g.anchor.x + 86} y={g.anchor.y} text={l.sub ? `${l.label}` : l.label} tone={l.highlight ? 'accent' : 'ink'} size="label" opacity={p} />
      {l.sub && <Label x={g.anchor.x + 86} y={g.anchor.y + 40} text={l.sub} tone="muted" opacity={p} />}
    </>
  );
}

// ---------- SignalWave ----------
/** Animated waveform. Draws in left → right, then scrolls at `speed` cycles/s. compare = a second, muted wave behind. */
export function SignalWave({ kind = 'sine', compare, x = 160, y = 540, w = 1600, amp = 140, cycles = 3, speed = 0.5, label, axis = true, accent = true, at }: { kind?: WaveKind; compare?: WaveKind; x?: number; y?: number; w?: number; amp?: number; cycles?: number; speed?: number; label?: string; axis?: boolean; accent?: boolean; at?: At }) {
  const t = useVideo(); const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const start = useStart(at, 100); const draw = useProgress(start, tokens.motion.duration.draw * 1.5, 'draw');
  const phase = Math.max(0, frame - start) / fps * speed;
  const d = wavePath(kind, { x, y, w, amp, cycles, phase: -phase });
  return (
    <>
      <Stage>
        <defs><clipPath id={`wv-${x}-${y}`}><rect x={x - 10} y={y - amp - 20} width={(w + 20) * draw} height={amp * 2 + 40} /></clipPath></defs>
        {axis && <path d={`M ${x} ${y} H ${x + w * draw}`} stroke={t.c.line} strokeWidth={tokens.stroke.thin} strokeLinecap="round" />}
        <g clipPath={`url(#wv-${x}-${y})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {compare && <path d={wavePath(compare, { x, y, w, amp: amp * 0.8, cycles, phase: -phase })} stroke={t.c.ink3} strokeWidth={tokens.stroke.base} strokeDasharray="2 14" />}
          <path d={d} stroke={accent ? t.c.accent : t.c.ink} strokeWidth={tokens.stroke.bold} />
        </g>
      </Stage>
      {label && <Label x={x} y={y - amp - 56} text={label} tone="muted" size="label" opacity={draw} />}
    </>
  );
}

// ---------- Flow network (Circuit, Pipes) ----------
export type FlowPath = { points: Pt[]; highlight?: boolean; cue?: string; reverse?: boolean };
export type FlowPart = { icon: string; x: number; y: number; size?: number; label?: string; labelDx?: number; labelDy?: number; cue?: string };
/** Wires or pipes that draw in, then carry moving current dots / fluid dashes. Parts (icons) sit on the lines. */
export function Flow({ kind = 'wire', paths, parts = [], flow = true, speed = 160, at }: { kind?: 'wire' | 'pipe'; paths: FlowPath[]; parts?: FlowPart[]; flow?: boolean | At; speed?: number; at?: At }) {
  const t = useVideo(); const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const start = useStart(at, 100); const flowAt = useStart(typeof flow === 'boolean' ? undefined : flow, 0);
  const flowStart = typeof flow === 'boolean' ? start + t.ms(tokens.motion.duration.draw) : flowAt;
  const flowing = flow !== false && frame >= flowStart; const fo = Math.min(1, Math.max(0, (frame - flowStart) / t.ms(300)));
  return (
    <>
      <Stage>
        {paths.map((p, i) => {
          const pl = polyline(p.points); const ps = startOf(t, p.cue, start + i * t.ms(tokens.motion.stagger * 2));
          const dp = Math.min(1, Math.max(0, (frame - ps) / t.ms(tokens.motion.duration.draw))); const e = t.ease.draw(dp);
          const off = ((frame - flowStart) / fps) * speed * (p.reverse ? 1 : -1);
          if (kind === 'pipe') {
            return (
              <g key={i} fill="none" strokeLinejoin="round" strokeLinecap="butt">
                <path d={pl.d} stroke={t.c.ink} strokeWidth={30} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - e} />
                <path d={pl.d} stroke={t.c.bg} strokeWidth={20} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - e} />
                {flowing && <path d={pl.d} stroke={p.highlight === false ? t.c.ink3 : t.c.accent} strokeWidth={10} strokeDasharray="22 18" strokeDashoffset={off} opacity={fo} />}
              </g>
            );
          }
          const n = Math.max(2, Math.floor(pl.length / 56));
          return (
            <g key={i}>
              <path d={pl.d} fill="none" stroke={p.highlight ? t.c.accent : t.c.ink} strokeWidth={tokens.stroke.base} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - e} />
              {flowing && Array.from({ length: n }, (_, k) => {
                const dist = (((k / n) * pl.length - off) % pl.length + pl.length) % pl.length; const q = pl.at(dist);
                return <circle key={k} cx={q.x} cy={q.y} r={7} fill={t.c.accent} opacity={fo} />;
              })}
            </g>
          );
        })}
      </Stage>
      {parts.map((pt, i) => <FlowPartView key={i} pt={pt} start={startOf(t, pt.cue, start + t.ms(tokens.motion.duration.draw * 0.6) + i * t.ms(tokens.motion.stagger * 2))} />)}
    </>
  );
}
function FlowPartView({ pt, start }: { pt: FlowPart; start: number }) {
  const t = useVideo(); const s = useSpring(start, 'pop'); const size = pt.size ?? 120;
  return (
    <>
      <div style={{ position: 'absolute', left: t.px(pt.x - size / 2 - 8), top: t.px(pt.y - size / 2 - 8), width: t.px(size + 16), height: t.px(size + 16), background: t.c.bg, borderRadius: t.px(tokens.radius.md), transform: `scale(${s})`, opacity: Math.min(1, s * 2) }} />
      <div style={{ transform: `scale(${s})`, transformOrigin: `${t.px(pt.x)}px ${t.px(pt.y)}px`, position: 'absolute', inset: 0 }}>
        <Icon name={pt.icon} x={pt.x} y={pt.y} size={size} draw={false} at={-5000} />
      </div>
      {pt.label && <Label x={pt.x + (pt.labelDx ?? 0)} y={pt.y + (pt.labelDy ?? size / 2 + 40)} text={pt.label} align="center" w={360} opacity={Math.min(1, s)} backed />}
    </>
  );
}
export const Circuit = (p: Omit<Parameters<typeof Flow>[0], 'kind'>) => <Flow {...p} kind="wire" />;
export const Pipes = (p: Omit<Parameters<typeof Flow>[0], 'kind'>) => <Flow {...p} kind="pipe" />;

// ---------- CrossSection ----------
export type Ring = { label: string; highlight?: boolean; cue?: string };
/** Concentric layers (cable, pipe wall, Earth, battery cell). rings[0] = outermost. Leaders fan out to labels on the right. */
export function CrossSection({ rings, x = 640, y = 540, r = 320, shape = 'circle', at }: { rings: Ring[]; x?: number; y?: number; r?: number; shape?: 'circle' | 'square'; at?: At }) {
  const t = useVideo(); const start = useStart(at, 100); const frame = useCurrentFrame();
  const n = rings.length; const labelX = x + r + 200; const step = Math.min(110, (r * 2) / n);
  return (
    <>
      <Stage>
        {rings.map((ring, i) => {
          const rr = r * (1 - i / n); const s0 = startOf(t, ring.cue, start + i * t.ms(tokens.motion.stagger * 3));
          const p = t.ease.enter(Math.min(1, Math.max(0, (frame - s0) / t.ms(tokens.motion.duration.slow))));
          const fill = ring.highlight ? t.c.accent : i % 2 ? t.c.surface2 : t.c.surface;
          const ly = y - ((n - 1) / 2) * step + i * step; const ax = x + rr * 0.72, ay = y - rr * 0.69 + (rr / r) * 0;
          const ex = x + (r * (1 - (i + 0.5) / n)) * Math.cos(-0.35 + i * 0.16), ey = y + (r * (1 - (i + 0.5) / n)) * Math.sin(-0.35 + i * 0.16);
          return (
            <g key={i} opacity={p}>
              {shape === 'circle' ? <circle cx={x} cy={y} r={rr * (0.85 + 0.15 * p)} fill={fill} stroke={t.c.ink} strokeWidth={tokens.stroke.thin} />
                : <rect x={x - rr} y={y - rr} width={rr * 2} height={rr * 2} rx={tokens.radius.md} fill={fill} stroke={t.c.ink} strokeWidth={tokens.stroke.thin} />}
              <circle cx={ex} cy={ey} r={6} fill={ring.highlight ? t.c.onAccent : t.c.ink} opacity={p} />
              <path d={`M ${ex} ${ey} L ${labelX - 120} ${ly} H ${labelX - 24}`} fill="none" stroke={ring.highlight ? t.c.accent : t.c.ink3} strokeWidth={tokens.stroke.hair + 1} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
              {void ax}{void ay}
            </g>
          );
        })}
      </Stage>
      {rings.map((ring, i) => {
        const ly = y - ((n - 1) / 2) * step + i * step; const s0 = startOf(t, ring.cue, start + i * t.ms(tokens.motion.stagger * 3));
        const p = Math.min(1, Math.max(0, (frame - s0 - t.ms(300)) / t.ms(tokens.motion.duration.base)));
        return <Label key={i} x={labelX} y={ly} text={ring.label} size="label" tone={ring.highlight ? 'accent' : 'ink'} opacity={p} />;
      })}
    </>
  );
}

// ---------- Cutaway ----------
/** A closed casing (labelled) whose front panel wipes away to show what is inside (icons with labels). */
export function Cutaway({ title, parts, x = 960, y = 560, w = 1100, h = 560, at, open: openAt }: { title?: string; parts: Array<{ icon: string; label?: string; highlight?: boolean }>; x?: number; y?: number; w?: number; h?: number; at?: At; open?: At }) {
  const t = useVideo(); const start = useStart(at, 100); const os = useStart(openAt, 900);
  const shell = useProgress(start, tokens.motion.duration.slow, 'enter');
  const open = useProgress(os, tokens.motion.duration.draw, 'standard');
  const L = x - w / 2, T = y - h / 2; const cols = Math.min(parts.length, 4); const rows = Math.ceil(parts.length / cols);
  const cw = w / cols, rh = h / rows; const iconSize = Math.min(cw, rh) * 0.5;
  return (
    <>
      {parts.map((p, i) => {
        const cx = L + cw * (i % cols) + cw / 2, cy = T + rh * Math.floor(i / cols) + rh / 2 - 20;
        return (
          <React.Fragment key={i}>
            <Icon name={p.icon} x={cx} y={cy} size={iconSize} draw={false} accent={!!p.highlight || undefined} tone="ink" at={-5000} />
            {p.label && <Label x={cx} y={cy + iconSize / 2 + 34} text={p.label} align="center" w={cw - 20} tone={p.highlight ? 'accent' : 'ink'} />}
          </React.Fragment>
        );
      })}
      <Stage>
        <defs>
          <pattern id="cut-hatch" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="18" stroke={t.c.line} strokeWidth="6" /></pattern>
          <clipPath id="cut-panel"><polygon points={`${L + w * open * 1.4} ${T}, ${L + w + 4} ${T}, ${L + w + 4} ${T + h}, ${L + w * open * 1.4 - h * 0.4 * (open > 0 ? 1 : 0)} ${T + h}`} /></clipPath>
        </defs>
        <g clipPath="url(#cut-panel)" opacity={shell}>
          <rect x={L} y={T} width={w} height={h} rx={tokens.radius.lg} fill={t.c.surface} />
          <rect x={L} y={T} width={w} height={h} rx={tokens.radius.lg} fill="url(#cut-hatch)" />
        </g>
        <rect x={L} y={T} width={w} height={h} rx={tokens.radius.lg} fill="none" stroke={t.c.ink} strokeWidth={tokens.stroke.base} opacity={shell} />
        {open > 0 && open < 1 && <line x1={L + w * open * 1.4} y1={T} x2={L + w * open * 1.4 - h * 0.4} y2={T + h} stroke={t.c.accent} strokeWidth={tokens.stroke.base} strokeLinecap="round" />}
      </Stage>
      {title && <Label x={L} y={T - 50} text={title} size="label" tone="muted" opacity={shell} />}
    </>
  );
}

// ---------- Split (before / after) ----------
export type SplitSide = { title: string; icon?: string; value?: string; text?: string };
/** Two halves; the divider draws top → bottom, then each side rises in. The right side is the 'after' (accent). */
export function Split({ left, right, at, y = 140, h = 800 }: { left: SplitSide; right: SplitSide; at?: At; y?: number; h?: number }) {
  const t = useVideo(); const start = useStart(at, 100);
  const div = useProgress(start, tokens.motion.duration.draw, 'draw');
  const W = t.width / t.s; const mid = W / 2;
  return (
    <>
      <Stage><path d={`M ${mid} ${y} V ${y + h * div}`} stroke={t.c.ink} strokeWidth={tokens.stroke.base} strokeLinecap="round" /></Stage>
      <SplitHalf s={left} cx={mid / 2 + 20} y={y} h={h} start={start + t.ms(400)} tone="ink" />
      <SplitHalf s={right} cx={mid + mid / 2 - 20} y={y} h={h} start={start + t.ms(900)} tone="accent" />
    </>
  );
}
function SplitHalf({ s, cx, y, h, start, tone }: { s: SplitSide; cx: number; y: number; h: number; start: number; tone: 'ink' | 'accent' }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.slow, 'enter'); const rise = (1 - p) * 40;
  const col = tone === 'accent' ? t.c.accentText : t.c.ink;
  return (
    <div style={{ position: 'absolute', left: t.px(cx - 400), width: t.px(800), top: t.px(y + rise), height: t.px(h), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: t.space(4), opacity: p }}>
      <div style={{ ...t.text('label'), color: tone === 'accent' ? t.c.accentText : t.c.ink2 }}>{s.title}</div>
      {s.icon && <Icon name={s.icon} size={220} inline draw={false} accent={tone === 'accent'} at={-5000} />}
      {s.value && <div style={{ ...t.text('numberS'), color: col }}>{s.value}</div>}
      {s.text && <div style={{ ...t.text('h3'), color: t.c.ink, textAlign: 'center', maxWidth: t.px(680) }}>{s.text}</div>}
    </div>
  );
}

// ---------- ZoomIn ----------
/** Main object; a focus ring appears on a detail, connector tangents draw, and an inset circle grows with the detail enlarged. */
export function ZoomIn({ icon, x = 560, y = 560, size = 420, focus = { dx: 60, dy: -40, r: 50 }, zoomIcon, to = { x: 1340, y: 500, r: 260 }, label, at }: { icon: string; x?: number; y?: number; size?: number; focus?: { dx: number; dy: number; r: number }; zoomIcon: string; to?: { x: number; y: number; r: number }; label?: string; at?: At }) {
  const t = useVideo(); const start = useStart(at, 100);
  const ring = useProgress(start + t.ms(500), tokens.motion.duration.base, 'enter');
  const lines = useProgress(start + t.ms(800), tokens.motion.duration.slow, 'draw');
  const grow = useSpring(start + t.ms(1100), 'pop');
  const a = { x: x + focus.dx, y: y + focus.dy, r: focus.r }; const b = { ...to, r: to.r * Math.max(0.01, grow) };
  const tg = tangents(a, { ...to });
  return (
    <>
      <Icon name={icon} x={x} y={y} size={size} at={at} />
      <Stage>
        {tg.map(([p, q], i) => <path key={i} d={`M ${p.x} ${p.y} L ${q.x} ${q.y}`} stroke={t.c.ink3} strokeWidth={tokens.stroke.thin} strokeDasharray="10 10" pathLength={1} opacity={lines} strokeLinecap="round" />)}
        <circle cx={a.x} cy={a.y} r={a.r} fill="none" stroke={t.c.accent} strokeWidth={tokens.stroke.base} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ring} />
        <circle cx={b.x} cy={b.y} r={b.r} fill={t.c.surface} stroke={t.c.accent} strokeWidth={tokens.stroke.base} />
      </Stage>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${Math.max(0.01, grow)})`, transformOrigin: `${t.px(to.x)}px ${t.px(to.y)}px`, opacity: Math.min(1, grow * 1.5) }}>
        <Icon name={zoomIcon} x={to.x} y={to.y} size={to.r * 1.15} draw={false} at={-5000} />
      </div>
      {label && <Label x={to.x} y={to.y + to.r + 50} text={label} align="center" size="label" w={700} opacity={Math.min(1, grow)} />}
    </>
  );
}
