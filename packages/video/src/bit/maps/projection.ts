// lon/lat → map viewBox units, matching scripts/bit-maps/build.py exactly (a test compares against its checks).
// Conic equal-area is d3's conicEqualArea; albersUsa is d3.geoAlbersUsa's three-part composite (lower 48, Alaska, Hawaii insets).
import type { MapData, MapProjection } from './types.ts';

const R = Math.PI / 180;
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

function conic(lon0: number, p0: number, p1: number, clat: number, clon = 0) {
  const sy0 = Math.sin(p0 * R); const n = (sy0 + Math.sin(p1 * R)) / 2; const c = 1 + sy0 * (2 * n - sy0); const r0 = Math.sqrt(c) / n;
  const raw = (lam: number, phi: number): [number, number] => { const r = Math.sqrt(Math.max(0, c - 2 * n * Math.sin(phi))) / n; return [r * Math.sin(lam * n), r0 - r * Math.cos(lam * n)]; };
  const [cx, cy] = raw(clon * R, clat * R);
  return (lon: number, lat: number): [number, number] => { const [x, y] = raw(wrap(lon - lon0) * R, lat * R); return [x - cx, -(y - cy)]; };
}

const US = {
  lower48: { f: conic(-96, 29.5, 45.5, 38.7, -0.6), s: 1, ox: 0, oy: 0 },
  alaska: { f: conic(-154, 55, 65, 58.5, -2), s: 0.35, ox: -0.307, oy: 0.201 },
  hawaii: { f: conic(-157, 8, 18, 19.9, -3), s: 1, ox: -0.205, oy: 0.212 },
};
export function usPart(lon: number, lat: number): keyof typeof US {
  if (lon < -130 && lat > 50) return 'alaska';
  if (lon < -150 && lat < 25) return 'hawaii';
  if (lon > 170 && lat > 50) return 'alaska';
  return 'lower48';
}

const cache = new WeakMap<MapProjection, (lon: number, lat: number) => [number, number]>();
export function projector(p: MapProjection) {
  let fn = cache.get(p);
  if (fn) return fn;
  if (p.type === 'conicEqualArea') {
    const u = conic(p.lon0, p.parallels[0], p.parallels[1], p.center[1], p.center[0]);
    fn = (lon, lat) => { const [x, y] = u(lon, lat); return [p.tx + p.k * x, p.ty + p.k * y]; };
  } else {
    fn = (lon, lat) => { const q = US[usPart(lon, lat)]; const [x, y] = q.f(lon, lat); return [p.tx + p.k * (q.s * x + q.ox), p.ty + p.k * (q.s * y + q.oy)]; };
  }
  cache.set(p, fn);
  return fn;
}

/** Project a lon/lat onto a map. */
export const project = (map: MapData, lon: number, lat: number) => projector(map.projection)(lon, lat);

/** Union box [x, y, w, h] of the named regions (and extra points), padded by `pad` × its size, then grown to `aspect` (w/h). */
export function focusBox(map: MapData, ids: string[], points: Array<[number, number]> = [], pad = 0.15, aspect?: number): [number, number, number, number] {
  const bx = map.regions.filter((r) => ids.includes(r.id)).map((r) => r.bbox);
  if (!bx.length && !points.length) return [...map.viewBox];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y, w, h] of bx) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); }
  for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  let w = Math.max(x1 - x0, 8), h = Math.max(y1 - y0, 8);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  w *= 1 + 2 * pad; h *= 1 + 2 * pad;
  if (aspect) { if (w / h < aspect) w = h * aspect; else h = w / aspect; }
  return [cx - w / 2, cy - h / 2, w, h];
}
