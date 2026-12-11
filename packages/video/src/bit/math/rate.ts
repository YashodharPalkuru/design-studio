// Rate functions for maths motion: unhurried in, unhurried out. t in 0..1 -> 0..1 (thereAndBack returns to 0).
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** Smootherstep (C2): the default for anything moving on its own. */
export const smooth = (t: number) => { t = clamp01(t); return t * t * t * (t * (6 * t - 15) + 10); };
export const linear = (t: number) => clamp01(t);
/** Starts slow, ends at full speed (into a cut or a hit). */
export const rushInto = (t: number) => 2 * smooth(clamp01(t) / 2);
/** Starts at full speed, settles slowly. */
export const rushFrom = (t: number) => 2 * smooth(clamp01(t) / 2 + 0.5) - 1;
/** Out and back, for a nudge or a pulse. */
export const thereAndBack = (t: number) => smooth(clamp01(t) < 0.5 ? 2 * t : 2 * (1 - t));
/** Wiggle around 0 for emphasis, damped. Returns -1..1. */
export const wiggle = (t: number, n = 3) => thereAndBack(t) * Math.sin(clamp01(t) * n * 2 * Math.PI);
export const RATES = { smooth, linear, rushInto, rushFrom, thereAndBack } as const;
export type RateName = keyof typeof RATES;
/** Progress of a window [start, start+dur) at frame f, through a rate function. */
export const span = (f: number, start: number, dur: number, rate: (t: number) => number = smooth) => rate(dur <= 0 ? (f >= start ? 1 : 0) : (f - start) / dur);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
