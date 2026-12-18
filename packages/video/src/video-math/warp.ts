// Pure maths for <WarpGrid> (Node-testable): where every point of the plane is at a frame, as it moves from one
// map to the next. Maps are absolute (where the ORIGINAL point ends up), so steps can go linear -> curved -> back.
import { applyMat, type Mat } from './linear.ts';

export type PlaneMap = (x: number, y: number) => [number, number];
export const IDENTITY: PlaneMap = (x, y) => [x, y];
export const matMap = (m: Mat): PlaneMap => (x, y) => { const q = applyMat(m, x, y); return [q.x, q.y]; };

/** Map at frame f: each step blends from the previous step's map to its own over its window (ease applied). */
export function warpAt(f: number, steps: Array<{ map: PlaneMap; start: number; dur: number }>, ease: (t: number) => number): PlaneMap {
  let from: PlaneMap = IDENTITY;
  for (const s of steps) {
    const p = s.dur <= 0 ? (f >= s.start ? 1 : 0) : ease(Math.min(1, Math.max(0, (f - s.start) / s.dur)));
    if (p <= 0) return from;
    if (p < 1) { const a = from, b = s.map; return (x, y) => { const u = a(x, y), v = b(x, y); return [u[0] + (v[0] - u[0]) * p, u[1] + (v[1] - u[1]) * p]; }; }
    from = s.map;
  }
  return from;
}

/** SVG points along a curve sampled n times, through map, into px (centre cx/cy, unit px per 1, y up). */
export function warpPoints(curve: (k: number) => [number, number], map: PlaneMap, o: { cx: number; cy: number; unit: number }, n = 64): string {
  let s = '';
  for (let i = 0; i <= n; i++) { const [x, y] = curve(i / n); const [X, Y] = map(x, y); s += `${i ? ' ' : ''}${(o.cx + X * o.unit).toFixed(1)},${(o.cy - Y * o.unit).toFixed(1)}`; }
  return s;
}
