import React, { createContext, useContext, useMemo } from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import tokens, { type Lang, type Mode, type SpringName } from './tokens.ts';
import { buildTheme, type FontFamilies, type VideoTheme } from './theme.ts';
import type { ColorSet } from './tokens.ts';
import type { GroundName } from './grounds.ts';

type Ctx = VideoTheme & { colors?: Partial<ColorSet>; fonts?: FontFamilies; cues: Record<string, number>; words: Array<{ start: number; end: number }> };
const VideoCtx = createContext<Ctx | null>(null);

/** Theme for every kit component. ground = the scene's background (grounds.ts; sets mode, inherited). colors / fonts = brand palette and font-family overrides (inherited by nested providers). cues = frame (relative to scene start) of each voice cue in this scene; words = spoken word times (s) for lip flap. */
export function VideoProvider({ mode = 'light', ground, lang = 'en', colors, fonts, cues = {}, words, children }: { mode?: Mode; ground?: GroundName; lang?: Lang; colors?: Partial<ColorSet>; fonts?: FontFamilies; cues?: Record<string, number>; words?: Array<{ start: number; end: number }>; children: React.ReactNode }) {
  const { width, height, fps } = useVideoConfig();
  const parent = useContext(VideoCtx);
  const pal = colors ?? parent?.colors;
  const fam = fonts ?? parent?.fonts;
  const gr = ground ?? parent?.ground;
  const value = useMemo(() => ({ ...buildTheme({ mode, lang, width, height, fps, colors: pal, fonts: fam, ground: gr }), colors: pal, fonts: fam, cues: { ...(parent?.cues || {}), ...cues }, words: words ?? parent?.words ?? [] }), [mode, gr, lang, width, height, fps, pal, fam, cues, words, parent]);
  return <VideoCtx.Provider value={value}>{children}</VideoCtx.Provider>;
}

export function useVideo(): Ctx {
  const v = useContext(VideoCtx);
  if (!v) throw new Error('Wrap video kit components in <VideoProvider>');
  return v;
}

/** Start frame for an element: a voice cue id (string) wins, else a delay in ms, else 0. */
export type At = string | number | undefined;
export function useStart(at: At, fallbackMs = 0): number {
  const t = useVideo();
  if (typeof at === 'string') return t.cues[at] ?? t.ms(fallbackMs);
  return t.ms(typeof at === 'number' ? at : fallbackMs);
}

/** Eased 0..1 progress of a step starting at `start` frames lasting `ms`. */
export function useProgress(start: number, ms: number = tokens.motion.duration.base, ease: keyof typeof tokens.motion.ease = 'enter') {
  const frame = useCurrentFrame(); const t = useVideo();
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
  const t = useVideo(); const p = useProgress(start, ms, 'enter');
  return { opacity: p, transform: `translateY(${(1 - p) * t.px(rise)}px)` } as const;
}

