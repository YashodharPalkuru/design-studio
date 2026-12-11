// Shared glue for the GPS scenes: a 1920x1080 reference stage, start-frame resolution, number style and a kicker.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import tokens from '../tokens.ts';
import { useBit, useEnter, type At } from '../context.tsx';
import { Ground } from '../components/basics.tsx';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** Layout box of every GPS scene: 1920x1080 reference px, scaled to the frame (16:9 only). */
export const STAGE = { w: 1920, h: 1080, margin: 120 } as const;

/** Start frame of a cue: a voice cue id (string) or a delay in ms (number); `fallback` (frames) when unset. */
export function frameOf(t: { cues: Record<string, number>; ms: (ms: number) => number }, at: At, fallback: number): number {
  if (typeof at === 'string') return t.cues[at] ?? fallback;
  if (typeof at === 'number') return t.ms(at);
  return fallback;
}

/** Dot ground + a 1920x1080 stage scaled to the frame. Children are laid out in reference px. */
export function Stage({ children }: { children?: React.ReactNode }) {
  const t = useBit();
  return (
    <AbsoluteFill>
      <Ground />
      <div style={{ position: 'absolute', left: 0, top: 0, width: STAGE.w, height: STAGE.h, transform: `scale(${t.s})`, transformOrigin: '0 0', overflow: 'hidden' }}>{children}</div>
    </AbsoluteFill>
  );
}

/** Big-number text: Space Grotesk 600, tabular figures, display tracking (Monodot display-xl). */
export function useNumberStyle(): React.CSSProperties {
  const t = useBit();
  return { fontFamily: t.font.number, fontWeight: tokens.type.number.weight, letterSpacing: `${tokens.type.number.tracking}em`, fontVariantNumeric: 'tabular-nums' };
}

/** Kicker: red dot + Space Mono label. */
export function Kicker({ text, start, style }: { text: string; start: number; style?: React.CSSProperties }) {
  const t = useBit(); const k = useEnter(start);
  return (
    <div style={{ ...t.text('labelS'), color: t.c.ink2, ...k, ...style }}>
      <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 7, background: t.c.accent, marginRight: 16, verticalAlign: 'middle' }} />
      {text}
    </div>
  );
}
