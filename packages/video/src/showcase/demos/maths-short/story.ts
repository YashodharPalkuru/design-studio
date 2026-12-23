// The short "What sine really is", 30 s, 1080x1920. Beats: a picture that should not be possible, the one simple thing
// inside it, the line everybody mugged up, the click, what it is used for, and back to the start (it loops).
// Pure time -> drawing; a Look (looks.ts) decides how it is drawn. The circles are the real Fourier series of the letter.
import letter from './letter.json';
import { smooth, thereAndBack } from '../../../video-math/rate.ts';
import type { Look, P, Role } from './looks.ts';

export const SHORT_SECONDS = 30.1;
const TAU = Math.PI * 2, CX = 540, CY = 760, UNIT = 400;
const p = (t: number, at: number, s: number) => smooth((t - at) / s);
const TERMS = letter.terms as Array<[number, number, number]>;

/** Centres of the turning circles at u (0..1), then the pen. */
function arms(u: number, n = TERMS.length): P[] {
  let x = letter.c0[0], y = letter.c0[1]; const out: P[] = [[x, y]];
  for (let i = 0; i < n; i++) { const [k, re, im] = TERMS[i], a = TAU * k * u, co = Math.cos(a), s = Math.sin(a); x += re * co - im * s; y += re * s + im * co; out.push([x, y]); }
  return out;
}
const R = TERMS.map(([, re, im]) => Math.hypot(re, im));
const curve = (n: number, u0: number, u1: number, steps = 420): P[] => { const m = Math.max(1, Math.ceil(steps * (u1 - u0))); return Array.from({ length: m + 1 }, (_, i) => arms(u0 + (u1 - u0) * i / m, n)[n]); };
/** Index of the last row that has started at t. */
const current = (rows: ReadonlyArray<readonly [number, unknown]>, t: number) => { let i = -1; while (i + 1 < rows.length && t >= rows[i + 1][0]) i++; return i; };

const CAPTIONS: Array<[number, string]> = [[0.05, 'No hand|is writing'], [1.19, 'this letter'], [1.93, 'Only *circles* are'], [2.81, 'Each one turns'], [3.57, 'at a steady speed'], [4.87, 'Stop at|one circle'], [5.99, 'Watch how high'], [6.67, 'its point goes'], [7.89, 'That height|is *sine*'], [8.77, 'and its width'], [9.45, 'is *cosine*'], [10.71, 'In school'], [11.23, 'we *mugged* it up'], [12.03, 'Opposite|by hypotenuse'], [13.86, 'It is the|same thing'], [14.86, 'The triangle'], [15.7, 'was hiding'], [16.3, 'inside the *circle*'], [17.81, 'Why do we|need it?'], [18.77, 'Add enough|*circles*'], [19.73, 'and you can build'], [20.45, 'almost *any* shape'], [21.75, 'A song'], [22.6, 'A voice'], [23.49, 'Even a *photo*'], [24.9, 'So sine'], [25.38, 'is not a formula'], [26.38, 'to memorise'], [27.14, 'It is just'], [27.74, 'a *point*|going round'], [29.5, '']];

function writing(L: Look, u: number, t: number, zoom: number, a = 1, n = TERMS.length, from = 0, tip = true) {
  const pts = arms(u, n), pen = pts[pts.length - 1];
  // zoom 1 = whole letter centred; more = close on the pen
  const k = (zoom - 1) / 1.6, fx = pen[0] * Math.min(1, k), fy = pen[1] * Math.min(1, k);
  const S = ([x, y]: P): P => [CX + (x - fx) * UNIT * zoom, CY + (y - fy) * UNIT * zoom];
  for (let i = 0; i < n; i++) { const [x, y] = S(pts[i]); L.wheel(x, y, R[i] * UNIT * zoom, i, a); }
  L.trail(curve(n, from, u, 520).map(S), 11 * Math.sqrt(zoom), a);
  L.line(pts.slice(0, 1 + R.slice(0, n).filter((v) => v * UNIT > 9).length).map(S).filter((q, i, l) => !i || i === l.length - 1 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 3), 'ink', 3.5, a * 0.8);
  if (tip) L.tip(...S(pen), t, a);
}

/** The picture drawn from cosine waves: a lit lamp on 32 x 32 cells, and its cosine transform. */
const N = 32;
const lamp = Array.from({ length: N * N }, (_, i) => {
  const x = (i % N + 0.5) / N * 2 - 1, y = (Math.floor(i / N) + 0.5) / N * 2 - 1;
  const halo = 0.3 * Math.exp(-(x * x + (y + 0.2) ** 2) * 3.2);
  const fy = (y + 0.75) / 0.85, fw = fy > 0 && fy < 1 ? 0.27 * Math.sin(Math.PI * fy ** 1.5) ** 0.9 : 0;
  if (Math.abs(x) < fw) return Math.abs(x) < fw * 0.55 && fy > 0.4 ? 1 : 0.8;
  if (y > 0.12 && y < 0.72 && Math.abs(x) < 0.82 * Math.sqrt(Math.max(0, 1 - ((y - 0.12) / 0.6) ** 2))) return y < 0.24 ? 0.62 : 0.42;
  return halo;
});
const COS = Array.from({ length: N }, (_, k) => Array.from({ length: N }, (_, x) => Math.cos(Math.PI * k * (x + 0.5) / N) * Math.sqrt((k ? 2 : 1) / N)));
const DCT = Array.from({ length: N * N }, (_, i) => { const v = Math.floor(i / N), u = i % N; let s = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) s += lamp[y * N + x] * COS[v][y] * COS[u][x]; return s; });
function fromWaves(cut: number) { // sums rows, then columns; waves finer than `cut` are left out
  const mid = new Float64Array(N * N), out = new Float64Array(N * N);
  for (let v = 0; v < N; v++) for (let x = 0; x < N; x++) { let s = 0; for (let u = 0; u < N; u++) { const w = Math.min(1, Math.max(0, cut - Math.hypot(u, v))); if (w) s += w * DCT[v * N + u] * COS[u][x]; } mid[v * N + x] = s; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let v = 0; v < N; v++) s += mid[v * N + x] * COS[v][y]; out[y * N + x] = s; }
  return out;
}

const wave = (f: (x: number) => number, y: number, x0 = 70, x1 = 1010, step = 6): P[] => Array.from({ length: Math.floor((x1 - x0) / step) + 1 }, (_, i) => [x0 + i * step, y - f(i * step / (x1 - x0))]);
const ring = (x: number, y: number, r: number, frac: number): P[] => Array.from({ length: 91 }, (_, i) => [x + r * Math.cos(TAU * frac * i / 90), y - r * Math.sin(TAU * frac * i / 90)]);

export const sceneAt = (t: number) => (t < 4.87 ? 0 : t < 10.6 ? 1 : t < 17.7 ? 2 : t < 21.65 ? 3 : t < 24.8 ? 4 : t < 29.55 ? 5 : 0);

export function drawShort(L: Look, t: number) {
  const scene = sceneAt(t); L.ground(t, scene);

  if (scene === 0 && t < 5) writing(L, 0.06 + 0.78 * Math.min(1, t / 4.75) ** 1.05, t, 1 + 1.5 * (1 - p(t, 0.2, 2.4)));

  if (scene === 1) {
    const s = p(t, 4.87, 0.7), x = CX + (300 - CX) * s, y = CY + (600 - CY) * s, r = 190 + 0 * s;
    const stop = Math.max(0, t - 5.35), a = 0.9 + TAU * 0.42 * stop, px = x + r * Math.cos(a), py = y - r * Math.sin(a);
    const wv = p(t, 5.7, 0.8), cs = p(t, 8.77, 0.6), X0 = 560, big = p(t, 7.89, 0.4);
    L.wheel(x, y, r, 0); L.line(ring(x, y, r, 1), 'guide', 4, 0.6);
    // height, carried across and unrolled as a wave
    if (wv > 0) {
      const reach = Math.min(470, stop * 190), pts: P[] = Array.from({ length: Math.max(2, Math.floor(reach / 5)) }, (_, i) => [X0 + i * 5, y - r * Math.sin(a - i * 5 / 190 * TAU * 0.42)]);
      L.line([[px, py], [X0, py]], 'guide', 3, 0.7 * wv); L.line(pts, 'main', 9 + 3 * big, wv); L.dot(X0, py, 11, 'main', wv);
    }
    if (cs > 0) { // width, unrolled downwards
      const Y0 = 860, reach = Math.min(400, Math.max(0, t - 8.77) * 330), pts: P[] = Array.from({ length: Math.max(2, Math.floor(reach / 5)) }, (_, i) => [x + r * Math.cos(a - i * 5 / 190 * TAU * 0.42), Y0 + i * 5]);
      L.line([[px, py], [px, Y0]], 'guide', 3, 0.7 * cs); L.line(pts, 'second', 12, cs); L.dot(px, Y0, 11, 'second', cs);
      L.line([[x, y], [px, y]], 'second', 12, cs); L.text('cosine = width', 760, 1060, 66, 'second', p(t, 9.3, 0.3));
    }
    L.line([[x, y], [px, py]], 'ink', 6); if (wv > 0) L.line([[px, y], [px, py]], 'main', 12, wv);
    L.dot(px, py, 17, 'third'); L.text('sine = height', 790, 330, 72, 'main', p(t, 8.05, 0.3));
  }

  if (scene === 2) {
    const back = p(t, 15.1, 0.9), r = 540 - 170 * back, turn = p(t, 14.7, 2.2), a = 0.88 + TAU * turn, x = CX - 190 * (1 - back), y = CY + 20 + 180 * (1 - back), px = x + r * Math.cos(a), py = y - r * Math.sin(a), on = p(t, 10.65, 0.5), circ = p(t, 15.6, 1.1), lab = 1 - p(t, 14.4, 0.3);
    const jolt = 10 * Math.sin(t * 60) * thereAndBack((t - 11.4) / 0.5);
    if (circ > 0) { L.wheel(x, y, r, 0, circ); L.line(ring(x, y, r, circ), 'guide', 6); }
    L.fill([[x, y], [px, y], [px, py]], 'main', on * 0.9);
    L.line([[x, y], [px, y]], 'second', 12, on); L.line([[x, y], [px, py]], 'ink', 10, on); L.line([[px, y], [px, py]], 'main', 14, on);
    if (circ > 0) L.dot(px, py, 18, 'third', circ);
    L.text('opposite', px + 30, (y + py) / 2, 60, 'main', on * lab * p(t, 11.9, 0.3), 'left'); L.text('hypotenuse', (x + px) / 2 - 34, (y + py) / 2 - 34, 60, 'ink', on * lab * p(t, 12.5, 0.3), 'right');
    L.text('sin θ = opp / hyp', CX + jolt, 270, 104, 'ink', on * (1 - p(t, 16.4, 0.3))); L.text('sin θ = height', CX, 270, 112, 'main', p(t, 16.7, 0.3));
  }

  if (scene === 3) { // more circles, closer to the letter
    const steps: Array<[at: number, n: number]> = [[17.7, 1], [18.77, 3], [19.35, 6], [19.9, 12], [20.45, TERMS.length]];
    const i = current(steps, t), [at, n] = steps[i], last = i === steps.length - 1;
    const u = last ? 0.84 : 0.84 * Math.min(1, 0.25 + (t - at) / 0.5), on = p(t, at, 0.18);
    if (!last) writing(L, u, t, 1, 1, n); else { writing(L, 0.84 * Math.min(1, 0.3 + (t - at) / 0.75), t, 1 + 0.06 * thereAndBack((t - at) / 0.4), 1); }
    L.text(`${n} circle${n > 1 ? 's' : ''}`, CX, 300, 120 * (0.8 + 0.2 * on), 'ink', on);
  }

  if (scene === 4) {
    const parts = (k: number[][], at: number, role: Role[]) => { // separate waves slide together into one
      const q = p(t, at + 0.12, 0.45), sum = (x: number) => k.reduce((v, [f, a, s]) => v + a * Math.sin(TAU * f * x + s + t * 9), 0);
      if (q < 1) k.forEach(([f, a, s], i) => L.line(wave((x) => (a + 30) * Math.sin(TAU * f * x + s + t * 9), (380 + i * 190) * (1 - q) + 760 * q), role[i % 3], 7, 1 - q));
      if (q > 0.5) L.line(wave((x) => 1.25 * sum(x), 760, 70, 1010, 3), 'main', 11, (q - 0.5) * 2);
    };
    if (t < 22.55) parts([[2, 110, 0], [4, 70, 1], [6, 50, 2.1], [11, 34, 0.4], [17, 22, 3]], 21.65, ['main', 'second', 'third']);
    else if (t < 23.45) parts([[3, 60, 0.6], [9, 90, 1.9], [12, 74, 0], [22, 46, 0.9], [31, 34, 2]], 22.55, ['third', 'main', 'second']);
    else {
      const cut = 1.2 + 44 * p(t, 23.5, 1.05) ** 1.6, img = fromWaves(cut), s = 25, x0 = CX - N * s / 2, y0 = CY - 30 - N * s / 2;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) L.cell(x0 + i * s, y0 + j * s, s, Math.min(1, Math.max(0, img[j * N + i])), 1);
    }
  }

  if (scene === 5) {
    const r = 330, a = TAU * 0.4 * (t - 24.8) + 0.5, x = CX, y = CY + 40, px = x + r * Math.cos(a), py = y - r * Math.sin(a), strike = p(t, 25.5, 0.5), gone = p(t, 26.9, 0.3);
    L.wheel(x, y, r, 0); L.line(ring(x, y, r, 1), 'guide', 6);
    const tail: P[] = Array.from({ length: 50 }, (_, i) => { const b = a - 2.1 * (1 - i / 49); return [x + r * Math.cos(b), y - r * Math.sin(b)]; }); L.trail(tail, 9);
    L.line([[x, y], [px, py]], 'ink', 6); L.line([[px, y], [px, py]], 'main', 13); L.line([[x - r, y], [x + r, y]], 'guide', 3, 0.7); L.tip(px, py, t);
    L.text('sin θ = opp / hyp', CX, 270, 104, 'ink', 1 - gone); if (strike > 0) L.line([[150, 285], [150 + 780 * strike, 285 - 30 * strike]], 'third', 12, 1 - gone);
    L.text('sine = height', CX, 270, 120, 'main', p(t, 27.3, 0.3));
  }
  if (t >= 29.55) writing(L, 0.06 * p(t, 29.4, 0.7) + 0.0005, t, 2.5); // hands over to frame 0

  const i = current(CAPTIONS, t); if (i >= 0 && CAPTIONS[i][1]) L.caption(CAPTIONS[i][1], Math.min(1, (t - CAPTIONS[i][0] + 0.04) / 0.16));
  L.finish(t);
}
