// Manga Action signature scenes: a black-and-white manga page that moves. A drawn heroine (inked contour, solid black
// hair with paper highlights, dot-tone shading, expressive eyes) acts in panels that ink in left to right on the beat;
// the one red is her ball and the marks that point at it. Lettering is slammed (sound effects) or boxed (narration),
// lines boil about ten times a second, drawings never do. A channel can pass its own drawing as `hero` (a keyed
// cut-out); it is printed in ink grey in the hero's place. For a real performance pass one drawing per moment as
// `images`, in this order: ready, wind-up, release, follow-through, seated, face close-up (any missing one uses `hero`).
// Draw her ball red in the pictures: the red prints in the palette's spot colour through the ink grade.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, HeroImage, back, clamp, easeOut, inOut, lerp, rnd, useT, usePalette, type Palette, type SceneProps } from './shared.tsx';
import { MANGA_ACTION } from './worlds.tsx';
import { measureText } from '@remotion/layout-utils';
import { BOOK, DISPLAY, blob, fit, glyphs, isIndic, wrapWords } from './type.ts';

// ---------------------------------------------------------------- tones, panels, lettering

/** Dot tones (light, mid, dark), speed-line hatch and a dot gradient; every manga svg carries these. */
const Tones: React.FC<{ p: Palette }> = ({ p }) => (
  <defs>
    {([['ma-t1', 1.7], ['ma-t2', 2.6], ['ma-t3', 3.7]] as const).map(([id, r]) => (
      <pattern key={id} id={id} width={11} height={11} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={11} height={11} fill={p.paper} /><circle cx={5.5} cy={5.5} r={r} fill={p.ink} /></pattern>))}
    <pattern id="ma-red" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={10} height={10} fill={p.accent} /><circle cx={5} cy={5} r={2.2} fill="#9e1d0c" /></pattern>
    <pattern id="ma-hatch" width={14} height={14} patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width={14} height={14} fill={p.paper} /><rect width={14} height={3} fill={p.ink} /></pattern>
  </defs>
);

const boil = (t: number) => Math.floor(t * 10);
/** A panel: a quad (4 points), ink border with mitred corners, content clipped; inks in by a wipe from the left. */
const Panel: React.FC<{ id: string; pts: number[][]; t: number; on: number; p: Palette; children?: React.ReactNode; border?: number; flash?: boolean }> = ({ id, pts, t, on, p, children, border = 10, flash = true }) => {
  if (t < on) return null;
  const minX = Math.min(...pts.map((q) => q[0])), maxX = Math.max(...pts.map((q) => q[0]));
  const wipe = minX + (maxX - minX + 40) * easeOut((t - on) / 0.18), d = `M ${pts.map((q) => q.join(' ')).join(' L ')} Z`;
  const slam = (1 - back((t - on) / 0.22)) * -50;
  return (
    <g>
      <defs><clipPath id={`${id}-c`}><path d={d} /></clipPath><clipPath id={`${id}-w`}><rect x={-100} y={-100} width={wipe + 100} height={H + 200} /></clipPath></defs>
      <g clipPath={`url(#${id}-w)`}>
        <path d={d} fill={p.paper} />
        <g clipPath={`url(#${id}-c)`}><g transform={`translate(${slam} 0)`}>{children}</g>
          {flash && t - on < 0.12 && <path d={d} fill={p.paper} opacity={1 - (t - on) / 0.12} />}</g>
        <path d={d} fill="none" stroke={p.ink} strokeWidth={border} strokeLinejoin="miter" />
      </g>
    </g>
  );
};

/** Speed lines across a box at angle `a` (deg), boiling; dense near the middle band, clear in the centre band if `gap`. */
const Speed: React.FC<{ x: number; y: number; w: number; h: number; a?: number; t: number; p: Palette; n?: number; gap?: number }> = ({ x, y, w, h, a = 0, t, p, n = 46, gap = 0 }) => {
  const s = boil(t);
  return <g transform={`translate(${x + w / 2} ${y + h / 2}) rotate(${a})`}>{Array.from({ length: n }, (_, i) => {
    const yy = (i / n - 0.5) * h * 1.3 + (rnd(i + s * 3) - 0.5) * 10; if (Math.abs(yy) < gap) return null;
    const len = w * (0.4 + rnd(i * 7 + s) * 0.8), x0 = -w * 0.75 + rnd(i * 3 + s) * w * 0.5, th = 2 + rnd(i * 5) * 6;
    return <path key={i} d={`M ${x0} ${yy - th / 2} L ${x0 + len} ${yy} L ${x0} ${yy + th / 2} Z`} fill={p.ink} />; })}</g>;
};

/** Focus lines from the frame toward a clear centre (cx, cy) with a clear radius r. */
const Focus: React.FC<{ cx: number; cy: number; r: number; t: number; p: Palette; n?: number; R?: number }> = ({ cx, cy, r, t, p, n = 120, R = 1400 }) => {
  const s = boil(t);
  return <g>{Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + rnd(i + s * 5) * 0.03, w = 0.006 + rnd(i * 3 + s) * 0.014, rr = r * (1 + rnd(i * 5 + s) * 0.5);
    return <polygon key={i} points={`${cx + Math.cos(a - w) * R},${cy + Math.sin(a - w) * R} ${cx + Math.cos(a + w) * R},${cy + Math.sin(a + w) * R} ${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`} fill={p.ink} />; })}</g>;
};

/** A sound effect slammed one letter (or Indic syllable) at a time: ink outline, wide paper stroke, ink fill. */
const Slam: React.FC<{ text: string; x: number; y: number; size: number; t: number; on: number; p: Palette; rot?: number; red?: boolean }> = ({ text, x, y, size, t, on, p, rot = -8, red }) => {
  // Latin slams letter by letter on a fixed advance. Telugu syllables differ too much in width for a fixed advance (it
  // left gaps inside words and ran others together), so Indic slams a whole word at a time, each at its measured width.
  const ind = isIndic(text), s = boil(t);
  const parts = ind ? text.split(' ').filter(Boolean) : [...text];
  const xs = ind ? (() => { const ws = parts.map((w) => measureText({ text: w, fontFamily: DISPLAY, fontWeight: '700', fontSize: size }).width), gap = size * 0.3; let cx = 0;
    return ws.map((w) => { const m = cx + w / 2; cx += w + gap; return m; }); })() : parts.map((_, i) => i * size * 0.56);
  return <g transform={`translate(${x} ${y}) rotate(${rot})`}>{parts.map((c, i) => {
    const u = (t - on - i * (ind ? 0.14 : 0.07)) / 0.16; if (u <= 0) return null;
    const k = 1 + 0.5 * (1 - back(u)), jx = (rnd(i + s) - 0.5) * 4, jy = (rnd(i * 3 + s) - 0.5) * 4, r = (rnd(i * 11) - 0.5) * (ind ? 6 : 14);
    return <g key={i} transform={`translate(${xs[i] + jx} ${(i % 2 ? -size * 0.08 : 0) + jy}) rotate(${r}) scale(${k})`}>
      {[[p.ink, size * 0.3], [p.paper, size * 0.17]].map(([c2, sw], j) => <text key={j} textAnchor="middle" dominantBaseline="central" fontFamily={DISPLAY} fontWeight={isIndic(text) ? 700 : 400} fontSize={size} stroke={c2 as string} strokeWidth={sw as number} strokeLinejoin="round" fill={c2 as string}>{c}</text>)}
      <text textAnchor="middle" dominantBaseline="central" fontFamily={DISPLAY} fontWeight={isIndic(text) ? 700 : 400} fontSize={size} fill={red ? p.accent : p.ink}>{c}</text>
    </g>; })}</g>;
};

/** A slammed title that never shrinks past what reads: one line while it fits at 72 px or more, else broken by words
 *  into two or three stacked lines (each slammed a beat after the last), so a long or Telugu title stays a shout. */
const SlamFit: React.FC<{ text: string; x: number; y: number; big: number; max: number; t: number; on: number; p: Palette; rot?: number; red?: boolean }> = ({ text, x, y, big, max, on, ...rest }) => {
  // k matches Slam's letter advance (Latin 0.56 em plus the scale-in, Indic 0.95 em), and the width is held inside the
  // frame from x, so a wrapped line never runs off the right edge
  const k = isIndic(text) ? 0.92 : 0.7, room = Math.min(max, (W - 90 - x) * (isIndic(text) ? 1 : 0.7 / 0.56)), one = fit(text, big, room, k);
  let lines = [text], size = one;
  if (one < 72 && text.includes(' ')) for (const n of [2, 3]) {
    const ls = wrapWords(text, Math.ceil(glyphs(text) / n) + 1), sz = Math.min(...ls.map((l) => fit(l, big, room, k)));
    if (sz > size) { lines = ls; size = sz; } if (sz >= 72) break;
  }
  const lead = size * (isIndic(text) ? 1.62 : 1.08), half = (lines.length - 1) / 2 * lead;
  // the slam is rotated, so a line's far end rises by its width x sin(rot): the block sits low enough to keep it in frame
  const w = Math.max(...lines.map((l) => glyphs(l))) * size * (isIndic(text) ? 1.12 : 0.56), lift = Math.max(0, Math.sin((-(rest.rot ?? -8) * Math.PI) / 180) * w);
  const cy = clamp(y, 70 + half + size * 0.7 + (lines.length > 1 ? lift : 0), H - 90 - half - size * 0.7);
  return <>{lines.map((l, i) => <Slam key={i} text={l} x={x} y={cy + (i - (lines.length - 1) / 2) * lead} size={size} on={on + i * 0.15} {...rest} />)}</>;
};

/** A narration box: paper, ink border, offset ink shadow, typed on. */
const Narr: React.FC<{ text: string; x: number; y: number; t: number; on: number; p: Palette; size?: number; max?: number }> = ({ text, x, y, t, on, p, size = 44, max = 700 }) => {
  if (t < on) return null;
  const k = isIndic(text) ? 0.82 : 0.58, lines = wrapWords(text, Math.floor((max - 50) / (size * k))), w = Math.min(max, Math.max(...lines.map(glyphs)) * size * k + 54), h = lines.length * size * 1.25 + 34;
  const wipe = clamp((t - on) / 0.25);
  return <g transform={`translate(${x} ${y})`}>
    <rect x={12} y={12} width={w} height={h} fill={p.ink} /><rect width={w} height={h} fill={p.paper} stroke={p.ink} strokeWidth={6} />
    <g style={{ clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }}>{lines.map((l, i) => <text key={i} x={26} y={17 + size * (1 + i * 1.25) - size * 0.12} fontFamily={BOOK} fontWeight={700} fontSize={size} fill={p.ink}>{l}</text>)}</g>
  </g>;
};

// ---------------------------------------------------------------- the heroine

type Expr = 'fierce' | 'shout' | 'calm' | 'smile';
/** Her head in three-quarter view facing right, about 300 units from crown to chin; (0, 0) is mid-face. */
const Head: React.FC<{ p: Palette; expr: Expr; look?: number }> = ({ p, expr, look = 0 }) => {
  const L = { stroke: p.ink, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const fierce = expr === 'fierce' || expr === 'shout', closed = expr === 'calm';
  const eye = (cx: number, sx: number, near: boolean) => (
    <g transform={`translate(${cx} -4) scale(${sx} 1)`}>
      {closed ? <path d="M -30 4 Q 0 22 30 2" fill="none" {...L} strokeWidth={7} /> : <>
        <path d={fierce ? 'M -32 -10 Q 0 -26 34 -16 L 36 -8 Q 0 -18 -30 -2 Z' : 'M -32 -16 Q 0 -34 34 -18 L 36 -10 Q 0 -26 -30 -8 Z'} fill={p.ink} />
        <ellipse cx={4 + look * 8} cy={fierce ? 6 : 4} rx={15} ry={fierce ? 15 : 20} fill={p.ink} />
        <circle cx={-2 + look * 8} cy={fierce ? 0 : -4} r={6} fill={p.paper} />{near && <circle cx={10 + look * 8} cy={12} r={2.6} fill={p.paper} />}
        <path d="M -22 24 Q 2 30 26 22" fill="none" {...L} strokeWidth={3.5} />
        <path d={fierce ? 'M -34 -6 L -42 -12' : 'M -34 -12 L -42 -20'} {...L} strokeWidth={4} />
      </>}
    </g>
  );
  const mouth = { fierce: <path d="M 30 86 Q 48 80 66 88" fill="none" {...L} strokeWidth={5} />,
    shout: <><path d="M 24 72 Q 48 64 74 74 Q 68 114 46 116 Q 28 108 24 72 Z" fill={p.ink} {...L} strokeWidth={4} /><path d="M 30 74 Q 48 70 68 76 L 66 84 Q 48 79 31 82 Z" fill={p.paper} /><path d="M 38 104 Q 48 98 60 104 Q 52 112 40 108 Z" fill="url(#ma-t3)" /></>,
    calm: <path d="M 34 88 Q 48 93 60 87" fill="none" {...L} strokeWidth={4} />,
    smile: <path d="M 26 80 Q 46 100 68 80" fill="none" {...L} strokeWidth={5} /> }[expr];
  return (
    <g>
      {/* plaits and back hair, behind everything */}
      <path d="M -70 -100 C -150 -60 -150 60 -118 120 L -80 96 C -100 40 -96 -30 -60 -80 Z" fill={p.ink} />
      {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={-116 + i * 3} cy={150 + i * 46} rx={24 - i * 2} ry={28} fill={p.ink} stroke={p.paper} strokeWidth={3} />)}
      <path d="M -110 370 l -14 30 l 24 -6 l 16 22 l 0 -34 Z" fill={p.ink} />
      {/* neck */}
      <path d="M -36 90 L -40 190 L 46 190 L 40 110" fill={p.paper} {...L} strokeWidth={6} />
      <path d="M -36 120 Q 0 150 40 128 L 40 150 Q 0 168 -38 150 Z" fill="url(#ma-t2)" />
      {/* face */}
      <path d="M -82 -70 C -92 10 -72 66 -30 104 C 0 126 22 134 46 126 C 76 104 98 56 104 4 C 106 -40 100 -78 92 -100 L -82 -100 Z" fill={p.paper} {...L} strokeWidth={7} />
      <path d="M 84 -20 C 100 30 92 70 70 100 C 82 64 88 30 84 -20 Z" fill="url(#ma-t1)" />
      {/* ear */}
      <ellipse cx={-84} cy={12} rx={17} ry={28} fill={p.paper} {...L} strokeWidth={6} /><path d="M -86 0 Q -76 12 -86 26" fill="none" {...L} strokeWidth={3.5} />
      {eye(-14, 1, true)}{eye(66, 0.62, false)}
      {/* brows */}
      <path d={fierce ? 'M -48 -52 Q -16 -54 22 -38 L 20 -30 Q -16 -44 -46 -44 Z' : expr === 'calm' ? 'M -46 -50 Q -14 -62 18 -52 L 18 -46 Q -14 -54 -44 -44 Z' : 'M -46 -56 Q -14 -68 20 -56 L 20 -50 Q -14 -60 -44 -50 Z'} fill={p.ink} />
      <path d={fierce ? 'M 44 -36 Q 66 -46 88 -48 L 88 -42 Q 66 -40 46 -30 Z' : 'M 46 -50 Q 68 -60 88 -54 L 88 -48 Q 68 -52 48 -44 Z'} fill={p.ink} />
      <path d="M 84 30 L 94 48 L 82 52" fill="none" {...L} strokeWidth={4} />
      {mouth}
      {[0, 1, 2].map((i) => <path key={i} d={`M ${-50 + i * 13} 44 l 9 -12`} {...L} strokeWidth={3} />)}
      {/* hair: crown mass and jagged bangs with paper highlights */}
      <path d="M -118 -30 C -132 -140 -60 -192 10 -188 C 92 -186 138 -128 116 -30 C 110 -50 104 -60 98 -70 Q 102 -40 92 -12 Q 86 -50 70 -78 Q 70 -46 52 -20 Q 50 -60 32 -86 Q 26 -50 6 -24 Q 8 -62 -8 -90 Q -20 -52 -42 -32 Q -36 -66 -46 -90 Q -64 -56 -84 -38 Q -80 -60 -86 -76 Q -96 -40 -104 -8 Z" fill={p.ink} />
      {[[-70, -150, -20, -164], [-6, -166, 44, -160], [58, -152, 92, -128]].map(([a, b, c, d], i) => <path key={i} d={`M ${a} ${b} Q ${(a + c) / 2} ${b - 10} ${c} ${d}`} fill="none" stroke={p.paper} strokeWidth={6} strokeLinecap="round" />)}
      {[[-40, -120, -20, -104], [20, -128, 34, -112]].map(([a, b, c, d], i) => <path key={i} d={`M ${a} ${b} L ${c} ${d}`} stroke={p.paper} strokeWidth={4} strokeLinecap="round" />)}
      {[[-44, -150, -30, -96], [6, -160, 12, -110], [58, -148, 50, -100], [-86, -120, -70, -80]].map(([a, b, c, d], i) => <path key={`s${i}`} d={`M ${a} ${b} Q ${(a + c) / 2 + 8} ${(b + d) / 2} ${c} ${d}`} fill="none" stroke={p.paper} strokeWidth={2.5} strokeLinecap="round" opacity={0.8} />)}
    </g>
  );
};

/** A pose: absolute segment angles in degrees (0 = down, 90 = forward/right, 180 = up). Near (throwing) arm first. */
type Pose = { lean: number; head: number; ua: [number, number]; fa: [number, number]; th: [number, number]; sh: [number, number]; expr: Expr; ball: 'hand' | 'gone' | 'lap' };
const Q = (lean: number, head: number, ua: [number, number], fa: [number, number], th: [number, number], sh: [number, number], expr: Expr, ball: Pose['ball'] = 'hand'): Pose => ({ lean, head, ua, fa, th, sh, expr, ball });
/** The throw, in eight moments: ready, run, gather, coil, load, release, follow, done. */
const THROW: Pose[] = [
  Q(0, 4, [22, 6], [148, 136], [6, -6], [0, -2], 'smile'),
  Q(14, 0, [-46, 56], [30, 128], [56, -28], [-12, -64], 'fierce'),
  Q(6, -4, [-20, 110], [-60, 150], [40, -10], [10, -20], 'fierce'),
  Q(-12, -6, [-112, 118], [-150, 136], [28, -26], [6, -6], 'fierce'),
  Q(-6, -8, [-160, 96], [-200, 70], [46, -32], [0, -18], 'shout'),
  Q(24, 6, [104, -40], [92, -10], [56, -44], [2, -40], 'shout', 'gone'),
  Q(40, 10, [44, -80], [-6, -40], [62, -56], [4, -20], 'fierce', 'gone'),
  Q(10, 4, [8, -30], [-4, -10], [20, -16], [4, -6], 'smile', 'gone'),
];
/** Which of the channel's drawings plays a moment: `images` in the order ready, wind-up, release, follow-through, seated, face. */
const ART = ['ready', 'windup', 'release', 'follow', 'sit', 'face'] as const;
const artFor = (images: string[] | undefined, hero: string | undefined, m: (typeof ART)[number]) => images?.[ART.indexOf(m)] || hero;
/** The moment of the throw that pose k (0-7 of THROW) shows. */
const throwArt = (k: number) => (k <= 1 ? 'ready' : k <= 4 ? 'windup' : k === 5 ? 'release' : 'follow') as (typeof ART)[number];
const SIT = Q(8, 20, [42, 30], [96, 90], [96, 102], [6, 2], 'calm', 'lap');

const dir = (deg: number) => { const r = (deg * Math.PI) / 180; return [Math.sin(r), Math.cos(r)]; };
/** A capsule from a to b (radii from widths), paper or tone fill, ink outline. */
const capD = (a: number[], b: number[], wa: number, wb: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, ra = wa / 2, rb = wb / 2;
  return `M ${a[0] + nx * ra} ${a[1] + ny * ra} L ${b[0] + nx * rb} ${b[1] + ny * rb} A ${rb} ${rb} 0 0 0 ${b[0] - nx * rb} ${b[1] - ny * rb} L ${a[0] - nx * ra} ${a[1] - ny * ra} A ${ra} ${ra} 0 0 0 ${a[0] + nx * ra} ${a[1] + ny * ra} Z`;
};
/** Several shapes as one inked form: one outer contour (no seams where they join), then the fill. */
const Form: React.FC<{ ds: string[]; fill: string; p: Palette; sw?: number }> = ({ ds, fill, p, sw = 7 }) => (
  <g>{ds.map((d, i) => <path key={i} d={d} fill={p.ink} stroke={p.ink} strokeWidth={sw * 2} strokeLinejoin="round" />)}{ds.map((d, i) => <path key={`f${i}`} d={d} fill={fill} />)}</g>
);

/** The red ball (the one spot colour) with its seam. */
const Ball: React.FC<{ x: number; y: number; r: number; p: Palette; streak?: number; /** seam turn, degrees */ spin?: number }> = ({ x, y, r, p, streak = 0, spin = 0 }) => (
  <g>
    {streak > 0 && [0, 1, 2].map((i) => <path key={i} d={`M ${x - r * 0.3} ${y - r * 0.7 + i * r * 0.7} L ${x - r * 0.3 - streak * (0.6 + 0.2 * i)} ${y - r * 0.5 + i * r * 0.5}`} stroke={p.accent} strokeWidth={r * 0.22} strokeLinecap="round" opacity={0.85} />)}
    <circle cx={x} cy={y} r={r} fill={p.accent} stroke={p.ink} strokeWidth={Math.max(4, r * 0.12)} />
    <path d={`M ${x - r * 0.35} ${y - r * 0.92} Q ${x + r * 0.25} ${y} ${x - r * 0.35} ${y + r * 0.92}`} fill="none" stroke={p.paper} strokeWidth={r * 0.1} strokeDasharray={`${r * 0.12} ${r * 0.1}`} transform={spin ? `rotate(${spin % 360} ${x} ${y})` : undefined} />
    <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.2} fill={p.paper} opacity={0.9} />
  </g>
);

/** The heroine, feet on y (unless seated), h = standing height. Returns the hand point via `onHand` for the ball. */
const Girl: React.FC<{ x: number; y: number; h: number; pose: Pose; p: Palette; id: string; seat?: number; hero?: string }> = ({ x, y, h, pose, p, id, seat = 0, hero }) => {
  // a drawing stands on y (feet at the bottom of its box); seated, it sits on y and its feet reach the ground below
  if (hero) return seat ? <HeroImage href={hero} x={x - h * 0.42} y={y - h * 0.5} w={h * 0.84} h={h * 0.9} treat="mono" spot={p.accent} id={`${id}-hero`} align="xMidYMax" />
    : <HeroImage href={hero} x={x - h * 0.55} y={y - h} w={h * 1.1} h={h} treat="mono" spot={p.accent} id={`${id}-hero`} align="xMidYMax" />;
  const u = h / 7.4, thigh = 1.95 * u, shin = 1.9 * u, ua = 1.35 * u, fa = 1.25 * u, T = 2.35 * u, front = 0.35;
  const legs = [0, 1].map((k) => { const k1 = dir(pose.th[k]), k2 = dir(pose.sh[k]); const knee = [k1[0] * thigh, k1[1] * thigh]; return { knee, ank: [knee[0] + k2[0] * shin, knee[1] + k2[1] * shin] }; });
  const low = seat ? seat : Math.max(...legs.map((l) => l.ank[1])) + 0.2 * u, pel = [0, -low];
  const hipW = 0.3 * u * front, lg = legs.map((l, k) => ({ hip: [pel[0] + (k ? -hipW : hipW), pel[1]], knee: [pel[0] + l.knee[0] + (k ? -hipW : hipW), pel[1] + l.knee[1]], ank: [pel[0] + l.ank[0] + (k ? -hipW : hipW), pel[1] + l.ank[1]] }));
  const sp = dir(180 - pose.lean), neck = [pel[0] + sp[0] * T, pel[1] + sp[1] * T], shC = [pel[0] + sp[0] * T * 0.86, pel[1] + sp[1] * T * 0.86];
  const arms = [0, 1].map((k) => { const s0 = [shC[0] + (k ? -0.7 : 0.62) * u * front * 2, shC[1] + (k ? -0.05 : 0.05) * u]; const a1 = dir(pose.ua[k]), a2 = dir(pose.fa[k]); const el = [s0[0] + a1[0] * ua, s0[1] + a1[1] * ua]; const hand = [el[0] + a2[0] * fa, el[1] + a2[1] * fa]; return { s0, el, hand, a2 }; });
  const rot = (px: number, py: number): [number, number] => { const c = Math.cos((pose.lean * Math.PI) / 180), s = Math.sin((pose.lean * Math.PI) / 180); return [pel[0] + px * c + py * s, pel[1] + px * s - py * c]; };
  const torso = blob([rot(0.45 * u, T * 0.98), rot(0.86 * u, T * 0.8), rot(0.64 * u, T * 0.36), rot(0.7 * u, 0), rot(-0.62 * u, -0.05 * u), rot(-0.6 * u, T * 0.4), rot(-0.82 * u, T * 0.84), rot(-0.36 * u, T * 1.0)]);
  const skirtD = blob([rot(0.62 * u, T * 0.1), rot(0.9 * u, -0.9 * u), rot(0.2 * u, -1.05 * u), rot(-0.9 * u, -0.85 * u), rot(-0.62 * u, T * 0.1)]);
  const hs = (1.32 * u) / 300, hd = dir(180 - pose.lean - pose.head * 0.6), head = [neck[0] + hd[0] * 0.62 * u, neck[1] + hd[1] * 0.62 * u];
  const arm = (k: number) => { const A = arms[k], sl = [A.s0[0] + (A.el[0] - A.s0[0]) * 0.62, A.s0[1] + (A.el[1] - A.s0[1]) * 0.62];
    return <g key={`a${k}`}><Form ds={[capD(A.s0, A.el, 0.4 * u, 0.33 * u), capD(A.el, A.hand, 0.33 * u, 0.26 * u)]} fill={k ? 'url(#ma-t1)' : p.paper} p={p} />
      <Form ds={[capD(A.s0, sl, 0.62 * u, 0.56 * u)]} fill={k ? 'url(#ma-t1)' : p.paper} p={p} sw={6} />
      <path d={`M ${sl[0] - 0.1 * u} ${sl[1]} l ${0.1 * u} ${-0.2 * u}`} stroke={p.ink} strokeWidth={3} />
      <g transform={`translate(${A.hand[0] + A.a2[0] * 0.18 * u} ${A.hand[1] + A.a2[1] * 0.18 * u}) rotate(${-Math.atan2(A.a2[0], A.a2[1]) * 180 / Math.PI})`}>
        <rect x={-0.24 * u} y={-0.16 * u} width={0.48 * u} height={0.46 * u} rx={0.18 * u} fill={p.paper} stroke={p.ink} strokeWidth={6} />
        <path d={`M ${-0.12 * u} ${0.28 * u} L ${-0.12 * u} ${0.14 * u} M ${0.04 * u} ${0.3 * u} L ${0.04 * u} ${0.14 * u}`} stroke={p.ink} strokeWidth={3.5} strokeLinecap="round" />
      </g></g>; };
  const leg = (k: number) => { const l = lg[k], fw = dir(pose.sh[k] - 90 > -180 ? 90 : 90);
    return <g key={`l${k}`}><Form ds={[capD(l.hip, l.knee, 0.6 * u, 0.42 * u), capD(l.knee, l.ank, 0.42 * u, 0.3 * u)]} fill={k ? 'url(#ma-t1)' : p.paper} p={p} />
      <path d={`M ${l.knee[0] - 0.08 * u} ${l.knee[1] - 0.02 * u} q ${0.1 * u} ${0.08 * u} ${0.18 * u} 0`} fill="none" stroke={p.ink} strokeWidth={3} />
      <path d={`M ${l.ank[0] - 0.22 * u} ${l.ank[1] - 0.2 * u} L ${l.ank[0] + 0.26 * u} ${l.ank[1] - 0.24 * u} Q ${l.ank[0] + 0.72 * u * fw[0]} ${l.ank[1] - 0.05 * u} ${l.ank[0] + 0.72 * u} ${l.ank[1] + 0.16 * u} L ${l.ank[0] - 0.24 * u} ${l.ank[1] + 0.16 * u} Z`} fill={p.ink} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M ${l.ank[0] - 0.22 * u} ${l.ank[1] + 0.08 * u} L ${l.ank[0] + 0.66 * u} ${l.ank[1] + 0.08 * u}`} stroke={p.paper} strokeWidth={4} />
      <path d={`M ${l.ank[0] - 0.2 * u} ${l.ank[1] - 0.32 * u} L ${l.ank[0] + 0.22 * u} ${l.ank[1] - 0.32 * u}`} stroke={p.ink} strokeWidth={10} /></g>; };
  const hand0 = arms[0].hand;
  return (
    <g transform={`translate(${x} ${y})`}>
      {arm(1)}{leg(1)}
      <path d={skirtD} fill="url(#ma-t2)" stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      {[0.25, -0.1, -0.45].map((f, i) => <path key={i} d={`M ${rot(f * u, T * 0.05).join(' ')} L ${rot(f * u * 1.6, -0.95 * u).join(' ')}`} stroke={p.ink} strokeWidth={3.5} />)}
      {leg(0)}
      <path d={torso} fill={p.paper} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" />
      <defs><clipPath id={`${id}-tor`}><path d={torso} /></clipPath></defs>
      <g clipPath={`url(#${id}-tor)`}><path d={`M ${rot(-0.2 * u, T * 1.1).join(' ')} L ${rot(-0.9 * u, T * 1.1).join(' ')} L ${rot(-0.9 * u, -0.2 * u).join(' ')} L ${rot(-0.1 * u, -0.2 * u).join(' ')} Z`} fill="url(#ma-t1)" /></g>
      <path d={`M ${rot(0.05 * u, T * 0.92).join(' ')} L ${rot(0.2 * u, T * 0.5).join(' ')} L ${rot(0.32 * u, T * 0.92).join(' ')} Z`} fill={p.ink} />
      <path d={`M ${rot(-0.25 * u, T * 1.0).join(' ')} L ${rot(0.18 * u, T * 0.8).join(' ')} L ${rot(0.5 * u, T * 1.02).join(' ')}`} fill="none" stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <g transform={`translate(${head[0]} ${head[1]}) rotate(${pose.lean * 0.6 + pose.head}) scale(${hs})`}><g transform="translate(0 -40)"><Head p={p} expr={pose.expr} /></g></g>
      {arm(0)}
      {pose.ball === 'hand' && <Ball x={hand0[0] + arms[0].a2[0] * 0.4 * u} y={hand0[1] + arms[0].a2[1] * 0.4 * u} r={0.3 * u} p={p} />}
      {pose.ball === 'lap' && <Ball x={hand0[0] + arms[0].a2[0] * 0.3 * u} y={hand0[1] - 0.32 * u} r={0.3 * u} p={p} />}
    </g>
  );
};

/** The page: warm paper with the panels on it. */
const Page: React.FC<{ p: Palette; children?: React.ReactNode; push?: number; cx?: number; cy?: number }> = ({ p, children, push = 1, cx = W / 2, cy = H / 2 }) => (
  <AbsoluteFill style={{ background: p.ground }}>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
      <Tones p={p} />
      <g transform={`translate(${W / 2} ${H / 2}) scale(${push}) translate(${-cx} ${-cy})`}>{children}</g>
    </svg>
  </AbsoluteFill>
);
const Ground: React.FC<{ y: number; p: Palette }> = ({ y, p }) => <><rect x={-200} y={y} width={W + 400} height={600} fill="url(#ma-t1)" /><path d={`M -200 ${y} L ${W + 200} ${y}`} stroke={p.ink} strokeWidth={6} /></>;

// ---------------------------------------------------------------- scenes

/** One panel splits 1, 2, 4, 8 on consecutive beats; each cell is one moment of the throw, with a flash per new cell. */
const PanelBurst: React.FC<SceneProps> = ({ palette, at = 0, title = 'SWISH', sub = 'One throw, eight moments', values = [0.55], hero, images }) => {
  const t = useT(at), p = usePalette(MANGA_ACTION, palette), beat = values[0] ?? 0.55;
  const X0 = 90, Y0 = 175, X1 = 1830, Y1 = 1000, g = 22;
  const step = t < 0.3 + beat ? 0 : t < 0.3 + beat * 2 ? 1 : t < 0.3 + beat * 3 ? 2 : 3, n = [1, 2, 4, 8][step], cols = [1, 2, 2, 4][step], rows = n / cols;
  const cw = (X1 - X0 - g * (cols - 1)) / cols, ch = (Y1 - Y0 - g * (rows - 1)) / rows, on = step === 0 ? 0 : 0.3 + beat * step;
  // after the ball is out of the page, the hold keeps going: the page leans in toward the last cell while the ball keeps
  // coming at the reader, spinning, so the last seconds read as follow-through rather than a still
  const landed = 0.3 + beat * 3 + 0.45 + 8 * 0.125 + 0.55, hold = inOut(clamp((t - landed) / 2.2));
  const push = 1 + 0.01 * t + 0.07 * hold, pcx = lerp(W / 2, 1090, hold), pcy = lerp(H / 2, 575, hold);
  // the narration box is pinned to the frame, not the page, so the lean never crops it
  const pin = (sx: number, sy: number) => [pcx + (sx - W / 2) / push, pcy + (sy - H / 2) / push] as const, [nx, ny] = pin(X0, 62);
  return (
    <Page p={p} push={push} cx={pcx} cy={pcy}>
      {Array.from({ length: n }, (_, i) => {
        const c = i % cols, r = Math.floor(i / cols), x = X0 + c * (cw + g), y = Y0 + r * (ch + g), sl = cols > 1 ? 14 : 0;
        const k = n === 1 ? 0 : Math.round((i * 7) / (n - 1)), pose = THROW[k], fresh = step > 0 && (n === 2 ? i === 1 : i % 2 === 1 || n === 2);
        // the drawn figures carry their own margin, so they are drawn past the panel height and the panel crops them
        const fh = Math.min(ch * 0.95, cw * 1.4), gy = y + ch * 0.965;
        return <Panel key={`${n}-${i}`} id={`pb${n}-${i}`} t={t} on={fresh ? on + 0.05 * (i % cols) : on - 0.001} p={p} flash={fresh}
          pts={[[x + (c ? sl : 0), y], [x + cw + (c < cols - 1 ? sl : 0), y], [x + cw - (c < cols - 1 ? sl : 0), y + ch], [x - (c ? sl : 0), y + ch]]}>
          {k >= 5 && <Speed x={x} y={y} w={cw} h={ch} a={-8} t={t} p={p} n={30} gap={ch * 0.3} />}
          <Ground y={gy} p={p} />
          <Girl x={x + cw * (k >= 5 ? 0.36 : 0.45)} y={gy} h={fh} pose={pose} p={p} id={`pb${n}-${i}g`} hero={artFor(images, hero, throwArt(k))} />
          {k >= 5 && !(n === 8 && i === 7 && t >= 0.3 + beat * 3 + 0.45 + 1) && <Ball x={x + cw * (0.62 + (k - 5) * 0.12)} y={y + ch * 0.4} r={Math.max(16, fh * 0.045)} p={p} streak={cw * 0.25} />}
        </Panel>;
      })}
      {/* once all eight are in, the eye is led through them: an ink frame steps cell to cell in reading order like a
          flipbook (8 a second), and on the last cell the ball breaks its panel border and comes up out of the page at the reader */}
      {step === 3 && (() => {
        const t3 = 0.3 + beat * 3 + 0.45, h = Math.floor((t - t3) / 0.125); if (h < 0) return null;
        const c8 = (X1 - X0 - g * 3) / 4, r8 = (Y1 - Y0 - g) / 2, cell = (i: number) => [X0 + (i % 4) * (c8 + g), Y0 + Math.floor(i / 4) * (r8 + g)] as const;
        const out = clamp((t - t3 - 8 * 0.125) / 0.55), [lx, ly] = cell(7), fh = Math.min(r8 * 0.95, c8 * 1.4);
        const bx0 = lx + c8 * 0.98, by0 = ly + r8 * 0.4, bx = lerp(lerp(bx0, W - 230, easeOut(out)), W - 330, hold), by = lerp(lerp(by0, 105, easeOut(out)), 215, hold);
        const br = Math.max(16, fh * 0.045) * lerp(1, 3.2, easeOut(out)) * lerp(1, 1.5, hold), spin = Math.max(0, t - t3 - 8 * 0.125) * 540;
        return <g>
          {h < 8 && (() => { const [x, y] = cell(h); return <rect x={x - 6} y={y - 6} width={c8 + 12} height={r8 + 12} fill="none" stroke={p.accent} strokeWidth={10} />; })()}
          {out > 0 && <Ball x={bx} y={by} r={br} p={p} spin={spin} streak={lerp(lerp(260, 120, out), 200, hold) * (0.85 + 0.15 * Math.sin(t * 30))} />}
        </g>;
      })()}
      <Narr text={sub} x={nx} y={ny} t={t} on={0.3 + beat * 3 + 0.3} p={p} size={44 / push} max={700 / push} />
      <SlamFit text={title} x={1320} y={Y1 - 120} big={150} max={700} t={t} on={0.3 + beat * 3 + 0.15} p={p} />
    </Page>
  );
};

/** Three panels, ready then action then close-up, each closer than the last, opening left to right on the beat. */
const AnticipationThree: React.FC<SceneProps> = ({ palette, at = 0, title = 'NOW!', sub = 'One second before the throw', values = [0.2, 1.3, 2.4], hero, images }) => {
  const t = useT(at), p = usePalette(MANGA_ACTION, palette), [a, b, c] = [values[0] ?? 0.2, values[1] ?? 1.3, values[2] ?? 2.4], face = images?.[ART.indexOf('face')];
  return (
    <Page p={p}>
      <Panel id="at1" t={t} on={a} p={p} pts={[[70, 60], [930, 60], [900, 520], [70, 520]]}>
        <rect x={70} y={60} width={900} height={470} fill="url(#ma-t1)" opacity={0.5} />
        <Ground y={480} p={p} />
        <Girl x={300} y={480} h={400} pose={THROW[0]} p={p} id="at1g" hero={artFor(images, hero, 'ready')} />
        <Narr text={sub} x={470} y={96} t={t} on={a + 0.3} p={p} size={42} max={400} />
      </Panel>
      <Panel id="at2" t={t} on={b} p={p} pts={[[960, 60], [1850, 60], [1850, 520], [930, 520]]}>
        <Speed x={930} y={60} w={920} h={460} a={-12} t={t} p={p} n={56} gap={40} />
        <Girl x={1200} y={545} h={470} pose={THROW[5]} p={p} id="at2g" hero={artFor(images, hero, 'release')} />
        <Ball x={1700} y={200} r={36} p={p} streak={240} />
      </Panel>
      <Panel id="at3" t={t} on={c} p={p} pts={[[70, 550], [1850, 550], [1850, 1020], [70, 1020]]}>
        <Focus cx={760} cy={780} r={330} t={t} p={p} />
        {face ? <g transform={`translate(660 785) scale(${1 + 0.08 * inOut((t - c) / 2.5)}) translate(-660 -785)`}>
            {/* a drawn close-up fills the panel as an eye band; the focus lines and the slam keep the right side */}
            <HeroImage href={face} x={70} y={550} w={1180} h={470} fit="slice" treat="mono" id="at3face" />
            <path d="M 1250 540 L 1250 1030" stroke={p.ink} strokeWidth={10} />
          </g>
          : <g transform={`translate(760 ${820 - 40 * easeOut((t - c) / 1.5)}) scale(${1.95 + 0.12 * inOut((t - c) / 2.5)})`}>{hero ? null : <Head p={p} expr="fierce" look={0.4} />}</g>}
        <SlamFit text={title} x={1380} y={790} big={190} max={700} t={t} on={c + 0.35} p={p} rot={-6} />
      </Panel>
    </Page>
  );
};

/** The gutters shrink to nothing and three panels become one big picture: the throw, the ball leaving in red. */
const SpreadMerge: React.FC<SceneProps> = ({ palette, at = 0, title = 'DHAAM', sub = 'Everything comes together', values = [1.9], hero, images }) => {
  const t = useT(at), p = usePalette(MANGA_ACTION, palette), m = values[0] ?? 1.9;
  const u = inOut((t - (m - 0.7)) / 0.7), gut = 34 * (1 - u), off = 1 - u;
  const cuts = [70, 650, 1250, 1850];
  const art = (k: number) => (
    <g transform={`translate(${(k - 1) * 60 * off} ${(k - 1) * -30 * off}) translate(960 540) scale(${1 + 0.12 * off}) translate(-960 -540)`}>
      <rect x={0} y={0} width={W} height={H} fill={p.paper} />
      <Focus cx={1450} cy={330} r={120} t={t} p={p} n={150} R={2200} />
      <Speed x={0} y={600} w={W} h={500} a={-14} t={t} p={p} n={30} />
      <Ground y={990} p={p} />
      <Girl x={720} y={990} h={980} pose={THROW[5]} p={p} id={`sm${k}g`} hero={artFor(images, hero, 'release')} />
      <Ball x={1450 + 30 * clamp(t - m)} y={330} r={62} p={p} streak={340} />
    </g>
  );
  return (
    <Page p={p} push={1 + 0.02 * u + 0.008 * Math.max(0, t - m)}>
      {u < 1 ? [0, 1, 2].map((k) => <Panel key={k} id={`smp${k}`} t={t} on={k * 0.25} p={p} pts={[[cuts[k] + (k ? gut / 2 : 0) + (k ? 20 : 0) * off, 60], [cuts[k + 1] - (k < 2 ? gut / 2 : 0) + (k < 2 ? 20 : 0) * off, 60], [cuts[k + 1] - (k < 2 ? gut / 2 : 0) - (k < 2 ? 20 : 0) * off, 1020], [cuts[k] + (k ? gut / 2 : 0) - (k ? 20 : 0) * off, 1020]]}>{art(k)}</Panel>)
        : <Panel id="small" t={t} on={0} p={p} flash={false} pts={[[70, 60], [1850, 60], [1850, 1020], [70, 1020]]}>{art(1)}</Panel>}
      {t > m && t - m < 0.07 && <rect width={W} height={H} fill={p.ink} />}
      <SlamFit text={title} x={1060} y={250} big={190} max={760} t={t} on={m + 0.25} p={p} rot={-7} />
      <Narr text={sub} x={110} y={860} t={t} on={m + 1.0} p={p} size={44} max={640} />
    </Page>
  );
};

/** A hard cut to one wide panel on a bare page: the subject at rest, no lettering, the boil stopped, a slow push. */
const QuietPanel: React.FC<SceneProps> = ({ palette, at = 0, hero, images }) => {
  const t = useT(at), p = usePalette(MANGA_ACTION, palette), hz = 610, sx = 1420;
  // the quiet beat still breathes: the sun sinks toward the horizon and its rays turn, clouds drift, the birds cross
  const u = clamp(t / 5), sunY = hz + 46 * inOut(u), turn = 4 * u;
  return (
    <Page p={p} push={1 + 0.08 * inOut(u)} cx={W / 2 + 60 * inOut(u)}>
      <Panel id="qp" t={t} on={-1} p={p} flash={false} pts={[[90, 190], [1830, 190], [1830, 890], [90, 890]]}>
        {/* evening sky as a dot gradient; the light is drawn by taking dots away */}
        <rect x={90} y={190} width={1740} height={hz - 190} fill="url(#ma-t1)" />
        <rect x={90} y={190} width={1740} height={150} fill="url(#ma-t2)" />
        <rect x={90} y={190} width={1740} height={60} fill="url(#ma-t3)" />
        {Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i + 0.5) * (Math.PI / 9) + (turn * Math.PI) / 180, w = 0.06; return <polygon key={i} points={`${sx},${hz} ${sx + Math.cos(a - w) * 1400},${hz + Math.sin(a - w) * 1400} ${sx + Math.cos(a + w) * 1400},${hz + Math.sin(a + w) * 1400}`} fill={p.paper} />; })}
        <circle cx={sx} cy={sunY} r={110} fill={p.paper} stroke={p.ink} strokeWidth={6} />
        {[[300, 300, 180], [760, 260, 240], [1120, 330, 150]].map(([x0, y, w], i) => { const x = x0 + (24 + 18 * i) * t; return <path key={i} d={blob([[x, y], [x + w * 0.3, y - 34], [x + w * 0.6, y - 20], [x + w, y], [x + w * 0.5, y + 16]])} fill={p.paper} stroke={p.ink} strokeWidth={5} />; })}
        {[[560, 250], [610, 236], [650, 262]].map(([x0, y0], i) => { const x = x0 + 70 * t, y = y0 - 8 * t, f = Math.floor(t * 6 + i * 2) % 2 ? 12 : 4; return <path key={i} d={`M ${x} ${y} q 12 ${-f} 22 0 q 10 ${-f} 22 0`} fill="none" stroke={p.ink} strokeWidth={5} strokeLinecap="round" />; })}
        {/* far trees and a floodlight on the horizon */}
        <path d={`M 90 ${hz} ${Array.from({ length: 22 }, (_, i) => `Q ${120 + i * 50} ${hz - 70 - 40 * rnd(i)} ${140 + i * 50} ${hz - 10}`).join(' ')} L 1240 ${hz} Z`} fill="url(#ma-t3)" stroke={p.ink} strokeWidth={5} />
        <path d={`M 1700 ${hz} L 1712 ${hz - 250} L 1724 ${hz}`} fill={p.ink} /><rect x={1670} y={hz - 300} width={84} height={54} fill={p.paper} stroke={p.ink} strokeWidth={6} />
        {[0, 1, 2].map((i) => <path key={i} d={`M ${1680 + i * 26} ${hz - 290} L ${1680 + i * 26} ${hz - 256}`} stroke={p.ink} strokeWidth={4} />)}
        <path d={`M 90 ${hz} L 1830 ${hz}`} stroke={p.ink} strokeWidth={6} />
        {/* the ground and the pitch, in perspective */}
        <rect x={90} y={hz} width={1740} height={300} fill={p.paper} />
        <path d={`M 1080 ${hz} L 1280 ${hz} L 1520 890 L 980 890 Z`} fill="url(#ma-t1)" stroke={p.ink} strokeWidth={5} />
        <path d={`M 1050 ${hz + 120} L 1360 ${hz + 120}`} stroke={p.ink} strokeWidth={4} />
        {Array.from({ length: 26 }, (_, i) => { const x = 110 + rnd(i * 3) * 1700, y = hz + 30 + rnd(i * 7) * 240; return <path key={i} d={`M ${x} ${y} l 8 -18 M ${x + 10} ${y} l 2 -22 M ${x + 20} ${y} l -6 -16`} stroke={p.ink} strokeWidth={3} strokeLinecap="round" />; })}
        {/* stone steps she sits on */}
        <path d={`M 360 ${hz + 60} L 900 ${hz + 60} L 900 890 L 360 890 Z`} fill="url(#ma-t2)" stroke={p.ink} strokeWidth={7} />
        <path d={`M 360 ${hz + 60} L 400 ${hz + 30} L 940 ${hz + 30} L 900 ${hz + 60} Z`} fill={p.paper} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
        <path d={`M 900 ${hz + 60} L 940 ${hz + 30} L 940 890 L 900 890 Z`} fill="url(#ma-t3)" stroke={p.ink} strokeWidth={6} />
        <Girl x={620} y={hz + 48} h={600} pose={SIT} p={p} id="qpg" seat={1} hero={artFor(images, hero, 'sit')} />
      </Panel>
    </Page>
  );
};

/** The hit: one wide panel. Her follow-through holds at the left while the red ball streaks along the speed lines into
 *  a focus burst at the right; on the hit the page flashes ink, shakes, and the ball bursts in a red-toned impact
 *  star with the sound effect slammed over it; the title slams in under it and the lines keep boiling. */
const SpeedLinesHit: React.FC<SceneProps> = ({ palette, at = 0, title = 'IT WORKED', sub = 'BOOM', hero, images }) => {
  // a short sub is the sound effect over the burst; a sentence is a narration box top right, the burst set lower
  const t = useT(at), p = usePalette(MANGA_ACTION, palette), hit = 0.55, sfx = [...sub].length <= 12, ix = 1400, iy = sfx ? 380 : 470;
  const fly = clamp(t / hit), bx = lerp(620, ix, easeOut(fly)), by = lerp(560, iy, easeOut(fly)), after = Math.max(0, t - hit);
  const shake = after > 0 && after < 0.5 ? (rnd(boil(t) + 3) - 0.5) * 28 * (1 - after * 2) : 0;
  const star = (r: number, n: number, k: number) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 + k, rr = i % 2 ? r * 0.55 : r * (0.9 + rnd(i + boil(t)) * 0.25); return `${(ix + Math.cos(a) * rr).toFixed(1)},${(iy + Math.sin(a) * rr).toFixed(1)}`; }).join(' ');
  const burst = back(clamp(after / 0.25));
  return (
    <Page p={p} push={1 + 0.03 * inOut(clamp(after / 3))} cx={W / 2 + shake} cy={H / 2 + shake * 0.6}>
      <Panel id="slh" t={t} on={0} p={p} flash={false} pts={[[60, 60], [1860, 60], [1860, 1020], [60, 1020]]}>
        <rect x={0} y={0} width={W} height={H} fill={p.paper} />
        <rect x={0} y={0} width={W} height={H} fill="url(#ma-t1)" opacity={0.5} />
        <Focus cx={ix} cy={iy} r={lerp(320, 170, burst)} t={t} p={p} n={150} R={2400} />
        <Speed x={0} y={420} w={1500} h={420} a={-18} t={t} p={p} n={26} gap={60} />
        <Ground y={1000} p={p} />
        <Girl x={470} y={1000} h={900} pose={THROW[6]} p={p} id="slhg" hero={artFor(images, hero, 'follow')} />
        {t < hit && <Ball x={bx} y={by} r={56} p={p} streak={420 * fly} spin={t * 900} />}
        {after > 0 && <g>
          <polygon points={star(260 * burst, 11, 0.2)} fill={p.ink} />
          <polygon points={star(220 * burst, 11, 0.2)} fill="url(#ma-red)" stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
          <polygon points={star(110 * burst, 9, 0.5)} fill={p.paper} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          {/* bits of the ball flung off along the lines */}
          {Array.from({ length: 7 }, (_, i) => { const a = -2.6 + i * 0.75, d = 140 + after * 520 * (0.7 + rnd(i) * 0.6); return <circle key={i} cx={ix + Math.cos(a) * d} cy={iy + Math.sin(a) * d + after * after * 260} r={10 + rnd(i * 3) * 10} fill={p.accent} stroke={p.ink} strokeWidth={4} opacity={clamp(1.6 - after)} />; })}
        </g>}
      </Panel>
      {t >= hit && t - hit < 0.07 && <rect width={W} height={H} fill={p.ink} />}
      {sfx ? <SlamFit text={sub} x={1180} y={180} big={200} max={640} t={t} on={hit + 0.05} p={p} rot={-10} />
        : <Narr text={sub} x={1000} y={100} t={t} on={hit + 0.05} p={p} size={46} max={800} />}
      <SlamFit text={title} x={920} y={840} big={170} max={860} t={t} on={hit + 0.5} p={p} rot={-6} />
    </Page>
  );
};

export const MANGA_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'manga-action/panel-burst': PanelBurst,
  'manga-action/anticipation-three': AnticipationThree,
  'manga-action/spread-merge': SpreadMerge,
  'manga-action/quiet-panel': QuietPanel,
  'manga-action/speed-lines-hit': SpeedLinesHit,
};
