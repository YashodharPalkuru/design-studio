// Frame-based motion. Tokens are in ms; video runs in whole frames.

/** ms -> whole frames at fps (min 1 for any non-zero duration). */
export const frames = (ms, fps) => (ms <= 0 ? 0 : Math.max(1, Math.round((ms * fps) / 1000)));
/** frames -> ms actually shown (after rounding). */
export const msShown = (f, fps) => (f * 1000) / fps;

/** Cubic bezier easing, same maths as CSS cubic-bezier(). */
export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  const solve = (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) { const e = sx(t) - x; const d = dx(t); if (Math.abs(e) < 1e-6) return t; if (Math.abs(d) < 1e-6) break; t -= e / d; }
    let lo = 0, hi = 1; t = x;
    while (lo < hi && hi - lo > 1e-6) { const v = sx(t); if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return t;
  };
  return (x) => (x <= 0 ? 0 : x >= 1 ? 1 : sy(solve(x)));
}

export const easings = (motion) => Object.fromEntries(Object.entries(motion.ease).filter(([k]) => !k.startsWith('$')).map(([k, v]) => [k, bezier(...v)]));

/** Progress 0..1 of a step that starts at `from` and lasts `dur` frames, eased. */
export function progress(frame, from, dur, ease = (x) => x) {
  if (dur <= 0) return frame >= from ? 1 : 0;
  return ease(Math.min(1, Math.max(0, (frame - from) / dur)));
}

/** How long text must hold: min + per-word, in ms. */
export const holdFor = (motion, text) => motion.hold.min + motion.hold['per-word'] * String(text).trim().split(/\s+/).filter(Boolean).length;

/**
 * In / hold / out envelope in frames for a pattern ({in, hold, out} in ms).
 * Returns {inF, holdF, outF, total, opacity(frame), enter(frame), exit(frame)}.
 */
export function envelope(pattern, fps, ease, { hold } = {}) {
  const inF = frames(pattern.in, fps), holdF = frames(hold ?? pattern.hold, fps), outF = frames(pattern.out, fps);
  const total = inF + holdF + outF;
  const enter = (f) => progress(f, 0, inF, ease.enter);
  const exit = (f) => progress(f, inF + holdF, outF, ease.exit);
  return { inF, holdF, outF, total, enter, exit, opacity: (f) => enter(f) * (1 - exit(f)) };
}

/** Frame table for docs/tests: every duration and pattern at each fps. */
export function frameTable(motion) {
  const rows = [];
  const add = (name, ms) => rows.push({ name, ms, ...Object.fromEntries(motion.fps.map((fps) => [fps, frames(ms, fps)])) });
  for (const [k, v] of Object.entries(motion.duration)) add(`duration.${k}`, v);
  for (const [p, o] of Object.entries(motion.pattern)) for (const [k, v] of Object.entries(o)) if (typeof v === 'number' && !k.includes('per')) add(`${p}.${k}`, v);
  return rows;
}
