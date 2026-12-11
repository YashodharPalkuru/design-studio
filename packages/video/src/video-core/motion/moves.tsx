// Signature in-scene moves. Each one reads motion tokens only and starts at a voice cue or a delay (`at`).
//   Reveal    text/blocks rise through a mask (the channel's default entry)
//   PopIn     spring pop with a small overshoot (nodes, chips, icons)
//   DrawOn    any SVG path draws on along its length (connectors, outlines, underlines)
//   Spotlight the frame dims to the ground colour except one box, which gets a red outline
//   Mark      a red marker line wipes under a word (or a soft red fill behind it)
//   Stagger   helper: gives children consecutive start times
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo, useProgress, useSpring, useStart, type At } from '../context.tsx';
import { useBox, type Box } from '../components/layout.tsx';
import { maskRise, popScale, spotlightDim } from './moves-math.ts';

export function Reveal({ at, ms = tokens.motion.duration.slow, children, style }: { at?: At; ms?: number; children: React.ReactNode; style?: React.CSSProperties }) {
  const start = useStart(at); const p = useProgress(start, ms, 'enter');
  return (
    <span style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: '0.12em', marginBottom: '-0.12em', verticalAlign: 'bottom', ...style }}>
      <span style={{ display: 'inline-block', transform: `translateY(${maskRise(p)}%)` }}>{children}</span>
    </span>
  );
}

export function PopIn({ at, children, origin = '50% 50%', style }: { at?: At; children: React.ReactNode; origin?: string; style?: React.CSSProperties }) {
  const start = useStart(at); const s = useSpring(start, 'pop');
  return <div style={{ transform: `scale(${popScale(s)})`, transformOrigin: origin, opacity: Math.min(1, s * 3), ...style }}>{children}</div>;
}

/** Draws an SVG path. d is in 1080-reference px; uses pathLength=1 so no measuring is needed. */
export function DrawOn({ d, at, ms = tokens.motion.duration.draw, tone = 'ink', weight = 'base', dashed = false }: { d: string; at?: At; ms?: number; tone?: 'ink' | 'accent' | 'muted'; weight?: keyof typeof tokens.stroke; dashed?: boolean }) {
  const t = useVideo(); const start = useStart(at); const p = useProgress(start, ms, 'draw'); const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const color = tone === 'accent' ? t.c.accent : tone === 'muted' ? t.c.lineStrong : t.c.ink;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width={t.width} height={t.height} viewBox={`0 0 ${t.width / t.s} ${t.height / t.s}`} style={{ position: 'absolute', inset: 0 }}>
        {dashed && <defs><mask id={`draw${id}`}><path d={d} pathLength={1} stroke="#fff" fill="none" strokeWidth={tokens.stroke[weight] * 4} strokeDasharray="1 1" strokeDashoffset={1 - p} /></mask></defs>}
        <path d={d} pathLength={dashed ? undefined : 1} fill="none" stroke={color} strokeWidth={tokens.stroke[weight]} strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray={dashed ? `${tokens.stroke[weight] * 3} ${tokens.stroke[weight] * 3}` : '1 1'} strokeDashoffset={dashed ? 0 : 1 - p} mask={dashed ? `url(#draw${id})` : undefined} />
      </svg>
    </AbsoluteFill>
  );
}

/** Dim everything but `box` (1080-reference px). `until` (ms or cue) fades it back out. */
export function Spotlight({ box, at, until, radius = tokens.radius.md }: { box: Required<Box>; at?: At; until?: At; radius?: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at);
  const untilF = useStart(until ?? 0); const end = until == null ? Infinity : untilF; const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const p = useProgress(start, tokens.motion.duration.slow, 'standard');
  const q = Number.isFinite(end) ? t.ease.standard(Math.min(1, Math.max(0, (frame - end) / t.ms(tokens.motion.duration.base)))) : 0;
  const b = useBox(box); const r = t.px(radius); const pad = t.px(tokens.space[2]);
  const x = b.x - pad, y = b.y - pad, w = b.w + 2 * pad, h = b.h + 2 * pad;
  const dim = spotlightDim(p, q);
  if (dim <= 0) return null;
  const outline = `M ${x + r} ${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} H ${x + r} A ${r} ${r} 0 0 1 ${x} ${y + h - r} V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0 }}>
        <defs><mask id={`spot${id}`}><rect width={t.width} height={t.height} fill="#fff" /><path d={outline} fill="#000" /></mask></defs>
        <rect width={t.width} height={t.height} fill={t.c.bg} opacity={dim * 0.82} mask={`url(#spot${id})`} />
        <path d={outline} pathLength={1} fill="none" stroke={t.c.accent} strokeWidth={t.px(tokens.stroke.thin)} strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={1 - q} />
      </svg>
    </AbsoluteFill>
  );
}

/** Marker under (or behind) inline text. Wraps a word or phrase. */
export function Mark({ at, children, kind = 'under', ms = tokens.motion.duration.slow }: { at?: At; children: React.ReactNode; kind?: 'under' | 'fill'; ms?: number }) {
  const t = useVideo(); const start = useStart(at); const p = useProgress(start, ms, 'draw');
  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      <span style={{
        position: 'absolute', left: kind === 'fill' ? '-0.12em' : 0, bottom: kind === 'fill' ? '0.02em' : '-0.06em', height: kind === 'fill' ? '1.05em' : '0.14em',
        width: `calc(${(p * 100).toFixed(2)}% + ${kind === 'fill' ? 0.24 * p : 0}em)`, background: kind === 'fill' ? t.c.accentSoft : t.c.accent, borderRadius: t.px(tokens.radius.sm / 2), zIndex: 0,
      }} />
      <span style={{ position: 'relative', zIndex: 1 }}>{children}</span>
    </span>
  );
}

/** Children get `at` = start + i × stagger (ms). Children must accept an `at` prop. */
export function Stagger({ at = 0, step = tokens.motion.stagger, children }: { at?: number; step?: number; children: React.ReactNode }) {
  return <>{React.Children.map(children, (c, i) => (React.isValidElement(c) ? React.cloneElement(c as React.ReactElement<{ at?: At }>, { at: at + i * step }) : c))}</>;
}
