// Crayon Book: a picture book drawn in wax crayon for the youngest viewers (2 to 4). Every mark is a crayon mark on
// toothy cream paper: wobbly outlines laid in two or three waxy passes, colour scribbled in back and forth (a little
// over the line, as a child colours), and the paper's tooth showing through every stroke. Pictures draw themselves in
// front of the viewer, outline first, then colour; finished drawings "boil" (the line redraws itself a few times a
// second) so the page is never dead; things arrive with a bounce. The signature move is wax resist: a drawing in white
// crayon hides on the page until a watercolour wash sweeps over it and the wax pushes the paint away.
import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { type Look, type SceneProps, W, H, back, clamp, inOut, lerp, ramp as tramp, useT, usePalette } from './shared.tsx';
import { type Ctx, type RGB, type Rand, css, hex, mix, noise2, seeded, val } from './paint.ts';
import { HUMANIST } from './type.ts';

export const CRAYON_BOOK: Look = { id: 'crayon-book', title: 'Crayon Book', fonts: { display: HUMANIST, text: HUMANIST, mono: HUMANIST },
  palette: { ground: '#f7f0e1', ground2: '#efe4cc', ink: '#3b3170', paper: '#fffaf0', accent: '#e4462c', dim: '#8d84a6' }, feel: { ease: 'overshoot', maxSpeed: 0.12 } };

/** The crayon box: bright, slightly dusty wax colours. */
export const BOX = {
  red: hex('#e4462c'), orange: hex('#f28a2e'), yellow: hex('#f6c531'), lemon: hex('#f9dc5c'), green: hex('#57a845'), leaf: hex('#3f8c3c'),
  sky: hex('#5aa7e0'), blue: hex('#2f62c4'), navy: hex('#24306e'), purple: hex('#7b4fb3'), pink: hex('#ef7fa6'), brown: hex('#8a5a3b'),
  skin: hex('#c98458'), grey: hex('#8c93a6'), greyDark: hex('#5d6477'), black: hex('#2b2638'), white: hex('#fffdf6'),
};
type Pt = [number, number];
const BOIL_FPS = 6;

// ---------------------------------------------------------------- canvas plumbing

const Canvas: React.FC<{ draw: (c: Ctx) => void }> = ({ draw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current?.getContext('2d'); if (c) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); draw(c); } });
  return <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
};
const sheets = new Map<string, HTMLCanvasElement>();
const sheet = (key: string, make?: (c: Ctx) => void) => {
  let cv = sheets.get(key);
  if (!cv) { cv = document.createElement('canvas'); cv.width = W; cv.height = H; if (make) make(cv.getContext('2d')!); sheets.set(key, cv); }
  return cv;
};
const fresh = (key: string) => { const cv = sheet(key), c = cv.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H); return c; };

/** Cream drawing paper: a soft mottle, a few fibres, a touch darker at the edges. Painted once per render. */
const paper = () => sheet('crayon-paper', (c) => {
  const img = c.createImageData(W, H), d = img.data, base = hex('#f7f0e1');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const m = noise2(x / 260, y / 260) * 0.6 + noise2(x / 60 + 9, y / 60) * 0.4, e = Math.hypot((x - W / 2) / W, (y - H / 2) / H);
    const k = 0.975 + m * 0.04 - e * e * 0.07 + (((x * 7 + y * 13) % 5) - 2) * 0.002, i = (y * W + x) * 4;
    d[i] = base[0] * k; d[i + 1] = base[1] * k; d[i + 2] = base[2] * k * 0.995; d[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  const R = seeded(5);
  c.lineCap = 'round';
  for (let i = 0; i < 260; i++) { const x = R() * W, y = R() * H, a = R() * Math.PI, l = 6 + R() * 18; c.strokeStyle = `rgba(150,128,96,${0.05 + R() * 0.07})`; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
});
/** The paper's tooth: the low points of the grain that wax skips. Used with destination-out on a crayon layer. */
const tooth = () => sheet('crayon-tooth', (c) => {
  const w = W / 2, h = H / 2, small = document.createElement('canvas'); small.width = w; small.height = h;
  const s = small.getContext('2d')!, img = s.createImageData(w, h), d = img.data, R = seeded(11);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const press = noise2(x / 90, y / 90), r = R() * 0.7 + noise2(x / 2.3, y / 1.4) * 0.3, a = clamp((r - 0.5 + (0.5 - press) * 0.22) * 3.2);
    const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = a * 255;
  }
  s.putImageData(img, 0, 0);
  c.imageSmoothingEnabled = true; c.drawImage(small, 0, 0, W, H);
});
/** Lays a finished crayon layer on the paper: tooth knocked out, then multiplied so the paper shows through the wax. */
const lay = (c: Ctx, layer: HTMLCanvasElement, k = 1) => {
  const l = layer.getContext('2d')!;
  l.globalCompositeOperation = 'destination-out'; l.globalAlpha = k; l.drawImage(tooth(), 0, 0); l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
  c.globalCompositeOperation = 'multiply'; c.drawImage(layer, 0, 0); c.globalCompositeOperation = 'source-over';
};

/**
 * A picture-book drawing from a picture (`images`: the child, then the big animal), laid on the paper with multiply so
 * the paper shows through its whites, and coloured in from one side as if the crayon were still going. Bottom-centre
 * at (x, y), `h` tall; `u` 0..1 is how much is coloured in; `bob` and `tilt` give it life once it is there.
 */
const Picture: React.FC<{ src: string; x: number; y: number; h: number; u: number; bob?: number; tilt?: number }> = ({ src, x, y, h, u, bob = 0, tilt = 0 }) => {
  if (u <= 0) return null;
  const edge = -14 + clamp(u) * 128, mask = `linear-gradient(115deg, #000 ${edge}%, transparent ${edge + 14}%)`;
  return (
    <div style={{ position: 'absolute', left: x, top: y - h + bob, height: h, transform: `translateX(-50%) rotate(${tilt}deg)`, transformOrigin: '50% 100%', mixBlendMode: 'multiply', WebkitMaskImage: mask, maskImage: mask }}>
      <Img src={src} style={{ height: h, width: 'auto', display: 'block' }} />
    </div>
  );
};

// ---------------------------------------------------------------- crayon marks

const lenOf = (p: Pt[]) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
/** Resamples a line every `step` px and bends it with smooth noise, so a ruler-straight shape reads as hand drawn. */
export const wobble = (pts: Pt[], seed: number, amp = 4, step = 14, closed = false): Pt[] => {
  const src = closed ? [...pts, pts[0]] : pts, out: Pt[] = [];
  for (let i = 0; i < src.length - 1; i++) {
    const [x0, y0] = src[i], [x1, y1] = src[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let j = 0; j < n; j++) out.push([lerp(x0, x1, j / n), lerp(y0, y1, j / n)]);
  }
  out.push(src[src.length - 1]);
  return out.map(([x, y]) => [x + (noise2(x / 70 + seed, y / 70) - 0.5) * 2 * amp, y + (noise2(x / 70, y / 70 + seed * 1.7) - 0.5) * 2 * amp]);
};
export const circle = (x: number, y: number, rx: number, ry = rx, n = 36, a0 = 0): Pt[] => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
const pathOf = (p: Pt[]) => { const P = new Path2D(); p.forEach(([x, y], i) => (i ? P.lineTo(x, y) : P.moveTo(x, y))); P.closePath(); return P; };

/** A crayon line along `pts`, drawn up to share `u` of its length: two or three waxy passes a hair apart. */
export const line = (c: Ctx, pts: Pt[], w: number, col: RGB, R: Rand, u = 1, alpha = 0.85) => {
  if (u <= 0 || pts.length < 2) return;
  const lim = lenOf(pts) * clamp(u);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let pass = 0; pass < 3; pass++) {
    const ox = (R() - 0.5) * w * 0.45, oy = (R() - 0.5) * w * 0.45;
    c.beginPath(); c.lineWidth = w * (0.5 + R() * 0.25); c.strokeStyle = css(val(col, 0.9 + R() * 0.18), alpha * (0.55 + R() * 0.25));
    c.moveTo(pts[0][0] + ox, pts[0][1] + oy);
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (run + seg >= lim) { const f = (lim - run) / seg; c.lineTo(lerp(pts[i - 1][0], pts[i][0], f) + ox, lerp(pts[i - 1][1], pts[i][1], f) + oy); break; }
      run += seg; c.lineTo(pts[i][0] + ox, pts[i][1] + oy);
    }
    c.stroke();
  }
};
/** Colour scribbled into a closed shape, back and forth at an angle, drawn up to share `u`. `over` lets the scribble
 *  run a little past the outline at its turns, the way a child colours. */
export const scribble = (c: Ctx, poly: Pt[], col: RGB, seed: number, u = 1, o: { angle?: number; gap?: number; alpha?: number; over?: number } = {}) => {
  if (u <= 0) return;
  const { angle = -0.55, gap = 13, alpha = 0.8, over = 6 } = o, R = seeded(seed), ca = Math.cos(angle), sa = Math.sin(angle);
  const along = poly.map(([x, y]) => x * ca + y * sa), across = poly.map(([x, y]) => -x * sa + y * ca);
  const a0 = Math.min(...along) - over, a1 = Math.max(...along) + over, b0 = Math.min(...across), b1 = Math.max(...across);
  const zig: Pt[] = [];
  for (let b = b0, k = 0; b <= b1 + gap; b += gap * (0.8 + R() * 0.4), k++) {
    const a = k % 2 ? a1 + (R() - 0.5) * over * 2 : a0 + (R() - 0.5) * over * 2, bb = b + (R() - 0.5) * gap * 0.4;
    zig.push([a * ca - bb * sa, a * sa + bb * ca]);
  }
  c.save();
  const P = pathOf(poly); c.clip(P);
  line(c, zig, gap * 1.3, col, R, u, alpha);
  c.restore();
};
/** Hand-lettered crayon words: the text laid down in three slightly offset waxy passes, `u` reveals letter by letter. */
export const words = (c: Ctx, text: string, x: number, y: number, size: number, col: RGB, R: Rand, u = 1, align: CanvasTextAlign = 'left', weight = 700) => {
  const chars = [...text], shown = Math.ceil(chars.length * clamp(u));
  if (!shown) return;
  c.font = `${weight} ${size}px ${HUMANIST}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const full = c.measureText(text).width;
  let px = align === 'center' ? x - full / 2 : align === 'right' || align === 'end' ? x - full : x;
  // letter by letter, each a little tilted and off the line, as a hand letters with a crayon
  for (let i = 0; i < shown; i++) {
    const ch = chars[i], adv = c.measureText(ch).width, rot = (R() - 0.5) * 0.08, dy = (R() - 0.5) * size * 0.05;
    c.save(); c.translate(px + adv / 2, y + dy); c.rotate(rot);
    // coloured in lightly first, then the letter's edge gone over in firmer wax, the way a child letters a title
    for (let pass = 0; pass < 2; pass++) { c.fillStyle = css(val(col, 0.95 + R() * 0.14), 0.42 + R() * 0.16); c.fillText(ch, -adv / 2 + (R() - 0.5) * size * 0.03, (R() - 0.5) * size * 0.03); }
    c.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) { c.lineWidth = size * (0.035 + R() * 0.02); c.strokeStyle = css(val(col, 0.78 + R() * 0.1), 0.6 + R() * 0.2); c.strokeText(ch, -adv / 2 + (R() - 0.5) * size * 0.025, (R() - 0.5) * size * 0.025); }
    c.restore(); px += adv;
  }
};
/** A shape: a filled scribble plus its outline, both on their own timing. `boil` is the outline's redraw count. */
const shape = (c: Ctx, pts: Pt[], fill: RGB | null, ink: RGB, seed: number, boil: number, uLine: number, uFill: number, w = 9, o: Parameters<typeof scribble>[5] = {}) => {
  if (fill) scribble(c, wobble(pts, seed, 3, 14, true), fill, seed, uFill, o);
  line(c, wobble(pts, seed + boil * 3.1, 3.2, 14, true), w, ink, seeded(seed + boil * 17), uLine);
};
/** A boil counter for the current second: the outline redraws BOIL_FPS times a second, cycling through 3 drawings. */
const boilOf = (t: number) => Math.floor(Math.max(0, t) * BOIL_FPS) % 3;
/** Bounce in: scale from 0 with an overshoot and a squash on landing. */
const bounce = (c: Ctx, cx: number, cy: number, u: number, fn: () => void) => {
  if (u <= 0) return;
  const s = back(u), sq = 1 + Math.sin(clamp(u) * Math.PI) * 0.12;
  c.save(); c.translate(cx, cy); c.scale(s / sq, s * sq); c.translate(-cx, -cy); fn(); c.restore();
};

// ---------------------------------------------------------------- subjects (each returns its parts, drawn in order)

const sunAt = (c: Ctx, x: number, y: number, r: number, t: number, uL: number, uF: number, boil: number) => {
  shape(c, circle(x, y, r), BOX.yellow, BOX.orange, 21, boil, uL, uF, 10, { gap: 15 });
  const R = seeded(23 + boil);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + t * 0.25, r0 = r + 26, r1 = r + 70 + (i % 2) * 24;
    line(c, wobble([[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], i + boil, 3, 10), 11, BOX.orange, R, clamp(uL * 1.4 - 0.4 - i * 0.03));
  }
  // every sun in a picture book smiles
  if (uF > 0.9) {
    for (const dx of [-0.32, 0.32]) shape(c, circle(x + dx * r, y - 0.18 * r, 0.09 * r, 0.12 * r, 12), BOX.brown, BOX.brown, 25, boil, 1, 1, 5, { gap: 5 });
    line(c, wobble(Array.from({ length: 9 }, (_, i) => [x - 0.42 * r + i * 0.105 * r, y + 0.22 * r + Math.sin((i / 8) * Math.PI) * 0.22 * r] as Pt), boil, 1.2, 6), 8, BOX.red, R, clamp((uF - 0.9) * 10));
    for (const dx of [-0.55, 0.55]) scribble(c, circle(x + dx * r, y + 0.16 * r, 0.14 * r, 0.1 * r, 12), BOX.pink, 26, 1, { gap: 6, alpha: 0.6 });
  }
};
/** A crayon flower on a stalk: five round petals round a dot. */
const flowerAt = (c: Ctx, x: number, y: number, s: number, col: RGB, u: number, boil: number, seed: number) => {
  const R = seeded(seed + boil);
  line(c, wobble([[x, y], [x + 4 * s, y - 70 * s]], seed + boil, 2, 8), 7, BOX.leaf, R, ramp1(u, 0, 0.4));
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; shape(c, circle(x + 4 * s + Math.cos(a) * 18 * s, y - 84 * s + Math.sin(a) * 18 * s, 13 * s), col, val(col, 0.7), seed + k, boil, ramp1(u, 0.3, 0.8), ramp1(u, 0.4, 1), 5, { gap: 6 }); }
  shape(c, circle(x + 4 * s, y - 84 * s, 10 * s), BOX.yellow, BOX.orange, seed + 9, boil, ramp1(u, 0.6, 0.9), ramp1(u, 0.7, 1), 5, { gap: 5 });
};
const houseAt = (c: Ctx, x: number, y: number, s: number, u: number, boil: number) => {
  const p = (pts: Pt[]) => pts.map(([a, b]) => [x + a * s, y + b * s] as Pt);
  const wall = p([[-170, -10], [170, -10], [170, 280], [-170, 280]]), roof = p([[-215, 10], [0, -190], [215, 10]]);
  const door = p([[-40, 120], [40, 120], [40, 280], [-40, 280]]), win1 = p([[-135, 50], [-70, 50], [-70, 115], [-135, 115]]), win2 = p([[70, 50], [135, 50], [135, 115], [70, 115]]);
  shape(c, wall, BOX.lemon, BOX.orange, 31, boil, ramp1(u, 0, 0.3), ramp1(u, 0.15, 0.5), 9);
  shape(c, roof, BOX.red, val(BOX.red, 0.7), 32, boil, ramp1(u, 0.25, 0.5), ramp1(u, 0.35, 0.65), 10, { angle: 0.4 });
  shape(c, door, BOX.brown, val(BOX.brown, 0.7), 33, boil, ramp1(u, 0.55, 0.7), ramp1(u, 0.6, 0.8), 8, { angle: 1.4, gap: 11 });
  shape(c, win1, BOX.sky, BOX.blue, 34, boil, ramp1(u, 0.65, 0.8), ramp1(u, 0.7, 0.9), 7, { gap: 10 });
  shape(c, win2, BOX.sky, BOX.blue, 35, boil, ramp1(u, 0.7, 0.85), ramp1(u, 0.75, 0.95), 7, { gap: 10 });
};
const treeAt = (c: Ctx, x: number, y: number, s: number, u: number, boil: number, sway = 0) => {
  const trunk: Pt[] = [[x - 26 * s, y], [x - 18 * s, y - 190 * s], [x + 18 * s, y - 190 * s], [x + 26 * s, y]];
  shape(c, trunk, BOX.brown, val(BOX.brown, 0.65), 41, boil, ramp1(u, 0, 0.35), ramp1(u, 0.15, 0.5), 9, { angle: 1.45, gap: 10 });
  const cx = x + sway * 8, cy = y - 300 * s;
  const crown: Pt[] = circle(cx, cy, 160 * s, 130 * s, 40).map(([a, b], i) => [a + Math.sin(i * 1.7) * 14 * s, b + Math.cos(i * 2.3) * 12 * s] as Pt);
  shape(c, crown, BOX.green, BOX.leaf, 42, boil, ramp1(u, 0.3, 0.65), ramp1(u, 0.45, 0.95), 10, { gap: 16, angle: -0.3 });
  const R = seeded(43);
  for (let i = 0; i < 5; i++) { const [mx, my] = [cx + (R() - 0.5) * 200 * s, cy + (R() - 0.4) * 150 * s]; bounce(c, mx, my, ramp1(u, 0.85 + i * 0.03, 1), () => shape(c, circle(mx, my, 20 * s, 24 * s, 16), BOX.orange, BOX.red, 44 + i, boil, 1, 1, 6, { gap: 8 })); }
};
/** A child: round head, a dress, stick arms and legs; `wave` lifts the right arm. */
export const childAt = (c: Ctx, x: number, y: number, s: number, u: number, boil: number, wave = 0, dress: RGB = BOX.pink) => {
  const R = seeded(51 + boil);
  const leg = (dx: number) => line(c, wobble([[x + dx * s, y - 70 * s], [x + dx * 1.2 * s, y]], dx + boil, 2, 8), 10 * s, BOX.skin, R, ramp1(u, 0.5, 0.7));
  leg(-24); leg(24);
  shape(c, [[x - 85 * s, y - 70 * s], [x, y - 250 * s], [x + 85 * s, y - 70 * s]], dress, val(dress, 0.7), 52, boil, ramp1(u, 0.2, 0.45), ramp1(u, 0.3, 0.6), 8, { angle: 0.9 });
  const sh: Pt = [x, y - 220 * s];
  line(c, wobble([sh, [x - 95 * s, y - 160 * s]], 3 + boil, 2, 8), 10 * s, BOX.skin, R, ramp1(u, 0.55, 0.75));
  const wa = -0.6 - wave * (0.9 + Math.sin(wave * 9) * 0.35);
  line(c, wobble([sh, [x + Math.cos(wa) * 105 * s, y - 220 * s + Math.sin(wa) * 105 * s]], 5 + boil, 2, 8), 10 * s, BOX.skin, R, ramp1(u, 0.6, 0.8));
  const hx = x, hy = y - 300 * s;
  shape(c, circle(hx, hy, 58 * s), BOX.skin, val(BOX.skin, 0.7), 53, boil, ramp1(u, 0, 0.25), ramp1(u, 0.1, 0.35), 7, { gap: 10 });
  shape(c, [[hx - 62 * s, hy - 8 * s], [hx - 50 * s, hy - 52 * s], [hx, hy - 70 * s], [hx + 50 * s, hy - 52 * s], [hx + 62 * s, hy - 8 * s], [hx + 30 * s, hy - 34 * s], [hx - 30 * s, hy - 34 * s]], BOX.black, BOX.black, 54, boil, ramp1(u, 0.3, 0.5), ramp1(u, 0.3, 0.55), 6, { gap: 8 });
  if (u > 0.8) {
    for (const dx of [-20, 20]) shape(c, circle(hx + dx * s, hy + 4 * s, 6 * s), BOX.black, BOX.black, 55, boil, 1, 1, 4, { gap: 5 });
    for (const dx of [-36, 36]) scribble(c, circle(hx + dx * s, hy + 20 * s, 11 * s, 8 * s, 12), BOX.pink, 56, 1, { gap: 5, alpha: 0.7 });
    for (const k of [-1, 1]) { line(c, wobble([[hx + k * 58 * s, hy - 20 * s], [hx + k * 86 * s, hy + 10 * s], [hx + k * 80 * s, hy + 50 * s]], k + boil, 2, 8), 14 * s, BOX.black, R, 1); shape(c, circle(hx + k * 70 * s, hy - 10 * s, 9 * s), BOX.red, BOX.red, 57, boil, 1, 1, 4, { gap: 5 }); }
    line(c, wobble(Array.from({ length: 7 }, (_, i) => [hx - 20 * s + i * 6.6 * s, hy + 24 * s + Math.sin((i / 6) * Math.PI) * 12 * s] as Pt), boil, 1, 6), 5 * s, BOX.red, R, ramp1(u, 0.85, 1));
  }
};
const ramp1 = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
const birdAt = (c: Ctx, x: number, y: number, s: number, flap: number, u: number, boil: number) =>
  line(c, wobble([[x - 40 * s, y - 10 * s - flap * 14 * s], [x - 18 * s, y - 18 * s], [x, y], [x + 18 * s, y - 18 * s], [x + 40 * s, y - 10 * s - flap * 14 * s]], boil + x, 2, 8), 7, BOX.navy, seeded(61 + boil), u);

/** Things to count: simple shapes a toddler names at once. */
type Thing = 'mango' | 'balloon' | 'fish' | 'star' | 'duck';
const thingAt = (c: Ctx, kind: Thing, x: number, y: number, s: number, seed: number, boil: number, u = 1, t = 0) => {
  if (kind === 'mango') {
    // a plump mango with the little beak near its foot, a blush where the sun caught it, and a stalk with one leaf
    const M: Pt[] = ([[0, -72], [38, -68], [68, -44], [80, -6], [74, 34], [52, 62], [20, 76], [-10, 74], [-34, 62], [-50, 66], [-60, 54], [-54, 38], [-64, 8], [-58, -30], [-38, -58]] as Pt[]).map(([a, b]) => [a * 0.82, b * 1.12] as Pt);
    const ca = Math.cos(-0.25), sa = Math.sin(-0.25), at = ([a, b]: Pt): Pt => [x + (a * ca - b * sa) * s, y + (a * sa + b * ca) * s];
    shape(c, M.map(at), BOX.yellow, BOX.orange, seed, boil, u, u, 8, { gap: 12, angle: 0.5 });
    scribble(c, circle(x + 30 * s, y - 30 * s, 40 * s, 32 * s, 20), BOX.red, seed + 1, u, { gap: 11, alpha: 0.45, angle: -0.9 });
    scribble(c, circle(x - 4 * s, y - 64 * s, 28 * s, 14 * s, 16), BOX.green, seed + 4, u, { gap: 9, alpha: 0.5 });
    line(c, wobble([[x - 34 * s, y + 10 * s], [x - 30 * s, y - 24 * s], [x - 16 * s, y - 44 * s]], seed + boil, 1.5, 8), 7, BOX.white, seeded(seed + 7), u, 0.9);
    line(c, wobble([at([0, -78]), at([-6, -96])], seed + boil, 1.5, 6), 8, BOX.brown, seeded(seed + 3), u);
    const leaf: Pt[] = [[-6, -90], [22, -110], [58, -108], [30, -88]];
    shape(c, leaf.map(at), BOX.green, BOX.leaf, seed + 2, boil, u, u, 6, { gap: 9 });
    line(c, wobble([at([-4, -92]), at([50, -106])], seed + 5 + boil, 1.2, 8), 4, BOX.leaf, seeded(seed + 9), u);
  } else if (kind === 'balloon') {
    const cols = [BOX.red, BOX.blue, BOX.yellow, BOX.green, BOX.purple, BOX.orange], col = cols[seed % cols.length], bob = Math.sin(t * 2 + seed) * 8 * s;
    line(c, wobble([[x, y + 85 * s + bob], [x - 10 * s, y + 150 * s], [x + 8 * s, y + 210 * s]], seed + boil, 3, 10), 5, BOX.black, seeded(seed + boil), u);
    shape(c, circle(x, y + bob, 62 * s, 80 * s), col, val(col, 0.7), seed, boil, u, u, 8, { gap: 13 });
    line(c, [[x - 30 * s, y - 40 * s + bob], [x - 20 * s, y - 58 * s + bob]], 9, BOX.white, seeded(seed), u, 0.9);
  } else if (kind === 'fish') {
    const col = [BOX.orange, BOX.sky, BOX.pink][seed % 3];
    shape(c, [[x + 70 * s, y], [x + 30 * s, y - 50 * s], [x - 40 * s, y - 44 * s], [x - 70 * s, y], [x - 40 * s, y + 44 * s], [x + 30 * s, y + 50 * s]], col, val(col, 0.65), seed, boil, u, u, 8, { gap: 12 });
    shape(c, [[x - 66 * s, y], [x - 120 * s, y - 44 * s], [x - 120 * s, y + 44 * s]], col, val(col, 0.65), seed + 1, boil, u, u, 8, { gap: 10 });
    shape(c, circle(x + 34 * s, y - 10 * s, 8 * s), BOX.black, BOX.black, seed + 2, boil, u, u, 5, { gap: 6 });
  } else if (kind === 'star') {
    const pts: Pt[] = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, r = (i % 2 ? 36 : 82) * s; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
    shape(c, pts, BOX.yellow, BOX.orange, seed, boil, u, u, 8, { gap: 12 });
  } else {
    shape(c, circle(x, y + 20 * s, 80 * s, 52 * s), BOX.lemon, BOX.orange, seed, boil, u, u, 8, { gap: 13 });
    shape(c, circle(x + 58 * s, y - 50 * s, 38 * s), BOX.lemon, BOX.orange, seed + 1, boil, u, u, 8, { gap: 11 });
    shape(c, [[x + 92 * s, y - 52 * s], [x + 132 * s, y - 40 * s], [x + 92 * s, y - 32 * s]], BOX.orange, BOX.red, seed + 2, boil, u, u, 6, { gap: 8 });
    shape(c, circle(x + 66 * s, y - 60 * s, 7 * s), BOX.black, BOX.black, seed + 3, boil, u, u, 4, { gap: 5 });
  }
};
const THINGS: Thing[] = ['mango', 'balloon', 'fish', 'star', 'duck'];
const thingOf = (s?: string): Thing => { const k = (s ?? '').toLowerCase(); return THINGS.find((x) => k.includes(x)) ?? 'mango'; };

// ---------------------------------------------------------------- scenes

/** Scribble in: a whole picture draws itself, sky to grass, house, tree, a child who waves; the title is written last. */
const ScribbleIn: React.FC<SceneProps> = ({ palette, at = 0, title = 'A sunny day', images }) => {
  const p = usePalette(CRAYON_BOOK, palette), t = useT(at), boil = boilOf(t), ink = hex(p.ink);
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <Canvas draw={(c) => {
        c.drawImage(paper(), 0, 0);
        const L = fresh('crayon-layer'), R = seeded(70 + boil);
        const skyPts: Pt[] = [[0, 0], [W, 0], ...Array.from({ length: 13 }, (_, i) => [W - i * (W / 12), 300 + Math.sin(i * 1.3) * 26] as Pt)];
        scribble(L, skyPts, BOX.sky, 71, tramp(t, 0, 1.1, inOut), { gap: 18, alpha: 0.55, angle: -0.35 });
        const grassPts: Pt[] = [...Array.from({ length: 13 }, (_, i) => [i * (W / 12), 850 + Math.sin(i * 1.9) * 18] as Pt), [W, H], [0, H]];
        scribble(L, grassPts, BOX.green, 72, tramp(t, 0.6, 1.0, inOut), { gap: 15, alpha: 0.75, angle: -1.1 });
        R();
        for (let i = 0; i < 26; i++) { const gx = 40 + i * 72 + Math.sin(i) * 20; line(L, wobble([[gx, 868], [gx + 10, 830 - (i % 3) * 10]], i + boil, 2, 8), 7, BOX.leaf, R, tramp(t, 1.4 + i * 0.012, 0.3)); }
        sunAt(L, 1600, 190, 105, t, tramp(t, 0.3, 0.7), tramp(t, 0.6, 0.8), boil);
        [[180, 960, BOX.red], [330, 1010, BOX.purple], [930, 990, BOX.pink], [1720, 980, BOX.blue], [1820, 1040, BOX.red]].forEach(([fx, fy, col], i) => flowerAt(L, fx as number, fy as number, 1, col as RGB, tramp(t, 3.3 + i * 0.12, 0.5), boil, 600 + i * 11));
        houseAt(L, 640, 560, 1, tramp(t, 1.1, 1.4, inOut), boil);
        treeAt(L, 1180, 870, 1, tramp(t, 1.9, 1.2, inOut), boil, Math.sin(t * 1.6));
        if (!images?.[0]) childAt(L, 1460, 880, 1, tramp(t, 2.6, 1.0, inOut), boil, clamp(t - 3.8) > 0 ? 0.5 + 0.5 * Math.sin((t - 3.8) * 7) : 0);
        for (let i = 0; i < 3; i++) birdAt(L, 820 + i * 150 + t * 30, 110 + i * 45, 1 - i * 0.15, Math.sin(t * 8 + i * 2), tramp(t, 3.0 + i * 0.15, 0.3), boil);
        words(L, title, 130, 190, 128, ink, seeded(73 + boil), tramp(t, 4.0, 1.0, (x) => x));
        lay(c, sheet('crayon-layer'));
      }} />
      {images?.[0] && <Picture src={images[0]} x={1470} y={905} h={460} u={tramp(t, 2.6, 1.1, inOut)} bob={-Math.abs(Math.sin(Math.max(0, t - 3.8) * 3.2)) * 14} tilt={Math.sin(t * 1.7) * 1.5} />}
    </AbsoluteFill>
  );
};

/** Count along: things pop in one at a time, each with its big numeral, then the total lands with a bounce. */
const CountAlong: React.FC<SceneProps> = ({ palette, at = 0, title = 'How many mangoes?', label = 'mango', values = [5], sub, images }) => {
  const p = usePalette(CRAYON_BOOK, palette), t = useT(at), boil = boilOf(t), ink = hex(p.ink), accent = hex(p.accent);
  const n = Math.max(1, Math.min(7, Math.round(values[0] ?? 5))), kind = thingOf(label), gapX = Math.min(300, 1560 / n), x0 = W / 2 - (gapX * (n - 1)) / 2;
  const total = 0.9 + n * 0.55 + 0.3;
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <Canvas draw={(c) => {
        c.drawImage(paper(), 0, 0);
        const L = fresh('crayon-layer');
        words(L, title, W / 2, 190, 112, ink, seeded(81 + boil), tramp(t, 0, 0.8, (x) => x), 'center');
        line(L, wobble([[260, 760], [W - 260, 760]], 3 + boil, 5, 16), 12, BOX.brown, seeded(82 + boil), tramp(t, 0.3, 0.6));
        for (let i = 0; i < n; i++) {
          const x = x0 + i * gapX, a = 0.9 + i * 0.55, u = tramp(t, a, 0.45, (v) => v), hop = Math.max(0, Math.sin((t - a) * 9)) * 10 * Math.exp(-(t - a) * 3) * (t > a ? 1 : 0);
          if (!images?.[0]) bounce(L, x, 620, u, () => thingAt(L, kind, x, 600 - hop, Math.min(1.35, gapX / 220), 90 + i * 7, boil, 1, t));
          bounce(L, x, 400, tramp(t, a + 0.1, 0.4, (v) => v), () => words(L, String(i + 1), x, 405, 120, i === n - 1 ? accent : ink, seeded(91 + i + boil), 1, 'center', 800));
        }
        bounce(L, W / 2, 900, tramp(t, total, 0.5, (v) => v), () => words(L, sub ?? `${n} ${n === 1 || kind === 'fish' ? kind : kind === 'mango' ? 'mangoes' : kind + 's'}!`, W / 2, 940, 120, accent, seeded(99 + boil), 1, 'center', 800));
        lay(c, sheet('crayon-layer'));
      }} />
      {/* the thing to count from a picture (`images[0]`): each one coloured in as its number lands, then a small hop */}
      {images?.[0] && Array.from({ length: n }, (_, i) => { const a = 0.9 + i * 0.55, hop = t > a ? Math.max(0, Math.sin((t - a) * 9)) * 16 * Math.exp(-(t - a) * 3) : 0;
        return <Picture key={i} src={images[0]} x={x0 + i * gapX} y={735 - hop} h={Math.min(250, gapX * 0.95)} u={tramp(t, a - 0.15, 0.45, inOut)} tilt={Math.sin(t * 1.5 + i) * 2} />; })}
    </AbsoluteFill>
  );
};

/** Wax resist: a white-crayon picture hides on the page until a watercolour wash sweeps across; the wax pushes the
 *  paint away and the hidden drawing (and its words) shine through. */
const WashReveal: React.FC<SceneProps> = ({ palette, at = 0, title = 'Stars come out at night', images }) => {
  const p = usePalette(CRAYON_BOOK, palette), t = useT(at);
  const sweep = tramp(t, 0.5, 3.0, inOut) * (W + 260) - 130;
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <Canvas draw={(c) => {
        c.drawImage(paper(), 0, 0);
        const wax = sheet(`crayon-wax-${title}`, (w) => {
          const R = seeded(101);
          for (let i = 0; i < 16; i++) {
            const x = 140 + R() * 1640, y = 120 + R() * 520, s = 0.35 + R() * 0.35;
            if (Math.abs(x - 1450) < 230 && y < 420) continue;
            const pts: Pt[] = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k / 10) * Math.PI * 2, r = (k % 2 ? 36 : 82) * s; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
            scribble(w, wobble(pts, i, 2, 10, true), BOX.white, 110 + i, 1, { gap: 9, alpha: 1, over: 2 });
            line(w, wobble(pts, i, 2, 10, true), 8, BOX.white, R, 1, 1);
          }
          const moonO = circle(1450, 250, 150), moonI = circle(1520, 215, 128);
          w.save(); w.clip(pathOf(moonO)); w.save(); const hole = pathOf(moonI); w.fillStyle = '#000'; w.globalCompositeOperation = 'source-over';
          scribble(w, moonO, BOX.white, 120, 1, { gap: 10, alpha: 1 }); w.globalCompositeOperation = 'destination-out'; w.fill(hole); w.restore(); w.restore();
          line(w, wobble(moonO.slice(8, 30), 4, 3, 12), 9, BOX.white, R, 1, 1);
          // a little owl on a branch (a picture takes its place when given)
          if (!images?.[0]) {
          line(w, wobble([[180, 900], [450, 882], [640, 900]], 7, 6, 14), 16, BOX.white, R, 1, 1);
          const ox = 470, oy = 780;
          line(w, wobble(circle(ox, oy, 80, 100, 30), 8, 3, 12, true), 9, BOX.white, R, 1, 1);
          for (const dx of [-34, 34]) { line(w, wobble(circle(ox + dx, oy - 40, 28, 28, 20), dx, 2, 8, true), 8, BOX.white, R, 1, 1); scribble(w, circle(ox + dx, oy - 40, 10, 10, 12), BOX.white, 130 + dx, 1, { gap: 6, alpha: 1, over: 1 }); }
          line(w, wobble([[ox - 70, oy - 80], [ox - 52, oy - 128], [ox - 30, oy - 92]], 9, 2, 8), 8, BOX.white, R, 1, 1);
          line(w, wobble([[ox + 30, oy - 92], [ox + 52, oy - 128], [ox + 70, oy - 80]], 10, 2, 8), 8, BOX.white, R, 1, 1);
          line(w, wobble([[ox - 12, oy - 10], [ox, oy + 6], [ox + 12, oy - 10]], 11, 1, 6), 7, BOX.white, R, 1, 1);
          }
          words(w, title, W - 120, 990, 96, BOX.white, R, 1, 'right', 800);
          w.globalCompositeOperation = 'destination-out'; w.globalAlpha = 0.85; w.drawImage(tooth(), 0, 0); w.globalAlpha = 1; w.globalCompositeOperation = 'source-over';
        });
        // the wash: deep blue to violet, a darker wet edge, a few lighter blooms; the wax resists it
        const L = fresh('crayon-wash');
        const edge = (y: number) => sweep + Math.sin(y / 90 + t * 0.8) * 46 + Math.sin(y / 33) * 14 + (noise2(y / 9, 3.7) - 0.5) * 34;
        const P = new Path2D(); P.moveTo(-10, -10);
        for (let y = -10; y <= H + 10; y += 20) P.lineTo(edge(y), y);
        P.lineTo(-10, H + 10); P.closePath();
        if (sweep > -130) {
          const g = L.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(BOX.navy, 0.92)); g.addColorStop(0.55, css(mix(BOX.blue, BOX.navy, 0.4), 0.88)); g.addColorStop(1, css(BOX.purple, 0.85));
          L.fillStyle = g; L.fill(P);
          const R = seeded(140);
          for (let i = 0; i < 14; i++) { const bx = R() * W, by = R() * H, br = 60 + R() * 160; if (bx < edge(by) - br) { const rg = L.createRadialGradient(bx, by, 0, bx, by, br); rg.addColorStop(0, css(BOX.sky, 0.18)); rg.addColorStop(1, css(BOX.sky, 0)); L.fillStyle = rg; L.fillRect(bx - br, by - br, br * 2, br * 2); } }
          L.save(); L.clip(P); L.strokeStyle = css(BOX.navy, 0.45); L.lineWidth = 26; L.filter = 'blur(6px)';
          L.beginPath(); for (let y = -10; y <= H + 10; y += 20) (y === -10 ? L.moveTo(edge(y), y) : L.lineTo(edge(y), y)); L.stroke(); L.filter = 'none'; L.restore();
          L.globalCompositeOperation = 'destination-out'; L.drawImage(wax, 0, 0); L.globalCompositeOperation = 'source-over';
          c.globalCompositeOperation = 'multiply'; c.drawImage(sheet('crayon-wash'), 0, 0); c.globalCompositeOperation = 'source-over';
        }
        // wax catches a little light; washed stars twinkle once the paint has passed them
        const tw = clamp(t - 3.6);
        // unwashed, white wax on cream paper is all but invisible: only a faint sheen
        c.globalAlpha = 0.12; c.drawImage(wax, 0, 0); c.globalAlpha = 1;
        if (sweep > -130) { c.save(); c.clip(P); c.globalAlpha = 0.9; c.drawImage(wax, 0, 0); c.restore(); c.globalAlpha = 1; }
        if (tw > 0) { c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.25 + 0.15 * Math.sin(t * 5); c.filter = 'blur(8px)'; c.drawImage(wax, 0, 0); c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      }} />
      {/* a white-crayon owl from a picture: screened over the wash so only its wax lines show, uncovered as the wash passes */}
      {images?.[0] && sweep > 230 && <div style={{ position: 'absolute', left: 250, top: 520, width: 460, height: 460, mixBlendMode: 'lighten', opacity: 0.95,
        WebkitMaskImage: 'radial-gradient(closest-side, #000 72%, transparent 100%)', maskImage: 'radial-gradient(closest-side, #000 72%, transparent 100%)' }}>
        <div style={{ WebkitMaskImage: `linear-gradient(90deg, #000 ${sweep - 330}px, transparent ${sweep - 250}px)`, maskImage: `linear-gradient(90deg, #000 ${sweep - 330}px, transparent ${sweep - 250}px)` }}>
          <Img src={images[0]} style={{ width: 460, height: 460, display: 'block', filter: 'brightness(0.8) contrast(1.7) saturate(0.6)' }} />
        </div>
      </div>}
    </AbsoluteFill>
  );
};

/** Big and small: two animals draw in side by side, then the words BIG and small land under them (big and small). */
const BigSmall: React.FC<SceneProps> = ({ palette, at = 0, items = ['Elephant|BIG', 'Mouse|small'], images }) => {
  const p = usePalette(CRAYON_BOOK, palette), t = useT(at), boil = boilOf(t), accent = hex(p.accent), ink = hex(p.ink);
  const [, bigWord = 'BIG'] = (items[0] ?? '').split('|'), [, smallWord = 'small'] = (items[1] ?? '').split('|');
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <Canvas draw={(c) => {
        c.drawImage(paper(), 0, 0);
        const L = fresh('crayon-layer'), R = seeded(150 + boil);
        line(L, wobble([[120, 830], [W - 120, 830]], 2 + boil, 5, 16), 10, BOX.green, R, tramp(t, 0, 0.5));
        // the elephant
        const u = tramp(t, 0.2, 1.6, inOut), ex = 700, ey = 560, trunkLift = tramp(t, 3.1, 0.4, back) * (1 - tramp(t, 4.0, 0.5));
        if (!images?.[1]) for (const lx of [-150, -60, 60, 150]) shape(L, [[ex + lx - 34, ey + 90], [ex + lx + 34, ey + 90], [ex + lx + 32, ey + 270], [ex + lx - 32, ey + 270]], BOX.grey, BOX.greyDark, 160 + lx, boil, ramp1(u, 0.1, 0.4), ramp1(u, 0.2, 0.5), 9, { angle: 1.4 });
        if (!images?.[1]) {
        shape(L, circle(ex, ey, 250, 170), BOX.grey, BOX.greyDark, 161, boil, ramp1(u, 0, 0.35), ramp1(u, 0.1, 0.55), 11, { gap: 17 });
        line(L, wobble([[ex - 250, ey - 20], [ex - 300, ey + 60], [ex - 290, ey + 120]], 3 + boil, 3, 10), 9, BOX.greyDark, R, ramp1(u, 0.4, 0.55));
        const hx = ex + 250, hy = ey - 90;
        const tip: Pt = [hx + 190 + trunkLift * 20, hy + 230 - trunkLift * 330];
        line(L, wobble([[hx + 90, hy + 40], [hx + 150, hy + 110 - trunkLift * 80], [hx + 175 + trunkLift * 10, hy + 180 - trunkLift * 220], tip], 5 + boil, 3, 10), 46, BOX.grey, R, ramp1(u, 0.45, 0.7), 0.9);
        line(L, wobble([[hx + 90, hy + 40], [hx + 150, hy + 110 - trunkLift * 80], [hx + 175 + trunkLift * 10, hy + 180 - trunkLift * 220], tip], 6 + boil, 3, 10), 10, BOX.greyDark, R, ramp1(u, 0.5, 0.75));
        shape(L, circle(hx, hy, 130, 120), BOX.grey, BOX.greyDark, 162, boil, ramp1(u, 0.3, 0.6), ramp1(u, 0.4, 0.7), 10, { gap: 15 });
        shape(L, circle(hx - 90, hy + 10, 90, 120, 30), BOX.pink, BOX.greyDark, 163, boil, ramp1(u, 0.5, 0.75), ramp1(u, 0.55, 0.85), 9, { gap: 14, alpha: 0.6 });
        shape(L, circle(hx + 40, hy - 30, 12), BOX.black, BOX.black, 164, boil, ramp1(u, 0.8, 0.9), ramp1(u, 0.8, 0.95), 5, { gap: 6 });
        if (trunkLift > 0.3) for (let i = 0; i < 3; i++) line(L, wobble([[tip[0] + 30, tip[1] - 30 - i * 30], [tip[0] + 90 + i * 10, tip[1] - 60 - i * 40]], i + boil, 3, 8), 8, accent, R, clamp((trunkLift - 0.3) * 2));
        }
        // the mouse
        const m = tramp(t, 1.5, 0.9, inOut), hop = Math.max(0, Math.sin((t - 3.9) * 10)) * 26 * (t > 3.9 && t < 4.6 ? 1 : 0), mx = 1500, my = 790 - hop;
        line(L, wobble([[mx - 60, my + 10], [mx - 120, my - 10], [mx - 150, my + 20]], 7 + boil, 2, 8), 6, BOX.pink, R, ramp1(m, 0.6, 0.9));
        shape(L, circle(mx, my, 66, 40, 28).map(([a, b]) => [a, b + (a - mx) * 0.12] as Pt), BOX.grey, BOX.greyDark, 170, boil, ramp1(m, 0, 0.4), ramp1(m, 0.2, 0.6), 7, { gap: 10 });
        shape(L, circle(mx + 44, my - 36, 22), BOX.pink, BOX.greyDark, 171, boil, ramp1(m, 0.4, 0.6), ramp1(m, 0.45, 0.7), 6, { gap: 8 });
        shape(L, circle(mx + 60, my - 4, 6), BOX.black, BOX.black, 172, boil, ramp1(m, 0.7, 0.85), 1, 4, { gap: 5 });
        // the words, sized like what they mean
        bounce(L, 700, 960, tramp(t, 2.5, 0.55, (v) => v), () => words(L, bigWord, 700, 1010, 200, accent, seeded(180 + boil), 1, 'center', 800));
        bounce(L, 1500, 960, tramp(t, 3.3, 0.45, (v) => v), () => words(L, smallWord, 1500, 960, 56, ink, seeded(181 + boil), 1, 'center', 700));
        lay(c, sheet('crayon-layer'));
      }} />
      {images?.[1] && <Picture src={images[1]} x={760} y={846} h={470} u={tramp(t, 0.2, 1.6, inOut)} bob={-Math.abs(Math.sin(Math.max(0, t - 3.1) * 2.4)) * 10} tilt={tramp(t, 3.1, 0.4, back) * (1 - tramp(t, 4.0, 0.5)) * -3} />}
    </AbsoluteFill>
  );
};

export const CRAYON_LOOKS = [CRAYON_BOOK];
export const CRAYON_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'crayon-book/scribble-in': ScribbleIn,
  'crayon-book/count-along': CountAlong,
  'crayon-book/wash-reveal': WashReveal,
  'crayon-book/big-small': BigSmall,
};
