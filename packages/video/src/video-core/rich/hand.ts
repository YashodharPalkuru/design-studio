// Hand-drawn marks. Pure maths (no React): every shape is an SVG path in 1080-reference px, wobbled by a seeded
// generator so the same seed always draws the same mark (renders are repeatable) and no two marks look stamped.
// The wobble is small on purpose: a steady hand with a marker, not a shaky one.

export type Pt = [number, number];
export type RBox = { x: number; y: number; w: number; h: number };
export const HAND_KINDS = ['circle', 'underline', 'arrow', 'box', 'bracket', 'cross', 'tick', 'scribble'] as const;
export type HandKind = (typeof HAND_KINDS)[number];

/** Small deterministic generator (mulberry32). Returns numbers in [0, 1). */
export function rng(seed: number) {
  let a = (seed | 0) + 0x6d2b79f5;
  return () => {
    a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Stable seed from a string (a scene id, a label), so marks differ between scenes without anyone picking numbers. */
export const seedOf = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

const f = (n: number) => n.toFixed(1);
/** Smooth path through points (Catmull-Rom as cubic Béziers). */
export function smooth(pts: Pt[]): string {
  if (pts.length < 2) return '';
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C ${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/** A line from a to b that bows a little and drifts off true. */
export function roughLine(a: Pt, b: Pt, r: () => number, jitter = 0.012): Pt[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
  const bow = (r() - 0.5) * 2 * len * jitter * 2.2; const n = Math.max(3, Math.round(len / 90));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n; const off = Math.sin(Math.PI * t) * bow + (i === 0 || i === n ? 0 : (r() - 0.5) * 2 * len * jitter * 0.5);
    return [a[0] + (b[0] - a[0]) * t + nx * off, a[1] + (b[1] - a[1]) * t + ny * off] as Pt;
  });
}

/**
 * A marker loop round a box: one and a bit turns, starting top-left of centre, ends overshooting the start (the way a
 * person circles something). Slightly larger than the box and tilted a few degrees.
 */
export function roughEllipse(b: RBox, r: () => number, turns = 1.12): Pt[] {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2; const rx = (b.w / 2) * 1.08, ry = (b.h / 2) * 1.14;
  const tilt = (r() - 0.5) * 0.14; const start = -Math.PI * (0.62 + r() * 0.12); const n = 26;
  const grow = 0.05 + r() * 0.04; // the second pass sits a little outside the first
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n; const a = start + t * turns * 2 * Math.PI; const k = 1 + grow * t + (r() - 0.5) * 0.018;
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)] as Pt;
  });
}

/** Paths for one mark. Several strokes draw one after another (an arrow is a shaft then a head). */
export function handPaths(kind: HandKind, b: RBox, seed = 1): string[] {
  const r = rng(seed); const x2 = b.x + b.w, y2 = b.y + b.h;
  switch (kind) {
    case 'circle': return [smooth(roughEllipse(b, r))];
    case 'underline': {
      // Two passes: out, then a shorter one back, like going over a word twice.
      const y = y2 + 6; const a = roughLine([b.x - 4, y + (r() - 0.5) * 6], [x2 + 8, y + (r() - 0.5) * 6], r);
      const back = roughLine([x2 + 2, y + 10 + r() * 4], [b.x + b.w * (0.18 + r() * 0.15), y + 12 + r() * 4], r);
      return [smooth([...a, ...back])];
    }
    case 'arrow': {
      // From the box's top-left corner to its bottom-right corner (w or h may be negative to point any way), with a bow.
      const a: Pt = [b.x, b.y], e: Pt = [x2, y2]; const len = Math.hypot(b.w, b.h) || 1;
      const nx = -b.h / len, ny = b.w / len; const bow = len * (0.1 + r() * 0.06) * (r() > 0.5 ? 1 : -1);
      const mid: Pt = [(a[0] + e[0]) / 2 + nx * bow, (a[1] + e[1]) / 2 + ny * bow];
      const q1: Pt = [(a[0] + mid[0]) / 2 + nx * bow * 0.3, (a[1] + mid[1]) / 2 + ny * bow * 0.3];
      const q2: Pt = [(mid[0] + e[0]) / 2 + nx * bow * 0.3, (mid[1] + e[1]) / 2 + ny * bow * 0.3];
      // Head: two barbs off the direction the shaft arrives from.
      const dir = Math.atan2(e[1] - q2[1], e[0] - q2[0]); const hl = Math.min(46, Math.max(22, len * 0.16));
      const barb = (da: number): Pt => [e[0] - Math.cos(dir + da) * hl * (0.9 + r() * 0.2), e[1] - Math.sin(dir + da) * hl * (0.9 + r() * 0.2)];
      return [smooth([a, q1, mid, q2, e]), smooth([barb(0.5), e, barb(-0.45)])];
    }
    case 'box': {
      // Four sides that overshoot the corners.
      const o = () => 4 + r() * 8; const j = () => (r() - 0.5) * 6;
      return [
        smooth(roughLine([b.x - o(), b.y + j()], [x2 + o(), b.y + j()], r)), smooth(roughLine([x2 + j(), b.y - o()], [x2 + j(), y2 + o()], r)),
        smooth(roughLine([x2 + o(), y2 + j()], [b.x - o(), y2 + j()], r)), smooth(roughLine([b.x + j(), y2 + o()], [b.x + j(), b.y - o()], r)),
      ];
    }
    case 'bracket': {
      // A curly brace down the left edge of the box, pointing left (rotate the box maths in the caller for other sides).
      const d = Math.min(28, b.w); const my = b.y + b.h / 2 + (r() - 0.5) * 6;
      return [smooth([[b.x + d, b.y], [b.x + d * 0.35, b.y + b.h * 0.06], [b.x + d * 0.4, my - b.h * 0.08], [b.x - d * 0.3, my], [b.x + d * 0.4, my + b.h * 0.08], [b.x + d * 0.35, y2 - b.h * 0.06], [b.x + d, y2]])];
    }
    case 'cross': return [smooth(roughLine([b.x, b.y], [x2, y2], r, 0.02)), smooth(roughLine([x2, b.y + (r() - 0.5) * 8], [b.x, y2 + (r() - 0.5) * 8], r, 0.02))];
    case 'tick': return [smooth([[b.x, b.y + b.h * 0.55], [b.x + b.w * 0.22, b.y + b.h * 0.8], [b.x + b.w * 0.36, y2], [b.x + b.w * 0.6, b.y + b.h * 0.45], [x2, b.y]])];
    case 'scribble': {
      // Zigzag highlight across the box (use a wide stroke at low opacity).
      const rows = Math.max(2, Math.round(b.h / 22)); const pts: Pt[] = [];
      for (let i = 0; i <= rows; i++) { const y = b.y + (b.h * i) / rows; pts.push(i % 2 ? [x2 + r() * 6, y - 6 + r() * 4] : [b.x - r() * 6, y + r() * 4]); }
      return [smooth(pts)];
    }
  }
}

/** Rough length of a path's points, used to share the draw time between strokes. */
export function pathWeight(d: string) {
  const nums = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []; let len = 0;
  for (let i = 2; i + 1 < nums.length; i += 2) len += Math.hypot(nums[i] - nums[i - 2], nums[i + 1] - nums[i - 1]);
  return len;
}

/**
 * Stop-motion wobble: a small offset and tilt that changes `fps` times a second (12 = animating "on twos"), not every
 * frame. Smooth motion reads as software; held frames read as a hand moving paper.
 */
export function boil(frame: number, videoFps: number, seed: number, { fps = 12, shift = 1.5, tilt = 0.5 } = {}) {
  const step = Math.floor((frame / videoFps) * fps); const r = rng(seed * 7919 + step);
  return { dx: (r() - 0.5) * 2 * shift, dy: (r() - 0.5) * 2 * shift, rot: (r() - 0.5) * 2 * tilt };
}

/** A torn-paper edge down the frame: x offsets (-1..1) for `n` points top to bottom. */
export function tornEdge(n: number, seed: number): number[] {
  const r = rng(seed); let v = 0;
  return Array.from({ length: n + 1 }, () => { v = v * 0.55 + (r() - 0.5) * 1.1; return Math.max(-1, Math.min(1, v)); });
}

/**
 * Smooth path through chart points that never overshoots (monotone cubic, Fritsch-Carlson): a curve between two
 * values stays between them, so a line near zero cannot dip below the axis the way a plain spline does.
 * Points must be in increasing x.
 */
export function monotone(pts: Pt[]): string {
  const n = pts.length; if (n < 2) return '';
  if (n === 2) return `M ${f(pts[0][0])} ${f(pts[0][1])} L ${f(pts[1][0])} ${f(pts[1][1])}`;
  const dx: number[] = [], sl: number[] = [];
  for (let i = 0; i < n - 1; i++) { dx.push(pts[i + 1][0] - pts[i][0]); sl.push((pts[i + 1][1] - pts[i][1]) / (dx[i] || 1)); }
  const m: number[] = [sl[0]];
  for (let i = 1; i < n - 1; i++) m.push(sl[i - 1] * sl[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / sl[i - 1] + (dx[i] + 2 * dx[i - 1]) / sl[i]));
  m.push(sl[n - 2]);
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) d += ` C ${f(pts[i][0] + dx[i] / 3)} ${f(pts[i][1] + (m[i] * dx[i]) / 3)} ${f(pts[i + 1][0] - dx[i] / 3)} ${f(pts[i + 1][1] - (m[i + 1] * dx[i]) / 3)} ${f(pts[i + 1][0])} ${f(pts[i + 1][1])}`;
  return d;
}
