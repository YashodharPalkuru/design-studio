// Sketch Note: the hand-drawn explainer. A hand with a marker draws everything on a clean whiteboard while the
// narration runs: doodles, arrows, boxes, handwriting, a red circle round the word that matters, a yellow highlighter
// under it. Nothing appears that the hand did not draw, so the eye always knows where to look: the pen is the cursor.
// Lines are round-ended marker strokes with a little pressure change; words are written left to right in a marker
// hand (Caveat), the hand riding the line as it goes. Colour is spent sparingly: black for drawing, blue for labels,
// red for the one thing to remember, yellow only as highlighter. The board is quiet: a faint sheen and old ghosts of
// wiped marker. A scene is a list of marks drawn in order, so any scene can be retimed or re-labelled from props.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { type Look, type SceneProps, W, H, clamp, easeOut, inOut, lerp, rnd, useT, usePalette } from './shared.tsx';
import { blob, glyphs } from './type.ts';

const HAND = '"Caveat", "Noto Sans Telugu", "Noto Sans Devanagari", cursive';
export const SKETCH_NOTE: Look = { id: 'sketch-note', title: 'Sketch Note', fonts: { display: HAND, text: HAND, mono: HAND },
  palette: { ground: '#fbfbf8', ground2: '#eef0ee', ink: '#1d1f24', paper: '#ffffff', accent: '#e0392b', dim: '#8a8f99' }, feel: { ease: 'out', maxSpeed: 0.1 } };
const BLUE = '#2a5bd7', GREEN = '#2e9a55', YELLOW = '#ffd84a', ORANGE = '#f08a24';

type Pt = [number, number];
/** One thing the hand draws. Lines are smoothed through their points; words are written in the marker hand. */
export type Mark =
  | { kind: 'line'; pts: Pt[]; color?: string; w?: number; dur?: number; smooth?: boolean; fill?: string }
  | { kind: 'text'; x: number; y: number; text: string; size?: number; color?: string; dur?: number; anchor?: 'start' | 'middle' | 'end' }
  | { kind: 'highlight'; x0: number; x1: number; y: number; h?: number; dur?: number }
  | { kind: 'pause'; dur: number };

const lenOf = (p: Pt[]) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const pointAt = (p: Pt[], u: number): Pt => {
  let need = lenOf(p) * clamp(u);
  for (let i = 1; i < p.length; i++) { const s = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (need <= s) { const f = s ? need / s : 0; return [lerp(p[i - 1][0], p[i][0], f), lerp(p[i - 1][1], p[i][1], f)]; } need -= s; }
  return p[p.length - 1];
};
/** Width of handwriting in px: measured in the browser with the loaded marker face, estimated where there is no canvas. */
let meter: CanvasRenderingContext2D | null | undefined;
const textW = (s: string, size: number) => {
  if (meter === undefined) meter = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  if (!meter) return glyphs(s) * size * 0.42;
  meter.font = `600 ${size}px ${HAND}`;
  return meter.measureText(s).width;
};
const textBox = (m: Extract<Mark, { kind: 'text' }>) => { const w = textW(m.text, m.size ?? 64), x0 = m.anchor === 'middle' ? m.x - w / 2 : m.anchor === 'end' ? m.x - w : m.x; return { x0, w }; };
/** Natural drawing time of a mark (seconds), unless it says its own. */
const durOf = (m: Mark) => m.dur ?? (m.kind === 'line' ? clamp(lenOf(m.pts) / 1300, 0.12, 1.1) : m.kind === 'text' ? clamp(glyphs(m.text) * 0.045, 0.3, 1.3) : m.kind === 'highlight' ? 0.4 : 0);

// ---------------------------------------------------------------- doodles (point lists in local units, scaled on use)

const ring = (cx: number, cy: number, rx: number, ry = rx, n = 28, a0 = -Math.PI / 2, turn = 1.08): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2 * turn; return [cx + Math.cos(a) * rx * (1 + (i / n) * 0.04), cy + Math.sin(a) * ry]; });
const box = (x: number, y: number, w: number, h: number): Pt[] => [[x + 6, y], [x + w, y + 3], [x + w - 2, y + h], [x, y + h - 2], [x + 2, y - 6]];
/** An arrow from a to b with a curved shaft and two head strokes. */
export const arrow = (a: Pt, b: Pt, color = '#1d1f24', bend = 0.15): Mark[] => {
  const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend;
  const shaft: Pt[] = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * my + u * u * b[1]]; });
  const [px, py] = shaft[10], ang = Math.atan2(b[1] - py, b[0] - px);
  const head = (s: number): Pt[] => [[b[0] + Math.cos(ang + Math.PI + s) * 34, b[1] + Math.sin(ang + Math.PI + s) * 34], b];
  return [{ kind: 'line', pts: shaft, color, w: 7 }, { kind: 'line', pts: head(0.5), color, w: 7, dur: 0.12 }, { kind: 'line', pts: head(-0.5), color, w: 7, dur: 0.12 }];
};
const at = (pts: Pt[], x: number, y: number, s: number): Pt[] => pts.map(([a, b]) => [x + a * s, y + b * s]);
/** Small doodles a narrator reaches for, each a list of strokes in a 200-unit box centred on 0. */
export const DOODLES: Record<string, Pt[][]> = {
  bulb: [ring(0, -30, 70, 70, 30, Math.PI * 0.72, 0.85), [[-34, 34], [-30, 70], [30, 70], [34, 34]], [[-28, 88], [28, 88]], [[-20, 104], [20, 104]], [[-14, 34], [-22, -4]], [[14, 34], [22, -4]], Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * Math.PI * 8; return [-22 + (44 * i) / 40 + Math.cos(a) * 5, -10 + Math.sin(a) * 8] as Pt; }), [[-110, -40], [-140, -46]], [[110, -40], [140, -46]], [[-80, -110], [-100, -134]], [[80, -110], [100, -134]], [[0, -126], [0, -158]]],
  phone: [[[-40, -100], [40, -100], [52, -88], [52, 88], [40, 100], [-40, 100], [-52, 88], [-52, -88], [-40, -100]], [[-36, -72], [36, -72], [36, 60], [-36, 60], [-36, -72]], [[-10, 80], [10, 80]]],
  tower: [[[-60, 100], [0, -90], [60, 100]], [[-36, 30], [36, 30]], [[-20, -20], [20, -20]], [[-46, 62], [30, 30], [-20, -20]], ring(0, -100, 16, 16, 14), ring(0, -100, 50, 50, 10, -Math.PI * 0.8, 0.3), ring(0, -100, 50, 50, 10, -Math.PI * 0.5 + 0.3, 0.3)],
  cloud: [[[-90, 40], [-110, 10], [-90, -24], [-54, -26], [-40, -60], [0, -72], [34, -54], [50, -30], [92, -30], [112, 4], [96, 40], [-90, 40]]],
  gear: [ring(0, 0, 62, 62, 40, 0, 1.02).map(([x, y], i) => [x * (i % 5 < 2 ? 1.2 : 1), y * (i % 5 < 2 ? 1.2 : 1)] as Pt), ring(0, 0, 24, 24, 16)],
  person: [ring(0, -70, 30, 30, 18), [[0, -40], [0, 40]], [[-50, -10], [0, -20], [50, -10]], [[-34, 100], [0, 40], [34, 100]]],
  battery: [box(-90, -46, 170, 92), [[80, -16], [100, -16], [100, 16], [80, 16]], [[-62, -22], [-62, 22]], [[-30, -22], [-30, 22]], [[2, -22], [2, 22]]],
  clock: [ring(0, 0, 80, 80, 32), [[0, 0], [0, -52]], [[0, 0], [36, 18]]],
  coin: [ring(0, 0, 72, 72, 30), [[-8, -40], [-8, 40]], [[-32, -22], [26, -22]], [[-32, 0], [26, 0]]],
  house: [[[-80, 90], [-80, -10], [0, -80], [80, -10], [80, 90], [-80, 90]], [[-24, 90], [-24, 30], [24, 30], [24, 90]]],
  scooter: [[[-96, 34], [-100, 0], [-80, -24], [-30, -24], [-14, 6], [44, 6], [52, 34], [-96, 34]], [[-92, -32], [-30, -32]], ring(-70, 58, 26, 26, 18), ring(72, 58, 26, 26, 18), [[44, 6], [66, -86]], [[52, -92], [92, -80]], [[52, 34], [72, 58]]],
  car: [[[-110, 40], [-110, 0], [-70, -10], [-40, -50], [40, -50], [70, -10], [110, 0], [110, 40], [-110, 40]], ring(-60, 44, 24, 24, 18), ring(60, 44, 24, 24, 18), [[-30, -40], [-30, -10], [30, -10], [30, -40]]],
};
/** The doodle a heading or label names, if any ("Electric scooter" draws a scooter). */
const doodleFor = (s: string) => Object.keys(DOODLES).find((k) => s.toLowerCase().includes(k));
const ANGULAR = new Set(['phone', 'battery', 'house', 'tower', 'scooter', 'car']);
/** The colour a sketch-noter floods into a doodle's main shape once it is drawn, a little off the line like a real marker. */
const TINT: Record<string, string> = { bulb: YELLOW, phone: '#cfe0ff', cloud: '#d9e8ff', gear: '#ffd9a8', battery: '#bfeccb', clock: '#ffe7a0', coin: YELLOW, house: '#ffd2c2', person: '#ffd9c4', scooter: '#ffd9a8', car: '#cfe0ff' };
const doodle = (name: string, x: number, y: number, s = 1, color = '#1d1f24', w = 7, tint = true): Mark[] => (DOODLES[name] ?? DOODLES.bulb).map((pts, i) => ({ kind: 'line', pts: at(pts, x, y, s), color, w, smooth: !ANGULAR.has(name) || pts.length > 14, fill: tint && i === 0 ? TINT[name] : undefined }));

// ---------------------------------------------------------------- the board and the hand

/** The drawing hand: a flat-shaded hand holding a marker, tip at (0, 0). */
/** A real hand from a picture (`hero`): a hand holding a marker, tip at 1.4% across and 71.7% down the picture. */
const PhotoHand: React.FC<{ src: string; x: number; y: number; lift?: number }> = ({ src, x, y, lift = 0 }) => {
  const w = 560, h = w * (827 / 846);
  return (
    <g transform={`translate(${x} ${y - lift * 30})`}>
      <defs><filter id="photo-hand-shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation={12} /><feOffset dx={26} dy={30} /><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.18 0" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      <defs><linearGradient id="photo-hand-fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0.8" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity={0} /></linearGradient>
        <mask id="photo-hand-mask" maskContentUnits="userSpaceOnUse"><rect x={-w * 0.014} y={-h * 0.717} width={w} height={h} fill="url(#photo-hand-fade)" /></mask></defs>
      {/* the picture's edge cuts the sleeve: it fades out instead, as if the arm ran on out of frame */}
      <g mask="url(#photo-hand-mask)"><image href={src} x={-w * 0.014} y={-h * 0.717} width={w} height={h} filter="url(#photo-hand-shadow)" /></g>
    </g>
  );
};
const Hand: React.FC<{ x: number; y: number; cap?: string; lift?: number }> = ({ x, y, cap = '#1d1f24', lift = 0 }) => (
  <g transform={`translate(${x} ${y - lift * 30}) rotate(24) scale(0.72)`}>
    <defs><filter id="hand-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={14} /></filter></defs>
    <g opacity={0.14} transform="translate(30 40)" filter="url(#hand-shadow)"><path d="M -18 -40 L 18 -40 L 22 -300 L 110 -320 L 170 -200 L 120 -90 L 18 -40 Z" fill="#000" /></g>
    <path d="M -4 0 L 4 0 L 16 -36 L -16 -36 Z" fill={cap} />
    <rect x={-17} y={-300} width={34} height={266} rx={6} fill="#f4f4f2" stroke="#9aa0a8" strokeWidth={3} />
    <rect x={-17} y={-120} width={34} height={36} fill={cap} />
    <path d="M -14 -150 C -40 -140 -48 -96 -26 -76 C -12 -64 8 -70 14 -84 L 18 -110 Z" fill="#e9b893" stroke="#b9805d" strokeWidth={3} />
    <path d="M 12 -84 C 40 -70 74 -76 96 -98 C 112 -114 110 -134 96 -140 C 120 -150 128 -176 110 -190 C 128 -206 122 -232 98 -236 C 100 -262 76 -276 52 -262 L 16 -232 L 14 -150 Z" fill="#f1c6a2" stroke="#b9805d" strokeWidth={3} strokeLinejoin="round" />
    <path d="M 96 -140 C 80 -134 60 -132 44 -138 M 110 -190 C 90 -182 66 -182 48 -188 M 98 -236 C 82 -228 62 -226 50 -230" fill="none" stroke="#b9805d" strokeWidth={3} />
    <path d="M 52 -262 C 70 -300 120 -330 170 -340 L 240 -420 L 340 -330 L 180 -220 Z" fill="#f1c6a2" stroke="#b9805d" strokeWidth={3} />
    <path d="M 220 -440 L 360 -340 L 420 -420 L 280 -520 Z" fill="#3b6fd8" />
  </g>
);
/** Draws marks in order from `start` (seconds into the scene); the hand rides the active mark and leaves when done. */
/** endBy: the board's last stroke lands by this time (s): longer content (four steps, long labels) is drawn faster so a
 *  shot never ends mid-word. */
const Board: React.FC<{ marks: Mark[]; t: number; start?: number; p: { ink: string; ground: string }; id: string; children?: React.ReactNode; handOff?: number; hand?: string; endBy?: number }> = ({ marks, t, start = 0.25, p, id, children, handOff, hand, endBy }) => {
  const total = marks.reduce((a, m) => a + durOf(m), 0), k = endBy && total > endBy - start ? (endBy - start) / total : 1;
  const durOf_ = (m: Mark) => durOf(m) * k;
  let clock = start, pen = null as Pt | null, cap = p.ink, last: Pt = [W + 300, H + 200];
  const drawn: React.ReactNode[] = [];
  marks.forEach((m, i) => {
    const dur = durOf_(m), u = dur ? clamp((t - clock) / dur) : t >= clock ? 1 : 0, active = t >= clock && t < clock + dur;
    if (m.kind === 'line' && u > 0) {
      const pts = m.pts, w = m.w ?? 7, path = m.smooth === false || pts.length < 3 ? pts.map(([x, y], k) => `${k ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') : blob(pts, false);
      drawn.push(<g key={i}>
        {m.fill && u >= 1 && <path d={path} fill={m.fill} opacity={0.85 * clamp((t - clock - dur) / 0.35)} transform="translate(9 8)" style={{ mixBlendMode: 'multiply' }} />}
        {m.fill && u >= 1 && (() => {
          // a few quick hatch strokes in the shadow side, the way a sketch-noter gives a doodle weight
          const xs = m.pts.map((q) => q[0]), ys = m.pts.map((q) => q[1]), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w0 = x1 - Math.min(...xs);
          const k = clamp((t - clock - dur - 0.2) / 0.4), n = Math.floor(6 * k);
          return <g clipPath={`url(#${id}-hc${i})`}><defs><clipPath id={`${id}-hc${i}`}><path d={path} /></clipPath></defs>
            {Array.from({ length: n }, (_, j) => { const hx = x1 - w0 * 0.08 - j * w0 * 0.055; return <line key={j} x1={hx} y1={y1} x2={hx + (y1 - y0) * 0.35} y2={y0} stroke={m.color ?? p.ink} strokeWidth={3} opacity={0.5} strokeLinecap="round" />; })}</g>;
        })()}
        <path d={path} fill="none" stroke={m.color ?? p.ink} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - u} />
      </g>);
      if (active) { pen = pointAt(pts, u); cap = m.color ?? p.ink; }
      last = pts[pts.length - 1];
    } else if (m.kind === 'text' && u > 0) {
      const size = m.size ?? 64, { x0, w } = textBox(m);
      drawn.push(<g key={i}>
        <defs><clipPath id={`${id}-c${i}`}><rect x={x0 - 20} y={m.y - size * 1.2} width={(w + 40) * u + 1} height={size * 1.7} /></clipPath></defs>
        <text x={m.x} y={m.y} textAnchor={m.anchor ?? 'start'} fontFamily={HAND} fontWeight={600} fontSize={size} fill={m.color ?? p.ink} clipPath={`url(#${id}-c${i})`}>{m.text}</text>
      </g>);
      if (active) { pen = [x0 + w * u, m.y - size * 0.25 + Math.sin(t * 40) * size * 0.12]; cap = m.color ?? p.ink; }
      last = [x0 + w, m.y];
    } else if (m.kind === 'highlight' && u > 0) {
      const h = m.h ?? 46;
      drawn.unshift(<rect key={i} x={m.x0} y={m.y - h / 2} width={(m.x1 - m.x0) * easeOut(u)} height={h} rx={6} fill={YELLOW} opacity={0.65} transform={`translate(${m.x0} ${m.y}) skewX(-6) translate(${-m.x0} ${-m.y})`} style={{ mixBlendMode: 'multiply' }} />);
      if (active) { pen = [lerp(m.x0, m.x1, easeOut(u)), m.y + h / 2]; cap = YELLOW; }
    }
    clock += dur;
  });
  // between marks the hand travels; after the last mark it slides out of frame
  const end = clock, leave = clamp((t - (handOff ?? end + 0.2)) / 0.6);
  const pos: Pt = pen ?? (t < start ? [lerp(W + 300, marks[0]?.kind === 'line' ? marks[0].pts[0][0] : W / 2, clamp(t / start)), lerp(H + 200, marks[0]?.kind === 'line' ? marks[0].pts[0][1] : H / 2, clamp(t / start))] : last);
  const hx = lerp(pos[0], W + 360, inOut(leave)), hy = lerp(pos[1], H + 300, inOut(leave));
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity={0.9} /><stop offset="0.45" stopColor="#ffffff" stopOpacity={0} /><stop offset="0.8" stopColor="#e7ebee" stopOpacity={0.6} /></linearGradient>
        </defs>
        <rect width={W} height={H} fill={`url(#${id}-sheen)`} />
        {/* ghosts of old wiped marker */}
        {[0, 1, 2].map((k) => <path key={k} d={`M ${200 + k * 620 + rnd(k) * 90} ${180 + rnd(k + 4) * 600} q 120 -40 260 10 t 200 -30`} fill="none" stroke="#c9ced6" strokeWidth={10} strokeLinecap="round" opacity={0.18} />)}
        <defs><filter id={`${id}-ink`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={2} seed={3} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={2.6} /></filter></defs>
        <g filter={`url(#${id}-ink)`}>{children}{drawn}</g>
        {leave < 1 && (hand ? <PhotoHand src={hand} x={hx} y={hy} lift={pen ? 0 : 1} /> : <Hand x={hx} y={hy} cap={cap} lift={pen ? 0 : 1} />)}
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- scenes

/** Draw and explain: a title is written and underlined, then one doodle in the middle, then labels around it with arrows. */
const DrawExplain: React.FC<SceneProps> = ({ palette, at: a0 = 0, title = 'How a bulb makes light', label = 'bulb', items = ['Power flows in', 'The wire gets hot', 'Hot wire glows'] , hero}) => {
  const p = usePalette(SKETCH_NOTE, palette), t = useT(a0), tw = textW(title, 88);
  const spots: Array<[Pt, Pt, 'start' | 'end']> = [[[520, 420], [760, 470], 'end'], [[1400, 420], [1160, 470], 'start'], [[1400, 820], [1110, 700], 'start']];
  const marks: Mark[] = [
    { kind: 'text', x: W / 2, y: 150, text: title, size: 88, anchor: 'middle' },
    { kind: 'line', pts: [[W / 2 - tw / 2, 182], [W / 2, 176], [W / 2 + tw / 2 + 20, 186]], color: p.accent, w: 8, dur: 0.3 },
    ...doodle(label, W / 2, 560, 1.75, p.ink, 9),
    ...items.slice(0, 3).flatMap((s, i): Mark[] => [{ kind: 'text', x: spots[i][0][0], y: spots[i][0][1], text: s, size: 64, color: BLUE, anchor: spots[i][2] }, ...arrow([spots[i][0][0] + (spots[i][2] === 'end' ? 20 : -20), spots[i][0][1] + 24], spots[i][1], BLUE, i % 2 ? -0.18 : 0.18)]),
  ];
  return <Board id="sd" marks={marks} t={t} p={p} hand={hero} />;
};

/** Arrow chain: three steps drawn left to right, each a doodle in a box with its words, joined by arrows. */
const ArrowChain: React.FC<SceneProps> = ({ palette, at: a0 = 0, title, items = ['You tap send|phone', 'The tower relays it|tower', 'Your friend\'s phone buzzes|phone'] , hero}) => {
  const p = usePalette(SKETCH_NOTE, palette), t = useT(a0);
  const steps = items.slice(0, 4).map((s) => { const [txt, d] = s.split('|'); return { txt, d: d ?? 'bulb' }; }), n = steps.length, gap = (W - 300) / n;
  const marks: Mark[] = [];
  if (title) marks.push({ kind: 'text', x: W / 2, y: 140, text: title, size: 80, anchor: 'middle' });
  steps.forEach((s, i) => {
    const cx = 150 + gap * (i + 0.5);
    marks.push({ kind: 'line', pts: box(cx - 150, 330, 300, 300), w: 7, smooth: false, dur: 0.45 }, ...doodle(s.d, cx, 480, 1.0, p.ink, 7));
    const words = s.txt.split(' '), half = Math.ceil(words.length / 2), l1 = words.length > 3 ? words.slice(0, half).join(' ') : s.txt, l2 = words.length > 3 ? words.slice(half).join(' ') : '';
    marks.push({ kind: 'text', x: cx, y: 730, text: l1, size: 60, color: BLUE, anchor: 'middle' });
    if (l2) marks.push({ kind: 'text', x: cx, y: 800, text: l2, size: 60, color: BLUE, anchor: 'middle' });
    if (i < n - 1) marks.push(...arrow([cx + 170, 480], [cx + gap - 170, 480], p.accent, 0.12));
  });
  return <Board id="sa" marks={marks} t={t} p={p} hand={hero} endBy={6.2} />;
};

/** Circle it: a sentence is written, then its key word is highlighted and ringed in red, with a note. */
const CircleIt: React.FC<SceneProps> = ({ palette, at: a0 = 0, title = 'Charge to 80%, not 100%', label = '80%', sub = 'the battery lasts years longer' , hero}) => {
  const p = usePalette(SKETCH_NOTE, palette), t = useT(a0), size = Math.min(118, 118 * (W - 240) / Math.max(1, textW(title, 118))), tw = textW(title, size), x0 = W / 2 - tw / 2; // a long line shrinks to fit the board
  const i0 = Math.max(0, title.indexOf(label)), kx0 = x0 + textW(title.slice(0, i0), size), kw = textW(label, size), kx = kx0 + kw / 2;
  const marks: Mark[] = [
    { kind: 'text', x: W / 2, y: 500, text: title, size, anchor: 'middle', dur: 1.3 },
    { kind: 'pause', dur: 0.3 },
    { kind: 'highlight', x0: kx0 - 10, x1: kx0 + kw + 10, y: 470, h: 70 },
    { kind: 'line', pts: ring(kx, 462, kw / 2 + 16, 74, 30, Math.PI * 0.85, 1.1), color: p.accent, w: 9, dur: 0.6 },
    ...arrow([kx + kw / 2 + 60, 560], [kx + kw / 2 + 200, 720], p.accent, -0.2),
    { kind: 'text', x: kx + kw / 2 + 220, y: 790, text: sub, size: 70, color: p.accent, anchor: 'middle' },
  ];
  return <Board id="sc" marks={marks} t={t} p={p} hand={hero} />;
};

/** Split board: a line down the middle, two headings, then points on each side with a tick or a cross. */
const SplitBoard: React.FC<SceneProps> = ({ palette, at: a0 = 0, items = ['Petrol scooter|Refuel in 2 min|Noisy|₹2.5 per km', 'Electric scooter|Charge 4 hours|Quiet|₹0.3 per km'], values = [0, 1, 0, 1, 1, 1] , hero}) => {
  const p = usePalette(SKETCH_NOTE, palette), t = useT(a0);
  const [A, B] = items.slice(0, 2).map((s) => s.split('|'));
  const marks: Mark[] = [{ kind: 'line', pts: [[W / 2, 120], [W / 2 + 4, 560], [W / 2 - 2, 960]], w: 6, dur: 0.35, smooth: false }];
  [A ?? [], B ?? []].forEach((col, side) => {
    const cx = side ? W * 0.75 : W * 0.25, [head, ...pts] = col;
    marks.push({ kind: 'text', x: cx, y: 200, text: head ?? '', size: 84, anchor: 'middle', color: side ? GREEN : ORANGE });
    marks.push({ kind: 'line', pts: [[cx - textW(head ?? '', 84) / 2, 230], [cx + textW(head ?? '', 84) / 2, 226]], color: side ? GREEN : ORANGE, w: 7, dur: 0.25 });
    // then a quick doodle of the subject at the foot of its side ("Electric scooter" draws a scooter), so each side has a picture early
    const dn = doodleFor(head ?? '');
    if (dn) marks.push(...doodle(dn, cx, 880, 1.1, side ? GREEN : ORANGE, 8).map((m) => ({ ...m, dur: 0.06 }) as Mark));
  });
  for (let r = 0; r < 3; r++) [A ?? [], B ?? []].forEach((col, side) => {
    const s = col[r + 1]; if (!s) return;
    const x = side ? W / 2 + 160 : 160, y = 380 + r * 170, good = (values[r * 2 + side] ?? 1) > 0;
    marks.push(good ? { kind: 'line', pts: [[x - 70, y - 20], [x - 50, y + 4], [x - 12, y - 46]], color: GREEN, w: 9, dur: 0.2, smooth: false }
      : { kind: 'line', pts: [[x - 66, y - 44], [x - 22, y + 2]], color: p.accent, w: 9, dur: 0.12 }, ...(good ? [] : [{ kind: 'line', pts: [[x - 22, y - 44], [x - 66, y + 2]], color: p.accent, w: 9, dur: 0.12 } as Mark]));
    marks.push({ kind: 'text', x, y, text: s, size: 62 });
  });
  return <Board id="ss" marks={marks} t={t} p={p} hand={hero} />;
};

export const SKETCH_LOOKS = [SKETCH_NOTE];
export const SKETCH_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'sketch-note/draw-explain': DrawExplain,
  'sketch-note/arrow-chain': ArrowChain,
  'sketch-note/circle-it': CircleIt,
  'sketch-note/split-board': SplitBoard,
};
