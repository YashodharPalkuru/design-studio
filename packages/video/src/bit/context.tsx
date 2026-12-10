import React, { createContext, useContext, useMemo } from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import tokens, { type Lang, type Mode, type SpringName } from './tokens.ts';
import { buildBitTheme, type BitTheme } from './theme.ts';

type Ctx = BitTheme & { cues: Record<string, number>; words: Array<{ start: number; end: number }> };
const BitCtx = createContext<Ctx | null>(null);

/** Theme for every Bit Explorer component. cues = frame (relative to scene start) of each voice cue in this scene; words = spoken word times (s) for lip flap. */
export function BitProvider({ mode = 'light', lang = 'en', cues = {}, words, children }: { mode?: Mode; lang?: Lang; cues?: Record<string, number>; words?: Array<{ start: number; end: number }>; children: React.ReactNode }) {
  const { width, height, fps } = useVideoConfig();
  const parent = useContext(BitCtx);
  const value = useMemo(() => ({ ...buildBitTheme({ mode, lang, width, height, fps }), cues: { ...(parent?.cues || {}), ...cues }, words: words ?? parent?.words ?? [] }), [mode, lang, width, height, fps, cues, words, parent]);
  return <BitCtx.Provider value={value}>{children}</BitCtx.Provider>;
}

export function useBit(): Ctx {
  const v = useContext(BitCtx);
  if (!v) throw new Error('Wrap Bit Explorer components in <BitProvider>');
  return v;
}

/** Start frame for an element: a voice cue id (string) wins, else a delay in ms, else 0. */
export type At = string | number | undefined;
export function useStart(at: At, fallbackMs = 0): number {
  const t = useBit();
  if (typeof at === 'string') return t.cues[at] ?? t.ms(fallbackMs);
  return t.ms(typeof at === 'number' ? at : fallbackMs);
}

/** Eased 0..1 progress of a step starting at `start` frames lasting `ms`. */
export function useProgress(start: number, ms: number = tokens.motion.duration.base, ease: keyof typeof tokens.motion.ease = 'enter') {
  const frame = useCurrentFrame(); const t = useBit();
  const d = t.ms(ms); if (d <= 0) return frame >= start ? 1 : 0;
  return t.ease[ease](Math.min(1, Math.max(0, (frame - start) / d)));
}

/** Spring 0..1(+overshoot) from token config. */
export function useSpring(start: number, name: SpringName = 'pop') {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  return spring({ frame: frame - start, fps, config: tokens.motion.spring[name] });
}

/** Standard entry: fade + rise. Returns a style object. */
export function useEnter(start: number, { rise = tokens.motion.rise, ms = tokens.motion.duration.slow as number } = {}) {
  const t = useBit(); const p = useProgress(start, ms, 'enter');
  return { opacity: p, transform: `translateY(${(1 - p) * t.px(rise)}px)` } as const;
}
