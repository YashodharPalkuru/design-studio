// Signature scene transitions. Pure maths (no React) so Node tests can check every frame.
//
// A transition is split into two halves with no overlap between scenes: the outgoing scene plays the `out`
// half over its last frames, the incoming scene plays the `in` half over its first frames. Cover-style moves
// (dotWipe, iris, lineWipe) fully hide the frame at the cut, so the swap is never visible.
// Timing and curves come from tokens.ts (motion.duration / motion.ease). Style: calm, flat, graphic.
import tokens, { type EaseName } from '../tokens.ts';

export const TRANSITIONS = ['fade', 'cut', 'dotWipe', 'iris', 'lineWipe', 'pan', 'zoomThrough', 'whip', 'push', 'tear'] as const;
export type TransitionName = (typeof TRANSITIONS)[number];
export type Phase = 'out' | 'in';

type Spec = { half: number; out: EaseName; in: EaseName; about: string };
const d = tokens.motion.duration;
/** Half length in ms (each side of the cut) and the token ease per side. */
export const TRANSITION_SPEC: Record<TransitionName, Spec> = {
  fade: { half: d.base, out: 'exit', in: 'enter', about: 'Opacity dip through the ground. Default; quiet.' },
  cut: { half: 0, out: 'linear', in: 'linear', about: 'Hard cut. For a beat, a punchline, or a list.' },
  dotWipe: { half: 500, out: 'draw', in: 'draw', about: 'Dot-grid dots swell diagonally to a solid ink frame, then shrink away. Chapter change.' },
  iris: { half: 450, out: 'draw', in: 'draw', about: 'Scene closes to the one red dot, next scene opens from it. "Zoom into the idea".' },
  lineWipe: { half: d.base + 50, out: 'draw', in: 'draw', about: 'A red line sweeps left to right, clearing the frame; a second sweep lays down the next scene.' },
  pan: { half: d.base + 50, out: 'exit', in: 'enter', about: 'Camera pans right along the ground. Next step in a sequence (timeline, pipeline).' },
  zoomThrough: { half: d.base, out: 'exit', in: 'enter', about: 'Push through the frame into the next scene. Going one level deeper.' },
  whip: { half: 200, out: 'exit', in: 'enter', about: 'Whip pan with motion blur: the frame streaks left and the next one lands. "Meanwhile", a jump in place or time.' },
  push: { half: d.base, out: 'standard', in: 'standard', about: 'The next scene pushes the old one up and out, like the next sheet of paper. Next item in a list or stack.' },
  tear: { half: 520, out: 'draw', in: 'draw', about: 'A torn sheet of paper is pulled across the frame and away. Chapter change on paper grounds; history.' },
};

/** What a scene looks like at progress p (0..1, already eased) of one half. */
export type TransitionFrame = {
  opacity: number;
  /** Translate as a fraction of frame width. */
  tx: number;
  scale: number;
  /** Translate as a fraction of frame height. */
  ty?: number;
  /** Horizontal motion blur, as a fraction of frame width (whip). */
  blur?: number;
  /** CSS clip-path for the scene content, if any. Uses % so it works at any size. */
  clip?: string;
  /** Overlay drawn above the content. amount 0..1; position along x (0..1) for the line. */
  cover?: { kind: 'dots'; amount: number } | { kind: 'dot'; r: number } | { kind: 'line'; x: number } | { kind: 'tear'; x: number };
};

const IDENTITY: TransitionFrame = { opacity: 1, tx: 0, scale: 1 };
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** CSS circle() % is of sqrt(w²+h²)/√2, so the half-diagonal is 70.7% for any frame shape. 71 just covers the corners. */
const IRIS_MAX = 71;

/**
 * Pure frame for a transition half. `p` is the eased progress of that half:
 * out: 0 = scene untouched, 1 = the cut. in: 0 = the cut, 1 = scene settled.
 */
export function transitionFrame(name: TransitionName, phase: Phase, p: number): TransitionFrame {
  p = clamp01(p);
  const k = phase === 'out' ? p : 1 - p; // 0 = scene fully shown, 1 = at the cut
  switch (name) {
    case 'cut': return IDENTITY;
    case 'fade': return { ...IDENTITY, opacity: 1 - k };
    case 'dotWipe': return { ...IDENTITY, cover: { kind: 'dots', amount: k } };
    case 'iris': {
      // Circle radius in % of frame; the last 10% of the way it is a dot, drawn by the cover.
      const r = (1 - k) * IRIS_MAX;
      return { ...IDENTITY, clip: `circle(${r.toFixed(3)}% at 50% 50%)`, cover: { kind: 'dot', r: k > 0 && k < 1 ? dotRadius(k) : k >= 1 ? 1 : 0 } };
    }
    case 'lineWipe': {
      // out: line travels 0→1, everything left of it is cleared. in: line travels 0→1 again, revealing the new scene behind it.
      const x = p;
      const clip = phase === 'out' ? `inset(0 0 0 ${(x * 100).toFixed(3)}%)` : `inset(0 ${((1 - x) * 100).toFixed(3)}% 0 0)`;
      return { ...IDENTITY, clip, cover: x > 0 && x < 1 ? { kind: 'line', x } : undefined };
    }
    case 'pan': return { ...IDENTITY, opacity: 1 - k, tx: (phase === 'out' ? -0.22 * k : 0.22 * k) + 0 };
    // Whip: no fade (the blur hides the cut); the old frame streaks left, the new one arrives from the right.
    case 'whip': return { ...IDENTITY, tx: k === 0 ? 0 : phase === 'out' ? -1.05 * k : 1.05 * k, blur: 0.06 * Math.sin(Math.PI * Math.min(1, k * 1.15)) + 0.02 * k };
    case 'push': return { ...IDENTITY, ty: k === 0 ? 0 : phase === 'out' ? -0.5 * k : 0.5 * k, opacity: phase === 'out' ? 1 - k * k : 1 - k };
    // Tear: the sheet's leading edge travels from off the left (x = -0.15) to past the right (1.15) on the way out and
    // covers the frame at the cut; on the way in its trailing edge follows, uncovering the next scene.
    case 'tear': return { ...IDENTITY, cover: { kind: 'tear', x: phase === 'out' ? -0.15 + 1.3 * p : 1.15 + 1.3 * p } };
    case 'zoomThrough': return { ...IDENTITY, opacity: 1 - k, scale: phase === 'out' ? 1 + 0.6 * k : 1 - 0.12 * k };
  }
}

/** Red dot size (0..1 of its full radius) during an iris: grows in as the circle closes, holds at the cut. */
export function dotRadius(k: number) { return clamp01((k - 0.55) / 0.35); }

/**
 * Dot cover: one dot per ground-grid cell; each swells after a diagonal delay (top-left first).
 * Returns radius as a fraction of the cell. >= SQRT1_2 means the cell is fully covered.
 */
export const DOT_SPREAD = 0.45; // share of the half spent on the diagonal delay
export function dotCell(amount: number, col: number, row: number, cols: number, rows: number) {
  const delay = ((col + row) / Math.max(1, cols + rows - 2)) * DOT_SPREAD;
  const local = clamp01((amount - delay) / (1 - DOT_SPREAD));
  return local * 0.75; // 0.75 > 0.7071: neighbouring dots overlap, no gaps at amount 1
}

/** Frames each half lasts at fps. */
export const halfFrames = (name: TransitionName, fps: number) => {
  const ms = TRANSITION_SPEC[name].half; return ms <= 0 ? 0 : Math.max(1, Math.round((ms * fps) / 1000));
};
