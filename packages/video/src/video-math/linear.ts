// Pure helpers for linear maps on a plane (Node-testable).
export type Mat = [number, number, number, number]; // [a b; c d] row-major: (x, y) -> (a x + b y, c x + d y)
export const I: Mat = [1, 0, 0, 1];
export const applyMat = (m: Mat, x: number, y: number) => ({ x: m[0] * x + m[1] * y, y: m[2] * x + m[3] * y });
export const lerpMat = (a: Mat, b: Mat, t: number): Mat => a.map((v, i) => v + (b[i] - v) * t) as Mat;
export const det = (m: Mat) => m[0] * m[3] - m[1] * m[2];
/** Matrix at frame f: steps applied in order, each lerping from the previous over its window. */
export function matAt(f: number, steps: Array<{ m: Mat; start: number; dur: number }>, ease: (t: number) => number): Mat {
  let cur: Mat = I;
  for (const s of steps) { const p = s.dur <= 0 ? (f >= s.start ? 1 : 0) : ease(Math.min(1, Math.max(0, (f - s.start) / s.dur))); if (p <= 0) break; cur = lerpMat(cur, s.m, p); }
  return cur;
}
