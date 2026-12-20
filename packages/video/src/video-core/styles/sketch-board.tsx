// Hand-Drawn: a felt-tip marker draws the idea on clean white paper while the voice explains. A real hand holds the pen
// and rides the tip of whatever line is being drawn, then leaves the frame when the drawing is done. Thick black marker
// strokes with a slight wobble, ink pooling where the pen lands and lifts, a soft bleed into the paper fibre; hand
// lettering; one warm orange marker that marks only what matters right now (the answer, the key part, the number).
// Every scene is a timeline of pen acts (strokes and written words) built once; the hand's position is read from it.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { type Look, type SceneProps, W, H, clamp, inOut, lerp, rnd, useT, usePalette, HeroImage } from './shared.tsx';
import { glyphs, isIndic } from './type.ts';

const HAND = '"Caveat", "Noto Sans Telugu", "Noto Sans Devanagari", cursive';
export const SKETCH_BOARD: Look = { id: 'sketch-board', title: 'Hand-Drawn', fonts: { display: HAND, text: HAND, mono: HAND },
  palette: { ground: '#fbfaf6', ground2: '#ece8de', ink: '#1d1d20', paper: '#ffffff', accent: '#f26a1b', dim: '#8e8b85' }, feel: { ease: 'out', maxSpeed: 0.3 } };
// ground = the paper; ground2 = its shadowed edge and fibre; ink = the black marker; accent = the orange marker (what
// matters now); dim = a grey marker for secondary marks (dashed paths, hatching).

type P = [number, number];
const MW = 11; // marker line width (px at 1920)

// ---------------------------------------------------------------- geometry: shapes as dense, slightly wobbly point lists

const dens = (pts: P[], step = 5): P[] => {
  const out: P[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 1; k <= n; k++) out.push([lerp(ax, bx, k / n), lerp(ay, by, k / n)]);
  }
  return out;
};
/** A hand's wobble: a slow sideways drift along the line, seeded so it never changes between frames. */
const wob = (pts: P[], seed: number, amp = 2.6): P[] => {
  let s = 0;
  return pts.map((p, i) => {
    if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const o = amp * (0.6 * Math.sin(s * 0.011 + seed * 7.1) + 0.4 * Math.sin(s * 0.029 + seed * 3.3));
    return [p[0] - (dy / L) * o, p[1] + (dx / L) * o];
  });
};
const fn = (f: (u: number) => P, n = 80): P[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const seg = (...pts: P[]) => dens(pts);
const ell = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, tilt = 0): P[] => {
  const tr = (tilt * Math.PI) / 180;
  return dens(fn((u) => { const a = ((a0 + (a1 - a0) * u) * Math.PI) / 180, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(tr) - y * Math.sin(tr), cy + x * Math.sin(tr) + y * Math.cos(tr)]; }, 90));
};
const bez = (p0: P, p1: P, p2: P, p3: P): P[] => dens(fn((u) => { const v = 1 - u; return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]]; }, 50));
const lenOf = (pts: P[]) => pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);

// ---------------------------------------------------------------- the pen timeline

type Stroke = { kind: 'stroke'; pts: P[]; cum: number[]; L: number; t0: number; dur: number; col: string; w: number; dash?: string };
type Words = { kind: 'text'; text: string; x: number; y: number; size: number; anchor: 'start' | 'middle' | 'end'; t0: number; dur: number; col: string; rot: number; wpx: number; seed: number };
type Act = Stroke | Words;
const PEN = 1300; // px per second at the tip while drawing (a sped-up writing hand)
const CPS = 30; // letters per second while lettering

/** Builds a scene's pen acts in order: each act starts after the last one plus a short lift. */
class Board {
  acts: Act[] = [];
  t = 0;
  seed = 1;
  constructor(public ink: string) {}
  at(t: number) { this.t = t; return this; }
  wait(d: number) { this.t += d; return this; }
  line(pts: P[], o: { col?: string; w?: number; speed?: number; gap?: number; amp?: number; dash?: string; dur?: number } = {}) {
    const q = wob(pts, this.seed++, o.amp ?? 2.6), cum = [0];
    for (let i = 1; i < q.length; i++) cum.push(cum[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const L = cum[cum.length - 1], dur = o.dur ?? Math.max(0.05, L / (o.speed ?? PEN));
    this.acts.push({ kind: 'stroke', pts: q, cum, L, t0: this.t, dur, col: o.col ?? this.ink, w: o.w ?? MW, dash: o.dash });
    this.t += dur + (o.gap ?? 0.04);
    return this;
  }
  write(text: string, x: number, y: number, o: { size?: number; anchor?: 'start' | 'middle' | 'end'; col?: string; cps?: number; gap?: number; rot?: number; maxW?: number } = {}) {
    let size = o.size ?? 60;
    const k = isIndic(text) ? 0.62 : 0.42;
    if (o.maxW) size = Math.min(size, o.maxW / Math.max(1, glyphs(text) * k));
    const wpx = glyphs(text) * size * k, dur = Math.max(0.15, glyphs(text) / (o.cps ?? CPS));
    this.acts.push({ kind: 'text', text, x, y, size, anchor: o.anchor ?? 'start', t0: this.t, dur, col: o.col ?? this.ink, rot: o.rot ?? (rnd(this.seed) - 0.5) * 2.4, wpx, seed: this.seed++ });
    this.t += dur + (o.gap ?? 0.08);
    return this;
  }
  /** A hand-drawn arrow: a curved shaft, then the two strokes of its head. */
  arrow(a: P, b: P, o: { col?: string; bend?: number; gap?: number; head?: number } = {}) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, bend = o.bend ?? 0.12;
    const c: P = [mx - (dy / L) * L * bend, my + (dx / L) * L * bend];
    const shaft = bez(a, [lerp(a[0], c[0], 0.66), lerp(a[1], c[1], 0.66)], [lerp(b[0], c[0], 0.66), lerp(b[1], c[1], 0.66)], b);
    this.line(shaft, { col: o.col, gap: 0.03 });
    const end = shaft[shaft.length - 1], pre = shaft[Math.max(0, shaft.length - 6)], ang = Math.atan2(end[1] - pre[1], end[0] - pre[0]), hl = o.head ?? 34;
    for (const s of [1, -1]) { const h = ang + Math.PI + s * 0.5; this.line(seg(end, [end[0] + Math.cos(h) * hl, end[1] + Math.sin(h) * hl]), { col: o.col, gap: 0.02, amp: 0.8 }); }
    this.t += (o.gap ?? 0.06) - 0.02;
    return this;
  }
}

/** Where the pen tip is in an act at progress u (0..1); text rides the letters' middle with a writing bob. */
const tipOf = (a: Act, u: number): P => {
  if (a.kind === 'stroke') {
    const s = clamp(u) * a.L; let i = 1;
    while (i < a.cum.length - 1 && a.cum[i] < s) i++;
    const s0 = a.cum[i - 1], s1 = a.cum[i], k = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
    return [lerp(a.pts[i - 1][0], a.pts[i][0], k), lerp(a.pts[i - 1][1], a.pts[i][1], k)];
  }
  const left = a.anchor === 'start' ? a.x : a.anchor === 'middle' ? a.x - a.wpx / 2 : a.x - a.wpx;
  const n = glyphs(a.text), ph = u * n * Math.PI * 2;
  const x = left + a.wpx * clamp(u) + Math.sin(ph) * a.size * 0.06, y = a.y - a.size * (0.32 + 0.22 * Math.cos(ph * 0.5 + a.seed));
  const r = (a.rot * Math.PI) / 180, dx = x - a.x, dy = y - a.y;
  return [a.x + dx * Math.cos(r) - dy * Math.sin(r), a.y + dx * Math.sin(r) + dy * Math.cos(r)];
};
/** Drawing pace inside one act: a hand speeds up mid-line and slows at the ends. */
const prog = (a: Act, t: number) => { const u = clamp((t - a.t0) / a.dur); return a.kind === 'text' ? u : 0.45 * u + 0.55 * inOut(u); };

type HandState = { x: number; y: number; lift: number; on: boolean };
const OFF: P = [2500, 300];
/** The hand: on a stroke it sits on the tip; between acts it lifts and travels; after the last act it leaves the frame. */
const handAt = (acts: Act[], t: number, exitD = 0.8): HandState => {
  if (!acts.length) return { x: OFF[0], y: OFF[1], lift: 1, on: false };
  const first = acts[0], last = acts[acts.length - 1], endT = last.t0 + last.dur;
  if (t < first.t0) { const s = tipOf(first, 0), u = inOut(clamp(t / Math.max(0.01, first.t0))); return { x: lerp(s[0] + 90, s[0], u), y: lerp(s[1] - 60, s[1], u), lift: 1 - u, on: true }; }
  if (t >= endT) {
    const e = tipOf(last, 1), u = inOut(clamp((t - endT - 0.12) / exitD));
    return { x: lerp(e[0], Math.max(OFF[0], e[0] + 1000), u), y: lerp(e[1], e[1] - 260, u), lift: clamp((t - endT) * 5), on: u < 1 };
  }
  for (let i = 0; i < acts.length; i++) {
    const a = acts[i], b = acts[i + 1];
    if (t >= a.t0 && t <= a.t0 + a.dur) { const [x, y] = tipOf(a, prog(a, t)); return { x, y, lift: 0, on: true }; }
    if (b && t > a.t0 + a.dur && t < b.t0) {
      const e = tipOf(a, 1), s = tipOf(b, 0), u = inOut((t - a.t0 - a.dur) / (b.t0 - a.t0 - a.dur));
      return { x: lerp(e[0], s[0], u), y: lerp(e[1], s[1], u) - Math.sin(u * Math.PI) * 18, lift: Math.sin(u * Math.PI), on: true };
    }
  }
  const e = tipOf(last, 1); return { x: e[0], y: e[1], lift: 0, on: true };
};

// ---------------------------------------------------------------- drawing the acts

const pathOf = (pts: P[]) => pts.length < 2 ? '' : 'M ' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ');
const darker = (c: string) => c.toLowerCase() === '#f26a1b' ? '#c9500f' : '#000000';

const StrokeEl: React.FC<{ a: Stroke; t: number }> = ({ a, t }) => {
  if (t < a.t0) return null;
  const u = prog(a, t), s = u * a.L;
  let n = 1; while (n < a.cum.length && a.cum[n] <= s) n++;
  const pts = a.pts.slice(0, n), tip = tipOf(a, u); pts.push(tip);
  const done = u >= 1, pool = a.w * 0.5;
  return (
    <g>
      <path d={pathOf(pts)} fill="none" stroke={a.col} strokeWidth={a.w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={a.dash} />
      {/* ink pools where the felt tip lands and where it lifts */}
      {!a.dash && <circle cx={a.pts[0][0]} cy={a.pts[0][1]} r={pool * 1.08} fill={darker(a.col)} opacity={0.32} />}
      {!a.dash && done && <circle cx={tip[0]} cy={tip[1]} r={pool * 1.12} fill={darker(a.col)} opacity={0.36} />}
    </g>
  );
};
let clipN = 0;
const WordsEl: React.FC<{ a: Words; t: number }> = ({ a, t }) => {
  if (t < a.t0) return null;
  const u = prog(a, t), left = a.anchor === 'start' ? a.x : a.anchor === 'middle' ? a.x - a.wpx / 2 : a.x - a.wpx, id = `sb-w${clipN++ % 4000}`;
  const pad = a.size * 0.35, reveal = u >= 1 ? a.wpx + pad * 4 : a.wpx * u + pad * 0.2;
  return (
    <g transform={`rotate(${a.rot} ${a.x} ${a.y})`}>
      <clipPath id={id}><rect x={left - pad * 2} y={a.y - a.size * 1.3} width={reveal + pad * 2} height={a.size * 1.9} /></clipPath>
      <text x={a.x} y={a.y} textAnchor={a.anchor} fontFamily={HAND} fontWeight={600} fontSize={a.size} fill={a.col} clipPath={`url(#${id})`}>{a.text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- paper, ink and the hand

const Paper: React.FC<{ p: { ground: string; ground2: string } }> = ({ p }) => (
  <>
    <defs>
      <filter id="sb-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={11} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.43  0 0 0 0 0.40  0 0 0 -1.4 0.95" />
      </filter>
      <filter id="sb-fibre" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.012" numOctaves={3} seed={4} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.52  0 0 0 0 0.47  0 0 0 -2.2 1.25" />
      </filter>
      <radialGradient id="sb-light" cx="38%" cy="30%" r="85%"><stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} /><stop offset="60%" stopColor="#ffffff" stopOpacity={0} /><stop offset="100%" stopColor={p.ground2} stopOpacity={0.9} /></radialGradient>
    </defs>
    <rect x={-200} y={-200} width={W + 400} height={H + 400} fill={p.ground} />
    <rect x={-200} y={-200} width={W + 400} height={H + 400} filter="url(#sb-fibre)" opacity={0.12} />
    <rect x={-200} y={-200} width={W + 400} height={H + 400} filter="url(#sb-grain)" opacity={0.16} />
    <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="url(#sb-light)" />
  </>
);
/** Marker ink on paper: a slight edge wobble, a soft bleed into the fibre, and the streaks of a felt tip. */
const InkDefs: React.FC = () => (
  <defs>
    <filter id="sb-ink" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={2} seed={3} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={4.5} xChannelSelector="R" yChannelSelector="G" result="d" />
      <feGaussianBlur in="d" stdDeviation={1.6} result="b" />
      <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.45 0" result="bleed" />
      <feTurbulence type="fractalNoise" baseFrequency="0.55 0.18" numOctaves={2} seed={9} result="g" />
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.9 0 0 0 1.32" result="ga" />
      <feComposite in="d" in2="ga" operator="in" result="tex" />
      <feMerge><feMergeNode in="bleed" /><feMergeNode in="tex" /></feMerge>
    </filter>
    <filter id="sb-hand-shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx={26} dy={34} stdDeviation={16} floodColor="#3a3226" floodOpacity={0.28} /></filter>
  </defs>
);

/** The pen tip's place in the hand picture (share of its width and height) and the picture's size on the page. */
const HAND_IMG = { w: 620, h: 606, tipX: 12 / 846, tipY: 593 / 827 };
/** The hand picture keeps a patch of its own paper and shadow under the palm: this outline (picture px) keeps only hand, pen and cuff. */
/** The pale shirt cuff, drawn unkeyed (a colour key would drop it with the paper). */
const CUFF = 'M 655 -20 L 866 -20 L 866 372 L 712 362 L 690 250 L 655 60 Z';
const HAND_CUT = 'M -20 -20 L 866 -20 L 866 372 L 720 360 L 640 372 L 560 400 L 470 432 L 405 468 L 355 498 L 318 540 L 190 560 L 125 532 L 60 598 L 22 612 L -20 625 Z';
/** Code stand-in: a black felt marker held in a hand coming from the upper right (as the picture), tip at (0, 0). */
const StandInHand: React.FC = () => (
  <g transform="rotate(-28) scale(0.8)">
    <path d="M 300 -120 Q 520 -170 900 -150 L 900 230 Q 520 230 330 170 Z" fill="#d9a882" stroke="#a87652" strokeWidth={4} />
    <path d="M 640 -160 L 1100 -190 L 1100 260 L 640 240 Z" fill="#2f3a4c" />
    <ellipse cx={330} cy={40} rx={150} ry={118} fill="#e0b18c" stroke="#a87652" strokeWidth={4} />
    <path d="M 2 0 L 34 -13 L 34 13 Z" fill="#111" />
    <rect x={34} y={-17} width={42} height={34} rx={6} fill="#3b3c41" />
    <rect x={74} y={-23} width={310} height={46} rx={10} fill="#202125" />
    <rect x={90} y={-15} width={280} height={8} rx={4} fill="#5a5c63" />
    <ellipse cx={205} cy={62} rx={80} ry={28} fill="#dcab86" stroke="#a87652" strokeWidth={4} transform="rotate(12 205 62)" />
    <ellipse cx={160} cy={26} rx={86} ry={27} fill="#e2b48f" stroke="#a87652" strokeWidth={4} transform="rotate(4 160 26)" />
    <ellipse cx={190} cy={-34} rx={78} ry={25} fill="#e6b994" stroke="#a87652" strokeWidth={4} transform="rotate(-6 190 -34)" />
    <path d="M 112 -40 q -14 6 -6 18" fill="none" stroke="#a87652" strokeWidth={4} />
  </g>
);
const Hand: React.FC<{ s: HandState; img?: string }> = ({ s, img }) => {
  if (!s.on) return null;
  const sc = 1 + s.lift * 0.035, rot = (s.x - 960) * 0.006 + (s.y - 540) * -0.004;
  return (
    <g transform={`translate(${s.x} ${s.y}) rotate(${rot}) scale(${sc})`} filter="url(#sb-hand-shadow)">
      {img ? <g transform={`translate(${-HAND_IMG.w * HAND_IMG.tipX} ${-HAND_IMG.h * HAND_IMG.tipY})`}>
        <defs><filter id="sb-hand-feather"><feGaussianBlur stdDeviation={4} /></filter>
          <mask id="sb-hand-mask" maskUnits="userSpaceOnUse" x={-50} y={-50} width={HAND_IMG.w + 100} height={HAND_IMG.h + 100}>
            <path d={HAND_CUT} transform={`scale(${HAND_IMG.w / 846} ${HAND_IMG.h / 827})`} fill="#fff" filter="url(#sb-hand-feather)" /></mask></defs>
        {/* the sleeve carries on past the picture's edge, up and off the frame */}
        <g transform={`scale(${HAND_IMG.w / 846} ${HAND_IMG.h / 827})`}>
          <defs><linearGradient id="sb-sleeve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1f4f8" /><stop offset="0.45" stopColor="#dde4ec" /><stop offset="1" stopColor="#aeb9c7" /></linearGradient></defs>
          <path d="M 836 16 L 2600 -150 L 2600 230 L 836 366 Z" fill="url(#sb-sleeve)" />
        </g>
        <defs>
          {/* keeps skin, pen and shadowed folds; drops the neutral white-grey paper the photo was taken on */}
          <filter id="sb-hand-key" colorInterpolationFilters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6.8 -2.36 -8.44 0 2.4" result="k" /><feComposite in="SourceGraphic" in2="k" operator="in" /></filter>
          <clipPath id="sb-cuff"><path d={CUFF} transform={`scale(${HAND_IMG.w / 846} ${HAND_IMG.h / 827})`} /></clipPath>
        </defs>
        <g clipPath="url(#sb-cuff)"><HeroImage href={img} x={0} y={0} w={HAND_IMG.w} h={HAND_IMG.h} id="sb-hand-c" /></g>
        <g mask="url(#sb-hand-mask)"><g filter="url(#sb-hand-key)"><HeroImage href={img} x={0} y={0} w={HAND_IMG.w} h={HAND_IMG.h} id="sb-hand" /></g></g>
      </g> : <StandInHand />}
    </g>
  );
};

/** One page: paper, the acts so far through the ink, a pre-written heading, and the hand on top. A slow drift keeps it alive. */
const Page: React.FC<{ b: Board; t: number; p: { ground: string; ground2: string; ink: string }; images?: string[]; title?: string; cam?: { cx: number; cy: number; z0: number; z1: number; dur: number }; extra?: React.ReactNode }> = ({ b, t, p, images, title, cam, extra }) => {
  const c = cam ?? { cx: W / 2, cy: H / 2, z0: 1.0, z1: 1.035, dur: 6 };
  const z = lerp(c.z0, c.z1, inOut(t / c.dur));
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%">
        <InkDefs />
        <g transform={`translate(${W / 2} ${H / 2}) scale(${z}) translate(${-c.cx} ${-c.cy})`}>
          <Paper p={p} />
          <g filter="url(#sb-ink)" style={{ mixBlendMode: 'multiply' }}>
            {title && <text x={150} y={165} fontFamily={HAND} fontWeight={600} fontSize={isIndic(title) ? 60 : 78} fill={p.ink} transform="rotate(-1.2 150 165)">{title}</text>}
            {extra}
            {b.acts.map((a, i) => a.kind === 'stroke' ? <StrokeEl key={i} a={a} t={t} /> : <WordsEl key={i} a={a} t={t} />)}
          </g>
          <Hand s={handAt(b.acts, t)} img={images?.[0]} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const split = (s: string | undefined, d: string): [string, string] => { const [a, b] = (s ?? d).split('|'); return [a, b ?? '']; };

const DrawOn: React.FC<SceneProps> = ({ palette, at = 0, images, title = 'How a bulb makes light', items = ['glass bulb', 'filament'] }) => {
  const p = usePalette(SKETCH_BOARD, palette), t = useT(at);
  const b = React.useMemo(() => {
    const b = new Board(p.ink).at(0.3), cx = 760, cy = 460, r = 225;
    const ang = (d: number): P => [cx + r * Math.cos((d * Math.PI) / 180), cy + r * Math.sin((d * Math.PI) / 180)];
    const L0 = ang(118), R0 = ang(62);
    b.line(ell(cx, cy, r, r, 118, 422), { gap: 0.05 });
    b.line(bez(L0, [L0[0] + 4, L0[1] + 40], [cx - 62, cy + 250], [cx - 64, cy + 300]), { gap: 0.03 });
    b.line(bez(R0, [R0[0] - 4, R0[1] + 40], [cx + 62, cy + 250], [cx + 64, cy + 300]), { gap: 0.05 });
    for (let i = 0; i < 3; i++) { const y = cy + 304 + i * 34; b.line(bez([cx - 68, y], [cx - 20, y + 14], [cx + 20, y + 14], [cx + 68, y]), { gap: 0.02 }); }
    b.line(bez([cx - 40, cy + 400], [cx - 30, cy + 436], [cx + 30, cy + 436], [cx + 40, cy + 400]), { gap: 0.06 });
    b.line(ell(cx - 115, cy - 95, 120, 120, 200, 245), { w: 8, gap: 0.06 });
    b.line(seg([cx - 34, cy + 298], [cx - 30, cy + 70]), { gap: 0.02 });
    b.line(seg([cx + 34, cy + 298], [cx + 30, cy + 70]), { gap: 0.05 });
    // the filament: the part that makes the light, so it carries the accent
    b.line(dens(fn((u) => [cx - 30 + 60 * u - 9 * Math.sin(u * Math.PI * 10), cy + 52 - 24 * Math.cos(u * Math.PI * 10) * 0.5 - 12 * Math.sin(u * Math.PI)], 160)), { col: p.accent, w: 8, gap: 0.1 });
    b.write(items[0], 1140, 300, { size: 80, maxW: 560 });
    b.arrow([1125, 300], [cx + 205, cy - 140], { bend: 0.15 });
    b.write(items[1] ?? '', 1160, 600, { size: 80, maxW: 560 });
    b.arrow([1145, 585], [cx + 62, cy + 40], { bend: -0.12 });
    return b;
  }, [p.ink, p.accent, items.join('|')]);
  return <Page b={b} t={t} p={p} images={images} title={title} cam={{ cx: 980, cy: 560, z0: 1.0, z1: 1.025, dur: 6 }} />;
};

// ---------------------------------------------------------------- cause-chain: steps sketched left to right, joined by arrows

const cloud = (cx: number, cy: number, rx: number, ry: number): P[] => dens(fn((u) => {
  const a = Math.PI + u * Math.PI * 2, top = Math.sin(a) < 0;
  return [cx + rx * Math.cos(a), cy + (top ? ry * Math.sin(a) - 26 * Math.abs(Math.sin((a - Math.PI) * 2.5)) : ry * 0.45 * Math.sin(a))];
}, 160));

const CauseChain: React.FC<SceneProps> = ({ palette, at = 0, images, title = 'Where rain comes from', items = ['Sun heats sea', 'Vapour rises', 'Cloud rains'] }) => {
  const p = usePalette(SKETCH_BOARD, palette), t = useT(at);
  const b = React.useMemo(() => {
    const b = new Board(p.ink).at(0.15), xs = [360, 960, 1560], iy = 500, ly = 790;
    // 1 the sun over the sea
    b.line(ell(xs[0], iy - 50, 72, 70, -90, 272), { gap: 0.03 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; b.line(seg([xs[0] + Math.cos(a) * 98, iy - 50 + Math.sin(a) * 96], [xs[0] + Math.cos(a) * 134, iy - 50 + Math.sin(a) * 132]), { gap: 0.012, amp: 0.5, w: 9 }); }
    b.line(dens(fn((u) => [xs[0] - 150 + 300 * u, iy + 140 + Math.sin(u * Math.PI * 6) * 12], 90)), { gap: 0.05, w: 9 });
    b.write(items[0], xs[0], ly, { anchor: 'middle', size: 76, maxW: 540 });
    b.arrow([xs[0] + 180, iy - 10], [xs[1] - 150, iy - 10], { bend: -0.14 });
    // 2 vapour rising
    for (let k = 0; k < 2; k++) b.line(dens(fn((u) => [xs[1] - 40 + k * 80 + Math.sin(u * Math.PI * 3 + k) * 16, iy + 130 - 240 * u], 70)), { gap: 0.025, w: 9 });
    b.write(items[1], xs[1], ly, { anchor: 'middle', size: 76, maxW: 540 });
    b.arrow([xs[1] + 150, iy - 10], [xs[2] - 190, iy - 10], { bend: -0.14 });
    // 3 a cloud, and its rain in the accent: the outcome the chain was about
    b.line(cloud(xs[2], iy - 30, 150, 70), { gap: 0.04 });
    for (let k = 0; k < 4; k++) b.line(seg([xs[2] - 84 + k * 56, iy + 70], [xs[2] - 98 + k * 56, iy + 130]), { gap: 0.02, w: 11, amp: 0.4, col: p.accent });
    b.write(items[2], xs[2], ly, { anchor: 'middle', size: 76, maxW: 540 });
    return b;
  }, [p.ink, p.accent, items.join('|')]);
  return <Page b={b} t={t} p={p} images={images} title={title} cam={{ cx: 960, cy: 560, z0: 1.0, z1: 1.02, dur: 6 }} />;
};

// ---------------------------------------------------------------- compare-columns: two columns, a tick for the answer and a cross

const CompareColumns: React.FC<SceneProps> = ({ palette, at = 0, images, title = 'Which one carries current?', items = ['Copper|lets it flow', 'Rubber|stops it'] }) => {
  const p = usePalette(SKETCH_BOARD, palette), t = useT(at);
  const [[n1, s1], [n2, s2]] = [split(items[0], 'Copper|lets it flow'), split(items[1], 'Rubber|stops it')];
  const b = React.useMemo(() => {
    const b = new Board(p.ink).at(0.2), L = 500, R = 1420;
    b.line(seg([960, 270], [956, 990]), { gap: 0.06, speed: 1500 });
    b.write(n1, L, 340, { anchor: 'middle', size: 96, maxW: 660 });
    // a copper coil
    b.line(dens(fn((u) => { const a = u * Math.PI * 2 * 3.5; return [L - 200 + 400 * u - 40 * Math.sin(a), 560 - 56 * Math.cos(a)]; }, 220)), { gap: 0.04, speed: 1500 });
    b.write(s1, L, 770, { anchor: 'middle', size: 72, maxW: 720 });
    b.write(n2, R, 340, { anchor: 'middle', size: 96, maxW: 660 });
    // a rubber block, hatched in grey
    b.line(seg([R - 160, 484], [R + 160, 490], [R + 156, 640], [R - 162, 634], [R - 160, 480]), { gap: 0.04 });
    for (let k = 0; k < 4; k++) b.line(seg([R - 150 + k * 76, 626], [R - 84 + k * 76, 500]), { gap: 0.01, w: 7, col: p.dim, amp: 0.6, speed: 1800 });
    b.write(s2, R, 770, { anchor: 'middle', size: 72, maxW: 720 });
    // the answer gets the accent tick; the other a black cross
    b.line(seg([L - 70, 880], [L - 18, 940], [L + 90, 830]), { col: p.accent, w: 15, gap: 0.08, amp: 1.2, speed: 1000 });
    b.line(seg([R - 55, 845], [R + 55, 945]), { w: 13, gap: 0.03, amp: 1 });
    b.line(seg([R + 55, 845], [R - 55, 945]), { w: 13, gap: 0.05, amp: 1 });
    return b;
  }, [p.ink, p.accent, p.dim, n1, s1, n2, s2]);
  return <Page b={b} t={t} p={p} images={images} title={title} cam={{ cx: 960, cy: 560, z0: 1.0, z1: 1.02, dur: 6 }} />;
};

// ---------------------------------------------------------------- number-circle: one number written big and circled twice

const NumberCircle: React.FC<SceneProps> = ({ palette, at = 0, images, title = 'Sunlight reaches Earth in', values = [8], label = 'minutes' }) => {
  const p = usePalette(SKETCH_BOARD, palette), t = useT(at);
  const num = String(values[0] ?? 8);
  const b = React.useMemo(() => {
    const b = new Board(p.ink).at(0.2), sx = 560, sy = 390, ex = 1380;
    b.line(ell(sx, sy, 58, 56, -90, 272), { gap: 0.03 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.line(seg([sx + Math.cos(a) * 80, sy + Math.sin(a) * 78], [sx + Math.cos(a) * 110, sy + Math.sin(a) * 108]), { gap: 0.012, amp: 0.4, w: 9 }); }
    const e: P = [ex - 80, sy - 10];
    b.line(bez([sx + 140, sy - 20], [820, sy - 110], [1100, sy - 110], e), { col: p.dim, w: 8, dash: '22 20', gap: 0.02, speed: 1600 });
    b.line(seg([e[0] - 36, e[1] - 24], e, [e[0] - 32, e[1] + 28]), { col: p.dim, w: 8, gap: 0.04, amp: 0.4 });
    b.line(ell(ex, sy + 10, 48, 48, -90, 272), { gap: 0.02 });
    b.line(bez([ex - 46, sy + 2], [ex - 20, sy + 22], [ex + 20, sy + 22], [ex + 46, sy + 2]), { w: 7, gap: 0.02, amp: 0.6 });
    b.line(bez([ex + 2, sy - 36], [ex - 26, sy - 10], [ex - 26, sy + 32], [ex + 2, sy + 56]), { w: 7, gap: 0.12, amp: 0.6 });
    const big = glyphs(num) > 3 ? 300 : 460, nx = 860, ny = 900, nw = glyphs(num) * big * 0.42;
    b.write(num, nx, ny, { size: big, anchor: 'end', cps: 4, rot: -2, gap: 0.08 });
    b.write(label, nx + 130, ny - 40, { size: 132, maxW: 820, rot: -1.5, gap: 0.12 });
    // the key number, circled twice, and its unit underlined with a flourish: the accent
    const cx = nx - nw / 2, cy = ny - big * 0.34, rx = nw / 2 + 70, ry = big * 0.42;
    b.line(ell(cx, cy, rx, ry, 150, 520, -6), { col: p.accent, w: 11, speed: 1800, gap: 0.0, amp: 6 });
    b.line(ell(cx + 6, cy - 4, rx + 16, ry + 10, 520, 820, -3), { col: p.accent, w: 9, speed: 1800, gap: 0.08, amp: 8 });
    const uw = Math.min(820, glyphs(label) * 132 * 0.42);
    b.line(bez([nx + 130, ny + 4], [nx + 130 + uw * 0.4, ny + 26], [nx + 130 + uw * 0.8, ny + 8], [nx + 150 + uw, ny - 30]), { col: p.accent, w: 11, gap: 0.05, amp: 1.5 });
    return b;
  }, [p.ink, p.accent, p.dim, num, label]);
  return <Page b={b} t={t} p={p} images={images} title={title} cam={{ cx: 960, cy: 560, z0: 1.0, z1: 1.025, dur: 5.5 }} />;
};

export const SKETCH_BOARD_LOOKS: Look[] = [SKETCH_BOARD];
export const SKETCH_BOARD_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'sketch-board/draw-on': DrawOn,
  'sketch-board/cause-chain': CauseChain,
  'sketch-board/compare-columns': CompareColumns,
  'sketch-board/number-circle': NumberCircle,
};
