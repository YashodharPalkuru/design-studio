// Painted: a moving oil painting. Each scene paints one picture stroke by stroke (paint.ts: tapered strokes with
// bristle breaks and a lit ridge, clipped to their shapes), once per render, then a slow camera moves over it and the
// few things that live in the story move: birds, water glints, a lamp flame, rain. Subjects are drawn, not sampled: a
// temple gopuram over its tank, a village then and now, a grandmother telling stories under a banyan at night, a
// bullock cart between rain on the hills and green paddy. Labels are clean type laid on a quiet part of the picture.
import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill } from 'remotion';
import { type Look, type SceneProps, W, H, clamp, inOut, lerp, ramp as tramp, rnd, useT, usePalette } from './shared.tsx';
import { type Ctx, type RGB, type Rand, along, dabs, ellipse, fbm, hex, mix, poly, quad, ramp, rect, region, ridgePath, seeded, stroke, val, weave } from './paint.ts';

const SERIF = '"Instrument Serif", "Noto Sans Telugu", "Noto Sans Devanagari", serif', SANS = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", monospace';
export const PAINTED: Look = { id: 'painted', title: 'Painted pictures', fonts: { display: SERIF, text: SANS, mono: MONO },
  palette: { ground: '#1b1512', ground2: '#2c231d', ink: '#fbf1df', paper: '#f3e6cc', accent: '#e9a23b', dim: '#c9b79a' }, feel: { ease: 'in-out', maxSpeed: 0.08 } };

// ---------------------------------------------------------------- canvas plumbing

const cache = new Map<string, HTMLCanvasElement>();
/** Paints a picture once (w x h stage units at scale S) and keeps it for every frame of the render. */
const painting = (key: string, w: number, h: number, S: number, draw: (c: Ctx) => void) => {
  let cv = cache.get(key);
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = Math.round(w * S); cv.height = Math.round(h * S);
    const c = cv.getContext('2d', { willReadFrequently: true })!; c.scale(S, S); c.lineJoin = 'round'; draw(c); c.setTransform(1, 0, 0, 1, 0, 0); weave(c, cv.width, cv.height, 0.045);
    cache.set(key, cv);
  }
  return cv;
};
type View = { sx: number; sy: number; zoom: number };
/** Draws the part of a painting the camera sees: centre (cx, cy) in painting units, zoom 1 = one stage. */
const blit = (c: Ctx, cv: HTMLCanvasElement, S: number, pw: number, ph: number, cx: number, cy: number, zoom: number, dx = 0, dw = W): View => {
  const vw = dw / zoom, vh = H / zoom;
  const sx = clamp(cx - vw / 2, 0, pw - vw), sy = clamp(cy - vh / 2, 0, ph - vh);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(cv, sx * S, sy * S, vw * S, vh * S, dx, 0, dw, H);
  return { sx, sy, zoom };
};
const toScreen = (v: View, x: number, y: number, dx = 0): [number, number] => [dx + (x - v.sx) * v.zoom, (y - v.sy) * v.zoom];
/** A full-frame canvas redrawn every frame by `draw`. */
const Canvas: React.FC<{ draw: (c: Ctx) => void }> = ({ draw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current?.getContext('2d', { willReadFrequently: true }); if (c) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); draw(c); } });
  return <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
};

// ---------------------------------------------------------------- colours

const C = {
  stoneLit: hex('#efd09a'), stone: hex('#c9965d'), stoneShade: hex('#7c6577'), stoneDeep: hex('#4b3a45'), gold: hex('#e9b44c'),
  red: hex('#b4432c'), lime: hex('#efe4cd'), terracotta: hex('#b95c36'), tileDark: hex('#7a3424'), thatch: hex('#c79a52'), thatchDark: hex('#7d5a2e'),
  leafLit: hex('#a9b45a'), leaf: hex('#5f7c3a'), leafDark: hex('#2e4632'), trunk: hex('#6d5543'), trunkLit: hex('#a98e70'),
  earth: hex('#c69862'), earthShade: hex('#86604a'), water: hex('#3b6774'), waterLit: hex('#8fb3b4'), skin: hex('#9a6243'), skinLit: hex('#c98a5e'), hair: hex('#231a17'),
};
const POLY: RGB[] = [hex('#6f9bb8'), hex('#c5643f'), hex('#7fa06a'), hex('#e0b85a'), hex('#b5838f'), hex('#e9dcc2')];
const jit = (R: Rand, c: RGB, k = 0.08): RGB => val(c, 1 + (R() - 0.5) * 2 * k);

// ---------------------------------------------------------------- subjects

/** Sky painted in horizontal stroke steps from `stops` (top to horizon), with a low sun glow. */
const sky = (c: Ctx, R: Rand, w: number, h: number, stops: RGB[], sun?: { x: number; y: number; r: number; col: RGB }) => {
  region(c, R, rect(0, 0, w, h), [0, 0, w, h], (x, y) => {
    let col = ramp(stops, y / h + (fbm(x * 0.004 + y * 0.01) - 0.5) * 0.08, 7);
    if (sun) { const d = Math.hypot(x - sun.x, (y - sun.y) * 1.6); col = mix(col, sun.col, clamp(1 - d / (sun.r * 6)) ** 2 * 0.75); }
    return col;
  }, { size: 30, dir: 0, spread: 0.1, len: 3.2, ridge: 0.18 });
  if (sun) region(c, R, ellipse(sun.x, sun.y, sun.r, sun.r), [sun.x - sun.r, sun.y - sun.r, sun.x + sun.r, sun.y + sun.r], () => mix(sun.col, [255, 255, 245], 0.6), { size: 12, dir: 0, ridge: 0.1 });
};
/** Long streak clouds lit from below. */
const clouds = (c: Ctx, R: Rand, list: [number, number, number][], top: RGB, under: RGB) => {
  for (const [x, y, w] of list) for (let i = 0; i < w / 18; i++) {
    const px = x + (R() - 0.5) * w, py = y + (R() - 0.5) * 22, u = clamp((py - y + 14) / 28);
    stroke(c, R, px, py, (R() - 0.5) * 0.08, 60 + R() * 110, 10 + R() * 12, jit(R, mix(top, under, u), 0.05), { alpha: 0.85, ridge: 0.15 });
  }
};
const hills = (c: Ctx, R: Rand, x0: number, x1: number, base: number, amp: number, freq: number, seed: number, top: RGB, low: RGB, bottom: number, size = 18) => {
  region(c, R, ridgePath(x0, x1, base, amp, freq, seed, bottom), [x0, base - amp, x1, bottom], (x, y) => ramp([top, low], (y - (base - amp)) / (bottom - base + amp), 4), { size, dir: (x) => Math.sin(x * 0.01) * 0.5, spread: 0.4 });
};

/** A South Indian gateway tower in three-quarter view, lit from the left: tiers, cornices, niches, a barrel roof and kalasams. */
const gopuram = (c: Ctx, R: Rand, cx: number, base: number, ht: number, bw: number, tw: number, tiers = 7) => {
  const top = base - ht, d = bw * 0.42;
  const at = (y: number) => lerp(bw, tw, (base - y) / ht);
  const tierCol = (lit: RGB, shade: RGB) => (x: number, y: number) => {
    const f = (((base - y) / ht) * tiers) % 1, side = clamp((x - (cx - at(y))) / (2 * at(y)));
    let col = mix(lit, mix(lit, shade, 0.35), side);
    if (f > 0.84) col = mix(col, C.stoneLit, 0.55); else if (f > 0.72) col = mix(col, C.stoneDeep, 0.55);
    return col;
  };
  const side = poly([[cx + bw, base], [cx + bw + d, base - d * 0.3], [cx + tw + d * 0.55, top - d * 0.16], [cx + tw, top]]);
  region(c, R, side, [cx + tw, top - d, cx + bw + d, base], tierCol(mix(C.stone, C.stoneShade, 0.55), C.stoneShade), { size: 9, dir: 0, spread: 0.12 });
  const front = poly([[cx - bw, base], [cx + bw, base], [cx + tw, top], [cx - tw, top]]);
  region(c, R, front, [cx - bw, top, cx + bw, base], tierCol(C.stoneLit, C.stone), { size: 8, dir: 0, spread: 0.1 });
  for (let i = 0; i < tiers; i++) {
    const y = base - (ht * (i + 0.86)) / tiers, hw = at(y);
    for (let x = cx - hw - 6; x < cx + hw + 6; x += 14) stroke(c, R, x, y, 0, 22, 6.5, jit(R, C.stoneLit, 0.05), { ridge: 0.5 });
    const ty = base - (ht * (i + 0.38)) / tiers, th = (ht / tiers) * 0.42, hw2 = at(ty), n = Math.max(3, Math.round((hw2 * 2) / 46));
    for (let k = 0; k < n; k++) {
      const nx = cx - hw2 + ((k + 0.5) * hw2 * 2) / n, centre = Math.abs(nx - cx) < hw2 / n, nw = centre ? 26 : 13, nh = centre ? th * 1.15 : th * 0.85;
      const arch = new Path2D(); arch.moveTo(nx - nw / 2, ty + nh / 2); arch.lineTo(nx - nw / 2, ty - nh / 2 + nw / 2); arch.arc(nx, ty - nh / 2 + nw / 2, nw / 2, Math.PI, 0); arch.lineTo(nx + nw / 2, ty + nh / 2); arch.closePath();
      region(c, R, arch, [nx - nw, ty - nh, nx + nw, ty + nh], () => (centre ? C.stoneDeep : mix(C.stoneDeep, C.stone, 0.25)), { size: 4, dir: Math.PI / 2, ridge: 0.15 });
      if (!centre) stroke(c, R, nx - 1, ty + nh * 0.08, Math.PI / 2, nh * 0.6, nw * 0.42, jit(R, mix(C.stoneLit, C.stone, 0.3)), { ridge: 0.5, taper: 0.3 });
      // painted sculpture between the niches: a small figure of colour, lit on its left
      if (k < n - 1 && ht > 300) {
        const fx = nx + hw2 / n, fc = POLY[(i * 7 + k) % POLY.length], fh = th * 0.95;
        stroke(c, R, fx, ty + fh * 0.12, Math.PI / 2, fh * 0.75, Math.max(5, nw * 0.5), jit(R, fc, 0.08), { ridge: 0.55, taper: 0.2 });
        region(c, R, ellipse(fx, ty - fh * 0.36, 4.5, 5), [fx - 6, ty - fh * 0.36 - 6, fx + 6, ty - fh * 0.36 + 6], () => mix(fc, C.stoneLit, 0.3), { size: 2.5, ridge: 0.4 });
      }
    }
    stroke(c, R, cx - at(ty) + 5, ty, Math.PI / 2, th * 1.4, 7, C.stoneLit, { ridge: 0.5 });
  }
  const rw = tw * 1.18, rh = ht * 0.085;
  const crown = new Path2D(); crown.moveTo(cx - rw, top); crown.bezierCurveTo(cx - rw * 1.05, top - rh * 1.3, cx - rw * 0.6, top - rh * 1.25, cx - rw * 0.55, top - rh); crown.lineTo(cx + rw * 0.55, top - rh);
  crown.bezierCurveTo(cx + rw * 0.6, top - rh * 1.25, cx + rw * 1.05, top - rh * 1.3, cx + rw, top); crown.closePath();
  region(c, R, crown, [cx - rw * 1.1, top - rh * 1.4, cx + rw * 1.1, top], (x) => mix(C.stoneLit, C.stone, clamp((x - cx + rw) / (2 * rw))), { size: 7, dir: 0 });
  for (let k = 0; k < 5; k++) {
    const kx = cx - rw * 0.5 + (k * rw) / 4, ky = top - rh - 10;
    region(c, R, ellipse(kx, ky, 8, 10), [kx - 9, ky - 11, kx + 9, ky + 11], (x) => mix(C.gold, val(C.gold, 0.6), clamp((x - kx + 8) / 16)), { size: 3, dir: Math.PI / 2, ridge: 0.5 });
    stroke(c, R, kx, ky - 18, -Math.PI / 2, 16, 4, C.gold, { ridge: 0.6, taper: 0.9 });
  }
  const bb = poly([[cx - bw * 1.08, base], [cx + bw * 1.08, base], [cx + bw * 1.08, base + ht * 0.14], [cx - bw * 1.08, base + ht * 0.14]]);
  region(c, R, bb, [cx - bw * 1.1, base, cx + bw * 1.1, base + ht * 0.15], (x, y) => mix(C.stoneLit, C.stone, clamp((x - cx + bw) / (2 * bw)) * 0.6 + ((y - base) / (ht * 0.14)) * 0.3), { size: 9, dir: 0 });
  const gw = bw * 0.32, gh = ht * 0.26;
  const gate = new Path2D(); gate.moveTo(cx - gw / 2, base + ht * 0.14); gate.lineTo(cx - gw / 2, base + ht * 0.14 - gh + gw / 2); gate.arc(cx, base + ht * 0.14 - gh + gw / 2, gw / 2, Math.PI, 0); gate.lineTo(cx + gw / 2, base + ht * 0.14); gate.closePath();
  region(c, R, gate, [cx - gw, base - gh, cx + gw, base + ht * 0.15], (x) => mix(hex('#3a2a2a'), hex('#5b3a26'), clamp((x - cx + gw / 2) / gw)), { size: 5, dir: Math.PI / 2 });
};

/** A temple compound wall with the red and white stripes. */
const stripedWall = (c: Ctx, R: Rand, x0: number, x1: number, y: number, h: number) => {
  region(c, R, rect(x0, y, x1 - x0, h), [x0, y, x1, y + h], (x, yy) => mix(Math.floor((x - x0) / 26) % 2 ? C.red : C.lime, C.stoneShade, clamp((yy - y) / h) * 0.35), { size: 7, dir: Math.PI / 2, spread: 0.08 });
  for (let x = x0; x < x1; x += 16) stroke(c, R, x, y - 4, 0, 26, 9, jit(R, C.stoneLit, 0.05), { ridge: 0.45 });
};

/** A coconut palm: a curved ringed trunk and drooping fronds of leaflet strokes. */
const palm = (c: Ctx, R: Rand, x: number, y: number, ht: number, lean: number, light = 1, dark = false) => {
  const top: [number, number] = [x + lean, y - ht];
  const lit = dark ? val(C.leafDark, 0.9) : val(C.leafLit, light), mid = dark ? val(C.leafDark, 0.75) : C.leaf, deep = dark ? val(C.leafDark, 0.6) : C.leafDark;
  const trunk = quad(x, y, x + lean * 0.12, y - ht * 0.55, top[0], top[1], 16);
  along(c, R, trunk, ht * 0.05, ht * 0.03, (u) => (dark ? val(C.trunk, 0.55) : mix(C.trunk, C.trunkLit, 0.3 + 0.3 * u)), { ridge: 0.45 });
  for (let i = 1; i < trunk.length - 1; i++) stroke(c, R, trunk[i][0], trunk[i][1], 0.1, ht * 0.05, 3, dark ? val(C.trunk, 0.4) : val(C.trunk, 0.7), { ridge: 0 });
  const n = 15;
  for (let i = 0; i < n; i++) {
    // fronds fan out from the crown: the upper ones rise and arch, the side ones arch out then hang at the tip
    const f = i / (n - 1) - 0.5, a = -Math.PI / 2 + f * Math.PI * 1.7 + (R() - 0.5) * 0.15, L = ht * (0.36 + R() * 0.1);
    const dx = Math.cos(a), dy = Math.sin(a), hang = L * (0.15 + Math.abs(f) * 0.9);
    const pts = quad(top[0], top[1], top[0] + dx * L * 0.6, top[1] + dy * L * 0.6 - L * 0.12, top[0] + dx * L * 0.95, top[1] + dy * L * 0.4 + hang, 14);
    const back = Math.abs(f) < 0.18;
    for (let j = 2; j < pts.length; j++) {
      const [px, py] = pts[j], [qx, qy] = pts[j - 1], fa = Math.atan2(py - qy, px - qx), ll = L * 0.2 * Math.sin(Math.PI * (0.15 + 0.8 * (j / pts.length)));
      for (const s of [-1, 1]) {
        // leaflets lean toward the tip and droop: a comb of narrow strokes on both sides of the spine
        const la = fa + s * 0.75 + 0.35;
        const col = s < 0 ? (back ? mid : lit) : (back ? deep : mid);
        stroke(c, R, px + Math.cos(la) * ll * 0.5, py + Math.sin(la) * ll * 0.5, la, ll, Math.max(2.2, ht * 0.01), jit(R, col, 0.1), { taper: 0.9, ridge: 0.3, bristles: 0, bend: 0.1 });
      }
    }
    along(c, R, pts, 4, 2, (u) => mix(mid, lit, 0.4 * (1 - u)), { ridge: 0.3 });
  }
  for (let k = 0; k < 4; k++) dabs(c, R, top[0] + (k - 1.5) * 9, top[1] + 12 + (k % 2) * 6, 5, 3, () => (dark ? val(C.trunk, 0.4) : hex('#6b6a2a')), 7);
};

type TreeCols = { lit: RGB; mid: RGB; deep: RGB; bark: RGB; barkLit: RGB };
/** A banyan: a fused trunk, spreading boughs, a wide dome of leaf clumps and hanging aerial roots. */
const banyan = (c: Ctx, R: Rand, x: number, y: number, w: number, ht: number, cols: TreeCols = { lit: C.leafLit, mid: C.leaf, deep: C.leafDark, bark: C.trunk, barkLit: C.trunkLit }) => {
  const cy = y - ht * 0.62;
  for (let i = 0; i < 26; i++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()), px = x + Math.cos(a) * r * w * 0.5, py = cy + Math.sin(a) * r * ht * 0.2 - ht * 0.04;
    dabs(c, R, px, py, ht * 0.11, 26, () => jit(R, mix(cols.deep, cols.mid, 0.4), 0.1), ht * 0.035);
  }
  for (let k = 0; k < 7; k++) {
    const s = (k / 6 - 0.5) * 2, ex = x + s * w * 0.46, ey = cy + ht * 0.06 + Math.abs(s) * ht * 0.05;
    along(c, R, quad(x + s * w * 0.05, y - ht * 0.32, x + s * w * 0.25, cy - ht * 0.05, ex, ey, 9), ht * 0.05, ht * 0.018, () => mix(cols.bark, cols.barkLit, s < 0 ? 0.4 : 0.1), { ridge: 0.4 });
  }
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()), px = x + Math.cos(a) * r * w * 0.5, py = cy + Math.sin(a) * r * ht * 0.19;
    const lightU = clamp(0.5 - (px - x) / w - (py - cy) / (ht * 0.5));
    dabs(c, R, px, py, ht * 0.08, 22, (dx, dy) => jit(R, ramp([cols.deep, cols.mid, cols.lit], clamp(lightU * 0.8 - dy * 0.35 - dx * 0.15 + 0.2)), 0.1), ht * 0.028);
  }
  // hanging aerial roots (thin), and a few that reached the ground and became pillars
  for (let k = 0; k < 18; k++) {
    const rx = x + (R() - 0.5) * w * 0.9, ry = cy + ht * 0.14 + R() * ht * 0.06, ey = ry + ht * (0.08 + R() * 0.2);
    along(c, R, quad(rx, ry, rx + (R() - 0.5) * 16, (ry + ey) / 2, rx + (R() - 0.5) * 10, ey, 5), 3, 1.8, () => jit(R, mix(cols.bark, cols.barkLit, 0.2), 0.1), { ridge: 0.2, bristles: 0 });
  }
  for (const f of [-0.38, -0.24, 0.27, 0.4]) {
    const rx = x + f * w;
    along(c, R, quad(rx, cy + ht * 0.14, rx + 6, (cy + y) / 2, rx - 4, y, 6), ht * 0.018, ht * 0.026, () => jit(R, f < 0 ? cols.barkLit : cols.bark, 0.08), { ridge: 0.4 });
  }
  // the trunk: strands twisted together, flaring at the foot
  const tk = Math.min(w * 0.13, ht * 0.11);
  region(c, R, poly([[x - tk, y + 4], [x - tk * 0.45, y - ht * 0.42], [x + tk * 0.45, y - ht * 0.42], [x + tk, y + 4]]), [x - tk - 4, y - ht * 0.43, x + tk + 4, y + 6], () => val(cols.bark, 0.45), { size: ht * 0.02, dir: Math.PI / 2 });
  for (let k = 0; k < 9; k++) {
    const off = (k / 8 - 0.5) * tk * 1.15, tw = Math.sin(k * 1.7) * tk * 0.15;
    along(c, R, quad(x + off * 1.7, y + 4, x + off * 0.6 + tw, y - ht * 0.2, x + off * 0.8, y - ht * 0.42, 9), ht * 0.032, ht * 0.022, () => jit(R, k < 4 ? cols.barkLit : k < 7 ? mix(cols.bark, cols.barkLit, 0.4) : cols.bark, 0.08), { ridge: 0.5 });
  }
};

type Roof = 'tile' | 'thatch' | 'flat';
/** A village house: lime-washed or painted walls, a door, a window, and a tiled, thatched or flat roof (with a water tank). */
const house = (c: Ctx, R: Rand, x: number, y: number, w: number, h: number, roof: Roof, wall: RGB = C.lime, sideDepth = 0.28) => {
  const d = w * sideDepth;
  region(c, R, poly([[x + w, y], [x + w + d, y - d * 0.35], [x + w + d, y - h - d * 0.35], [x + w, y - h]]), [x + w, y - h - d, x + w + d, y], () => mix(wall, C.stoneShade, 0.45), { size: 7, dir: Math.PI / 2 });
  region(c, R, rect(x, y - h, w, h), [x, y - h, x + w, y], (xx, yy) => mix(wall, C.stone, clamp((yy - y + h) / h) * 0.25), { size: 7, dir: Math.PI / 2, spread: 0.12 });
  region(c, R, rect(x - 4, y - h * 0.12, w + 8, h * 0.12), [x - 4, y - h * 0.12, x + w + 4, y], () => mix(C.earthShade, C.red, 0.2), { size: 5, dir: 0 });
  const dw = w * 0.2, dh = h * 0.62;
  region(c, R, rect(x + w * 0.38, y - dh - h * 0.1, dw, dh), [x + w * 0.38, y - dh - h, x + w * 0.38 + dw, y], () => hex('#3a2722'), { size: 4, dir: Math.PI / 2 });
  stroke(c, R, x + w * 0.38 + dw / 2, y - dh - h * 0.1 - 4, 0, dw * 1.3, 6, C.gold, { ridge: 0.3 });
  region(c, R, rect(x + w * 0.72, y - h * 0.68, w * 0.14, h * 0.24), [x + w * 0.72, y - h * 0.7, x + w * 0.86, y - h * 0.4], () => hex('#2f2a2c'), { size: 3, dir: Math.PI / 2 });
  if (roof === 'flat') {
    region(c, R, rect(x - 6, y - h - 16, w + d + 8, 18), [x - 6, y - h - 20, x + w + d + 4, y - h], () => mix(wall, C.stoneLit, 0.3), { size: 5, dir: 0 });
    const tx = x + w * 0.7, ty = y - h - 16;
    region(c, R, rect(tx, ty - 46, 40, 46), [tx, ty - 48, tx + 40, ty], (xx) => mix(hex('#3b3b3e'), hex('#17171a'), clamp((xx - tx) / 40)), { size: 4, dir: Math.PI / 2 });
    return;
  }
  const ov = w * 0.08, rh = h * (roof === 'thatch' ? 0.85 : 0.6);
  const roofPath = poly([[x - ov, y - h + 6], [x + w + d + ov * 0.4, y - h - d * 0.35 + 6], [x + w * 0.82 + d * 0.6, y - h - rh], [x + w * 0.18, y - h - rh]]);
  if (roof === 'tile') {
    region(c, R, roofPath, [x - ov, y - h - rh, x + w + d + ov, y - h + 8], (xx, yy) => mix(Math.floor((yy - (y - h - rh)) / 11) % 2 ? C.terracotta : val(C.terracotta, 0.82), C.tileDark, clamp((xx - x) / (w + d)) * 0.45), { size: 6, dir: 0, spread: 0.06, len: 1.6 });
    for (let xx = x + w * 0.2; xx < x + w * 0.82 + d * 0.6; xx += 12) stroke(c, R, xx, y - h - rh, 0, 18, 6, C.tileDark, { ridge: 0.4 });
  } else {
    region(c, R, roofPath, [x - ov, y - h - rh, x + w + d + ov, y - h + 8], (xx, yy) => mix(C.thatch, C.thatchDark, clamp((xx - x) / (w + d)) * 0.6 + clamp((yy - (y - h - rh)) / rh) * 0.2),
      { size: 5, dir: (xx) => Math.PI / 2 + (xx < x + w / 2 ? 0.45 : -0.25), spread: 0.15, len: 3.4 });
  }
};

/** A white bullock in side view (hump, dewlap, curved horns), standing at (x, y) facing right, length s. */
const bullock = (c: Ctx, R: Rand, x: number, y: number, s: number, shadeK = 1, step = 0) => {
  const white = val(hex('#ece6da'), shadeK), shade = val(hex('#9a9aa8'), shadeK), dark = val(hex('#4a4040'), shadeK);
  const col = (_x: number, yy: number) => mix(white, shade, clamp((yy - (y - s * 0.72)) / (s * 0.42)) * 0.8);
  const leg = (lx: number, swing: number, far: boolean) => along(c, R, [[lx, y - s * 0.45], [lx + swing * 0.5, y - s * 0.22], [lx + swing, y - s * 0.02]], s * 0.07, s * 0.045, () => (far ? val(shade, 0.8) : mix(white, shade, 0.5)), { ridge: 0.3 });
  leg(x - s * 0.24, -step * s * 0.06, true); leg(x + s * 0.3, step * s * 0.06, true);
  const body = new Path2D(); body.ellipse(x, y - s * 0.55, s * 0.42, s * 0.19, 0, 0, Math.PI * 2); body.ellipse(x + s * 0.24, y - s * 0.74, s * 0.11, s * 0.08, 0, 0, Math.PI * 2);
  region(c, R, body, [x - s * 0.45, y - s * 0.85, x + s * 0.45, y - s * 0.35], col, { size: s * 0.04, dir: 0.1, spread: 0.25 });
  const head = poly([[x + s * 0.3, y - s * 0.72], [x + s * 0.48, y - s * 0.66], [x + s * 0.62, y - s * 0.56], [x + s * 0.66, y - s * 0.42], [x + s * 0.58, y - s * 0.4], [x + s * 0.5, y - s * 0.48], [x + s * 0.42, y - s * 0.4], [x + s * 0.32, y - s * 0.38]]);
  region(c, R, head, [x + s * 0.28, y - s * 0.75, x + s * 0.68, y - s * 0.36], (xx) => mix(mix(white, shade, 0.45), val(shade, 0.8), clamp((xx - x - s * 0.3) / (s * 0.36))), { size: s * 0.025, dir: 0.6, spread: 0.25 });
  stroke(c, R, x + s * 0.46, y - s * 0.62, -0.9, s * 0.09, s * 0.035, val(shade, 0.85), { ridge: 0.3 });
  stroke(c, R, x + s * 0.64, y - s * 0.43, 1.1, s * 0.06, s * 0.05, dark, { ridge: 0.2 });
  along(c, R, quad(x + s * 0.53, y - s * 0.62, x + s * 0.5, y - s * 0.8, x + s * 0.42, y - s * 0.84, 5), s * 0.04, s * 0.018, () => val(hex('#4e4038'), shadeK), { ridge: 0.5 });
  stroke(c, R, x + s * 0.5, y - s * 0.6, -0.4, s * 0.07, s * 0.025, shade, { ridge: 0.2 });
  region(c, R, ellipse(x + s * 0.565, y - s * 0.555, s * 0.018, s * 0.014), [x + s * 0.54, y - s * 0.58, x + s * 0.59, y - s * 0.53], () => dark, { size: 2, ridge: 0 });
  leg(x - s * 0.3, step * s * 0.06, false); leg(x + s * 0.24, -step * s * 0.06, false);
  for (const lx of [x - s * 0.3 + step * s * 0.06, x + s * 0.24 - step * s * 0.06]) stroke(c, R, lx, y - s * 0.01, 0, s * 0.06, s * 0.035, dark, { ridge: 0 });
  along(c, R, quad(x - s * 0.41, y - s * 0.62, x - s * 0.46, y - s * 0.45, x - s * 0.43, y - s * 0.25, 5), s * 0.02, s * 0.015, () => shade, { ridge: 0.2 });
  stroke(c, R, x - s * 0.43, y - s * 0.22, Math.PI / 2, s * 0.07, s * 0.03, dark, { ridge: 0 });
};

/** A bullock cart in side view: two yoked bullocks, a cart with a woven arched hood and a big spoked wheel; a driver. */
const bullockCart = (c: Ctx, R: Rand, x: number, y: number, s: number, step = 0) => {
  const wood = hex('#6b4a32'), woodLit = hex('#a37b52'), hood = hex('#9b7448');
  bullock(c, R, x + s * 0.92, y - s * 0.03, s * 0.62, 0.78, -step);
  along(c, R, [[x + s * 0.15, y - s * 0.36], [x + s * 1.2, y - s * 0.46]], s * 0.022, s * 0.018, () => wood, { ridge: 0.3 });
  region(c, R, rect(x - s * 0.5, y - s * 0.42, s * 0.72, s * 0.08), [x - s * 0.5, y - s * 0.42, x + s * 0.22, y - s * 0.34], (xx) => mix(woodLit, wood, clamp((xx - x + s * 0.5) / (s * 0.72))), { size: s * 0.02, dir: 0 });
  const hp = new Path2D(); hp.moveTo(x - s * 0.5, y - s * 0.41); hp.bezierCurveTo(x - s * 0.5, y - s * 0.78, x + s * 0.12, y - s * 0.78, x + s * 0.12, y - s * 0.41); hp.closePath();
  region(c, R, hp, [x - s * 0.5, y - s * 0.75, x + s * 0.12, y - s * 0.4], (xx, yy) => mix(mix(hex('#c9a06a'), hood, clamp((xx - x + s * 0.5) / (s * 0.62))), val(hood, 0.6), clamp((yy - y + s * 0.75) / (s * 0.35)) * 0.4), { size: s * 0.018, dir: Math.PI / 2, spread: 0.1 });
  for (let k = 1; k < 6; k++) { const xx = x - s * 0.5 + (k * s * 0.62) / 6; stroke(c, R, xx, y - s * 0.56, Math.PI / 2, s * 0.3, 3, val(hood, 0.6), { ridge: 0 }); }
  person(c, R, x + s * 0.2, y - s * 0.4, s * 0.42, { kind: 'dhoti', pose: 'sit', cloth: hex('#efe6d2'), cloth2: hex('#c55a3a') });
  along(c, R, [[x + s * 0.27, y - s * 0.62], [x + s * 0.55, y - s * 0.9]], 3, 2, () => wood, { ridge: 0 });
  bullock(c, R, x + s * 0.86, y, s * 0.64, 1, step);
  const wx = x - s * 0.12, wy = y - s * 0.27, wr = s * 0.27;
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; along(c, R, [[wx, wy], [wx + Math.cos(a) * wr, wy + Math.sin(a) * wr]], s * 0.016, s * 0.012, () => (Math.cos(a) < 0 ? woodLit : wood), { ridge: 0.3 }); }
  const rim: [number, number][] = Array.from({ length: 33 }, (_, i) => [wx + Math.cos((i / 32) * Math.PI * 2) * wr, wy + Math.sin((i / 32) * Math.PI * 2) * wr]);
  along(c, R, rim, s * 0.035, s * 0.035, (u) => mix(woodLit, wood, Math.abs(u - 0.5) * 2), { ridge: 0.45 });
  region(c, R, ellipse(wx, wy, s * 0.04, s * 0.04), [wx - 9, wy - 9, wx + 9, wy + 9], () => hex('#3a2a1e'), { size: 4 });
};

type PersonOpts = { kind: 'saree' | 'dhoti' | 'kid'; pose: 'stand' | 'walk' | 'carry' | 'bend' | 'sit' | 'tell' | 'back'; cloth: RGB; cloth2?: RGB; skin?: RGB; hair?: RGB; face?: 1 | -1; /** 'tell': the raised hand's swing, -1..1 (0 = upright) */ gesture?: number; /** head tilt, radians */ nod?: number };
/** A person at (x, y) = feet (or seat), height h: a readable silhouette with a few painted dabs of light. */
const person = (c: Ctx, R: Rand, x: number, y: number, h: number, o: PersonOpts) => {
  const skin = o.skin ?? C.skin, hair = o.hair ?? C.hair, cloth = o.cloth, cloth2 = o.cloth2 ?? val(cloth, 0.7), sz = Math.max(2.2, h * 0.035);
  const lit = (base: RGB) => (xx: number) => mix(mix(base, [255, 240, 210], 0.18), val(base, 0.68), clamp((xx - x + h * 0.15) / (h * 0.3)));
  const limb = (pts: [number, number][], w: number, col: RGB) => along(c, R, pts, w, w * 0.8, () => col, { ridge: 0.3, bristles: 0 });
  const head = (hx: number, hy: number, r: number, bun = true) => {
    region(c, R, ellipse(hx, hy, r * 0.82, r), [hx - r, hy - r, hx + r, hy + r], lit(skin), { size: sz * 0.8, dir: Math.PI / 2 });
    const hp = new Path2D(); hp.ellipse(hx + r * 0.1, hy - r * 0.35, r * 0.9, r * 0.7, 0, Math.PI, Math.PI * 2.05); if (bun) hp.ellipse(hx + r * 0.75, hy - r * 0.1, r * 0.45, r * 0.4, 0, 0, Math.PI * 2);
    region(c, R, hp, [hx - r, hy - r * 1.2, hx + r * 1.3, hy + r * 0.3], () => hair, { size: sz * 0.7, dir: 0 });
  };
  if (o.pose === 'back') {
    region(c, R, ellipse(x, y - h * 0.12, h * 0.3, h * 0.13), [x - h * 0.3, y - h * 0.25, x + h * 0.3, y], lit(cloth2), { size: sz, dir: 0 });
    const torso = poly([[x - h * 0.2, y - h * 0.15], [x - h * 0.17, y - h * 0.55], [x - h * 0.1, y - h * 0.62], [x + h * 0.1, y - h * 0.62], [x + h * 0.17, y - h * 0.55], [x + h * 0.2, y - h * 0.15]]);
    region(c, R, torso, [x - h * 0.2, y - h * 0.62, x + h * 0.2, y - h * 0.14], lit(cloth), { size: sz, dir: Math.PI / 2 });
    // arms at the sides, a neck, ears, then the hair: girls get a plait down the back
    const girl = rnd(x * 0.37) > 0.45;
    for (const sd of [-1, 1]) limb([[x + sd * h * 0.18, y - h * 0.56], [x + sd * h * 0.22, y - h * 0.38], [x + sd * h * 0.2, y - h * 0.2]], h * 0.06, val(skin, 0.85));
    region(c, R, rect(x - h * 0.045, y - h * 0.68, h * 0.09, h * 0.08), [x - h * 0.05, y - h * 0.69, x + h * 0.05, y - h * 0.59], () => val(skin, 0.8), { size: sz * 0.5 });
    for (const sd of [-1, 1]) region(c, R, ellipse(x + sd * h * 0.125, y - h * 0.75, h * 0.025, h * 0.035), [x + sd * h * 0.125 - h * 0.03, y - h * 0.79, x + sd * h * 0.125 + h * 0.03, y - h * 0.71], () => skin, { size: 3 });
    region(c, R, ellipse(x, y - h * 0.77, h * 0.125, h * 0.14), [x - h * 0.13, y - h * 0.92, x + h * 0.13, y - h * 0.63], (px) => mix(val(hair, 1.6), hair, clamp((px - x + h * 0.12) / (h * 0.24))), { size: sz * 0.6, dir: Math.PI / 2, ridge: 0.5 });
    if (girl) { along(c, R, [[x, y - h * 0.66], [x + h * 0.01, y - h * 0.52], [x - h * 0.005, y - h * 0.4]], h * 0.04, h * 0.035, () => hair, { ridge: 0.5, bristles: 0 }); region(c, R, ellipse(x, y - h * 0.38, h * 0.025, h * 0.02), [x - h * 0.03, y - h * 0.4, x + h * 0.03, y - h * 0.36], () => hex('#e0405a'), { size: 3 }); }
    return;
  }
  if (o.pose === 'sit' || o.pose === 'tell') {
    const sareeLike = o.kind === 'saree';
    // crossed legs under the drape: a wide low mound with a border
    const lap = new Path2D(); lap.moveTo(x - h * 0.36, y); lap.quadraticCurveTo(x - h * 0.38, y - h * 0.17, x - h * 0.12, y - h * 0.2); lap.lineTo(x + h * 0.12, y - h * 0.2); lap.quadraticCurveTo(x + h * 0.38, y - h * 0.17, x + h * 0.36, y); lap.closePath();
    region(c, R, lap, [x - h * 0.38, y - h * 0.21, x + h * 0.38, y + 2], lit(sareeLike ? cloth : hex('#efe6d2')), { size: sz, dir: 0.1 });
    if (sareeLike) along(c, R, [[x - h * 0.35, y - h * 0.02], [x, y - h * 0.035], [x + h * 0.35, y - h * 0.02]], sz * 1.3, sz * 1.3, () => C.gold, { ridge: 0.4, bristles: 0 });
    // torso: blouse, then the pallu over the left shoulder and across the chest
    const torso = poly([[x - h * 0.15, y - h * 0.18], [x - h * 0.13, y - h * 0.48], [x - h * 0.09, y - h * 0.56], [x + h * 0.09, y - h * 0.56], [x + h * 0.13, y - h * 0.48], [x + h * 0.15, y - h * 0.18]]);
    region(c, R, torso, [x - h * 0.16, y - h * 0.57, x + h * 0.16, y - h * 0.17], lit(sareeLike ? cloth2 : cloth), { size: sz, dir: Math.PI / 2 });
    if (sareeLike) {
      region(c, R, poly([[x - h * 0.1, y - h * 0.56], [x - h * 0.01, y - h * 0.56], [x + h * 0.15, y - h * 0.26], [x + h * 0.15, y - h * 0.18], [x + h * 0.03, y - h * 0.18]]), [x - h * 0.1, y - h * 0.57, x + h * 0.16, y - h * 0.17], lit(cloth), { size: sz, dir: 1.0 });
      along(c, R, [[x - h * 0.01, y - h * 0.56], [x + h * 0.15, y - h * 0.26]], sz * 1.1, sz * 1.1, () => C.gold, { ridge: 0.4, bristles: 0 });
    }
    // left forearm resting on the knee; right hand raised as she speaks
    limb([[x - h * 0.12, y - h * 0.5], [x - h * 0.2, y - h * 0.32], [x - h * 0.08, y - h * 0.22]], h * 0.05, skin);
    region(c, R, ellipse(x - h * 0.07, y - h * 0.22, h * 0.035, h * 0.028), [x - h * 0.11, y - h * 0.26, x - h * 0.03, y - h * 0.19], () => C.skinLit, { size: sz * 0.6 });
    if (o.pose === 'tell') {
      limb([[x + h * 0.12, y - h * 0.5], [x + h * 0.26, y - h * 0.4]], h * 0.055, skin);
      // the forearm swings about the elbow as she speaks (gesture), the open hand following it
      const ga = (o.gesture ?? 0) * 0.55, ex = x + h * 0.26, ey = y - h * 0.4, rot = (dx: number, dy: number): [number, number] => [ex + (dx * Math.cos(ga) - dy * Math.sin(ga)) * h, ey + (dx * Math.sin(ga) + dy * Math.cos(ga)) * h];
      const [wx, wy] = rot(0.03, -0.18), [hx2, hy2] = rot(0.03, -0.23);
      limb([[ex, ey], [wx, wy]], h * 0.05, skin);
      c.save(); c.translate(hx2, hy2); c.rotate(ga); c.translate(-hx2, -hy2);
      region(c, R, ellipse(hx2, hy2, h * 0.038, h * 0.05), [hx2 - h * 0.05, hy2 - h * 0.06, hx2 + h * 0.05, hy2 + h * 0.06], lit(C.skinLit), { size: sz * 0.5, dir: Math.PI / 2 });
      for (let k = 0; k < 4; k++) stroke(c, R, hx2 - h * 0.02 + k * h * 0.014, hy2 - h * 0.055, -Math.PI / 2, h * 0.04, h * 0.012, C.skinLit, { ridge: 0.3, bristles: 0 });
      c.restore();
      stroke(c, R, x + h * 0.27, y - h * 0.45, 0.2, h * 0.05, h * 0.02, C.gold, { ridge: 0.5, bristles: 0 }); // bangles
    } else limb([[x + h * 0.12, y - h * 0.5], [x + h * 0.2, y - h * 0.32], [x + h * 0.08, y - h * 0.22]], h * 0.05, skin);
    // neck and head: face with a shadow side, eyes, a bindi; hair pulled back to a bun behind
    region(c, R, rect(x - h * 0.03, y - h * 0.61, h * 0.06, h * 0.06), [x - h * 0.04, y - h * 0.62, x + h * 0.04, y - h * 0.55], () => val(skin, 0.85), { size: sz * 0.6 });
    const hr = h * 0.085, hx = x, hy = y - h * 0.7;
    if (o.nod) { c.save(); c.translate(hx, hy + hr); c.rotate(o.nod); c.translate(-hx, -hy - hr); }
    region(c, R, ellipse(hx + hr * 0.55, hy - hr * 0.25, hr * 0.5, hr * 0.45), [hx, hy - hr, hx + hr * 1.1, hy + hr * 0.3], () => hair, { size: sz * 0.6 });
    region(c, R, ellipse(hx, hy, hr * 0.8, hr), [hx - hr, hy - hr, hx + hr, hy + hr], lit(skin), { size: sz * 0.55, dir: Math.PI / 2 });
    const hp = new Path2D(); hp.ellipse(hx, hy - hr * 0.45, hr * 0.86, hr * 0.62, 0, Math.PI * 1.02, Math.PI * 1.98); hp.closePath();
    region(c, R, hp, [hx - hr, hy - hr * 1.1, hx + hr, hy - hr * 0.3], () => hair, { size: sz * 0.5, dir: 0 });
    if (h > 150) {
      for (const ex of [-0.32, 0.28]) region(c, R, ellipse(hx + ex * hr, hy - hr * 0.05, hr * 0.12, hr * 0.07), [hx + ex * hr - hr * 0.14, hy - hr * 0.13, hx + ex * hr + hr * 0.14, hy + hr * 0.03], () => hex('#2a1a14'), { size: 2, ridge: 0 });
      region(c, R, ellipse(hx - hr * 0.02, hy - hr * 0.36, hr * 0.08, hr * 0.08), [hx - hr * 0.12, hy - hr * 0.45, hx + hr * 0.08, hy - hr * 0.27], () => hex('#c0242c'), { size: 2, ridge: 0 });
      stroke(c, R, hx + hr * 0.12, hy + hr * 0.2, Math.PI / 2, hr * 0.3, hr * 0.12, val(skin, 0.75), { ridge: 0.2, bristles: 0 });
      stroke(c, R, hx, hy + hr * 0.55, 0, hr * 0.35, hr * 0.08, hex('#6a3a2c'), { ridge: 0, bristles: 0 });
    }
    if (o.nod) c.restore();
    return;
  }
  const bend = o.pose === 'bend';
  const hipY = y - h * 0.5, shoulderY = bend ? y - h * 0.55 : y - h * 0.82, f = o.face ?? 1, sx = bend ? x + f * h * 0.3 : x;
  if (o.kind === 'saree') {
    region(c, R, poly([[x - h * 0.11, hipY], [x + h * 0.11, hipY], [x + h * 0.16, y], [x - h * 0.15, y]]), [x - h * 0.16, hipY, x + h * 0.17, y], lit(cloth), { size: sz, dir: Math.PI / 2 });
    along(c, R, [[x - h * 0.15, y - h * 0.03], [x + h * 0.16, y - h * 0.03]], sz * 1.2, sz * 1.2, () => C.gold, { ridge: 0.3, bristles: 0 });
  } else {
    const st = o.pose === 'walk' ? 0.08 : 0.03;
    limb([[x - h * 0.05, hipY], [x - h * (0.05 + st), y]], h * 0.06, val(skin, 0.9));
    limb([[x + h * 0.05, hipY], [x + h * (0.05 + st), y]], h * 0.06, skin);
    region(c, R, poly([[x - h * 0.11, hipY - 4], [x + h * 0.11, hipY - 4], [x + h * 0.13, y - h * 0.18], [x - h * 0.13, y - h * 0.18]]), [x - h * 0.13, hipY - 4, x + h * 0.13, y - h * 0.18], lit(o.kind === 'dhoti' ? hex('#efe6d2') : cloth2), { size: sz, dir: Math.PI / 2 });
  }
  const torso = poly([[x - h * 0.1, hipY], [x + h * 0.1, hipY], [sx + h * 0.11, shoulderY], [sx - h * 0.11, shoulderY]]);
  region(c, R, torso, [Math.min(x, sx) - h * 0.12, Math.min(hipY, shoulderY) - 4, Math.max(x, sx) + h * 0.12, Math.max(hipY, shoulderY) + 4], lit(o.kind === 'saree' ? cloth2 : cloth), { size: sz, dir: Math.PI / 2 });
  if (o.kind === 'saree') along(c, R, [[sx + f * h * 0.1, shoulderY], [x - f * h * 0.09, hipY]], h * 0.07, h * 0.06, () => cloth, { ridge: 0.3, bristles: 0 });
  if (o.pose === 'carry') {
    limb([[sx - h * 0.1, shoulderY + 4], [sx - h * 0.14, shoulderY - h * 0.1], [sx - h * 0.06, shoulderY - h * 0.2]], h * 0.045, skin);
    region(c, R, ellipse(sx, shoulderY - h * 0.29, h * 0.1, h * 0.08), [sx - h * 0.11, shoulderY - h * 0.38, sx + h * 0.11, shoulderY - h * 0.2], (xx) => mix(C.gold, val(C.gold, 0.55), clamp((xx - sx + h * 0.1) / (h * 0.2))), { size: sz * 0.8, dir: 0 });
    limb([[sx + h * 0.1, shoulderY + 4], [sx + h * 0.13, hipY - h * 0.05]], h * 0.045, skin);
  } else if (bend) {
    limb([[sx, shoulderY + 4], [sx + f * h * 0.08, y - h * 0.12]], h * 0.045, skin);
    limb([[sx - f * h * 0.04, shoulderY + 4], [sx + f * h * 0.02, y - h * 0.1]], h * 0.045, val(skin, 0.85));
  } else {
    const sw = o.pose === 'walk' ? 0.06 : 0.01;
    limb([[sx - h * 0.1, shoulderY + 4], [sx - h * (0.13 + sw), hipY + h * 0.02]], h * 0.045, val(skin, 0.9));
    limb([[sx + h * 0.1, shoulderY + 4], [sx + h * (0.13 + sw), hipY + h * 0.02]], h * 0.045, skin);
  }
  const hx = bend ? sx + f * h * 0.1 : sx, hy = bend ? shoulderY - h * 0.02 : shoulderY - h * 0.1;
  head(hx, hy, h * 0.065, o.kind === 'saree');
  if (o.kind === 'dhoti' && o.cloth2) stroke(c, R, hx, hy - h * 0.05, 0, h * 0.13, h * 0.05, o.cloth2, { ridge: 0.3 });
};

/** Water painted as horizontal dabs, with an optional broken reflection of a warm shape above it. */
const water = (c: Ctx, R: Rand, x0: number, x1: number, y0: number, y1: number, deep: RGB, lit: RGB, refl?: { x: number; w: number; col: RGB; ht: number }) => {
  region(c, R, rect(x0, y0, x1 - x0, y1 - y0), [x0, y0, x1, y1], (_x, y) => ramp([mix(lit, deep, 0.4), deep, val(deep, 0.75)], (y - y0) / (y1 - y0), 5), { size: 9, dir: 0, spread: 0.04, len: 3.5, ridge: 0.2 });
  if (refl) for (let i = 0; i < refl.ht / 4; i++) {
    const yy = y0 + 6 + i * 4 + R() * 3, u = (yy - y0) / refl.ht, half = refl.w * (0.5 + 0.5 * u) * (0.6 + R() * 0.5);
    stroke(c, R, refl.x + (R() - 0.5) * 18, yy, 0, half, 3.5 + R() * 3, jit(R, mix(refl.col, deep, 0.25 + u * 0.6), 0.08), { alpha: 0.8 * (1 - u * 0.7), ridge: 0.15 });
  }
};

/** An auto-rickshaw in side view: yellow and green body, black canvas top, two wheels seen. */
const autoRickshaw = (c: Ctx, R: Rand, x: number, y: number, s: number) => {
  const yel = hex('#e9c23a'), grn = hex('#3f7a4c'), blk = hex('#262426');
  const body = new Path2D(); body.moveTo(x - s * 0.5, y - s * 0.12); body.lineTo(x - s * 0.5, y - s * 0.42); body.lineTo(x + s * 0.18, y - s * 0.42); body.quadraticCurveTo(x + s * 0.5, y - s * 0.42, x + s * 0.52, y - s * 0.12); body.closePath();
  region(c, R, body, [x - s * 0.5, y - s * 0.45, x + s * 0.53, y - s * 0.1], (xx, yy) => (yy < y - s * 0.3 ? mix(yel, val(yel, 0.75), clamp((xx - x) / s + 0.5)) : mix(grn, val(grn, 0.7), clamp((xx - x) / s + 0.5))), { size: s * 0.03, dir: 0 });
  const top = new Path2D(); top.moveTo(x - s * 0.52, y - s * 0.42); top.lineTo(x - s * 0.5, y - s * 0.78); top.quadraticCurveTo(x + s * 0.05, y - s * 0.86, x + s * 0.32, y - s * 0.72); top.lineTo(x + s * 0.3, y - s * 0.42); top.closePath();
  region(c, R, top, [x - s * 0.53, y - s * 0.87, x + s * 0.33, y - s * 0.4], (xx) => mix(hex('#3c3a3e'), blk, clamp((xx - x) / s + 0.5)), { size: s * 0.03, dir: 0.1 });
  region(c, R, rect(x - s * 0.1, y - s * 0.7, s * 0.36, s * 0.26), [x - s * 0.1, y - s * 0.7, x + s * 0.26, y - s * 0.44], () => hex('#8fa6ae'), { size: s * 0.025, dir: Math.PI / 2 });
  for (const wx of [x - s * 0.32, x + s * 0.36]) {
    region(c, R, ellipse(wx, y - s * 0.1, s * 0.1, s * 0.1), [wx - s * 0.11, y - s * 0.21, wx + s * 0.11, y + 1], () => blk, { size: s * 0.02 });
    region(c, R, ellipse(wx, y - s * 0.1, s * 0.04, s * 0.04), [wx - s * 0.05, y - s * 0.15, wx + s * 0.05, y - s * 0.05], () => hex('#b8b4ac'), { size: s * 0.012 });
  }
};

// ---------------------------------------------------------------- overlay type

/** Clean label over the painting: serif title, sans sub, a soft dark halo, an optional leader to `lead`. */
const Label: React.FC<{ x: number; y: number; title?: string; sub?: string; u: number; anchor?: 'start' | 'middle' | 'end'; lead?: [number, number]; ink: string; accent: string; size?: number }> = ({ x, y, title, sub, u, anchor = 'start', lead, ink, accent, size = 76 }) => {
  if (u <= 0) return null;
  const k = inOut(u), estW = Math.max((title ?? '').length * size * 0.42, (sub ?? '').length * 42 * 0.5);
  const from: [number, number] = anchor === 'start' && lead && lead[0] > x + estW ? [x + estW + 26, y - size * 0.28] : [x + (anchor === 'end' ? 14 : anchor === 'middle' ? 0 : -14), y + (anchor === 'middle' ? 30 : 22)];
  const d = lead ? `M ${from[0]} ${from[1]} L ${lerp(from[0], lead[0], k)} ${lerp(from[1], lead[1], k)}` : '';
  return (
    <g opacity={clamp(u * 3)}>
      <defs><filter id="pt-halo" x="-30%" y="-60%" width="160%" height="220%"><feDropShadow dx={0} dy={3} stdDeviation={9} floodColor="#120c08" floodOpacity={0.85} /></filter></defs>
      {lead && <g>
        <path d={d} stroke="#120c08" strokeOpacity={0.45} strokeWidth={11} strokeLinecap="round" fill="none" />
        <path d={d} stroke={ink} strokeWidth={6} strokeLinecap="round" fill="none" />
        {k > 0.95 && <circle cx={lead[0]} cy={lead[1]} r={12} fill={accent} stroke={ink} strokeWidth={5} />}
      </g>}
      <g filter="url(#pt-halo)" transform={`translate(0 ${(1 - k) * 18})`}>
        {title && <text x={x} y={y} textAnchor={anchor} fontFamily={SERIF} fontSize={size} fill={ink} stroke={ink} strokeWidth={size * 0.022} strokeLinejoin="round">{title}</text>}
        {sub && <text x={x} y={y + size * 0.78} textAnchor={anchor} fontFamily={SANS} fontWeight={600} fontSize={44} fill={ink}>{sub}</text>}
      </g>
    </g>
  );
};

const birds = (c: Ctx, t: number, map: (x: number, y: number) => [number, number], zoom: number, n = 5) => {
  c.strokeStyle = 'rgba(40,30,35,0.85)'; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const bx = 420 + i * 60 + t * (28 + i * 3), by = 260 + rnd(i) * 90 - t * 6, fl = Math.sin(t * 9 + i * 1.7) * 0.6;
    const [sx, sy] = map(bx, by), s = 9 * zoom;
    c.lineWidth = Math.max(2.4, 3 * zoom);
    c.beginPath(); c.moveTo(sx - s, sy - s * fl); c.quadraticCurveTo(sx - s * 0.4, sy - s * 0.3, sx, sy); c.quadraticCurveTo(sx + s * 0.4, sy - s * 0.3, sx + s, sy - s * fl); c.stroke();
  }
};
const glints = (c: Ctx, t: number, map: (x: number, y: number) => [number, number], zoom: number, x0: number, x1: number, y0: number, y1: number, n = 40) => {
  for (let i = 0; i < n; i++) {
    const a = 0.5 + 0.5 * Math.sin(t * (1.3 + rnd(i) * 2) + i * 2.1);
    if (a < 0.6) continue;
    const [sx, sy] = map(lerp(x0, x1, rnd(i + 7)), lerp(y0, y1, rnd(i + 19)));
    c.fillStyle = `rgba(255,236,196,${((a - 0.6) * 1.6).toFixed(3)})`; c.fillRect(sx - 14 * zoom, sy - 1.5 * zoom, 28 * zoom, 3.2 * zoom);
  }
};

// ---------------------------------------------------------------- scenes

/** Painted figures that move: each frame paints them afresh at their place in the picture (same seed, so the brush
 *  marks hold still on the body), alternating a stride and a standing pose about three times a second with a small
 *  bob, like stop-motion paint. */
const liveFigures = (c: Ctx, v: View, draw: (c: Ctx) => void, dx = 0, dw = W) => {
  c.save(); c.beginPath(); c.rect(dx, 0, dw, H); c.clip();
  c.setTransform(v.zoom, 0, 0, v.zoom, dx - v.sx * v.zoom, -v.sy * v.zoom); c.lineJoin = 'round'; draw(c); c.restore();
};
const strideAt = (t: number, k: number) => Math.floor(t * 6 + k * 1.7) % 2 === 0;

/** The temple at golden hour: sky, sun, hills, the striped compound wall, the gopuram, palms and the tank in front. */
const paintTemple = (c: Ctx) => {
  const R = seeded(11);
  sky(c, R, W, 760, [hex('#5d7da3'), hex('#9aa3b9'), hex('#e9b88f'), hex('#f6d49c')], { x: 640, y: 545, r: 44, col: hex('#fff0c4') });
  clouds(c, R, [[620, 170, 520], [1500, 120, 420], [330, 300, 380], [1720, 330, 300]], hex('#8a8fae'), hex('#f2bf8e'));
  hills(c, R, 0, W, 640, 120, 0.0021, 3, hex('#8f8db0'), hex('#a7a2b4'), 760, 20);
  hills(c, R, 0, W, 690, 60, 0.004, 9, hex('#6f7b6c'), hex('#7d8270'), 760, 16);
  for (const [x, hgt] of [[120, 320], [1800, 300], [1680, 260], [30, 260]] as [number, number][]) palm(c, R, x, 730, hgt, (R() - 0.5) * 50, 0.8, true);
  stripedWall(c, R, 420, 1880, 640, 90);
  gopuram(c, R, 1150, 690, 520, 178, 84, 7);
  region(c, R, rect(0, 730, W, 70), [0, 730, W, 800], (x) => mix(C.earth, C.stoneLit, clamp(1 - x / W) * 0.3), { size: 12, dir: 0 });
  region(c, R, rect(0, 790, W, 130), [0, 790, W, 920], () => mix(C.stone, C.stoneShade, 0.45), { size: 10, dir: 0 });
  for (let i = 0; i < 5; i++) {
    const y = 790 + i * 24, inset = i * 30;
    region(c, R, rect(inset, y, W - inset * 2, 24), [inset, y, W - inset, y + 24], () => (i % 2 ? mix(C.stone, C.stoneShade, 0.35) : C.stoneLit), { size: 8, dir: 0, spread: 0.05 });
  }
  water(c, R, 150, W - 150, 910, H, C.water, C.waterLit, { x: 1150, w: 360, col: C.stoneLit, ht: 170 });
  region(c, R, poly([[0, 905], [150, 905], [240, H], [0, H]]), [0, 900, 245, H], () => mix(C.stone, C.stoneShade, 0.4), { size: 8, dir: 0.5 });
  region(c, R, poly([[W, 905], [W - 150, 905], [W - 240, H], [W, H]]), [W - 245, 900, W, H], () => mix(C.stone, C.stoneShade, 0.55), { size: 8, dir: -0.5 });
  for (let i = 0; i < 26; i++) stroke(c, R, 640 + (R() - 0.5) * 60, 925 + i * 6, 0, 30 + R() * 50, 4, hex('#ffe2a8'), { alpha: 0.7 - i * 0.02, ridge: 0.1 });
  person(c, R, 1560, 812, 96, { kind: 'dhoti', pose: 'stand', cloth: hex('#efe6d2'), cloth2: hex('#c55a3a') });
  palm(c, R, 230, 860, 580, 70, 1.05);
  palm(c, R, 380, 830, 430, -60, 0.95);
  palm(c, R, 1830, 880, 520, -80, 0.9);
};

const SlowPush: React.FC<SceneProps> = ({ palette, at = 0, title = 'The gopuram', sub = 'gateway tower of the temple' }) => {
  const p = usePalette(PAINTED, palette), t = useT(at), S = 1.5;
  const u = inOut((t - 0.2) / 3.3), zoom = lerp(1, 1.3, u), cx = lerp(960, 1150, u), cy = lerp(540, 440, u);
  const labelU = tramp(t, 3.6, 0.7);
  const vw = W / zoom, vh = H / zoom, sx = clamp(cx - vw / 2, 0, W - vw), sy = clamp(cy - vh / 2, 0, H - vh);
  const map = (x: number, y: number): [number, number] => [(x - sx) * zoom, (y - sy) * zoom];
  const [lx, ly] = map(1062, 320);
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <Canvas draw={(c) => {
        const v = blit(c, painting('temple', W, H, S, paintTemple), S, W, H, cx, cy, zoom);
        birds(c, t, (x, y) => toScreen(v, x, y), zoom);
        glints(c, t, (x, y) => toScreen(v, x, y), zoom, 200, 1700, 930, 1060, 50);
        // two women cross the temple steps toward the gate: one carrying a pot, one walking behind her
        liveFigures(c, v, (c) => {
          for (const [k, x0, y, h, pose, cl, cl2] of [[0, 520, 812, 92, 'carry', '#b8332c', '#7e2a3a'], [1, 440, 838, 88, 'walk', '#d9a63a', '#4c6b4c']] as const) {
            const up = strideAt(t, k), x = x0 + t * 46;
            person(c, seeded(40 + k), x, y - (up ? 3 : 0), h, { kind: 'saree', pose: up || pose === 'carry' ? pose : 'stand', cloth: hex(cl), cloth2: hex(cl2) });
          }
        });
      }} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Label x={110} y={230} title={title} sub={sub} u={labelU} lead={[lx, ly]} ink={p.ink} accent={p.accent} />
      </svg>
    </AbsoluteFill>
  );
};

/** The village by the pond: 'then' with thatched huts and a bullock cart, 'now' with tiled and concrete houses and an auto. */
const paintVillage = (now: boolean) => (c: Ctx) => {
  const R = seeded(now ? 23 : 21), w = 940;
  sky(c, R, w, 620, [hex('#86a4c4'), hex('#b9c4cf'), hex('#ecd9b6')]);
  clouds(c, R, [[300, 160, 360], [720, 230, 260]], hex('#c7cdd8'), hex('#f2e4c8'));
  hills(c, R, 0, w, 560, 70, 0.006, 5, hex('#8d9bb0'), hex('#9fa9b3'), 640, 16);
  for (let i = 0; i < 14; i++) dabs(c, R, i * 72 + R() * 30, 600 + R() * 10, 40, 16, () => jit(R, mix(C.leafDark, hex('#6c7c7a'), 0.5), 0.08), 13);
  gopuram(c, R, 690, 590, 150, 46, 22, 5);
  region(c, R, rect(0, 620, w, 140), [0, 620, w, 760], (_x, y) => mix(hex('#93a35a'), hex('#6d7f3e'), (y - 620) / 140), { size: 12, dir: 0 });
  if (now) {
    house(c, R, 360, 760, 150, 120, 'flat', hex('#a9c6d8'));
    house(c, R, 560, 770, 170, 115, 'tile', hex('#e9c7b9'));
    house(c, R, 780, 760, 130, 120, 'flat', hex('#f0dca4'));
    along(c, R, [[330, 780], [334, 520]], 9, 7, () => hex('#7f7a74'), { ridge: 0.3 });
    c.strokeStyle = 'rgba(40,34,30,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 560); c.quadraticCurveTo(170, 600, 334, 535); c.quadraticCurveTo(640, 590, w, 545); c.stroke();
  } else {
    house(c, R, 380, 760, 130, 95, 'thatch', hex('#cfa978'));
    house(c, R, 580, 770, 150, 100, 'thatch', hex('#d8b688'));
    house(c, R, 790, 755, 110, 90, 'thatch', hex('#c9a170'));
  }
  region(c, R, poly([[0, 760], [w, 760], [w, 880], [0, 900]]), [0, 760, w, 900], (_x, y) => (now ? mix(hex('#6f6c6a'), hex('#8c8884'), (y - 760) / 140) : mix(C.earth, C.earthShade, (y - 760) / 140)), { size: 10, dir: 0 });
  water(c, R, 0, w, 890, H, hex('#45707a'), hex('#9cbab6'));
  banyan(c, R, 170, 800, 560, 470);
  person(c, R, 860, 880, 130, now ? { kind: 'saree', pose: 'stand', cloth: hex('#2f7d78'), cloth2: hex('#d6a236') } : { kind: 'saree', pose: 'carry', cloth: hex('#b8332c'), cloth2: hex('#7e2a3a') });
};

const TwoPictures: React.FC<SceneProps> = ({ palette, at = 0, items = ['1960|thatched roofs, a mud road', 'Today|tiled roofs, a paved road'] }) => {
  const p = usePalette(PAINTED, palette), t = useT(at), S = 1.25, pw = 940;
  const [a, b] = [0, 1].map((i) => (items[i] ?? '').split('|'));
  const inA = tramp(t, 0, 0.8), inB = tramp(t, 0.5, 0.8), div = tramp(t, 1.0, 0.8), lA = tramp(t, 1.6, 0.6), lB = tramp(t, 2.3, 0.6);
  const drift = inOut(t / 5.5) * 30;
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <Canvas draw={(c) => {
        const A = painting('village-then', pw, H, S, paintVillage(false)), B = painting('village-now', pw, H, S, paintVillage(true));
        // then, the bullock cart plods along the mud road; today, the auto rickshaw drives the paved one, faster
        c.globalAlpha = inA; const vA = blit(c, A, S, pw, H, pw / 2 + drift * 0.3, 540, 1.035, 0, 950);
        liveFigures(c, vA, (c) => bullockCart(c, seeded(61), 330 + t * 26, 870, 230, Math.sin(t * 6.5)), 0, 950);
        c.globalAlpha = inB; const vB = blit(c, B, S, pw, H, pw / 2 + drift * 0.3, 540, 1.035, 970, 950);
        liveFigures(c, vB, (c) => autoRickshaw(c, seeded(62), 360 + t * 50, 860 - (Math.floor(t * 8) % 2) * 1.5, 190), 970, 950); c.globalAlpha = 1;
        const R = seeded(5); c.save(); c.beginPath(); c.rect(950, 0, 20, H * div); c.clip();
        for (let y = 0; y < H; y += 26) stroke(c, R, 960, y, Math.PI / 2, 40, 20, hex('#efe0c2'), { ridge: 0.4, alpha: 1 });
        c.restore();
      }} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <defs><linearGradient id="pt-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#120c08" stopOpacity={0} /><stop offset="1" stopColor="#120c08" stopOpacity={0.72} /></linearGradient></defs>
        <rect x={0} y={H - 260} width={W} height={260} fill="url(#pt-band)" opacity={Math.max(lA, lB)} />
        <Label x={70} y={H - 120} title={a[0]} sub={a[1]} u={lA} ink={p.ink} accent={p.accent} size={84} />
        <Label x={1040} y={H - 120} title={b[0]} sub={b[1]} u={lB} ink={p.ink} accent={p.accent} size={84} />
      </svg>
    </AbsoluteFill>
  );
};

/** Night under the banyan: the village platform round the tree, a grandmother telling a story, children listening, a lamp. */
const paintNightLit = (c: Ctx) => {
  const R = seeded(31);
  sky(c, R, W, 700, [hex('#2d2a3e'), hex('#4b3d4a'), hex('#6e4c3e')]);
  region(c, R, ellipse(1700, 330, 40, 40), [1655, 285, 1745, 375], () => hex('#e9d6b0'), { size: 8, ridge: 0.2 });
  const hs: [number, number, number, number, Roof][] = [[60, 690, 220, 160, 'tile'], [1340, 690, 200, 150, 'tile'], [1590, 700, 240, 170, 'tile'], [300, 700, 160, 120, 'thatch']];
  for (const [x, y, w, h, r] of hs) house(c, R, x, y, w, h, r, hex('#d9c5a4'));
  region(c, R, rect(0, 700, W, 380), [0, 700, W, H], (_x, y) => mix(hex('#8a6448'), hex('#4a3428'), (y - 700) / 380), { size: 14, dir: 0 });
  const plat = poly([[460, 780], [1460, 780], [1500, 860], [420, 860]]);
  region(c, R, plat, [420, 770, 1500, 860], (x, y) => mix(C.stoneLit, C.stone, (y - 780) / 80 + clamp((x - 960) / 1000) * 0.3), { size: 9, dir: 0 });
  region(c, R, rect(440, 760, 1040, 22), [440, 760, 1480, 782], () => C.stoneLit, { size: 7, dir: 0 });
  banyan(c, R, 760, 770, 1300, 900, { lit: hex('#b9a24a'), mid: hex('#6f6a32'), deep: hex('#2e301f'), bark: hex('#5a4030'), barkLit: hex('#b4865a') });
  region(c, R, poly([[1170, 770], [1210, 770], [1200, 744], [1180, 744]]), [1168, 740, 1212, 772], () => C.gold, { size: 4, dir: Math.PI / 2 });
  region(c, R, ellipse(1190, 742, 26, 8), [1162, 732, 1218, 750], () => val(C.gold, 0.9), { size: 4, dir: 0 });
  const kids: [number, number, RGB][] = [[840, 960, hex('#c9473a')], [990, 985, hex('#3d6fa8')], [1140, 965, hex('#d9a63a')], [1290, 990, hex('#6b4f8a')]];
  for (const [x, y, col] of kids) person(c, R, x, y, 190 + R() * 25, { kind: 'kid', pose: 'back', cloth: col, cloth2: hex('#3a3c55') });
};
/** The same picture in moonlight: one graded copy of the lit painting (dark, cool, desaturated), then stars. */
const paintNight = (lit: boolean) => (c: Ctx) => {
  if (lit) return paintNightLit(c);
  const S = c.getTransform().a, src = painting('night-lit', W, H, S, paintNightLit);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'brightness(0.38) saturate(0.5)'; c.drawImage(src, 0, 0); c.filter = 'none';
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#6f86b8'; c.fillRect(0, 0, src.width, src.height); c.restore();
  const R = seeded(77);
  for (let i = 0; i < 70; i++) { const x = R() * W, y = R() * 400; if (Math.abs(x - 760) < 650 && y > 120) continue; stroke(c, R, x, y, 0, 4, 3.5, hex('#dfe6f2'), { alpha: 0.4 + R() * 0.5, ridge: 0, bristles: 0 }); }
  region(c, R, ellipse(1700, 330, 40, 40), [1655, 285, 1745, 375], () => hex('#e8ecf2'), { size: 8, ridge: 0.2 });
};
let tmp: HTMLCanvasElement | null = null;
const tmpCanvas = () => { if (!tmp) { tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; } return tmp; };

/** Ammamma telling the story, painted each frame: her raised hand swings and turns on the beats of her telling and
 *  her head nods with it, so the one person the scene is about is the one who moves. */
const teller = (t: number) => (c: Ctx) => {
  const beat = Math.sin(t * 2.1) * 0.7 + Math.sin(t * 3.7 + 1) * 0.3;
  person(c, seeded(33), 1040, 770, 300, { kind: 'saree', pose: 'tell', cloth: hex('#2f6b55'), cloth2: hex('#8b2f3a'), hair: hex('#cfc8bf'), gesture: beat, nod: 0.06 * Math.sin(t * 2.1 + 0.6) });
};

const RevealByLight: React.FC<SceneProps> = ({ palette, at = 0, title = 'Ammamma tells the story', sub = 'under the village banyan, after dark' }) => {
  const p = usePalette(PAINTED, palette), t = useT(at), S = 1.2;
  const grow = inOut((t - 0.1) / 2.6), flick = 1 + 0.04 * Math.sin(t * 13) + 0.03 * Math.sin(t * 7.3 + 1);
  const zoom = lerp(1.0, 1.08, inOut(t / 5.5)), cx = 1000, cy = 600;
  const labelU = tramp(t, 3.4, 0.7);
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <Canvas draw={(c) => {
        const night = painting('night-dark', W, H, S, paintNight(false)), day = painting('night-lit', W, H, S, paintNight(true));
        const v = blit(c, night, S, W, H, cx, cy, zoom);
        // in the dark she is graded as the moonlit picture is; in the lamp's ring she is painted in full colour
        c.save(); c.filter = 'brightness(0.32) saturate(0.45)'; liveFigures(c, v, teller(t)); c.restore();
        const [lx, ly] = toScreen(v, 1190, 720), r = (190 + 520 * grow) * flick * zoom;
        if (r > 2) {
          const tc = tmpCanvas().getContext('2d', { willReadFrequently: true })!; tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, W, H);
          const vd = blit(tc, day, S, W, H, cx, cy, zoom); liveFigures(tc, vd, teller(t));
          tc.globalCompositeOperation = 'destination-in';
          const g = tc.createRadialGradient(lx, ly, 0, lx, ly, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          tc.fillStyle = g; tc.fillRect(0, 0, W, H);
          c.drawImage(tmpCanvas(), 0, 0);
          c.save(); c.globalCompositeOperation = 'screen'; const g2 = c.createRadialGradient(lx, ly, 0, lx, ly, r * 0.6); g2.addColorStop(0, `rgba(255,170,70,${(0.35 * grow).toFixed(3)})`); g2.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g2; c.fillRect(0, 0, W, H); c.restore();
          // lamplight is warm where it lands and cools toward the dark: an overlay pass tints the lit ring amber, with the flame's flicker
          c.save(); c.globalCompositeOperation = 'overlay'; const g3 = c.createRadialGradient(lx, ly, r * 0.05, lx, ly, r * 0.95); g3.addColorStop(0, `rgba(255,150,50,${(0.55 * grow * flick).toFixed(3)})`); g3.addColorStop(0.6, `rgba(230,120,40,${(0.3 * grow).toFixed(3)})`); g3.addColorStop(1, 'rgba(40,60,110,0)'); c.fillStyle = g3; c.fillRect(0, 0, W, H); c.restore();
        }
        const fh = (26 + 6 * Math.sin(t * 11)) * zoom * clamp(0.7 + grow * 2);
        c.save(); c.translate(lx, ly - 4 * zoom); const fg = c.createRadialGradient(0, -fh * 0.4, 0, 0, -fh * 0.4, fh * 1.6); fg.addColorStop(0, 'rgba(255,236,170,0.9)'); fg.addColorStop(1, 'rgba(255,160,60,0)'); c.fillStyle = fg; c.fillRect(-fh * 2, -fh * 2.2, fh * 4, fh * 3);
        c.beginPath(); c.moveTo(-fh * 0.28, 0); c.quadraticCurveTo(-fh * 0.3, -fh * 0.6, Math.sin(t * 6) * fh * 0.12, -fh); c.quadraticCurveTo(fh * 0.3, -fh * 0.6, fh * 0.28, 0); c.closePath(); c.fillStyle = '#ffd77a'; c.fill(); c.restore();
      }} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Label x={1840} y={150} anchor="end" title={title} sub={sub} u={labelU} ink={p.ink} accent={p.accent} />
      </svg>
    </AbsoluteFill>
  );
};

/** One wide picture from cause to effect: rain on the hills, the river filling under a bridge, the paddy turning green. */
const PW = 2880;
const paintValley = (c: Ctx) => {
  const R = seeded(41);
  region(c, R, rect(0, 0, PW, 700), [0, 0, PW, 700], (x, y) => {
    const u = clamp((x - 500) / 1600);
    return mix(ramp([hex('#4d5868'), hex('#6f7884'), hex('#8e949a')], y / 700, 5), ramp([hex('#7ea3c6'), hex('#b7cbd8'), hex('#efe0bf')], y / 700, 5), u);
  }, { size: 30, dir: 0, spread: 0.1, len: 3.2, ridge: 0.18 });
  for (let i = 0; i < 9; i++) dabs(c, R, 120 + i * 110, 150 + R() * 80, 120, 30, (_dx, dy) => jit(R, mix(hex('#3a4250'), hex('#8a909a'), clamp(0.5 - dy * 0.6)), 0.06), 30, 0, 0.3);
  for (let i = 0; i < 260; i++) stroke(c, R, R() * 1100, 260 + R() * 380, 1.85, 40 + R() * 50, 2.4, hex('#aeb6c0'), { alpha: 0.45, ridge: 0, bristles: 0 });
  clouds(c, R, [[1900, 180, 460], [2500, 120, 380]], hex('#c9d2da'), hex('#f6e8cc'));
  hills(c, R, 0, PW, 520, 260, 0.0016, 2, hex('#3f5550'), hex('#5f7660'), 720, 22);
  hills(c, R, -100, PW, 650, 80, 0.003, 7, hex('#7d9a60'), hex('#8faa62'), 740, 18);
  region(c, R, rect(0, 700, PW, 380), [0, 700, PW, H], (x, y) => {
    const u = clamp((x - 1500) / 900), band = Math.floor((y - 700) / 34) % 2;
    return mix(mix(hex('#7d6a4a'), hex('#8a7550'), band), mix(hex('#8fc04c'), hex('#5e9a3a'), band), u);
  }, { size: 12, dir: 0, spread: 0.12 });
  const riv = new Path2D(); riv.moveTo(380, 700); riv.bezierCurveTo(600, 760, 900, 760, 1200, 840); riv.bezierCurveTo(1420, 900, 1500, 980, 1560, H); riv.lineTo(1960, H); riv.bezierCurveTo(1820, 960, 1640, 860, 1300, 790); riv.bezierCurveTo(1000, 720, 700, 700, 470, 690); riv.closePath();
  region(c, R, riv, [380, 680, 1960, H], (_x, y) => ramp([hex('#9cb8c2'), hex('#5b8796'), hex('#3c6676')], (y - 690) / 390, 5), { size: 10, dir: 0.12, spread: 0.1, len: 3.4 });
  const bx = 1320, by = 840;
  region(c, R, poly([[bx - 260, by], [bx + 260, by], [bx + 240, by + 34], [bx - 240, by + 34]]), [bx - 260, by, bx + 260, by + 40], (x) => mix(C.stoneLit, C.stone, clamp((x - bx + 260) / 520) * 0.7), { size: 7, dir: 0 });
  // the bridge body: a stone wall down to the water with three arched openings and cut-water piers
  region(c, R, rect(bx - 240, by + 30, 480, 92), [bx - 240, by + 30, bx + 240, by + 122], (x, y) => mix(mix(C.stone, C.stoneShade, 0.25), C.stoneShade, clamp((y - by - 30) / 92) * 0.6 + clamp((x - bx) / 480)), { size: 7, dir: 0 });
  for (const ax of [bx - 150, bx, bx + 150]) {
    const arch = new Path2D(); arch.moveTo(ax - 52, by + 122); arch.lineTo(ax - 52, by + 82); arch.ellipse(ax, by + 82, 52, 40, 0, Math.PI, 0); arch.lineTo(ax + 52, by + 122); arch.closePath();
    region(c, R, arch, [ax - 53, by + 41, ax + 53, by + 122], (_x, y) => mix(hex('#1f2a30'), hex('#3c5560'), clamp((y - by - 60) / 60)), { size: 5, dir: 0 });
    along(c, R, Array.from({ length: 9 }, (_, k) => { const a = Math.PI + (k / 8) * Math.PI; return [ax + Math.cos(a) * 58, by + 82 + Math.sin(a) * 46] as [number, number]; }), 8, 10, () => C.stoneLit, { ridge: 0.5, bristles: 0 });
    region(c, R, ellipse(ax, by + 128, 70, 8), [ax - 70, by + 120, ax + 70, by + 136], () => hex('#9cc0cc'), { size: 4, dir: 0 });
  }
  for (let k = 0; k < 22; k++) stroke(c, R, bx - 236 + k * 22, by + 30, 0, 18, 6, val(C.stoneLit, 1.05), { ridge: 0.4, bristles: 0 });
  house(c, R, 2300, 740, 140, 100, 'tile'); house(c, R, 2480, 750, 160, 110, 'tile', hex('#e9d2b0')); house(c, R, 2700, 735, 120, 95, 'tile');
  gopuram(c, R, 2620, 700, 230, 70, 34, 6);
  for (const [x, h, l] of [[2200, 420, 40], [2860, 460, -60], [2400, 320, 20]] as [number, number, number][]) palm(c, R, x, 760, h, l);
  for (const [x, y, col] of [[1880, 905, hex('#b8332c')], [1990, 935, hex('#d9a63a')], [2120, 900, hex('#2f7d78')]] as [number, number, RGB][]) person(c, R, x, y, 120, { kind: 'saree', pose: 'bend', cloth: col, cloth2: val(col, 0.7), face: -1 });
  banyan(c, R, 300, 960, 640, 520);
};
/** Where the valley's bridge deck is: the bullock cart rolls across it in each frame. */
const BRIDGE = { x: 1320, y: 840 };

const WidePan: React.FC<SceneProps> = ({ palette, at = 0, items = ['Rain on the hills', 'The river fills', 'The paddy turns green'] }) => {
  const p = usePalette(PAINTED, palette), t = useT(at);
  const u = inOut((t - 0.3) / 5.2), cx = lerp(960, 1900, u), sx = cx - 960;
  const stops: [number, number, number][] = [[520, 300, 0.4], [1320, 600, 2.1], [2240, 640, 4.0]];
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <Canvas draw={(c) => {
        const v = blit(c, painting('valley', PW, H, 1, paintValley), 1, PW, H, cx, 540, 1);
        c.strokeStyle = 'rgba(205,215,226,0.45)'; c.lineWidth = 2.5;
        for (let i = 0; i < 90; i++) { const x = rnd(i) * 1100, y = ((rnd(i + 50) * 420 + t * 520) % 420) + 260, [px, py] = toScreen(v, x, y); c.beginPath(); c.moveTo(px, py); c.lineTo(px - 10, py + 34); c.stroke(); }
        glints(c, t, (x, y) => toScreen(v, x, y), 1, 1300, 1800, 900, 1060, 30);
        // the cart crosses the bridge at a bullock's pace, legs swinging, wheel turning with the road
        liveFigures(c, v, (c) => bullockCart(c, seeded(52), BRIDGE.x - 190 + t * 34, BRIDGE.y + 4, 230, Math.sin(t * 6.5)));
      }} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {/* a label fades as the pan carries it toward the left edge, so none is left half cut */}
        {stops.map(([x, y, on], i) => <g key={i} opacity={clamp((x - sx - 260) / 220)}><Label x={x - sx} y={y - 40} anchor="middle" title={items[i]} u={tramp(t, on, 0.6)} ink={p.ink} accent={p.accent} size={62} lead={[x - sx, y + 70]} /></g>)}
      </svg>
    </AbsoluteFill>
  );
};

export const PAINTED_LOOKS = [PAINTED];
export const PAINTED_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'painted/slow-push': SlowPush,
  'painted/two-pictures': TwoPictures,
  'painted/reveal-by-light': RevealByLight,
  'painted/wide-pan': WidePan,
};
/** The paintings behind the scenes (stage units), for previews and tests. */
export const PAINTINGS: Record<string, [number, number, (c: Ctx) => void]> = {
  temple: [W, H, paintTemple], 'village-then': [940, H, paintVillage(false)], 'village-now': [940, H, paintVillage(true)],
  'night-dark': [W, H, paintNight(false)], 'night-lit': [W, H, paintNight(true)], valley: [PW, H, paintValley],
};
