// Three looks for the same maths short. The story (story.ts) says what is drawn; a look says how a line, a wheel, a dot
// or a word is made. Everything is a function of time, with seeded randomness only.
export type Role = 'main' | 'second' | 'third' | 'guide' | 'ink';
export type P = [number, number];
export type Look = {
  ground(t: number, scene: number): void;
  line(pts: P[], role: Role, w: number, a?: number): void;
  /** The line a moving pen has just drawn, oldest point first. */
  trail(pts: P[], w: number, a?: number): void;
  wheel(x: number, y: number, r: number, i: number, a?: number): void;
  dot(x: number, y: number, r: number, role: Role, a?: number): void;
  /** The pen's tip at work. */
  tip(x: number, y: number, t: number, a?: number): void;
  fill(pts: P[], role: Role, a?: number): void;
  text(s: string, x: number, y: number, size: number, role: Role, a?: number, align?: CanvasTextAlign): void;
  /** Spoken words, big. `*word*` is the one that matters. */
  caption(s: string, pop: number): void;
  /** One cell of the picture made from waves, v = brightness 0..1. */
  cell(x: number, y: number, size: number, v: number, a: number): void;
  finish(t: number): void;
};
export type LookName = 'sparkler' | 'muggu' | 'poster';

export const W = 1080, H = 1920;
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const path = (c: CanvasRenderingContext2D, pts: P[]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
const words = (s: string) => s.split('|').map((l) => l.split(' ').map((w) => ({ w: w.replaceAll('*', ''), hot: w.startsWith('*') })));

/** Lay out caption lines centred on (540, y), shrinking to fit, and hand each word to `draw`. */
function layCaption(c: CanvasRenderingContext2D, s: string, font: (px: number) => string, size: number, y: number, up: boolean, draw: (w: string, x: number, y: number, hot: boolean, px: number) => void) {
  const lines = words(up ? s.toUpperCase() : s);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = font(size);
  const widest = Math.max(...lines.map((l) => c.measureText(l.map((w) => w.w).join(' ')).width)), px = Math.min(size, (size * 920) / widest);
  c.font = font(px); const sp = c.measureText(' ').width, lh = px * 1.08;
  lines.forEach((l, i) => { let x = 540 - c.measureText(l.map((w) => w.w).join(' ')).width / 2; for (const w of l) { draw(w.w, x, y + (i - (lines.length - 1) / 2) * lh, w.hot, px); x += c.measureText(w.w).width + sp; } });
}
const popIn = (c: CanvasRenderingContext2D, pop: number, y: number) => { const k = pop < 1 ? 0.8 + 0.2 * (1 + 1.6 * (1 - pop)) * pop + 0 : 1; c.translate(540, y); c.scale(k, k); c.translate(-540, -y); c.globalAlpha = Math.min(1, pop * 3); };
const CAP_Y = 1420;

/** Night, and every line is burning light: a Diwali sparkler. */
export function sparkler(c: CanvasRenderingContext2D): Look {
  const COL: Record<Role, string> = { main: '#FFB03A', second: '#5FD8FF', third: '#FF5F8F', guide: '#8E7CF0', ink: '#FFF4DF' };
  const F = (px: number) => `700 ${px}px "Space Grotesk", "Inter", sans-serif`;
  const small = canvas(W / 4, H / 4), sc = small.getContext('2d')!;
  const glowLine = (pts: P[], col: string, w: number, a: number) => {
    if (pts.length < 2 || a <= 0) return;
    c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round'; path(c, pts);
    c.strokeStyle = col; c.globalAlpha = a * 0.16; c.lineWidth = w * 4.2; c.stroke(); c.globalAlpha = a * 0.9; c.lineWidth = w; c.stroke();
    c.strokeStyle = '#FFF6E4'; c.globalAlpha = a * 0.75; c.lineWidth = w * 0.38; c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
  return {
    ground(t) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0620'); g.addColorStop(0.55, '#1A0B33'); g.addColorStop(1, '#07040F'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) { // far lamps, out of focus
        const x = rnd(i) * W + Math.sin(t * 0.3 + i) * 14, y = (0.02 + 0.98 * rnd(i + 50)) * H, r = 14 + 46 * rnd(i + 90), a = 0.05 + 0.06 * Math.sin(t * (0.7 + rnd(i + 7)) + i * 2);
        c.globalAlpha = Math.max(0, a); c.fillStyle = ['#FF9A3D', '#C04BFF', '#FF4F7B'][i % 3]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
    line: (pts, role, w, a = 1) => glowLine(pts, COL[role], w * 0.8, a),
    trail(pts, w, a = 1) {
      const n = pts.length; if (n < 2) return; glowLine(pts, COL.main, w, a);
      const cut = Math.max(0, n - 130); c.lineCap = 'butt'; c.strokeStyle = '#FFF4D6'; // still white-hot near the pen
      for (let i = cut; i < n - 1; i += 6) { const k = (i - cut) / Math.max(1, n - cut); path(c, pts.slice(i, i + 8)); c.globalAlpha = a * k; c.lineWidth = w * (0.4 + 0.75 * k); c.stroke(); }
      c.globalAlpha = 1;
    },
    wheel(x, y, r, i, a = 1) { if (r < 2) return; c.globalCompositeOperation = 'lighter'; c.strokeStyle = COL.guide; c.globalAlpha = a * (0.32 + 0.3 * Math.min(1, r / 200)); c.lineWidth = r > 60 ? 4 : 2.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = a * 0.045; c.fillStyle = COL.guide; c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
    dot(x, y, r, role, a = 1) { c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r * 3); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, COL[role]); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 3, 0, 7); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
    tip(x, y, t, a = 1) {
      if (a <= 0) return; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      const f = Math.floor(t * 30);
      for (let i = 0; i < 90; i++) { // short straight sparks, new every frame, some falling
        const s = f * 90 + i, an = rnd(s) * 6.283, L = 24 + 150 * rnd(s + 0.3) ** 2.4, st = 8 + 30 * rnd(s + 0.6) * (L / 150), x0 = x + Math.cos(an) * st, y0 = y + Math.sin(an) * st, x1 = x + Math.cos(an) * L, y1 = y + Math.sin(an) * L + L * 0.12;
        c.strokeStyle = ['#FFF2C9', '#FFC45A', '#FF8A3A'][i % 3]; c.globalAlpha = a * (0.35 + 0.65 * rnd(s + 0.9)); c.lineWidth = 1.5 + 2.5 * rnd(s + 0.2); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        if (L > 95) { c.lineWidth = 2; for (let k = -1; k < 2; k++) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + Math.cos(an + k * 0.9) * 13, y1 + Math.sin(an + k * 0.9) * 13); c.stroke(); } }
      }
      for (let i = 0; i < 40; i++) { const life = 0.9, b = (t + i * life / 40) % life, id = Math.floor((t + i * life / 40) / life) * 40 + i, vx = (rnd(id) - 0.5) * 260, vy = -160 * rnd(id + 0.4); c.globalAlpha = a * (1 - b / life) * 0.8; c.fillStyle = '#FFB648'; c.beginPath(); c.arc(x + vx * b, y + vy * b + 520 * b * b, 3.2 * (1 - b / life) + 0.6, 0, 7); c.fill(); }
      const g = c.createRadialGradient(x, y, 0, x, y, 90); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.18, '#FFE6A8'); g.addColorStop(1, 'rgba(255,140,40,0)'); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(x, y, 90, 0, 7); c.fill();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
    fill(pts, role, a = 1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * 0.16; c.fillStyle = COL[role]; path(c, pts); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
    text(s, x, y, size, role, a = 1, align = 'center') { if (a <= 0) return; c.save(); c.globalAlpha = a; c.font = F(size); c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = COL[role]; c.shadowColor = COL[role]; c.shadowBlur = 18; c.fillText(s, x, y); c.restore(); },
    caption(s, pop) { c.save(); popIn(c, pop, CAP_Y); layCaption(c, s, F, 100, CAP_Y, false, (w, x, y, hot) => { c.shadowColor = hot ? COL.main : 'rgba(10,4,25,.9)'; c.shadowBlur = hot ? 30 : 16; c.fillStyle = hot ? COL.main : '#FFFFFF'; c.fillText(w, x, y); }); c.restore(); },
    cell(x, y, s, v, a) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * Math.min(1, v * 1.1); c.fillStyle = v > 0.75 ? '#FFE3A0' : v > 0.4 ? '#FF9A3A' : '#B4406E'; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * 0.44 * (0.35 + 0.65 * v), 0, 7); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
    finish() { sc.globalCompositeOperation = 'copy'; sc.filter = 'blur(9px) brightness(1.15)'; sc.drawImage(c.canvas, 0, 0, W / 4, H / 4); sc.filter = 'none'; c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.55; c.drawImage(small, 0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
  };
}

/** A courtyard at dawn: rice flour and colour powder dropped on wet red earth, on a grid of dots. */
export function muggu(c: CanvasRenderingContext2D): Look {
  const COL: Record<Role, string> = { main: '#FFFBF0', second: '#FFC21F', third: '#FF4F86', guide: '#FFE0BC', ink: '#FFFBF0' };
  const F = (px: number) => `700 ${px}px "Alegreya Sans"`;
  const lay = canvas(W, H), l = lay.getContext('2d')!;
  const earth = canvas(W, H), e = earth.getContext('2d')!;
  const holes = canvas(512, 512), h = holes.getContext('2d')!;
  { // damp earth: broad patches, broom strokes, grit
    e.fillStyle = '#9A3A20'; e.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const x = rnd(i) * W, y = rnd(i + 200) * H, r = 120 + 320 * rnd(i + 400), g = e.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? 'rgba(60,16,8,.22)' : 'rgba(176,82,46,.17)'); g.addColorStop(1, 'rgba(0,0,0,0)'); e.fillStyle = g; e.fillRect(0, 0, W, H); }
    e.lineCap = 'round'; for (let i = 0; i < 700; i++) { const x = rnd(i + 0.5) * W, y = rnd(i + 0.7) * H, L = 90 + 260 * rnd(i + 0.9); e.strokeStyle = i % 2 ? 'rgba(40,10,4,.08)' : 'rgba(222,140,98,.06)'; e.lineWidth = 1 + 3 * rnd(i); e.beginPath(); e.moveTo(x, y); e.quadraticCurveTo(x + L / 2, y - 34, x + L, y + 8); e.stroke(); }
    for (let i = 0; i < 9000; i++) { e.fillStyle = i % 3 ? 'rgba(38,10,4,.35)' : 'rgba(240,176,136,.3)'; const s = 1 + 2 * rnd(i + 0.2); e.fillRect(rnd(i + 0.4) * W, rnd(i + 0.6) * H, s, s); }
    const d = h.createImageData(512, 512); for (let i = 0; i < 512 * 512; i++) { const n = rnd(i * 1.37), m = rnd(Math.floor((i % 512) / 5) * 7.3 + Math.floor(i / 512 / 5) * 91.7); d.data[i * 4 + 3] = n < 0.08 ? 90 : 222 + 33 * m; } h.putImageData(d, 0, 0);
  }
  const speck = (pts: P[], w: number, col: string, a: number, n = 1) => { l.fillStyle = col; for (let i = 0; i < pts.length; i += 2) for (let k = 0; k < n; k++) { const s = i * 7 + k * 3.1, an = rnd(s) * 6.283, q = w * (0.45 + 0.75 * rnd(s + 0.4) ** 2); l.globalAlpha = a * 0.85; const z = 1.4 + 2.6 * rnd(s + 0.8); l.fillRect(pts[i][0] + Math.cos(an) * q, pts[i][1] + Math.sin(an) * q, z, z); } l.globalAlpha = 1; };
  const dense = (pts: P[]) => { const o: P[] = []; for (let i = 0; i < pts.length - 1; i++) { const [x, y] = pts[i], [u, v] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 5)); for (let k = 0; k < n; k++) o.push([x + (u - x) * k / n, y + (v - y) * k / n]); } return o; };
  const powder = (pts: P[], col: string, w: number, a: number) => { if (pts.length < 2 || a <= 0) return; l.lineCap = l.lineJoin = 'round'; l.strokeStyle = col; path(l, pts); l.globalAlpha = a * 0.3; l.lineWidth = w * 1.5; l.stroke(); l.globalAlpha = a; l.lineWidth = w; l.stroke(); l.globalAlpha = 1; speck(dense(pts), w, col, a, 2); };
  return {
    ground() { c.drawImage(earth, 0, 0); l.clearRect(0, 0, W, H); l.fillStyle = '#F6E7D2'; for (let y = 60; y < H; y += 90) for (let x = 45; x < W; x += 90) { const i = x * 3.3 + y; l.globalAlpha = y > 1300 && y < 1540 ? 0.16 : 0.42; l.beginPath(); l.arc(x + 3 * rnd(i), y + 3 * rnd(i + 1), 4.5 + 2 * rnd(i + 2), 0, 7); l.fill(); } l.globalAlpha = 1; },
    line: (pts, role, w, a = 1) => powder(pts, COL[role], w * 1.15, a),
    trail: (pts, w, a = 1) => powder(pts, COL.main, w * 1.5, a),
    wheel(x, y, r, i, a = 1) { if (r < 3) return; const n = Math.max(12, Math.round(r / 5)); const pts: P[] = Array.from({ length: n + 1 }, (_, k) => [x + r * Math.cos(k / n * 6.2832), y + r * Math.sin(k / n * 6.2832)]); powder(pts, [COL.second, COL.third, '#8BE05A', '#5AC8FF'][i % 4], r > 60 ? 7 : 4, a * 0.9); },
    dot(x, y, r, role, a = 1) { l.globalAlpha = a; l.fillStyle = COL[role]; l.beginPath(); l.arc(x, y, r * 1.15, 0, 7); l.fill(); l.globalAlpha = 1; speck(Array.from({ length: 40 }, (_, i) => [x + Math.cos(i) * r * 0.7, y + Math.sin(i) * r * 0.7] as P), r, COL[role], a, 2); },
    tip(x, y, t, a = 1) { l.fillStyle = COL.main; for (let i = 0; i < 70; i++) { const life = 0.45, b = ((t + i * life / 70) % life) / life, id = Math.floor((t + i * life / 70) / life) * 70 + i, s = (rnd(id) - 0.5) * 46; l.globalAlpha = a * (0.4 + 0.6 * b); const z = 2 + 3 * rnd(id + 0.3); l.fillRect(x + s * b, y - 74 * (1 - b) + (rnd(id + 0.5) - 0.5) * 30 * b, z, z); } l.globalAlpha = a; l.beginPath(); l.arc(x, y, 15, 0, 7); l.fill(); l.globalAlpha = 1; },
    fill(pts, role, a = 1) { l.globalAlpha = a * 0.5; l.fillStyle = COL[role]; path(l, pts); l.fill(); l.globalAlpha = 1; },
    text(s, x, y, size, role, a = 1, align = 'center') { if (a <= 0) return; l.globalAlpha = a; l.font = F(size * 1.08); l.textAlign = align; l.textBaseline = 'middle'; l.fillStyle = COL[role]; l.fillText(s, x, y); l.globalAlpha = 1; },
    caption(s, pop) { l.save(); popIn(l, pop, CAP_Y); layCaption(l, s, F, 118, CAP_Y, false, (w, x, y, hot) => { l.fillStyle = hot ? COL.second : COL.main; l.fillText(w, x, y); }); l.restore(); },
    cell(x, y, s, v, a) { const i = x * 1.7 + y * 3.1; l.globalAlpha = a; l.fillStyle = v > 0.72 ? '#FFF3C4' : v > 0.42 ? COL.second : v > 0.2 ? COL.third : '#8A2A3C'; l.beginPath(); l.arc(x + s / 2 + rnd(i) * 2, y + s / 2 + rnd(i + 1) * 2, s * (0.3 + 0.24 * v), 0, 7); l.fill(); l.globalAlpha = 1; },
    finish() {
      l.globalCompositeOperation = 'destination-in'; l.fillStyle = l.createPattern(holes, 'repeat')!; l.fillRect(0, 0, W, H); l.globalCompositeOperation = 'source-over';
      c.save(); c.shadowColor = 'rgba(30,6,0,.6)'; c.shadowBlur = 5; c.shadowOffsetY = 5; c.drawImage(lay, 0, 0); c.restore();
      const g = c.createRadialGradient(300, 260, 100, 540, 900, 1250); g.addColorStop(0, 'rgba(255,214,150,.2)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,4,0,.42)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    },
  };
}

/** A hand-painted street poster: flat loud colour, thick black outline, everything solid enough to pick up. */
export function poster(c: CanvasRenderingContext2D): Look {
  const K = '#16110F', COL: Record<Role, string> = { main: '#F0321E', second: '#1467E0', third: '#FFFFFF', guide: '#FFFFFF', ink: K };
  const GROUND = [['#FFC414', '#FFB000'], ['#19B5A5', '#12A596'], ['#FF7DA8', '#FF6A9A'], ['#FFC414', '#FFB000'], ['#8B63F0', '#7C53E6'], ['#FF8A1F', '#FF7A0A']];
  const WHEEL = ['#19B5A5', '#FF6A9A', '#FFFFFF', '#8B63F0', '#FF8A1F'];
  const F = (px: number) => `400 ${px}px "Anton"`;
  const stroke = (pts: P[], col: string, w: number, a: number, sh = true) => {
    if (pts.length < 2 || a <= 0) return; c.lineCap = c.lineJoin = 'round'; c.globalAlpha = a;
    if (sh) { c.save(); c.translate(9, 12); path(c, pts); c.strokeStyle = 'rgba(22,17,15,.28)'; c.lineWidth = w + 16; c.stroke(); c.restore(); }
    path(c, pts); c.strokeStyle = K; c.lineWidth = w + 16; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.globalAlpha = 1;
  };
  const label = (s: string, x: number, y: number, size: number, col: string) => { c.lineJoin = 'round'; c.lineWidth = size * 0.2; c.strokeStyle = K; c.fillStyle = K; c.fillText(s, x + size * 0.05, y + size * 0.08); c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
  return {
    ground(t, scene) {
      const [a, b] = GROUND[scene % GROUND.length]; c.fillStyle = a; c.fillRect(0, 0, W, H); c.fillStyle = b;
      for (let i = 0; i < 16; i++) { const an = i / 16 * 6.2832 + t * 0.12; c.beginPath(); c.moveTo(540, 760); c.lineTo(540 + 2200 * Math.cos(an), 760 + 2200 * Math.sin(an)); c.lineTo(540 + 2200 * Math.cos(an + 0.196), 760 + 2200 * Math.sin(an + 0.196)); c.fill(); }
      c.fillStyle = 'rgba(22,17,15,.13)'; for (let y = 0; y < 26; y++) for (let x = 0; x < 28; x++) { const r = 15 * (1 - y / 26); c.beginPath(); c.arc(x * 40 + (y % 2) * 20, H - y * 34, r, 0, 7); c.fill(); }
    },
    line: (pts, role, w, a = 1) => stroke(pts, COL[role], w * 1.7, a),
    trail: (pts, w, a = 1) => stroke(pts, COL.main, w * 3.4, a),
    wheel(x, y, r, i, a = 1) { if (r < 5) return; c.globalAlpha = a; c.fillStyle = WHEEL[i % 5]; c.strokeStyle = K; c.lineWidth = Math.min(12, 3 + r * 0.08); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); if (r > 40) { c.strokeStyle = 'rgba(22,17,15,.22)'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r * 0.72, 0, 7); c.stroke(); } c.globalAlpha = 1; },
    dot(x, y, r, role, a = 1) { c.globalAlpha = a; c.fillStyle = K; c.beginPath(); c.arc(x, y, r * 1.35 + 8, 0, 7); c.fill(); c.fillStyle = COL[role]; c.beginPath(); c.arc(x, y, r * 1.35, 0, 7); c.fill(); c.globalAlpha = 1; },
    tip(x, y, t, a = 1) { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(Math.floor(t * 12) * 0.35); const st = (R: number, r: number, col: string) => { c.beginPath(); for (let i = 0; i < 24; i++) { const q = i % 2 ? r : R; c.lineTo(q * Math.cos(i * 0.2618), q * Math.sin(i * 0.2618)); } c.closePath(); c.fillStyle = col; c.fill(); }; st(74, 46, K); st(60, 38, '#FFFFFF'); st(34, 22, COL.main); c.restore(); },
    fill(pts, role, a = 1) { c.globalAlpha = a; c.fillStyle = role === 'main' ? '#FFD84A' : COL[role]; path(c, pts); c.fill(); c.globalAlpha = 1; },
    text(s, x, y, size, role, a = 1, align = 'center') { if (a <= 0) return; c.globalAlpha = a; c.font = F(size); c.textAlign = align; c.textBaseline = 'middle'; label(s, x, y, size, role === 'ink' ? '#FFFFFF' : role === 'main' ? '#FFD84A' : role === 'second' ? '#7FD4FF' : COL[role]); c.globalAlpha = 1; },
    caption(s, pop) { c.save(); popIn(c, pop, CAP_Y); layCaption(c, s, F, 128, CAP_Y, true, (w, x, y, hot, px) => label(w, x, y, px, hot ? '#FFD84A' : '#FFFFFF')); c.restore(); },
    cell(x, y, s, v, a) { c.globalAlpha = a; c.fillStyle = v > 0.72 ? '#FFF1B8' : v > 0.42 ? '#FFC414' : v > 0.2 ? '#F0321E' : K; c.fillRect(x, y, s + 0.6, s + 0.6); c.globalAlpha = 1; },
    finish() { c.globalAlpha = 0.05; c.fillStyle = K; for (let i = 0; i < 700; i++) c.fillRect(rnd(i) * W, rnd(i + 0.5) * H, 2 + 3 * rnd(i + 0.2), 2 + 3 * rnd(i + 0.7)); c.globalAlpha = 1; },
  };
}
export const LOOKS: Record<LookName, (c: CanvasRenderingContext2D) => Look> = { sparkler, muggu, poster };
