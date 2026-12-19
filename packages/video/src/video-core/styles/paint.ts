// A small oil-paint engine for the Painted style: every shape is laid as individual brush strokes on a Canvas 2D,
// each stroke a tapered ribbon with bristle streaks (dry-brush breaks) and a raised ridge that catches the key light.
// Strokes are clipped to their shape so silhouettes stay crisp; colour steps from stroke to stroke, never a smooth
// gradient. Everything is seeded, so a painting is the same on every frame and on every render. No JSX: node can read it.

export type RGB = [number, number, number];
export type Ctx = CanvasRenderingContext2D;
export type Rand = () => number;

/** Seeded random (mulberry32). */
export const seeded = (seed: number): Rand => {
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
export const hex = (h: string): RGB => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const val = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
export const css = (c: RGB, a = 1) => `rgba(${Math.round(Math.min(255, Math.max(0, c[0])))},${Math.round(Math.min(255, Math.max(0, c[1])))},${Math.round(Math.min(255, Math.max(0, c[2])))},${a.toFixed(3)})`;
/** Mix through a list of stops by u (0..1), quantised to `bands` steps so a sky reads as paint, not software. */
export const ramp = (stops: RGB[], u: number, bands = 0): RGB => {
  let x = Math.min(1, Math.max(0, u));
  if (bands) x = Math.round(x * bands) / bands;
  const f = x * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f));
  return mix(stops[i], stops[i + 1], f - i);
};
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const vnoise = (x: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) + (hash(i + 1) - hash(i)) * u; };
export const fbm = (x: number) => vnoise(x) * 0.55 + vnoise(x * 2.1 + 17) * 0.3 + vnoise(x * 4.3 + 41) * 0.15;
/** 2D value noise, 0..1. */
export const noise2 = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (a: number, b: number) => hash(a * 57.3 + b * 131.7);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

/** The key light (unit vector, screen space): strokes catch it on the edge that faces it. */
export const LIGHT = { x: -0.62, y: -0.78 };

export type StrokeOpts = { bend?: number; alpha?: number; ridge?: number; bristles?: number; taper?: number; jitter?: number };
/** One brush stroke centred at (x, y), angle a (rad), length len, width w. */
export const stroke = (c: Ctx, R: Rand, x: number, y: number, a: number, len: number, w: number, col: RGB, o: StrokeOpts = {}) => {
  const { bend = 0.18, alpha = 0.94, ridge = 0.32, bristles = w > 7 ? 4 : w > 3.5 ? 2 : 0, taper = 0.55, jitter = 0.07 } = o;
  const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, n = 7;
  const b = bend * len * (R() - 0.5);
  const k = 1 + (R() - 0.5) * 2 * jitter, base: RGB = val(col, k);
  const L: [number, number][] = [], Rr: [number, number][] = [], C: [number, number][] = [], ws: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, px = x + dx * (t - 0.5) * len + nx * b * 4 * t * (1 - t), py = y + dy * (t - 0.5) * len + ny * b * 4 * t * (1 - t);
    const f = Math.min(1, t / 0.14 + 0.5) * (1 - taper * t * t) * (1 + (R() - 0.5) * 0.22);
    const wi = (w / 2) * f;
    C.push([px, py]); ws.push(wi); L.push([px + nx * wi, py + ny * wi]); Rr.push([px - nx * wi, py - ny * wi]);
  }
  c.beginPath(); c.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i <= n; i++) c.lineTo(L[i][0], L[i][1]);
  for (let i = n; i >= 0; i--) c.lineTo(Rr[i][0], Rr[i][1]);
  c.closePath(); c.fillStyle = css(base, alpha); c.fill();
  // bristle streaks: thin tracks of a lighter or darker mix that break into dashes (the brush running dry)
  if (bristles) {
    c.lineCap = 'round';
    for (let j = 0; j < bristles; j++) {
      const off = (R() - 0.5) * 1.6, kk = 1 + (R() - 0.5) * 0.34, end = 0.55 + R() * 0.45;
      c.beginPath();
      for (let i = 0; i <= n * end; i++) { const p = C[i], q: [number, number] = [p[0] + nx * ws[i] * off, p[1] + ny * ws[i] * off]; if (i === 0) c.moveTo(q[0], q[1]); else c.lineTo(q[0], q[1]); }
      c.setLineDash([len * (0.2 + R() * 0.5), len * (0.04 + R() * 0.16)]);
      c.lineWidth = Math.max(0.8, w * (0.06 + R() * 0.07)); c.strokeStyle = css(val(base, kk), 0.5); c.stroke();
    }
    c.setLineDash([]);
  }
  // impasto ridge: the edge facing the light catches it, the other edge drops into a thin shadow
  if (ridge > 0 && w > 3) {
    const facing = nx * LIGHT.x + ny * LIGHT.y > 0;
    const lit = facing ? L : Rr, dark = facing ? Rr : L;
    c.lineWidth = Math.max(0.8, w * 0.09);
    c.beginPath(); for (let i = 1; i < n; i++) (i === 1 ? c.moveTo : c.lineTo).call(c, lit[i][0], lit[i][1]); c.strokeStyle = css(mix(base, [255, 248, 230], 0.42), ridge); c.stroke();
    c.beginPath(); for (let i = 1; i < n; i++) (i === 1 ? c.moveTo : c.lineTo).call(c, dark[i][0], dark[i][1]); c.strokeStyle = css(val(base, 0.62), ridge * 0.8); c.stroke();
  }
};

export type RegionOpts = {
  /** Stroke width (px); length is 1.8-3 times it. */ size: number;
  /** Stroke direction (rad), fixed or a field. */ dir?: number | ((x: number, y: number) => number);
  /** Angle scatter (rad). */ spread?: number; density?: number; under?: boolean; len?: number; alpha?: number; ridge?: number; bend?: number;
};
/** Fill a shape with strokes: an underpainting, then a jittered grid of strokes clipped to the shape. */
export const region = (c: Ctx, R: Rand, path: Path2D, box: [number, number, number, number], col: (x: number, y: number) => RGB, o: RegionOpts) => {
  const { size, dir = 0, spread = 0.22, density = 1, under = true, len = 2.3, alpha = 0.94, ridge = 0.3, bend = 0.18 } = o;
  const [x0, y0, x1, y1] = box;
  c.save(); c.clip(path);
  if (under) {
    // underpainting in coarse blocks so the ground never peeks through as outlines
    const s = size * 2.2;
    for (let y = y0; y < y1 + s; y += s) for (let x = x0; x < x1 + s; x += s) { c.fillStyle = css(col(x, y)); c.fillRect(x - s / 2, y - s / 2, s + 1, s + 1); }
  }
  const sp = (size * 0.72) / density;
  for (let y = y0 - sp; y < y1 + sp; y += sp) {
    for (let x = x0 - sp + (R() * sp) / 2; x < x1 + sp; x += sp) {
      const px = x + (R() - 0.5) * sp, py = y + (R() - 0.5) * sp;
      const a = (typeof dir === 'number' ? dir : dir(px, py)) + (R() - 0.5) * 2 * spread;
      const w = size * (0.8 + R() * 0.55);
      stroke(c, R, px, py, a, w * len * (0.8 + R() * 0.5), w, col(px, py), { alpha, ridge, bend });
    }
  }
  c.restore();
};

/** A loose dab cluster (foliage, crowds of leaves): n short strokes around (x, y) inside radius r. */
export const dabs = (c: Ctx, R: Rand, x: number, y: number, r: number, n: number, col: (dx: number, dy: number) => RGB, size: number, dir = -0.4, spread = 0.9) => {
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * r, dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.8;
    const w = size * (0.7 + R() * 0.6);
    stroke(c, R, x + dx, y + dy, dir + (R() - 0.5) * 2 * spread, w * (1.6 + R()), w, col(dx / r, dy / r), { ridge: 0.38 });
  }
};

/** A stroke along a polyline (a trunk, a frond spine, a rope): segments of tapered strokes following the path. */
export const along = (c: Ctx, R: Rand, pts: [number, number][], w0: number, w1: number, col: (u: number) => RGB, o: StrokeOpts = {}) => {
  const segs = pts.length - 1;
  for (let i = 0; i < segs; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], u = i / Math.max(1, segs - 1);
    const len = Math.hypot(bx - ax, by - ay);
    stroke(c, R, (ax + bx) / 2, (ay + by) / 2, Math.atan2(by - ay, bx - ax), len * 1.35, w0 + (w1 - w0) * u, col(u), { taper: 0.2, bend: 0.08, ...o });
  }
};

/** Points on a quadratic curve. */
export const quad = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, n = 10): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]; });

export const poly = (pts: number[][]) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
export const ellipse = (x: number, y: number, rx: number, ry: number) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); return p; };
export const rect = (x: number, y: number, w: number, h: number) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
/** A ridge line as a closed shape down to `bottom`: y = base - amp * fbm. */
export const ridgePath = (x0: number, x1: number, base: number, amp: number, freq: number, seed: number, bottom: number) => {
  const pts: number[][] = [[x0, bottom]];
  for (let x = x0; x <= x1 + 8; x += 8) pts.push([x, base - amp * fbm(x * freq + seed)]);
  pts.push([x1, bottom]);
  return poly(pts);
};

/** Canvas weave: a faint cross-hatch the paint sits on, visible only up close. */
export const weave = (c: Ctx, w: number, h: number, op = 0.05) => {
  c.save(); c.globalCompositeOperation = 'multiply'; c.strokeStyle = `rgba(90,70,50,${op})`; c.lineWidth = 1;
  for (let x = -h; x < w; x += 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); }
  c.strokeStyle = `rgba(90,70,50,${op * 0.7})`;
  for (let x = 0; x < w + h; x += 5) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - h, h); c.stroke(); }
  c.restore();
};
