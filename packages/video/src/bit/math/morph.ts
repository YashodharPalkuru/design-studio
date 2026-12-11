// Shape morph without extra deps: resample both outlines to N points by arc length, rotate the target's start to the
// closest match, then lerp point by point. Works for any closed single-contour path (shapes, glyph outlines).
import { getLength, getPointAtLength, getSubpaths } from '@remotion/paths';

export type P = { x: number; y: number };
export const SHAPES = ['circle', 'square', 'triangle', 'hexagon', 'star', 'diamond'] as const;
export type ShapeName = (typeof SHAPES)[number];

const poly = (pts: P[]) => `M${pts.map((p) => `${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join('L')}Z`;
const ring = (n: number, r: number, rot = -Math.PI / 2, r2?: number) =>
  Array.from({ length: n * (r2 ? 2 : 1) }, (_, i) => { const a = rot + (i * 2 * Math.PI) / (n * (r2 ? 2 : 1)); const rr = r2 && i % 2 ? r2 : r; return { x: rr * Math.cos(a), y: rr * Math.sin(a) }; });

/** Path for a named shape, centred on 0,0, radius r (square/diamond: half-side r). */
export function shapePath(name: ShapeName, r: number): string {
  switch (name) {
    case 'circle': return `M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`;
    case 'square': return poly([{ x: -r, y: -r }, { x: r, y: -r }, { x: r, y: r }, { x: -r, y: r }]);
    case 'diamond': return poly(ring(4, r * 1.3));
    case 'triangle': return poly(ring(3, r * 1.25, -Math.PI / 2));
    case 'hexagon': return poly(ring(6, r * 1.1, 0));
    case 'star': return poly(ring(5, r * 1.25, -Math.PI / 2, r * 0.52));
  }
}

/** n points evenly spaced along the first contour of d. */
export function resample(d: string, n = 120): P[] {
  const first = getSubpaths(d)[0] ?? d;
  const L = getLength(first);
  return Array.from({ length: n }, (_, i) => { const p = getPointAtLength(first, (L * i) / n) ?? { x: 0, y: 0 }; return { x: p.x, y: p.y }; });
}

const area = (pts: P[]) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p.x * q.y - q.x * p.y; }, 0) / 2;

/** Reorder b so it runs the same way as a and starts at the rotation with the least total travel. */
export function align(a: P[], b: P[]): P[] {
  let bb = Math.sign(area(a)) !== Math.sign(area(b)) ? [...b].reverse() : b;
  const n = a.length; let best = 0, bestCost = Infinity;
  for (let s = 0; s < n; s++) {
    let c = 0; for (let i = 0; i < n; i += 4) { const q = bb[(i + s) % n]; c += (a[i].x - q.x) ** 2 + (a[i].y - q.y) ** 2; }
    if (c < bestCost) { bestCost = c; best = s; }
  }
  return Array.from({ length: n }, (_, i) => bb[(i + best) % n]);
}

export function morphPoints(a: P[], b: P[], t: number): P[] {
  return a.map((p, i) => ({ x: p.x + (b[i].x - p.x) * t, y: p.y + (b[i].y - p.y) * t }));
}
export const pointsPath = poly;
