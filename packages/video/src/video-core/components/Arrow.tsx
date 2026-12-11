import React from 'react';
import { AbsoluteFill } from 'remotion';
import tokens from '../tokens.ts';
import { curve, type Pt } from '../geometry.ts';
import { useVideo, useProgress, useStart, type At } from '../context.tsx';

/** SVG arrow head (open chevron) at `tip`, pointing along `dir`. */
export function Head({ tip, dir, size, color, width, opacity = 1 }: { tip: Pt; dir: Pt; size: number; color: string; width: number; opacity?: number }) {
  const a = Math.atan2(dir.y, dir.x); const s = 0.5;
  const p1 = { x: tip.x - size * Math.cos(a - s), y: tip.y - size * Math.sin(a - s) };
  const p2 = { x: tip.x - size * Math.cos(a + s), y: tip.y - size * Math.sin(a + s) };
  return <path d={`M ${p1.x} ${p1.y} L ${tip.x} ${tip.y} L ${p2.x} ${p2.y}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" opacity={opacity} />;
}

/** Path that draws itself; the head rides the tip. Points in 1080-reference px. */
export function DrawnArrow({ from, to, bend = 0, progress, color, width, head = true, dashed = false }: { from: Pt; to: Pt; bend?: number; progress: number; color: string; width: number; head?: boolean; dashed?: boolean }) {
  const t = useVideo();
  const g = curve({ x: t.px(from.x), y: t.px(from.y) }, { x: t.px(to.x), y: t.px(to.y) }, bend);
  if (progress <= 0) return null;
  const tt = g.tAt(progress); const tip = g.at(tt); const dir = g.tan(Math.max(0.001, tt));
  const hs = Math.max(t.px(18), width * 3.2);
  return (
    <g>
      <path d={g.d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round"
        strokeDasharray={dashed ? `${width * 2} ${width * 2.5}` : `${g.length} ${g.length}`}
        strokeDashoffset={dashed ? 0 : g.length * (1 - progress)}
        style={dashed ? { clipPath: undefined } : undefined}
        opacity={dashed ? Math.min(1, progress * 3) : 1} />
      {head && <Head tip={tip} dir={dir} size={hs} color={color} width={width} opacity={Math.min(1, progress * 4)} />}
    </g>
  );
}

/** Standalone arrow layer (full-frame SVG). */
export function Arrow({ from, to, bend = 0.15, tone = 'ink', weight = 'base', at, ms = tokens.motion.duration.draw }: { from: Pt; to: Pt; bend?: number; tone?: 'ink' | 'accent' | 'muted'; weight?: keyof typeof tokens.stroke; at?: At; ms?: number }) {
  const t = useVideo(); const start = useStart(at, 0); const p = useProgress(start, ms, 'draw');
  const color = tone === 'accent' ? t.c.accent : tone === 'muted' ? t.c.ink3 : t.c.ink;
  return (
    <AbsoluteFill>
      <svg width={t.width} height={t.height} style={{ overflow: 'visible' }}>
        <DrawnArrow from={from} to={to} bend={bend} progress={p} color={color} width={t.px(tokens.stroke[weight])} />
      </svg>
    </AbsoluteFill>
  );
}
