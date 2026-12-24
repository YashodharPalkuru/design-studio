// Night Glow: a school idea drawn as light over a town at night. Every line is a glowing stroke led by one bright
// point, far lamps hang out of focus behind it, and shapes may be filled with thin colour, so areas and squares work
// as well as curves. Nothing is decoration: each curve, slice and number is computed from the maths it shows, so any
// frozen frame checks out. Amber is always the thing being explained; blue and pink are the other parts of the picture.
// Light is painted on a canvas (additive strokes and a quarter-size bloom), words are SVG text on top. Every scene lays
// itself out for the frame it is given: wide (words left, picture right) or tall (words above and below), for Shorts.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useVideoConfig } from 'remotion';
import { loadFonts } from '../fonts.ts';
import { FitLines, type Look, type Palette, type SceneProps, clamp, easeOut, inOut, lerp, ramp, rnd, usePalette, useT } from './shared.tsx';

const FACE = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', TEXT = '"Space Grotesk", "Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
export const NIGHT_GLOW: Look = { id: 'night-glow', title: 'Night Glow', fonts: { display: FACE, text: TEXT, mono: TEXT },
  palette: { ground: '#0B0620', ground2: '#1A0B33', ink: '#FFF4DF', paper: '#FFFFFF', accent: '#FFB03A', dim: '#8E7CF0' }, feel: { ease: 'in-out', maxSpeed: 0.2 } };
const BLUE = '#5FD8FF', PINK = '#FF5F8F', TAU = Math.PI * 2;

type P = [number, number];
type Role = 'main' | 'second' | 'third' | 'guide' | 'ink';
/** Where things go in this frame: `cx, cy, R` is the picture's centre and radius, the rest places the words. */
type Frame = { W: number; H: number; tall: boolean; cx: number; cy: number; R: number; x: number; titleY: number; subY: number; maxW: number; anchor: 'start' | 'middle' };
const TALL: Frame = { W: 1080, H: 1920, tall: true, cx: 540, cy: 830, R: 400, x: 540, titleY: 330, subY: 1370, maxW: 920, anchor: 'middle' };
const WIDE: Frame = { W: 1920, H: 1080, tall: false, cx: 1250, cy: 545, R: 390, x: 110, titleY: 500, subY: 610, maxW: 600, anchor: 'start' };

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const trace = (c: CanvasRenderingContext2D, pts: P[]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
const circle = (x: number, y: number, r: number, frac = 1, a0 = 0): P[] => Array.from({ length: 121 }, (_, i) => { const a = a0 + (TAU * frac * i) / 120; return [x + r * Math.cos(a), y - r * Math.sin(a)]; });

/** The soft edge of a line of light: [times its width, strength]. */
const HALO = [[6.4, 0.03], [5, 0.035], [3.8, 0.045], [2.8, 0.06], [1.9, 0.09]] as const;
/** The pen: how a line, a point or a filled shape is made of light. */
function lightPen(c: CanvasRenderingContext2D, F: Frame, pal: Palette, seed: number) {
  const col: Record<Role, string> = { main: pal.accent, second: BLUE, third: PINK, guide: pal.dim, ink: pal.ink };
  const small = canvas(F.W / 4, F.H / 4), sc = small.getContext('2d')!;
  const add = (f: () => void) => { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round'; f(); c.restore(); };
  // Far lamps, out of focus: a disc with a brighter rim, drawn once per colour and stamped.
  const lamp = ['#FF9A3D', '#C04BFF', '#FF4F7B', '#5B6BFF'].map((k) => { const s = canvas(128, 128), g = s.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 60); r.addColorStop(0, `${k}66`); r.addColorStop(0.82, `${k}99`); r.addColorStop(0.93, `${k}FF`); r.addColorStop(1, `${k}00`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return s; });
  return {
    ground(t: number) {
      const g = c.createLinearGradient(0, 0, 0, F.H); g.addColorStop(0, pal.ground); g.addColorStop(0.62, pal.ground2); g.addColorStop(1, '#07040F'); c.fillStyle = g; c.fillRect(0, 0, F.W, F.H);
      add(() => {
        const glow = c.createRadialGradient(F.cx, F.cy, 0, F.cx, F.cy, F.R * 2.1); glow.addColorStop(0, 'rgba(120,70,210,.13)'); glow.addColorStop(1, 'rgba(120,70,210,0)'); c.fillStyle = glow; c.fillRect(0, 0, F.W, F.H);
        for (let i = 0; i < 46; i++) { // a town at night: crowded low down, a few high up; near ones drift further
          const k = i + seed * 211, near = rnd(k + 90), low = i % 3 ? 0.7 + 0.32 * rnd(k + 50) : rnd(k + 50) * 0.75, r = (16 + 62 * near * near) * (low > 0.7 ? 1.15 : 0.8);
          const x = ((rnd(k) * 1.1 - 0.05) * F.W + t * (4 + 14 * near)) % (F.W * 1.05), y = low * F.H + Math.sin(t * 0.4 + i) * 6;
          c.globalAlpha = (0.13 + 0.09 * Math.sin(t * (0.6 + rnd(i + 7)) + i * 2)) * (low > 0.7 ? 1 : 0.55); c.drawImage(lamp[i % 4], x - r, y - r, r * 2, r * 2);
        }
      });
    },
    line(pts: P[], role: Role, w: number, a = 1) {
      if (pts.length < 2 || a <= 0.01) return;
      add(() => { trace(c, pts); c.strokeStyle = col[role]; for (const [k, o] of HALO) { c.globalAlpha = a * o; c.lineWidth = w * k; c.stroke(); } c.globalAlpha = a * 0.9; c.lineWidth = w; c.stroke(); c.strokeStyle = '#FFF6E4'; c.globalAlpha = a * 0.7; c.lineWidth = w * 0.36; c.stroke(); });
    },
    /** A line still white-hot near the pen, oldest point first. */
    trail(pts: P[], w: number, a = 1) {
      this.line(pts, 'main', w, a); const n = pts.length, cut = Math.max(0, n - 120);
      c.save(); c.lineCap = 'butt'; c.strokeStyle = '#FFF4D6'; for (let i = cut; i < n - 1; i += 6) { const k = (i - cut) / Math.max(1, n - cut); trace(c, pts.slice(i, i + 8)); c.globalAlpha = a * k; c.lineWidth = w * (0.4 + 0.75 * k); c.stroke(); } c.restore();
    },
    wheel(x: number, y: number, r: number, a = 1) { if (r < 2 || a <= 0.01) return; add(() => { c.strokeStyle = c.fillStyle = col.guide; c.globalAlpha = a * (0.32 + 0.3 * Math.min(1, r / 200)); c.lineWidth = r > 60 ? 6 : 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = a * 0.05; c.fill(); }); },
    fill(pts: P[], role: Role, a = 1) { if (a <= 0.01) return; add(() => { c.globalAlpha = a; c.fillStyle = col[role]; trace(c, pts); c.closePath(); c.fill(); }); },
    /** A filled piece, like coloured glass with a lamp behind it: brighter at the top, solid enough to keep its colour. */
    glass(pts: P[], role: Role, a = 1) {
      if (a <= 0.01) return; const ys = pts.map((q) => q[1]), g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys) + 1); g.addColorStop(0, col[role]); g.addColorStop(1, `${col[role]}A6`);
      c.save(); c.globalAlpha = a; c.fillStyle = g; trace(c, pts); c.closePath(); c.fill(); c.restore();
    },
    /** The bright point that leads: a small white core in a halo that breathes. */
    tip(x: number, y: number, t: number, a = 1, role: Role = 'main') {
      if (a <= 0.01) return; const r = 66 + 6 * Math.sin(t * 5), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#FFF0CDF2'); g.addColorStop(0.24, `${col[role]}99`); g.addColorStop(1, `${col[role]}00`);
      add(() => { c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); });
    },
    spark(x: number, y: number, r: number, color: Role, a: number) { if (a <= 0.01) return; c.globalAlpha = a; c.fillStyle = col[color]; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; },
    cell(x: number, y: number, s: number, v: number) { if (v < 0.03) return; add(() => { c.globalAlpha = Math.min(1, v * 1.1); c.fillStyle = v > 0.75 ? '#FFE3A0' : v > 0.4 ? '#FF9A3A' : '#B4406E'; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * 0.47 * (0.35 + 0.65 * v), 0, 7); c.fill(); }); },
    bloom() { sc.globalCompositeOperation = 'copy'; sc.filter = 'blur(9px) brightness(1.15)'; sc.drawImage(c.canvas, 0, 0, F.W / 4, F.H / 4); sc.filter = 'none'; c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.55; c.drawImage(small, 0, 0, F.W, F.H); c.restore(); },
  };
}
type Pen = ReturnType<typeof lightPen>;

/** One scene: light on a canvas, words on top. It paints again once the fonts are in, because some scenes draw letters. */
const Glow: React.FC<{ p: SceneProps; /** Which stretch of the town this scene looks over. */ town: number; draw: (pen: Pen, t: number, F: Frame) => void; children: (t: number, F: Frame, pal: Palette) => React.ReactNode }> = ({ p, town, draw, children }) => {
  const { width, height } = useVideoConfig(), F = height > width ? TALL : WIDE, t = useT(p.at), pal = usePalette(NIGHT_GLOW, p.palette);
  const ref = useRef<HTMLCanvasElement>(null), pen = useRef<Pen | null>(null), [ready, setReady] = useState(false), [handle] = useState(() => delayRender('night-glow fonts'));
  useEffect(() => { loadFonts().then(() => Promise.all(['θ a1', 'అ', 'अ'].flatMap((s) => [document.fonts.load(`700 40px ${FACE}`, s), document.fonts.load(`500 40px ${TEXT}`, s)]))).catch(() => {}).then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  useLayoutEffect(() => {
    const c = ref.current?.getContext('2d'); if (!c || !ready) return;
    pen.current ??= lightPen(c, F, pal, town); pen.current.ground(t); draw(pen.current, Math.max(0, t), F); pen.current.bloom();
  });
  return <AbsoluteFill style={{ background: pal.ground }}><canvas ref={ref} width={F.W} height={F.H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
    <svg viewBox={`0 0 ${F.W} ${F.H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>{ready && children(t, F, pal)}</svg></AbsoluteFill>;
};

const halo = (c: string) => ({ filter: `drop-shadow(0 0 12px ${c}) drop-shadow(0 2px 10px #0B0620)` });
/** Title and sub in their places. The title is amber when it names the thing explained. */
const Words: React.FC<{ F: Frame; t: number; pal: Palette; title?: string; sub?: string; at?: number; subAt?: number; hot?: boolean }> = ({ F, t, pal, title, sub, at = 0.3, subAt = 1.2, hot }) => {
  const a = ramp(t, at, 0.5), b = ramp(t, subAt, 0.5), c = hot ? pal.accent : pal.ink;
  return <>
    {title && a > 0 && <g opacity={a} style={halo(hot ? `${pal.accent}88` : '#8E7CF088')}><FitLines text={title} x={F.x} y={F.titleY + (1 - a) * 24} size={F.tall ? 116 : 104} maxW={F.maxW} family={FACE} weight={700} fill={c} textAnchor={F.anchor} gap={1.12} /></g>}
    {sub && b > 0 && <g opacity={b}><FitLines text={sub} x={F.x} y={F.subY + (1 - b) * 18} size={F.tall ? 60 : 50} maxW={F.maxW} family={TEXT} weight={500} fill={pal.ink} textAnchor={F.anchor} up={false} minK={0.95} gap={1.3} /></g>}
  </>;
};
/** A label beside the thing it names, on the dark halo that keeps it readable over light. */
const Tag: React.FC<{ x: number; y: number; text: string; color: string; a: number; size?: number; anchor?: 'start' | 'middle' | 'end' }> = ({ x, y, text, color, a, size = 58, anchor = 'middle' }) =>
  a > 0.01 && text ? <text x={x} y={y + size * 0.35} fontFamily={FACE} fontWeight={700} fontSize={/[\u0900-\u0DFF]/.test(text) ? size * 1.2 : size} fill={color} textAnchor={anchor} opacity={a} stroke="#0B0620" strokeWidth={10} strokeLinejoin="round" paintOrder="stroke" style={{ filter: `drop-shadow(0 0 10px ${color}77)` }}>{text}</text> : null;

// ------------------------------------------------------------- circles that write

type Term = [k: number, re: number, im: number];
/** అ as one pen stroke, its Fourier series (`pen`: the share of a turn when the pen is down). */
const STROKE_A: { pen: number; terms: Term[] } = { pen: 0.84, terms: [[0,-.1178,.00989],[1,.03952,-.46755],[2,-.26435,.26848],[-1,-.01115,.32837],[3,.11979,-.14405],[-2,.02307,.1562],[4,.08554,-.05136],[-3,.03876,.06101],[5,-.06163,-.00105],[6,-.04767,-.01567],[-5,-.00348,-.03744],[-6,-.01831,-.03021],[8,.02088,.0156],[-7,-.01546,-.01101],[-4,.01121,-.01285],[9,.00781,.01033],[-9,.00609,.00848],[-10,.00901,.00362],[7,.00406,-.0046],[-13,-.00542,-.00074],[-8,-.00298,.00368],[12,-.00061,-.00467],[-14,-.0043,.00129],[-12,-.00349,-.00261],[-11,.0038,-.00188],[13,.001,-.00386],[17,-.00268,.00165],[-17,.00226,-.00206],[16,-.00211,.00215],[11,-.00175,-.00239],[-18,.00112,-.00234],[21,.00251,-.00048],[20,.00242,-.00055],[14,.00141,-.00202],[-15,-.00118,.00193],[24,-.00185,-.00091],[-21,-.00021,.00167],[-25,-.00114,-.00118],[-20,-.00111,.00118],[-16,.00153,-.00052],[28,.00069,.00137],[25,-.00119,-.0009],[-22,.00046,.00131],[-19,-.00108,-.00086],[18,-.00101,.00082],[32,.00016,-.00126],[-24,-.0004,-.00119],[23,-.00114,-.00042],[31,.0002,-.00118],[27,.00031,.00105],[35,-.00078,.00072],[29,.00055,.00089],[-29,.00104,-2e-05],[-26,-.00094,-.00038],[36,-.00065,.00072],[39,.00094,-.00018],[-33,-.00073,.00059],[-32,-.00084,.00029],[43,-.00077,-.00035],[-28,.00071,.00037],[-36,.00027,-.00069],[40,.00068,-.00024],[19,.00062,.00033],[-37,.00011,-.00069],[47,.00038,.00057],[42,-.00057,-.00038],[10,-.0005,.00046],[22,.00061,-.00029],[46,.00027,.00061],[-40,.00016,.00065],[-30,.0006,-.00029]] };
/** The outline of the biggest shape in `text`, as the turning circles that draw it (its Fourier series). */
const seriesOf = (() => {
  const made = new Map<string, Term[]>();
  return (text: string): Term[] => {
    const old = made.get(text); if (old) return old;
    const S = 420, cv = canvas(S, S), c = cv.getContext('2d', { willReadFrequently: true })!; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `700 100px ${FACE}`;
    const m = c.measureText(text), size = (100 * S * 0.86) / Math.max(m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); c.font = `700 ${size}px ${FACE}`;
    c.fillText(text, S / 2, S / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * (size / 100));
    const px = c.getImageData(0, 0, S, S).data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && px[(y * S + x) * 4 + 3] > 127;
    const seen = new Uint8Array(S * S); let start: P = [0, 0], most = 0;
    for (let i = 0; i < S * S; i++) if (!seen[i] && on(i % S, (i / S) | 0)) { let n = 0; const st = [i]; seen[i] = 1; while (st.length) { const j = st.pop()!; n++; for (const d of [1, -1, S, -S]) { const q = j + d; if (q >= 0 && q < S * S && !seen[q] && on(q % S, (q / S) | 0)) { seen[q] = 1; st.push(q); } } } if (n > most) { most = n; start = [i % S, (i / S) | 0]; } }
    // walk round its edge, keeping the outside on the left
    const D: P[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], edge: P[] = [start]; let [x, y] = start, dir = 0;
    for (let n = 0; n < 9000 && most; n++) { let k = 0; for (; k < 8; k++) { const d = (dir + 6 + k) % 8; if (on(x + D[d][0], y + D[d][1])) { x += D[d][0]; y += D[d][1]; dir = d; break; } } if (k === 8 || (x === start[0] && y === start[1])) break; edge.push([x, y]); }
    const N = 720, z = Array.from({ length: N }, (_, i) => { const [a, b] = edge[Math.floor((i / N) * edge.length)]; return [(a / S - 0.5) * 2.2, (b / S - 0.5) * 2.2]; }), out: Term[] = [];
    for (let k = -60; k <= 60; k++) { let re = 0, im = 0; z.forEach(([a, b], i) => { const w = (-TAU * k * i) / N, co = Math.cos(w), s = Math.sin(w); re += a * co - b * s; im += a * s + b * co; }); out.push([k, re / N, im / N]); }
    out.sort((a, b) => Math.hypot(b[1], b[2]) - Math.hypot(a[1], a[2])); made.set(text, out); return out;
  };
})();
const armsAt = (T: Term[], u: number, n: number): P[] => { let x = 0, y = 0; const out: P[] = [[0, 0]]; for (let i = 0; i < Math.min(n, T.length); i++) { const [k, re, im] = T[i], a = TAU * k * u, co = Math.cos(a), s = Math.sin(a); x += re * co - im * s; y += re * s + im * co; out.push([x, y]); } return out; };

const WheelsWrite: React.FC<SceneProps> = ({ palette, at, title = 'Only circles are writing', sub, label, values = [70] }) => {
  const n = Math.round(values[0] ?? 70);
  return <Glow p={{ palette, at }} town={1} draw={(L, t, F) => {
    const T = label ? seriesOf(label) : STROKE_A.terms, end = label ? 1 : STROKE_A.pen, u = end * Math.min(1, (t + 0.35) / 5.2), done = ramp(t, 4.95, 0.6, inOut);
    const arms = armsAt(T, u, n), pen = arms[arms.length - 1], close = label ? 0 : F.tall ? 1.1 : 0.6, zoom = 1 + close * (1 - ramp(t, 0.3, 2.6, inOut)), k = close ? clamp((zoom - 1) / close) : 0, U = F.R * 0.98;
    const S = ([x, y]: P): P => [F.cx + (x - pen[0] * k) * U * zoom, F.cy + (y - pen[1] * k) * U * zoom];
    for (let i = 1; i < arms.length - 1; i++) { const [x, y] = S(arms[i]); L.wheel(x, y, Math.hypot(T[i][1], T[i][2]) * U * zoom, 1 - done); }
    const steps = Math.max(2, Math.ceil(520 * u)); L.trail(Array.from({ length: steps + 1 }, (_, i) => { const a = armsAt(T, (u * i) / steps, n); return S(a[a.length - 1]); }), 11 * Math.sqrt(zoom) + 4 * done);
    L.line(arms.slice(1).map(S).filter((q, i, l) => !i || i === l.length - 1 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 3), 'ink', 6, 0.7 * (1 - done)); const [x, y] = S(pen); L.tip(x, y, t, 1 - done);
  }}>{(t, F, pal) => <Words F={F} t={t} pal={pal} title={title} sub={sub ?? `${n} circles, each turning at one steady speed`} subAt={3.2} />}</Glow>;
};

// ------------------------------------------------------------- one circle, unrolled

const CircleWave: React.FC<SceneProps> = ({ palette, at, title = 'sine is a height', sub, items = ['height', 'width'], values = [0.42] }) => {
  const speed = values[0] ?? 0.42, [high, wide] = items;
  const spot = (t: number, F: Frame) => { const r = F.tall ? 215 : 235, x = F.tall ? 285 : 960, y = F.tall ? 745 : 400, a = 0.75 + TAU * speed * t; return { r, x, y, a, px: x + r * Math.cos(a), py: y - r * Math.sin(a), x0: x + r + 60, y0: y + r + 60 }; };
  return <Glow p={{ palette, at }} town={2} draw={(L, t, F) => {
    const { r, x, y, a, px, py, x0, y0 } = spot(t, F), h = ramp(t, 0.7, 0.6), w = ramp(t, 3.1, 0.6), per = 190, sp = TAU * speed;
    L.wheel(x, y, r); L.line(circle(x, y, r, ramp(t, 0, 0.8, inOut)), 'guide', 6, 0.7); L.glass([[x, y], [px, y], [px, py]], 'main', 0.4 * h);
    const across = Math.min((F.tall ? 1050 : 1870) - x0, Math.max(0, t - 0.7) * per), down = Math.min((F.tall ? 1290 : 1040) - y0, Math.max(0, t - 3.1) * per);
    L.line([[px, py], [x0, py]], 'guide', 6, 0.55 * h); L.line(Array.from({ length: Math.floor(across / 5) + 1 }, (_, i) => [x0 + i * 5, y - r * Math.sin(a - ((i * 5) / per) * sp)]), 'main', 12, h); L.tip(x0, py, t, 0.7 * h);
    L.line([[px, py], [px, y0]], 'guide', 6, 0.55 * w); L.line(Array.from({ length: Math.floor(down / 5) + 1 }, (_, i) => [x + r * Math.cos(a - ((i * 5) / per) * sp), y0 + i * 5]), 'second', 12, w); L.tip(px, y0, t, 0.7 * w, 'second');
    L.line([[x, y], [px, py]], 'ink', 8); L.line([[px, y], [px, py]], 'main', 13, h); L.line([[x, y], [px, y]], 'second', 13, w); L.tip(px, py, t, 1, 'third');
  }}>{(t, F, pal) => { const { r, x, y, x0, y0 } = spot(t, F); return <><Words F={F.tall ? F : { ...F, titleY: 700, subY: 800, maxW: 560 }} t={t} pal={pal} title={title} sub={sub} subAt={2} hot />
    <Tag x={x0 + (F.tall ? 220 : 330)} y={y - r - 62} text={high} color={pal.accent} a={ramp(t, 1.5, 0.4)} size={64} /><Tag x={x + r + 60} y={y0 + (F.tall ? 200 : 170)} text={wide} color={BLUE} a={ramp(t, 3.7, 0.4)} size={64} anchor="start" /></>; }}</Glow>;
};

// ------------------------------------------------------------- a disc cut into slices, laid out as a rectangle

const SlicesUnroll: React.FC<SceneProps> = ({ palette, at, title = 'Area of a circle = π r × r', sub, items = ['r', 'π r'], values = [48] }) => {
  const fine = Math.max(12, 2 * Math.round((values[0] ?? 48) / 2)), [side, top] = items;
  // 8 slices make a bumpy block; more slices make it flatter. Each stage opens faster than the one before.
  const stage = (t: number) => (t < 3 ? 8 : t < 3.75 ? 16 : fine);
  const mid = (F: Frame): Frame => (F.tall ? F : { ...F, cx: 960, cy: 590 });
  const rOf = (F: Frame) => (F.tall ? 268 : 300);
  return <Glow p={{ palette, at }} town={3} draw={(L, t, F0) => { const F = mid(F0);
    const n = stage(t), r = rOf(F), w = TAU / n, open = t < 3 ? ramp(t, 1.1, 1.5, inOut) : 1, flat = ramp(t, 4.6, 0.5), flash = t >= 3 ? 1 - ramp(t, t < 3.75 ? 3 : 3.75, 0.45) : 0;
    if (open === 0) { L.wheel(F.cx, F.cy, r); }
    for (let i = 0; i < n; i++) {
      const up = i % 2 === 0, u = clamp(open * 1.6 - (0.6 * i) / n), k = inOut(u), chord = r * w / 2; // slices alternate, half the rim on top, half below
      const tx = F.cx + (i - (n - 1) / 2) * chord, ty = F.cy + (up ? r / 2 : -r / 2) - Math.sin(Math.PI * k) * 130, a0 = -Math.PI / 2 + (i + 0.5) * w - w / 2; // direction of the slice's middle on the disc
      const a1 = up ? Math.PI / 2 : -Math.PI / 2; let turn = a1 - a0; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const a = a0 + turn * k, x = lerp(F.cx, tx, k), y = lerp(F.cy, ty, k), grow = 1 + 0.05 * Math.sin(Math.PI * k);
      const rim: P[] = Array.from({ length: 9 }, (_, j) => { const b = a - w / 2 + (w * j) / 8; return [x + r * grow * Math.cos(b), y - r * grow * Math.sin(b)]; }), piece: P[] = [[x, y], ...rim];
      L.glass(piece, up ? 'main' : 'third', 0.74 + 0.26 * flash); L.line([...piece, [x, y]], up ? 'main' : 'third', n > 16 ? 2.4 : 5, (n > 16 ? 0.35 : 0.8) * (1 - 0.6 * flat)); L.line(rim, 'ink', n > 16 ? 6 : 8, 0.9);
    }
    const hw = (Math.PI * r) / 2; L.line([[F.cx - hw - 34, F.cy + r / 2], [F.cx - hw - 34, F.cy + r / 2 - r * flat]], 'second', 12, flat); L.line([[F.cx - hw, F.cy - r / 2 - 44], [F.cx - hw + 2 * hw * flat, F.cy - r / 2 - 44]], 'main', 12, flat);
  }}>{(t, F0, pal) => { const F = mid(F0), r = rOf(F), hw = (Math.PI * r) / 2, a = ramp(t, 4.9, 0.4), n = stage(t); return <><Words F={F.tall ? F : { ...F, titleY: 170, subY: 1000, maxW: 1700 }} t={t} pal={pal} title={title} sub={sub ?? `${n} slices of the same circle`} subAt={0.7} />
    <Tag x={F.cx - hw - (F.tall ? 34 : 80)} y={F.cy + (F.tall ? r / 2 + 60 : 0)} text={side} color={BLUE} a={a} size={72} /><Tag x={F.cx} y={F.cy - r / 2 - 100} text={top} color={pal.accent} a={a} size={72} /></>; }}</Glow>;
};

// ------------------------------------------------------------- (a + b) squared, taken apart

const SquareSplit: React.FC<SceneProps> = ({ palette, at, title = '(a + b)² = a² + 2ab + b²', sub = 'Two pieces are the same size. That is the 2ab.', items = ['a²', 'ab', 'b²'], values = [3, 2] }) => {
  const [va, vb] = values, [aa, ab, bb] = items;
  const geo = (t: number, F: Frame) => {
    const S = F.tall ? 720 : 640, a = (S * va) / (va + vb), b = S - a, gap = 46 * ramp(t, 2, 0.7, inOut), x = F.cx - S / 2, y = F.cy - S / 2;
    return { S, a, b, x, y, tiles: [{ x: x - gap / 2, y: y - gap / 2, w: a, h: a, role: 'main' as Role, text: aa, at: 2.6 }, { x: x + a + gap / 2, y: y - gap / 2, w: b, h: a, role: 'third' as Role, text: ab, at: 3.3 }, { x: x - gap / 2, y: y + a + gap / 2, w: a, h: b, role: 'third' as Role, text: ab, at: 3.7 }, { x: x + a + gap / 2, y: y + a + gap / 2, w: b, h: b, role: 'second' as Role, text: bb, at: 2.95 }] };
  };
  return <Glow p={{ palette, at }} town={4} draw={(L, t, F) => {
    const { S, a, x, y, tiles } = geo(t, F), draw = ramp(t, 0.1, 0.9, inOut), cut = ramp(t, 1.15, 0.7, inOut);
    if (t < 2) { const per: P[] = [[x, y + S], [x, y], [x + S, y], [x + S, y + S], [x, y + S]], len = draw * 4, pts: P[] = [per[0]]; for (let i = 0; i < 4; i++) { const f = clamp(len - i); if (f > 0) pts.push([lerp(per[i][0], per[i + 1][0], f), lerp(per[i][1], per[i + 1][1], f)]); } L.fill(per, 'guide', 0.16 * draw); L.line(pts, 'ink', 9); const q = pts[pts.length - 1]; L.tip(q[0], q[1], t, 1 - cut);
      L.line([[x + a, y], [x + a, y + S * cut]], 'main', 9, cut); L.line([[x, y + a], [x + S * cut, y + a]], 'main', 9, cut); if (cut > 0) L.tip(x + S * cut, y + a, t, cut < 1 ? 1 : 0); }
    else for (const [i, q] of tiles.entries()) { const hot = q.role === 'third' ? ramp(t, 3.3, 0.4) * (0.75 + 0.25 * Math.sin((t - 3.3) * 5 - i)) : 0, on = ramp(t, 2 + i * 0.1, 0.4), sq: P[] = [[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h], [q.x, q.y]]; L.glass(sq, q.role, (0.62 + 0.3 * hot) * on); L.line(sq, q.role, 9 + 4 * hot); }
  }}>{(t, F, pal) => { const { a, b, x, y, S, tiles } = geo(t, F), k = ramp(t, 0.9, 0.4) * (1 - ramp(t, 2, 0.3)); return <>
    <Words F={F.tall ? F : { ...F, titleY: 480 }} t={t} pal={pal} title={title} sub={sub} subAt={3.9} />
    <Tag x={x + a / 2} y={y - 56} text="a" color={pal.ink} a={k} /><Tag x={x + a + b / 2} y={y - 56} text="b" color={pal.ink} a={k} /><Tag x={x - 48} y={y + a / 2} text="a" color={pal.ink} a={k} /><Tag x={x - 48} y={y + a + (S - a) / 2} text="b" color={pal.ink} a={k} />
    {tiles.map((q, i) => <Tag key={i} x={q.x + q.w / 2} y={q.y + q.h / 2} text={q.text} color={pal.paper} a={ramp(t, q.at, 0.35)} size={96} />)}</>; }}</Glow>;
};

// ------------------------------------------------------------- the line everybody learnt by heart, turned into what it means

/** A tall frame sets a formula on two lines, broken at its equals sign, so it stays big on a phone. */
const formulaLines = (text: string, tall: boolean) => { const i = text.indexOf(' = '); return tall && i > 0 ? [text.slice(0, i), text.slice(i + 1)] : [text]; };
const LINE = 1.25;
/** Points of light that make up those lines, left to right. */
const lightOf = (lines: string[], size: number, maxW: number): P[] => {
  const h = Math.ceil(size * (LINE * lines.length + 0.6)), c = canvas(maxW, h).getContext('2d', { willReadFrequently: true })!; c.font = `700 ${size}px ${FACE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, maxW / 2, h / 2 + (i - (lines.length - 1) / 2) * size * LINE));
  const d = c.getImageData(0, 0, maxW, h).data, pts: P[] = [], step = 5; for (let x = 0; x < maxW; x += step) for (let y = 0; y < h; y += step) if (d[(y * maxW + x) * 4 + 3] > 120) pts.push([x - maxW / 2, y - h / 2]);
  return pts;
};
const FormulaTurns: React.FC<SceneProps> = ({ palette, at, title: from = 'sin θ = opp / hyp', sub: to = 'sin θ = height', items = ['Learnt by heart', 'What it means'] }) => {
  const cache = useRef<{ key: string; a: P[]; b: P[] } | null>(null);
  const place = (F: Frame) => { const maxW = F.tall ? 960 : 1560, a = formulaLines(from, F.tall), b = formulaLines(to, F.tall), big = Math.max(...[...a, ...b].map((l) => [...l].length)), size = Math.min(F.tall ? 190 : 230, (maxW * 1.62) / big); return { cx: F.W / 2, cy: F.tall ? 830 : 540, size, maxW, a, b, half: (Math.max(a.length, b.length) - 1) * size * LINE / 2 }; };
  return <Glow p={{ palette, at }} town={5} draw={(L, t, F) => {
    const P0 = place(F), { cx, cy, size, maxW, half } = P0, strike = ramp(t, 1.5, 0.45, inOut), go = clamp((t - 2.15) / 1.35), w = Math.min(maxW, Math.max(...P0.a.map((l) => [...l].length)) * size * 0.58), dy = 18 + half * 0.8;
    if (t < 2.25) L.line([[cx - w / 2, cy + dy], [cx - w / 2 + w * strike, cy + dy - 2 * dy * strike]], 'third', 14, strike > 0 ? 1 : 0); if (strike > 0 && strike < 1) L.tip(cx - w / 2 + w * strike, cy + dy - 2 * dy * strike, t, 1, 'third');
    if (go > 0 && t < 3.75) {
      const key = `${from}|${to}|${size}`; if (cache.current?.key !== key) cache.current = { key, a: lightOf(P0.a, size, maxW), b: lightOf(P0.b, size, maxW) };
      const { a, b } = cache.current, n = Math.max(a.length, b.length), out = 1 - ramp(t, 3.45, 0.3);
      for (let i = 0; i < n; i++) { // the light leaves as a swirl and lands as the new line
        const s = a[Math.floor((i / n) * a.length)], e = b[Math.floor((i / n) * b.length)], u = inOut(clamp(go * 1.45 - 0.45 * rnd(i))), arc = Math.sin(Math.PI * u), an = rnd(i + 0.3) * TAU + u * 3, far = arc * (90 + 230 * rnd(i + 0.7));
        L.spark(cx + lerp(s[0], e[0], u) + Math.cos(an) * far, cy + lerp(s[1], e[1], u) + Math.sin(an) * far * (F.tall ? 1 : 0.8), 2.4 + 1.6 * arc, u < 0.5 ? 'ink' : 'main', out * (0.75 + 0.25 * rnd(i)));
      }
    }
    const land = ramp(t, 3.6, 0.6, inOut); L.line([[cx - (w / 2) * land, cy + half + size * 0.95], [cx + (w / 2) * land, cy + half + size * 0.95]], 'main', 10, land); // the point stays awake: it walks the line slowly while the meaning is read
    if (land > 0) L.tip(cx + (w / 2) * land * Math.cos((TAU / 4) * Math.max(0, t - 4.2) * Math.min(1, 270 / w)), cy + half + size * 0.95, t);
  }}>{(t, F, pal) => { const { cx, cy, size, half, a: la, b: lb } = place(F), a = ramp(t, 0.15, 0.5) * (1 - ramp(t, 2.15, 0.2)), b = ramp(t, 3.35, 0.35), jolt = t > 1.5 && t < 2 ? Math.sin(t * 70) * 7 * (2 - t) : 0;
    const line = (text: string[], o: number, c: string, x = 0) => o > 0.01 && <g opacity={o} style={halo(`${c}99`)}>{text.map((l, i) => <text key={i} x={cx + x} y={cy + (i - (text.length - 1) / 2) * size * LINE} dominantBaseline="central" textAnchor="middle" fontFamily={FACE} fontWeight={700} fontSize={size} fill={c}>{l}</text>)}</g>;
    return <>{line(la, a, pal.ink, jolt)}{line(lb, b, pal.accent)}
      <Tag x={cx} y={cy - half - size * 0.7 - 70} text={items[0]} color={PINK} a={ramp(t, 0.5, 0.4) * (1 - ramp(t, 2.15, 0.2))} size={60} /><Tag x={cx} y={cy - half - size * 0.7 - 70} text={items[1]} color={BLUE} a={ramp(t, 3.7, 0.4)} size={60} /></>; }}</Glow>;
};

// ------------------------------------------------------------- a picture added up from waves

const CELLS = 48;
/** A lit lamp: the stand-in picture when no photo is given. */
const LAMP = () => Array.from({ length: CELLS * CELLS }, (_, i) => {
  const x = (((i % CELLS) + 0.5) / CELLS) * 2 - 1, y = ((Math.floor(i / CELLS) + 0.5) / CELLS) * 2 - 1, f = (y + 0.75) / 0.85, w = f > 0 && f < 1 ? 0.27 * Math.sin(Math.PI * f ** 1.5) ** 0.9 : 0;
  if (Math.abs(x) < w) return Math.abs(x) < w * 0.55 && f > 0.4 ? 1 : 0.8;
  return y > 0.12 && y < 0.72 && Math.abs(x) < 0.82 * Math.sqrt(Math.max(0, 1 - ((y - 0.12) / 0.6) ** 2)) ? (y < 0.24 ? 0.62 : 0.42) : 0.3 * Math.exp(-(x * x + (y + 0.2) ** 2) * 3.2);
});
const COS = Array.from({ length: CELLS }, (_, k) => Array.from({ length: CELLS }, (_, x) => Math.cos((Math.PI * k * (x + 0.5)) / CELLS) * Math.sqrt((k ? 2 : 1) / CELLS)));
/** Rows then columns of the cosine transform; `back` adds the waves up again, leaving out those finer than `cut`. */
const waves = (img: number[]) => { const o = new Array(CELLS * CELLS).fill(0), m = [...o]; for (let y = 0; y < CELLS; y++) for (let u = 0; u < CELLS; u++) for (let x = 0; x < CELLS; x++) m[y * CELLS + u] += img[y * CELLS + x] * COS[u][x]; for (let v = 0; v < CELLS; v++) for (let u = 0; u < CELLS; u++) for (let y = 0; y < CELLS; y++) o[v * CELLS + u] += m[y * CELLS + u] * COS[v][y]; return o as number[]; };
const back2 = (w: number[], cut: number) => { const m = new Float64Array(CELLS * CELLS), o = new Float64Array(CELLS * CELLS); for (let v = 0; v < CELLS; v++) for (let u = 0; u < CELLS; u++) { const k = clamp(cut - Math.hypot(u, v)); if (k) for (let x = 0; x < CELLS; x++) m[v * CELLS + x] += k * w[v * CELLS + u] * COS[u][x]; } for (let y = 0; y < CELLS; y++) for (let v = 0; v < CELLS; v++) for (let x = 0; x < CELLS; x++) o[y * CELLS + x] += m[v * CELLS + x] * COS[v][y]; return o; };
const countWaves = (cut: number) => { let n = 0; for (let v = 0; v < CELLS; v++) for (let u = 0; u < CELLS; u++) if (Math.hypot(u, v) < cut) n++; return n; };
const cutAt = (t: number) => 1.2 + 68 * ramp(t, 0.5, 3.6, (u) => clamp(u) ** 2.1);

const WavesPaint: React.FC<SceneProps> = ({ palette, at, title = 'A photo is waves, added up', sub, items = ['waves'], hero }) => {
  const [w, setW] = useState<number[] | null>(() => (hero ? null : waves(LAMP()))), [handle] = useState(() => (hero ? delayRender('night-glow picture') : null));
  useEffect(() => {
    if (!hero || handle === null) return; const im = new Image(); im.crossOrigin = 'anonymous';
    const done = (g: number[]) => { setW(waves(g)); continueRender(handle); };
    im.onload = () => { const c = canvas(CELLS, CELLS).getContext('2d')!, s = Math.min(im.width, im.height); c.imageSmoothingQuality = 'high'; c.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, CELLS, CELLS); const d = c.getImageData(0, 0, CELLS, CELLS).data; done(Array.from({ length: CELLS * CELLS }, (_, i) => (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255)); };
    im.onerror = () => done(LAMP()); im.src = hero;
  }, [hero, handle]);
  return <Glow p={{ palette, at }} town={6} draw={(L, t, F) => { if (!w) return; const s = (F.R * 2.15) / CELLS, x0 = F.cx - F.R * 1.075, y0 = F.cy - F.R * 1.075, img = back2(w, cutAt(t)); for (let i = 0; i < CELLS * CELLS; i++) { const x = i % CELLS, y = (i / CELLS) | 0; L.cell(x0 + x * s, y0 + y * s, s, clamp(img[i] * (1 + 0.05 * Math.sin(t * 3 + x * 0.4 + y * 0.3)))); } }}>
    {(t, F, pal) => <Words F={F} t={t} pal={pal} title={title} sub={sub ?? `${countWaves(cutAt(t))} ${items[0]}`} subAt={0.5} />}</Glow>;
};

// ------------------------------------------------------------- a speedometer: how fast, right now

/** `values`: [reading, full scale, reading at the start, seconds the needle takes]; `items`: [the unit]. */
const SpeedDial: React.FC<SceneProps> = ({ palette, at, title = 'How fast, right now?', sub, items = ['km/h'], values = [36, 80, 0, 1.6] }) => {
  const [to, full = 80, from = 0, took = 1.6] = values, read = (t: number) => lerp(from, to, ramp(t, 0.5, took, took > 3 ? clamp : inOut));
  const ang = (v: number) => ((210 - (240 * v) / full) * Math.PI) / 180, on = (F: Frame, v: number, r: number): P => [F.cx + r * Math.cos(ang(v)), F.cy - r * Math.sin(ang(v))];
  const arc = (F: Frame, a: number, b: number, r: number): P[] => Array.from({ length: 61 }, (_, i) => on(F, lerp(a, b, i / 60), r)), marks = Array.from({ length: 9 }, (_, i) => (full * i) / 8);
  return <Glow p={{ palette, at }} town={9} draw={(L, t, F) => {
    const R = F.R, open = ramp(t, 0, 0.7, inOut), v = read(t) + (t > 0.5 + took ? 0.35 * Math.sin(t * 9) * Math.sin(t * 2.3) : 0), [x, y] = on(F, v, R * 0.98);
    L.line(arc(F, 0, full * open, R), 'guide', 8, 0.7); for (const m of marks) if (m <= full * open) L.line([on(F, m, R * 0.86), on(F, m, R * 0.95)], 'ink', 7, 0.8);
    for (let i = 0; i < 40; i++) { const m = (full * (i + 0.5)) / 40; if (m <= full * open) L.line([on(F, m, R * 0.91), on(F, m, R * 0.95)], 'guide', 3, 0.6); }
    if (v > 0.2) L.line(arc(F, 0, v, R), 'main', 16); L.line([on(F, v, R * 0.5), on(F, v, R * 0.84)], 'third', 14, open); L.tip(x, y, t, open);
    const held = t - 0.7 - took; if (held > 0) L.tip(...on(F, v * inOut((held / 1.5) % 1), R), t, Math.sin(Math.PI * ((held / 1.5) % 1)), 'third'); // a held reading stays alive: a light keeps running up to it
  }}>{(t, F, pal) => <><Words F={F} t={t} pal={pal} title={title} sub={sub} />
    {marks.filter((_, i) => i % 2 === 0).map((m) => { const [x, y] = on(F, m, F.R * 0.72); return <Tag key={m} x={x} y={y} text={`${Math.round(m)}`} color={pal.dim} a={ramp(t, 0.5, 0.5) * (Math.abs(m - read(t)) < full * 0.07 ? 0 : 1)} size={46} />; })}
    <Tag x={F.cx} y={F.cy + F.R * 0.06} text={`${Math.round(read(t))}`} color={pal.accent} a={ramp(t, 0.3, 0.4)} size={190} /><Tag x={F.cx} y={F.cy + F.R * 0.45} text={items[0]} color={pal.ink} a={ramp(t, 0.5, 0.4)} size={60} /></>}</Glow>;
};

// ------------------------------------------------------------- a rate over a smaller and smaller step

const tidy = (v: number, d = 4) => `${+v.toFixed(d)}`;
/** Distance = x². `values`: [the moment, then each step]; `beats`: when each step lands, then when the answer settles; `items`: [step unit, rise unit, rate unit]. */
const TinySteps: React.FC<SceneProps> = ({ palette, at, title = 'A smaller step of time', sub, items = ['s', 'm', 'm/s'], values = [5, 1, 0.1, 0.01], beats = [1.2, 3, 4.6, 6] }) => {
  const [x0, ...steps] = values, f = (x: number) => x * x, [us, um, ur] = items, settle = beats[steps.length] ?? (beats[beats.length - 1] ?? 0) + 1.4;
  // The step on screen: between two beats it shrinks evenly in log space, so each dive feels the same.
  const stepAt = (t: number) => steps.slice(1).reduce((h, s, i) => h * Math.pow(s / steps[i], ramp(t, (beats[i + 1] ?? 3) - 1.1, 1.1, inOut)), steps[0]);
  const now = (t: number) => steps.reduce((n, _, i) => (t >= (beats[i] ?? 0) ? i : n), -1), rate = (h: number) => (f(x0 + h) - f(x0)) / h;
  const geo = (t: number, F: Frame) => { const h = stepAt(t), run = F.tall ? 380 : 400, rise = F.tall ? 400 : 420, px = F.cx - run * (F.tall ? 0.68 : 0.55), py = F.cy + rise * 0.5, k = rise / rate(steps[0]) / steps[0]; return { h, run, px, py, X: (x: number) => px + ((x - x0) / h) * run, Y: (y: number) => py - ((y - f(x0)) / h) * k * steps[0] }; };
  return <Glow p={{ palette, at }} town={10} draw={(L, t, F) => {
    const { h, px, py, X, Y } = geo(t, F), lead = ramp(t, 0, 1, inOut), l = F.tall ? 60 : 800, r = F.tall ? 1020 : 1840, top = F.cy - F.R * 0.92, low = F.cy + F.R * 0.92, dive = Math.log10(steps[0] / h), fine = dive - Math.floor(dive), g = steps[0] * 10 ** -Math.floor(dive);
    for (const [gap, a] of [[g / 10, fine], [g, 1]] as const) for (let i = Math.ceil((l - px) / ((gap / h) * (X(x0 + h) - px))); X(x0 + i * gap) <= r; i++) L.line([[X(x0 + i * gap), top], [X(x0 + i * gap), low]], 'guide', 2, 0.42 * a * lead);
    const a = x0 + ((l - px) / (X(x0 + h) - px)) * h, b = x0 + ((r - px) / (X(x0 + h) - px)) * h, pts = Array.from({ length: 161 }, (_, i) => { const x = a + ((b - a) * lead * i) / 160; return [X(x), Y(f(x))] as P; }).filter((q) => q[1] >= top && q[1] <= low); L.line(pts, 'ink', 9, 0.85);
    const on = ramp(t, (beats[0] ?? 1.2) - 0.5, 0.5), qx = X(x0 + h), qy = Y(f(x0 + h)); L.glass([[px, py], [qx, py], [qx, qy]], 'main', 0.4 * on);
    L.line([[px, py], [lerp(px, qx, on), py]], 'second', 12, on); L.line([[qx, py], [qx, lerp(py, qy, on)]], 'third', 12, on); L.line([[px, py], [qx, qy]], 'main', 13, on); L.tip(px, py, t, lead); L.tip(qx, qy, t, on, 'third');
    const held = t - settle - 0.6; if (held > 0) { const u = (held / 1.5) % 1; L.tip(lerp(px, qx, inOut(u)), lerp(py, qy, inOut(u)), t, Math.sin(Math.PI * u)); } // the answer is the steepness: a light keeps climbing it
  }}>{(t, F, pal) => { const { px, py, X, Y, h } = geo(t, F), n = now(t), s = steps[Math.max(0, n)], done = t >= settle, a = n >= 0 ? 1 : 0, wake = n >= 0 ? ramp(t, done ? settle : beats[n] ?? 0, 0.35) : 0, qx = X(x0 + h), qy = Y(f(x0 + h));
    return <><Words F={F.tall ? F : { ...F, titleY: 420, subY: 800 }} t={t} pal={pal} title={title} sub={sub} />
      <Tag x={(px + qx) / 2} y={py + 58} text={done ? `→ 0 ${us}` : `${tidy(s)} ${us}`} color={BLUE} a={a * wake} size={64} /><Tag x={qx + 34} y={(py + qy) / 2} text={`${tidy(f(x0 + s) - f(x0))} ${um}`} color={PINK} a={done ? 0 : a * wake} size={64} anchor="start" />
      <Tag x={F.tall ? F.cx : F.x} y={F.tall ? 1300 : 640} text={done ? `${tidy(2 * x0)} ${ur}` : `${tidy(rate(s), 3)} ${ur}`} color={done ? pal.accent : pal.ink} a={a * (0.35 + 0.65 * wake)} size={done ? 150 + 16 * (1 - wake) : 130} anchor={F.tall ? 'middle' : 'start'} /></>; }}</Glow>;
};

// ------------------------------------------------------------- strips that add up to an area

/** Speed = slope × time. `values`: [slope, end time, then how many pieces at each beat]; the last beat is the whole area. `items`: [upright axis, flat axis, total's unit]. */
const StripsAdd: React.FC<SceneProps> = ({ palette, at, title = 'Cut it up, then add', sub, items = ['speed', 'time', 'metres'], values = [2, 5, 5, 50], beats: said = [1.4, 3.4, 5] }) => {
  const [m, T, ...cuts] = values, [up, along, unit] = items, sum = (n: number) => (m * T * T * (n - 1)) / (2 * n), whole = (m * T * T) / 2;
  // One beat more than there are steps: the first cut is made on it, and its sum waits for the next beat.
  const early = said.length > cuts.length + 1 ? said[0] : undefined, beats = early === undefined ? said : said.slice(1);
  const step = (t: number) => beats.reduce((n, b, i) => (t >= b ? i : n), -1), box = (F: Frame) => { const w = F.tall ? 760 : 860, h = F.tall ? 700 : 660; return { w, h, x: F.cx - w / 2 + (F.tall ? 20 : 0), y: F.cy + h / 2 - (F.tall ? 30 : 0) }; };
  return <Glow p={{ palette, at }} town={11} draw={(L, t, F) => {
    const { w, h, x, y } = box(F), lead = ramp(t, 0, 0.9, inOut), sum1 = step(t), k = sum1 < 0 && early !== undefined && t >= early ? 0 : sum1, n = cuts[k];
    L.line([[x, y - h * 1.04 * lead], [x, y], [x + w * 1.05 * lead, y]], 'guide', 7, 0.8);
    if (k >= 0) { const b = k === 0 && early !== undefined ? early : beats[k], flash = 1 - ramp(t, beats[k] > t ? b : beats[k], 0.7);
      if (n) for (let i = 1; i < n; i++) { // each piece keeps the speed it started with
        const u = ramp(t, b - 0.05 + (i / n) * 0.7, 0.35), hi = (h * i * u) / n, a = x + (w * i) / n, c = x + (w * (i + 1)) / n, q: P[] = [[a, y], [a, y - hi], [c, y - hi], [c, y]];
        L.glass(q, i % 2 ? 'main' : 'third', 0.62 + 0.3 * flash); if (n <= 12) L.line(q, 'ink', 5, 0.7 * u); }
      else { L.glass([[x, y], [x + w, y], [x + w, y - h]], 'main', 0.8 + 0.2 * flash); L.line([[x + w, y], [x + w, y - h]], 'main', 8); } }
    L.line([[x, y], [x + w * lead, y - h * lead]], 'ink', 12); const go = k < 0 ? lead : 0.5 + 0.5 * Math.sin((t - (early ?? beats[0])) * 1.7 + Math.PI / 2);
    // the speed at each moment, sweeping the area it adds
    if (k >= 0) L.line([[x + w * go, y], [x + w * go, y - h * go]], 'ink', 6, 0.75); L.tip(x + w * go, y - h * go, t);
  }}>{(t, F, pal) => { const { w, h, x, y } = box(F), k = step(t), end = k >= cuts.length, wake = k >= 0 ? ramp(t, beats[k], 0.6) : 0, was = k > 0 ? sum(cuts[k - 1]) : 0, total = k < 0 ? 0 : lerp(was, end ? whole : sum(cuts[k]), wake), on = ramp(t, 0.7, 0.4);
    return <><Words F={F.tall ? { ...F, titleY: 300 } : { ...F, titleY: 420, subY: 800 }} t={t} pal={pal} title={title} sub={sub} />
      <Tag x={x + 28} y={y - h * 1.0} text={up} color={BLUE} a={on} size={56} anchor="start" /><Tag x={x + w} y={y + 56} text={along} color={BLUE} a={on} size={56} anchor="end" />
      <Tag x={F.tall ? F.cx : F.x} y={F.tall ? 1315 : 640} text={`${tidy(total, 1)} ${unit}`} color={end ? pal.accent : pal.ink} a={k < 0 ? 0 : 1} size={(end ? 140 + 14 * (1 - wake) : 124) * (F.tall ? 1 : 0.8)} anchor={F.tall ? 'middle' : 'start'} /></>; }}</Glow>;
};

// ------------------------------------------------------------- multiplying by a minus is half a turn

/** `values`: the turns, in quarter turns (2 = times −1, 1 = times i); `items`: the label at the start and after each turn. */
const NumberTurn: React.FC<SceneProps> = ({ palette, at, title = '(−1) × (−1) = 1', sub = 'Every minus is half a turn', items: labels = ['1', '−1', '1'], values = [2, 2] }) => {
  const turns = values.slice(0, 4), span = 1.45;
  const angle = (t: number) => turns.reduce((s, q, i) => s + (q * Math.PI / 2) * ramp(t, 1 + i * span, 1, inOut), 0);
  return <Glow p={{ palette, at }} town={7} draw={(L, t, F) => {
    const r = F.R * 0.82, x = F.cx, y = F.cy + (F.tall ? 0 : 20), on = ramp(t, 0, 0.7, inOut), a = angle(t), w = F.R * 1.16;
    L.line([[x - w * on, y], [x + w * on, y]], 'guide', 7, 0.9); for (const k of [-1, 0, 1]) L.line([[x + k * r, y - 22], [x + k * r, y + 22]], 'ink', 8, on);
    if (turns.some((q) => q % 2)) L.line([[x, y - w * on], [x, y + w * on]], 'guide', 6, 0.55); L.line(circle(x, y, r), 'guide', 6, 0.22 * on);
    const arc = Math.min(a, TAU), m = Math.max(2, Math.ceil(arc * 40)), pts: P[] = Array.from({ length: m }, (_, i) => { const b = a - arc + (arc * i) / (m - 1); return [x + r * Math.cos(b), y - r * Math.sin(b)]; });
    if (a > 0.02) { L.glass([[x, y], ...pts], 'main', 0.2 + 0.05 * Math.sin(t * 3)); L.trail(pts, 12); } L.line([[x, y], [x + r * Math.cos(a), y - r * Math.sin(a)]], 'main', 13, on); L.tip(x + r * Math.cos(a), y - r * Math.sin(a), t, on);
  }}>{(t, F, pal) => { const r = F.R * 0.82, y = F.cy + (F.tall ? 0 : 20), now = turns.reduce((n, _, i) => (t >= 1.95 + i * span ? i + 1 : n), 0); let s = 0; const spots = [0, ...turns].map((q) => (s += q) * Math.PI / 2), b = spots[now] ?? 0;
    return <><Words F={F} t={t} pal={pal} title={title} sub={sub} subAt={2.2} />
      <Tag key={now} x={F.cx + r * Math.cos(b) + (Math.abs(Math.cos(b)) > 0.5 ? 70 * Math.sign(Math.cos(b)) : 80)} y={y - r * Math.sin(b) + (Math.abs(Math.cos(b)) > 0.5 ? 92 : 0)} text={labels[now] ?? ''} color={pal.accent} a={ramp(t, now ? 1.95 + (now - 1) * span : 0.5, 0.3) * (now < turns.length ? 1 - ramp(t, 1 + now * span, 0.3) : 1)} size={88} /></>; }}</Glow>;
};

// ------------------------------------------------------------- zoom into a curve until it is a straight line

const SlopeZoom: React.FC<SceneProps> = ({ palette, at, title = 'Zoom in. The curve is a line.', sub, items = [], values = [1] }) => {
  const x1 = values[0] ?? 1, f = (x: number) => x * x, zoomAt = (t: number) => Math.exp(ramp(t, 1.1, 2.3, inOut) * Math.log(40)), slope = 2 * x1;
  return <Glow p={{ palette, at }} town={8} draw={(L, t, F) => {
    const z = zoomAt(t), U = (F.R / 2.1) * z, lead = ramp(t, 0, 1, inOut), k = 1 - Math.exp(-(z - 1) * 0.6), fx = lerp(0.35, x1, k), fy = lerp(1.35, f(x1), k), sx = (x: number) => F.cx + (x - fx) * U, sy = (y: number) => F.cy - (y - fy) * U, half = F.tall ? 540 : 660, [l, r] = [F.tall ? 0 : 770, F.cx + half], hy = F.tall ? 420 : 480;
    const inside = (q: P) => q[0] >= l && q[0] <= r && q[1] >= F.cy - hy && q[1] <= F.cy + hy, dive = Math.log10(z), g0 = 10 ** -(Math.floor(dive) + 1), fine = dive % 1; // the grid refines in steps of ten as we dive
    for (const [g, a] of [[g0, 0.9 * fine], [g0 * 10, 0.9]] as const) for (let i = Math.ceil((fx - half / U) / g); i * g < fx + half / U; i++) { if (sx(i * g) >= l) L.line([[sx(i * g), F.cy - hy], [sx(i * g), F.cy + hy]], 'guide', 2, a * 0.45 * lead); } for (const [g, a] of [[g0, 0.9 * fine], [g0 * 10, 0.9]] as const) for (let i = Math.ceil((fy - hy / U) / g); i * g < fy + hy / U; i++) L.line([[l, sy(i * g)], [r, sy(i * g)]], 'guide', 2, a * 0.45 * lead);
    const span = half / U, a = Math.max(-2.2, fx - span), b = Math.min(2.6, fx + span), pts = Array.from({ length: 241 }, (_, i) => { const x = a + ((b - a) * lead * i) / 240; return [sx(x), sy(f(x))] as P; });
    const runs = pts.reduce<P[][]>((all, q) => { if (!inside(q)) return all.at(-1)?.length ? [...all, []] : all; all.at(-1)!.push(q); return all; }, [[]]); for (const part of runs) if (part.length > 1) L.trail(part, 13); // a branch that leaves the frame is cut there, never joined to the other one
    if (lead < 1 && inside(pts[pts.length - 1])) L.tip(...pts[pts.length - 1], t);
    L.tip(sx(x1), sy(f(x1)), t, ramp(t, 0.9, 0.3), 'third'); const tan = ramp(t, 3.5, 0.6, inOut);
    if (tan > 0) { const run = Math.min(230, 250 / Math.max(1, slope)), x = sx(x1), y = sy(f(x1)); L.fill([[x, y], [x + run, y], [x + run, y - run * slope]], 'second', 0.45 * tan); L.line([[x, y], [x + run * tan, y]], 'second', 12, tan); L.line([[x + run, y], [x + run, y - run * slope * tan]], 'third', 12, tan); }
  }}>{(t, F, pal) => { const run = Math.min(230, 250 / Math.max(1, slope)), z = zoomAt(t), a = ramp(t, 4, 0.35); return <><Words F={F} t={t} pal={pal} title={title} sub={sub ?? (t < 4 ? `${z < 10 ? z.toFixed(1) : Math.round(z)} times closer` : `slope = ${slope.toFixed(slope % 1 ? 1 : 0)}`)} subAt={1.1} />
    <Tag x={F.cx + run / 2} y={F.cy + 62} text={items[0] ?? '1'} color={BLUE} a={a} size={72} /><Tag x={F.cx + run + 40} y={F.cy - (run * slope) / 2} text={items[1] ?? slope.toFixed(slope % 1 ? 1 : 0)} color={PINK} a={a} size={72} anchor="start" /></>; }}</Glow>;
};

export const NIGHT_GLOW_LOOKS: Look[] = [NIGHT_GLOW];
export const NIGHT_GLOW_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'night-glow/wheels-write': WheelsWrite,
  'night-glow/circle-wave': CircleWave,
  'night-glow/slices-unroll': SlicesUnroll,
  'night-glow/square-split': SquareSplit,
  'night-glow/formula-turns': FormulaTurns,
  'night-glow/waves-paint': WavesPaint,
  'night-glow/number-turn': NumberTurn,
  'night-glow/slope-zoom': SlopeZoom,
  'night-glow/speed-dial': SpeedDial,
  'night-glow/tiny-steps': TinySteps,
  'night-glow/strips-add': StripsAdd,
};
