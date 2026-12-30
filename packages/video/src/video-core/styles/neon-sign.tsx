// Neon Sign, signature scenes: light is the only paint. Every word and figure is bent glass tube (a gas core, a clear
// wall with a top highlight, blacked-out electrodes at each run's ends, painted double-backs between letters) standing
// off a painted board on a brick street at night; the street is wet, so each sign is seen twice. Things strike, flicker,
// crack and go out; nothing glides. Hero cyan is the one idea of the video; red and blue are the street's clear gases.
//   strike-in-sequence  the camera tracks along a facade and one sign strikes per beat; the last (the hero) holds
//   crack-and-drain     a lit sign cracks with a flash, pales, and its glow drains section by section to a stub
//   two-circuits        two outlines on one board, each gas strikes in turn, then they alternate and one holds
//   one-sign-left       the street switches off one sign per beat until only the message is lit, then a creep down to its reflection
import React from 'react';
import { measureText } from '@remotion/layout-utils';
import { W, H, Stage, clamp, fitTitle, inOut, lerp, rnd, useT, usePalette, type SceneProps } from './shared.tsx';
import { NEON_SIGN } from './titles.tsx';
import { isIndic } from './type.ts';

const SANS = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
const N = { night: '#07080c', wall: '#1a1c22', red: '#ff3a1a', blue: '#3d75ff', hero: '#1ff2d9', pink: '#ff3d9e', navy: '#0a1626', oxblood: '#2a0b0d', amber: '#ffb347' };
const heroOf = (palette?: SceneProps['palette']) => { const a = palette?.accent; return a && a !== NEON_SIGN.palette.accent ? a : N.hero; };
const mix = (a: string, b: string, u: number) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * u).toString(16).padStart(2, '0')).join('')}`; };
/** A strike: 2 frames flash, 2 dark, a second flash, then full in 0.1 s. */
const strikeLit = (t: number, at: number) => { const f = (t - at) * 30; if (f < 0) return 0; if (f < 2) return 1; if (f < 4) return 0.05; if (f < 6) return 0.9; return 1; };
/** Mains shimmer, about 3 %. */
const shimmer = (t: number, seed = 0) => 0.97 + 0.03 * Math.sin(t * 2 * Math.PI * 7 + seed);

// ---------------------------------------------------------------- the single-stroke tube alphabet

/** Letters as bent tube centrelines on a 4 x 6 grid (M, W are 5 wide). Each M starts a new run with its own electrodes. */
const GLYPHS: Record<string, [string, number]> = {
  A: ['M0 6 L2 0 L4 6 M0.7 4 L3.3 4', 4], B: ['M0 6 L0 0 L2.6 0 Q4 0 4 1.5 Q4 3 2.6 3 L0 3 M2.6 3 Q4 3 4 4.5 Q4 6 2.6 6 L0 6', 4],
  C: ['M4 1 Q3.4 0 2 0 Q0 0 0 3 Q0 6 2 6 Q3.4 6 4 5', 4], D: ['M0 0 L0 6 L1.8 6 Q4 6 4 3 Q4 0 1.8 0 L0 0', 4],
  E: ['M4 0 L0 0 L0 6 L4 6 M0 3 L3 3', 4], F: ['M4 0 L0 0 L0 6 M0 3 L3 3', 4], G: ['M4 1 Q3.4 0 2 0 Q0 0 0 3 Q0 6 2 6 Q4 6 4 3.5 L2.4 3.5', 4],
  H: ['M0 0 L0 6 M4 0 L4 6 M0 3 L4 3', 4], I: ['M1.5 0 L1.5 6', 3], J: ['M4 0 L4 4.4 Q4 6 2 6 Q0 6 0 4.4', 4],
  K: ['M0 0 L0 6 M4 0 L0 3.6 M1.4 2.4 L4 6', 4], L: ['M0 0 L0 6 L4 6', 4], M: ['M0 6 L0 0 L2.5 4 L5 0 L5 6', 5],
  N: ['M0 6 L0 0 L4 6 L4 0', 4], O: ['M2 0 Q0 0 0 3 Q0 6 2 6 Q4 6 4 3 Q4 0 2 0', 4], P: ['M0 6 L0 0 L2.6 0 Q4 0 4 1.6 Q4 3.2 2.6 3.2 L0 3.2', 4],
  Q: ['M2 0 Q0 0 0 3 Q0 6 2 6 Q4 6 4 3 Q4 0 2 0 M2.6 4.6 L4.2 6.2', 4], R: ['M0 6 L0 0 L2.6 0 Q4 0 4 1.6 Q4 3.2 2.6 3.2 L0 3.2 M2.2 3.2 L4 6', 4],
  S: ['M4 0.8 Q3.4 0 2 0 Q0 0 0 1.5 Q0 3 2 3 Q4 3 4 4.5 Q4 6 2 6 Q0.6 6 0 5.2', 4], T: ['M0 0 L4 0 M2 0 L2 6', 4],
  U: ['M0 0 L0 4.2 Q0 6 2 6 Q4 6 4 4.2 L4 0', 4], V: ['M0 0 L2 6 L4 0', 4], W: ['M0 0 L1.2 6 L2.5 2 L3.8 6 L5 0', 5],
  X: ['M0 0 L4 6 M4 0 L0 6', 4], Y: ['M0 0 L2 3 L4 0 M2 3 L2 6', 4], Z: ['M0 0 L4 0 L0 6 L4 6', 4],
  0: ['M2 0 Q0 0 0 3 Q0 6 2 6 Q4 6 4 3 Q4 0 2 0', 4], 1: ['M0.8 1.2 L2.4 0 L2.4 6', 3.4], 2: ['M0.2 1.2 Q0.8 0 2 0 Q4 0 4 1.8 Q4 3 0 6 L4 6', 4],
  3: ['M0.2 0.8 Q0.8 0 2 0 Q4 0 4 1.5 Q4 3 2 3 Q4 3 4 4.5 Q4 6 2 6 Q0.6 6 0 5.2', 4], 4: ['M3 6 L3 0 L0 4.2 L4 4.2', 4],
  5: ['M4 0 L0.4 0 L0 2.8 Q1 2.4 2 2.4 Q4 2.4 4 4.2 Q4 6 2 6 Q0.6 6 0 5.2', 4], 6: ['M3.6 0.4 Q3 0 2 0 Q0 0 0 3.5 Q0 6 2 6 Q4 6 4 4.2 Q4 2.6 2 2.6 Q0.6 2.6 0 3.6', 4],
  7: ['M0 0 L4 0 L1.4 6', 4], 8: ['M2 3 Q0.2 3 0.2 1.5 Q0.2 0 2 0 Q3.8 0 3.8 1.5 Q3.8 3 2 3 Q0 3 0 4.5 Q0 6 2 6 Q4 6 4 4.5 Q4 3 2 3', 4],
  9: ['M0.4 5.6 Q1 6 2 6 Q4 6 4 2.5 Q4 0 2 0 Q0 0 0 1.8 Q0 3.4 2 3.4 Q3.4 3.4 4 2.4', 4],
  '-': ['M0.5 3 L3.5 3', 4], '!': ['M1 0 L1 4.2 M1 5.6 L1 6', 2], '.': ['M0.6 5.6 L0.6 6', 1.2], ' ': ['', 2.6], '&': ['M4 6 L1 2 Q0.4 1 1.4 0.2 Q2.4 -0.4 3 0.6 Q3.4 1.6 1.6 3 Q0 4.2 0.6 5.4 Q1.4 6.4 2.8 5.6 L4 4', 4.4],
};
type Run = { d: string; a: [number, number]; b: [number, number] };
/** Split a glyph path into runs, scaled and placed, with each run's two end points. */
const runsOf = (d: string, ox: number, oy: number, s: number): Run[] => d.split('M').filter((x) => x.trim()).map((seg) => {
  const nums = seg.match(/-?\d*\.?\d+/g)!.map(Number), pts: number[] = nums.map((v, i) => (i % 2 ? oy + v * s : ox + v * s));
  let k = 0; const out = ('M' + seg).replace(/-?\d*\.?\d+/g, () => pts[k++].toFixed(1));
  return { d: out, a: [pts[0], pts[1]], b: [pts[pts.length - 2], pts[pts.length - 1]] };
});
/** Lay out a word in tube runs: height `h` px (cap height as bent), centred on x when `anchor` is middle. */
const wordRuns = (text: string, x: number, y: number, h: number, anchor: 'start' | 'middle' = 'middle') => {
  const s = h / 6, gap = 1.6, up = text.toUpperCase().split('');
  const width = up.reduce((a, c) => a + ((GLYPHS[c] ?? GLYPHS[' '])[1] + gap) * s, -gap * s);
  let cx = anchor === 'middle' ? x - width / 2 : x;
  const runs: Run[] = [];
  for (const c of up) { const g = GLYPHS[c] ?? GLYPHS[' ']; if (g[0]) runs.push(...runsOf(g[0], cx, y - h, s)); cx += (g[1] + gap) * s; }
  return { runs, width };
};
const isTubeable = (s: string) => /^[A-Za-z0-9 \-!.&]*$/.test(s);

// ---------------------------------------------------------------- glass

/** One tube run as glass: milky wall always visible, gas core when lit, a white-hot centre, a top highlight. */
const Glass: React.FC<{ d: string; color: string; lit: number; w?: number; pale?: number }> = ({ d, color, lit, w = 12, pale = 0 }) => {
  const gas = mix(color, '#f4f6ff', pale);
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={d} stroke="#000" strokeWidth={w + 4} opacity={0.5} transform="translate(5 7)" />
      <path d={d} stroke={lit > 0.05 ? mix(gas, '#000', 0.25) : '#5d646e'} strokeWidth={w + 2} opacity={lit > 0.05 ? 0.55 * lit + 0.25 : 0.55} />
      {lit > 0.02 && <path d={d} stroke={gas} strokeWidth={w * 0.72} opacity={lit} />}
      {lit > 0.02 && <path d={d} stroke={mix(gas, '#ffffff', 0.72)} strokeWidth={w * 0.28} opacity={lit} />}
      <path d={d} stroke="#ffffff" strokeWidth={1.6} opacity={lit > 0.05 ? 0.55 : 0.35} transform="translate(0 -3.5)" />
    </g>
  );
};
/** A blacked-out electrode cap and a support at a run end. */
const Electrode: React.FC<{ p: [number, number] }> = ({ p }) => <g><rect x={p[0] - 7} y={p[1] - 4} width={14} height={22} rx={4} fill="#0b0b0d" stroke="#3a3d44" strokeWidth={2} /><circle cx={p[0]} cy={p[1] + 22} r={4} fill="#3a3d44" /></g>;
/** A whole tube object: runs, painted double-backs between them (black), electrodes at its ends, a halo on the board. */
const Tube: React.FC<{ runs: Run[]; color: string; lit: number | ((i: number) => number); w?: number; pale?: number; halo?: boolean; route?: boolean }> = ({ runs, color, lit, w = 12, pale = 0, halo = true, route = false }) => {
  const L = (i: number) => (typeof lit === 'function' ? lit(i) : lit);
  const any = runs.some((_, i) => L(i) > 0.05);
  return (
    <g>
      {halo && any && <g opacity={0.9}>{runs.map((r, i) => L(i) > 0.05 && <g key={i}><path d={r.d} stroke={color} strokeWidth={w * 4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.1 * L(i)} /><path d={r.d} stroke={color} strokeWidth={w * 2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.16 * L(i)} /></g>)}</g>}
      {runs.slice(1).map((r, i) => { const low = Math.max(...runs.flatMap((q) => [q.a[1], q.b[1]])) + w * 1.6; const a = runs[i].b; return <path key={i} d={route ? `M${a[0]} ${a[1]} L${a[0]} ${low} L${r.a[0]} ${low} L${r.a[0]} ${r.a[1]}` : `M${a[0]} ${a[1]} L${r.a[0]} ${r.a[1]}`} stroke="#0c0c0e" strokeWidth={w * 0.55} fill="none" strokeLinejoin="round" opacity={route ? 0.75 : 0.3} />; })}
      {runs.map((r, i) => <Glass key={i} d={r.d} color={color} lit={L(i)} w={w} pale={pale} />)}
      {runs.length > 0 && <><Electrode p={runs[0].a} /><Electrode p={runs[runs.length - 1].b} /></>}
    </g>
  );
};
/** A word in tube (Latin from the tube alphabet; other scripts traced from the font outline as tube). */
const TubeWord: React.FC<{ text: string; x: number; y: number; h: number; color: string; lit: number | ((i: number) => number); w?: number; pale?: number }> = ({ text, x, y, h, color, lit, w, pale }) => {
  if (isTubeable(text)) return <Tube runs={wordRuns(text, x, y, h).runs} color={color} lit={lit} w={w} pale={pale} route />;
  const L = typeof lit === 'function' ? lit(0) : lit, size = h * 1.45;
  const T = (props: React.SVGProps<SVGTextElement>) => <text x={x} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={500} fontSize={size} fill="none" strokeLinejoin="round" {...props}>{text}</text>;
  return (
    <g>
      {L > 0.05 && <T stroke={color} strokeWidth={(w ?? 12) * 3} opacity={0.14 * L} />}
      <T stroke={L > 0.05 ? mix(color, '#000', 0.25) : '#5d646e'} strokeWidth={(w ?? 12) * 0.9} opacity={0.6} />
      {L > 0.02 && <T stroke={color} strokeWidth={(w ?? 12) * 0.6} opacity={L} />}
      {L > 0.02 && <T stroke={mix(color, '#fff', 0.7)} strokeWidth={(w ?? 12) * 0.22} opacity={L} />}
    </g>
  );
};
// A word set in type (Telugu, Devanagari, anything the tube alphabet lacks) is measured at the size TubeWord sets it, so its
// board and pictogram sit past its last letter; counting characters undersized Indic words, whose marks make long strings.
export const tubeWidth = (text: string, h: number) => (isTubeable(text) ? wordRuns(text, 0, 0, h).width : measureText({ text, fontFamily: SANS, fontWeight: '500', fontSize: h * 1.45 }).width);

// ---------------------------------------------------------------- figures bent from tube

/** Pictograms as tube runs, drawn in a 200 x 200 box at (x, y) scaled by s. */
const FIG: Record<string, string[]> = {
  cat: ['M60 190 Q40 120 70 90 L62 40 L84 70 Q100 64 116 70 L138 40 L130 90 Q160 120 140 190 Z', 'M140 185 Q190 180 182 120 Q178 96 192 88', 'M86 100 L92 104', 'M114 104 L120 100', 'M70 118 L40 112 M70 124 L42 130', 'M130 118 L160 112 M130 124 L158 130'],
  cup: ['M30 80 L170 80 L150 180 L50 180 Z', 'M168 100 Q210 100 200 135 Q192 160 158 150', 'M70 60 Q55 40 75 20', 'M100 60 Q85 40 105 18', 'M130 60 Q115 40 135 20'],
  walker: ['M100 22 Q122 22 122 44 Q122 66 100 66 Q78 66 78 44 Q78 22 100 22', 'M100 66 L96 130 L70 190', 'M96 130 L130 188', 'M98 84 L60 116', 'M98 84 L140 104'],
  walker2: ['M104 22 Q126 22 126 44 Q126 66 104 66 Q82 66 82 44 Q82 22 104 22', 'M104 66 L100 130 L112 190', 'M100 130 L80 188', 'M102 84 L130 118', 'M102 84 L70 102'],
  moon: ['M130 20 Q50 30 50 100 Q50 175 135 180 Q80 150 82 100 Q84 48 130 20'],
  sun: ['M100 60 Q140 60 140 100 Q140 140 100 140 Q60 140 60 100 Q60 60 100 60', 'M100 10 L100 38 M100 162 L100 190 M10 100 L38 100 M162 100 L190 100', 'M36 36 L56 56 M144 144 L164 164 M164 36 L144 56 M56 144 L36 164'],
  arrow: ['M10 100 L150 100', 'M110 60 L160 100 L110 140'],
  heart: ['M100 180 L30 100 Q0 60 40 34 Q80 14 100 60 Q120 14 160 34 Q200 60 170 100 Z'],
  book: ['M20 50 Q60 30 100 56 Q140 30 180 50 L180 170 Q140 150 100 176 Q60 150 20 170 Z', 'M100 56 L100 176'],
  bulb: ['M70 150 Q20 110 40 60 Q62 14 100 14 Q138 14 160 60 Q180 110 130 150 Z', 'M72 168 L128 168 M78 186 L122 186', 'M84 120 L92 70 L100 100 L108 70 L116 120'],
};
const figRuns = (kind: string, x: number, y: number, s: number): Run[] => (FIG[kind] ?? FIG.heart).flatMap((d) => runsOf(d, x, y, s));

// ---------------------------------------------------------------- the street

const Defs: React.FC = () => (
  <defs>
    {Object.entries(N).map(([k, c]) => <radialGradient key={k} id={`nn-g-${k}`}><stop offset="0%" stopColor={c} stopOpacity={0.55} /><stop offset="45%" stopColor={c} stopOpacity={0.18} /><stop offset="100%" stopColor={c} stopOpacity={0} /></radialGradient>)}
    <radialGradient id="nn-g-cyan"><stop offset="0%" stopColor={N.hero} stopOpacity={0.55} /><stop offset="45%" stopColor={N.hero} stopOpacity={0.18} /><stop offset="100%" stopColor={N.hero} stopOpacity={0} /></radialGradient>
    <pattern id="nn-streak" width={24} height={9} patternUnits="userSpaceOnUse"><rect width={24} height={9} fill="#000" opacity={0} /><rect y={5} width={24} height={4} fill="#06070a" opacity={0.55} /></pattern>
    <pattern id="nn-brick" width={120} height={56} patternUnits="userSpaceOnUse">
      <rect width={120} height={56} fill={N.wall} />
      <path d="M0 27 L120 27 M0 55 L120 55 M30 0 L30 27 M90 28 L90 55" stroke="#121318" strokeWidth={4} />
      <rect x={34} y={3} width={52} height={20} fill="#1f2128" opacity={0.6} /><rect x={2} y={31} width={44} height={20} fill="#16181d" opacity={0.7} />
    </pattern>
    <pattern id="nn-shutter" width={40} height={18} patternUnits="userSpaceOnUse"><rect width={40} height={18} fill="#1d2026" /><path d="M0 16 L40 16" stroke="#0d0e11" strokeWidth={4} /><path d="M0 3 L40 3" stroke="#2a2e36" strokeWidth={2} /></pattern>
  </defs>
);
export type Sign = { x: number; y: number; text: string; color: string; h?: number; fig?: string; board?: string; lit: number | ((i: number) => number); pale?: number; figLit?: number; figKind?: string };
const gradOf = (c: string) => { const k = Object.entries(N).find(([, v]) => v.toLowerCase() === c.toLowerCase())?.[0]; return `url(#nn-g-${k ?? 'cyan'})`; };
/** A painted board on supports with a tube word (and a tube pictogram), and the light it throws on the wall. */
const SignBoard: React.FC<{ s: Sign; glow?: boolean }> = ({ s, glow = true }) => {
  const h = s.h ?? 90, tw = tubeWidth(s.text, h), figW = s.fig ? h * 1.6 : 0, bw = tw + figW + 120, bh = h + 110;
  const L = typeof s.lit === 'function' ? s.lit(0) : s.lit, bx = s.x - bw / 2, by = s.y - bh / 2;
  const board = s.board ?? (s.color === N.red || s.color === N.pink ? N.oxblood : N.navy);
  return (
    <g>
      {glow && L > 0.05 && <ellipse cx={s.x} cy={s.y} rx={bw * 0.85} ry={bh * 1.9} fill={gradOf(s.color)} opacity={0.9 * L} />}
      <path d={`M ${bx + 30} ${by} L ${bx + 30} ${by - 90} M ${bx + bw - 30} ${by} L ${bx + bw - 30} ${by - 90}`} stroke="#2c2f36" strokeWidth={8} />
      <rect x={bx} y={by} width={bw} height={bh} rx={14} fill={board} stroke="#2c3038" strokeWidth={4} />
      {[[bx + 16, by + 16], [bx + bw - 16, by + 16], [bx + 16, by + bh - 16], [bx + bw - 16, by + bh - 16]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5} fill="#40444c" />)}
      <rect x={bx + bw - 70} y={by + bh + 10} width={56} height={40} rx={4} fill="#24272d" stroke="#383c44" strokeWidth={3} />
      <TubeWord text={s.text} x={bx + 60 + tw / 2} y={s.y + h / 2} h={h} color={s.color} lit={s.lit} pale={s.pale} w={h > 110 ? 14 : 11} />
      {s.fig && <Tube runs={figRuns(s.fig, bx + 60 + tw + 30, s.y - h * 0.8, (h * 1.6) / 200)} color={s.color} lit={s.figLit ?? s.lit} w={10} pale={s.pale} />}
    </g>
  );
};
/** A facade: brick, a shopfront with a lit-dim interior, a roller shutter, a drainpipe, cables, an AC unit. */
const Facade: React.FC<{ x0: number; x1: number; kerb: number }> = ({ x0, x1, kerb }) => (
  <g>
    <rect x={x0} y={-600} width={x1 - x0} height={kerb + 600} fill="url(#nn-brick)" />
    {Array.from({ length: Math.ceil((x1 - x0) / 900) }, (_, i) => {
      const x = x0 + i * 900 + 120;
      return (
        <g key={i}>
          <rect x={x} y={kerb - 190} width={360} height={190} fill="url(#nn-shutter)" stroke="#0c0d10" strokeWidth={6} />
          <rect x={x + 420} y={kerb - 210} width={300} height={210} fill="#0e1116" stroke="#2b2e35" strokeWidth={8} />
          <rect x={x + 440} y={kerb - 194} width={260} height={110} fill="#151b22" /><path d={`M ${x + 470} ${kerb - 110} L ${x + 540} ${kerb - 160} L ${x + 600} ${kerb - 130}`} stroke="#22303b" strokeWidth={10} fill="none" />
          <rect x={x + 790} y={-600} width={22} height={kerb + 600} fill="#121419" /><rect x={x + 784} y={kerb - 500} width={34} height={14} fill="#1d2026" />
          {[0, 1, 2].map((j) => <g key={j}><rect x={x + 60 + j * 280} y={kerb - 640} width={150} height={200} fill={j === 1 ? '#2a2018' : '#11141a'} stroke="#2b2e35" strokeWidth={8} /><path d={`M ${x + 135 + j * 280} ${kerb - 640} L ${x + 135 + j * 280} ${kerb - 440} M ${x + 60 + j * 280} ${kerb - 540} L ${x + 210 + j * 280} ${kerb - 540}`} stroke="#2b2e35" strokeWidth={6} /><rect x={x + 50 + j * 280} y={kerb - 440} width={170} height={14} fill="#25282e" /></g>)}
          <rect x={x + 120} y={kerb - 360} width={130} height={80} rx={6} fill="#22252b" stroke="#30343b" strokeWidth={4} />
          {Array.from({ length: 5 }, (_, j) => <path key={j} d={`M ${x + 132} ${kerb - 346 + j * 13} L ${x + 238} ${kerb - 346 + j * 13}`} stroke="#15171b" strokeWidth={4} />)}
          <path d={`M ${x - 100} ${-120} Q ${x + 300} ${-40} ${x + 800} ${-110}`} stroke="#0c0d10" strokeWidth={4} fill="none" />
        </g>
      );
    })}
    <rect x={x0} y={kerb - 14} width={x1 - x0} height={16} fill="#2a2c31" />
  </g>
);
/** The wet street: the facade mirrored about the kerb, smeared on asphalt, sharp in puddles, broken by rain rings. */
const Wet: React.FC<{ kerb: number; children: React.ReactNode; t: number; x0: number; x1: number; seed?: number }> = ({ kerb, children, t, x0, x1, seed = 1 }) => {
  const puddles = React.useMemo(() => Array.from({ length: Math.ceil((x1 - x0) / 420) }, (_, i) => ({ x: x0 + i * 420 + rnd(seed + i) * 200, y: kerb + 70 + rnd(seed + i * 3) * 220, rx: 160 + rnd(i * 5) * 200, ry: 26 + rnd(i * 7) * 30 })), [x0, x1, kerb, seed]);
  const mirror = `translate(0 ${2 * kerb}) scale(1 -1)`;
  return (
    <g>
      <rect x={x0} y={kerb} width={x1 - x0} height={H * 2} fill="#0b0c10" />
      <clipPath id="nn-street"><rect x={x0} y={kerb} width={x1 - x0} height={H * 2} /></clipPath>
      <g clipPath="url(#nn-street)">
        <g transform={mirror} opacity={0.5}>{children}</g>
        <rect x={x0} y={kerb} width={x1 - x0} height={H * 2} fill="url(#nn-streak)" />
        <clipPath id="nn-pud">{puddles.map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} />)}</clipPath>
        <g clipPath="url(#nn-pud)"><rect x={x0} y={kerb} width={x1 - x0} height={H} fill="#06070a" /><g transform={mirror} opacity={0.95}>{children}</g></g>
        {puddles.map((p, i) => { const ph = (t * 0.9 + rnd(i * 11)) % 1; return <ellipse key={i} cx={p.x + (rnd(i * 13 + Math.floor(t * 0.9 + rnd(i * 11))) - 0.5) * p.rx} cy={p.y} rx={6 + ph * 60} ry={(6 + ph * 60) * 0.22} fill="none" stroke="#9fb0c4" strokeWidth={2} opacity={0.35 * (1 - ph)} />; })}
        <rect x={x0} y={kerb} width={x1 - x0} height={22} fill="#000" opacity={0.5} />
      </g>
    </g>
  );
};
/** A street scene: facade, signs on it, their reflections; `cam` pans the street (signs and wall never move). */
/** A passer-by under an umbrella: a silhouette on the pavement, its edge lit by the nearest sign, so the street has a person in it. */
const Walker: React.FC<{ x: number; kerb: number; t: number; rim: string }> = ({ x, kerb, t, rim }) => {
  const ph = t * 5.2, sw = Math.sin(ph) * 16, bob = Math.abs(Math.sin(ph)) * 5;
  return (
    <g transform={`translate(${x} ${kerb - bob}) scale(0.56)`}>
      <path d={`M -8 -150 L ${-8 + sw} -2 M 8 -150 L ${8 - sw} -2`} stroke="#050407" strokeWidth={20} strokeLinecap="round" />
      <path d="M -34 -290 Q -40 -200 -30 -140 L 30 -140 Q 40 -200 34 -290 Q 0 -306 -34 -290 Z" fill="#050407" />
      <circle cx={0} cy={-318} r={24} fill="#050407" />
      <line x1={18} y1={-250} x2={18} y2={-372} stroke="#050407" strokeWidth={6} />
      <path d="M -112 -362 Q 18 -470 148 -362 Z" fill="#050407" stroke={rim} strokeWidth={4} strokeOpacity={0.85} />
      <path d="M -34 -290 Q -40 -200 -30 -140" fill="none" stroke={rim} strokeWidth={3} strokeOpacity={0.6} />
    </g>
  );
};

const Street: React.FC<{ signs: Sign[]; t: number; camX?: number; camY?: number; zoom?: number; kerb?: number; x0?: number; x1?: number; walker?: number; extra?: React.ReactNode }> = ({ signs, t, camX = 0, camY = 0, zoom = 1, kerb = 760, x0 = -400, x1 = 3600, walker, extra }) => {
  const near = walker === undefined ? undefined : signs.reduce((b, s) => { const L = (q: Sign) => (typeof q.lit === 'number' ? q.lit : 0.5); return Math.abs(s.x - walker) * (1.2 - L(s)) < Math.abs(b.x - walker) * (1.2 - L(b)) ? s : b; }, signs[0]);
  const world = (<><Facade x0={x0} x1={x1} kerb={kerb} />{extra}{signs.map((s, i) => <SignBoard key={i} s={s} />)}
    {walker !== undefined && near && <Walker x={walker} kerb={kerb} t={t} rim={near.color} />}</>);
  return (
    <Stage bg={N.night}>
      <Defs />
      <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-W / 2 - camX} ${-H / 2 - camY})`}>
        {world}
        <Wet kerb={kerb} t={t} x0={x0} x1={x1}>{world}</Wet>
      </g>
      {/* rain between us and the wall: thin streaks that fall fast and slide past quicker than the facade (nearer),
          so the dolly has depth and the frame is never still */}
      <g stroke="#b9c6d8" strokeLinecap="round" opacity={0.22}>{Array.from({ length: 70 }, (_, i) => {
        const sp = 1400 + rnd(i * 3) * 900, y = ((rnd(i * 5) * (H + 200) + t * sp) % (H + 200)) - 100;
        const x = ((((rnd(i * 7) * (W + 400) - camX * zoom * 1.35) % (W + 400)) + W + 400) % (W + 400)) - 200, l = 26 + rnd(i * 9) * 30;
        return <line key={i} x1={x} y1={y} x2={x - l * 0.12} y2={y + l} strokeWidth={1.4 + rnd(i * 11) * 1.2} />; })}</g>
    </Stage>
  );
};

// ---------------------------------------------------------------- scenes

const boardW = (text: string, h: number, fig?: string) => tubeWidth(text, h) + (fig ? h * 1.6 : 0) + 120;

/** A backlit lightbox poster on the wall: the shot's picture behind diffused glass in a metal frame, spilling warm light
 *  onto the brick (and so into the wet street below). `on` takes it from a dim box to fully lit. */
const Lightbox: React.FC<{ href: string; x: number; y: number; w: number; h: number; on: number; t: number }> = ({ href, x, y, w, h, on, t }) => {
  const lit = on * (0.94 + 0.06 * Math.sin(t * 37) * Math.sin(t * 5.3));
  return (
    <g>
      <defs><filter id="nn-lb-spill" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={60} /></filter>
        <clipPath id="nn-lb-clip"><rect x={x - w / 2} y={y - h / 2} width={w} height={h} /></clipPath></defs>
      <rect x={x - w / 2 - 40} y={y - h / 2 - 40} width={w + 80} height={h + 80} fill="#ffe2b8" opacity={0.32 * lit} filter="url(#nn-lb-spill)" style={{ mixBlendMode: 'screen' }} />
      <rect x={x - w / 2 - 18} y={y - h / 2 - 18} width={w + 36} height={h + 36} fill="#17191e" stroke="#3a3d44" strokeWidth={6} />
      <g clipPath="url(#nn-lb-clip)">
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill="#0d0e12" />
        <image href={href} x={x - w / 2} y={y - h / 2} width={w} height={h} preserveAspectRatio="xMidYMid slice" opacity={0.25 + 0.75 * lit} style={{ filter: `brightness(${0.55 + 0.6 * lit}) saturate(1.1)` }} />
        {/* diffused glass: a soft bright core where the tubes sit behind it, and a cool streak of reflected street light */}
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill="#fff6e6" opacity={0.10 * lit} style={{ mixBlendMode: 'screen' }} />
        <path d={`M ${x - w / 2} ${y - h / 2 + h * 0.15} L ${x - w / 2 + w * 0.35} ${y - h / 2} L ${x - w / 2 + w * 0.47} ${y - h / 2} L ${x - w / 2} ${y - h / 2 + h * 0.3} Z`} fill="#c8d6e8" opacity={0.08} />
      </g>
      <rect x={x - 8} y={y + h / 2 + 18} width={16} height={60} fill="#121419" />
    </g>
  );
};

/** Strike in sequence: the camera tracks along the facade; one sign strikes per beat; the last (hero) holds lit. */
const StrikeInSequence: React.FC<SceneProps> = ({ palette, at = 0, items = ['TEA', 'BOOKS', 'RADIO', 'CYCLES', 'HOME'], hero: pic }) => {
  const t = useT(at), hero = heroOf(palette), n = Math.min(items.length, 6), beat = 0.55, kerb = 720, zoom = 0.86;
  const gases = [N.red, N.blue, N.pink, N.red, N.blue], figs = ['cup', 'book', 'bulb', 'arrow', 'heart'];
  const hs = items.slice(0, n).map((_, i) => (i === n - 1 ? 150 : 104));
  const ws = items.slice(0, n).map((tx, i) => boardW(tx, hs[i], i === n - 1 ? 'cat' : figs[i % figs.length]));
  const xs: number[] = []; ws.forEach((w, i) => xs.push(i === 0 ? 200 + w / 2 : xs[i - 1] + ws[i - 1] / 2 + 150 + w / 2));
  const ys = Array.from({ length: n }, (_, i) => (i === n - 1 ? 330 : [300, 410, 280, 400, 320][i % 5]));
  const signs: Sign[] = items.slice(0, n).map((text, i) => {
    const last = i === n - 1, at2 = 1.0 + i * beat;
    return { x: xs[i], y: ys[i], text, h: hs[i], color: last ? hero : gases[i % gases.length], fig: last ? 'cat' : figs[i % figs.length], lit: strikeLit(t, at2) * shimmer(t, i) * (last ? 1 : 0.8) };
  });
  // the track follows the strikes and stops on the last sign
  // frame the sign just struck with the one before it, both whole (the view is W / zoom wide)
  const camFor = (i: number) => (i === 0 ? xs[0] - W / 2 + Math.min(300, ws[0] / 2) : (xs[i - 1] - ws[i - 1] / 2 + xs[i] + ws[i] / 2) / 2 - W / 2);
  // one continuous dolly, not a stop-start per beat: the track runs through each framing at an even pace (sampled and
  // averaged over a beat, so it never jerks at a sign), then eases to rest on the last sign
  const track = (f: number) => { const u = clamp(f, 0, n - 1), i = Math.floor(u), j = Math.min(n - 1, i + 1); return lerp(camFor(i), camFor(j), u - i); };
  const ft = (t - 1.0) / beat, K = 9, eased = (n - 1) * (1 - Math.pow(1 - clamp(ft / (n - 1 + 0.6)), 1.8));
  const camRun = Array.from({ length: K }, (_, k) => track(eased - 0.5 + k / (K - 1))).reduce((a, b) => a + b, 0) / K;
  const camX = t < 1.0 ? lerp(camFor(0) - 120, camRun, inOut(t)) : camRun;
  // a shot's picture hangs as a backlit poster high on the wall over the last two signs, in the final framing; it
  // glows dim as the track arrives and comes fully on with the last sign
  const lbX = n > 1 ? (xs[n - 2] - ws[n - 2] / 2 + xs[n - 1] + ws[n - 1] / 2) / 2 : xs[0], lastAt = 1.0 + (n - 1) * beat;
  const extra = pic ? <Lightbox href={pic} x={lbX - 70} y={108} w={370} h={206} on={lerp(0.25, 1, strikeLit(t, lastAt + 0.15))} t={t} /> : undefined;
  return <Street signs={signs} t={t} camX={camX} kerb={kerb} zoom={zoom} x0={-800} x1={xs[n - 1] + 1600} walker={lerp(xs[0] - 260, xs[n - 1] - ws[n - 1] / 2 - 160, clamp(t / 5.5))} extra={extra} />;
};

/** Crack and drain: a full sign lit; a flash and a gap in the tube; it pales; the glow retreats one section per beat. */
const CrackAndDrain: React.FC<SceneProps> = ({ palette, at = 0, title = 'OPEN LATE', label }) => {
  const t = useT(at), color = palette?.accent && palette.accent !== NEON_SIGN.palette.accent ? palette.accent : N.red, kerb = 700;
  const H0 = 170, { runs, width } = React.useMemo(() => wordRuns(title, W / 2, 400, H0), [title]);
  const crackAt = 2.7, mid = Math.floor(runs.length / 2), pale = clamp((t - crackAt) / 0.8);
  const flash = t >= crackAt && t < crackAt + 0.07 ? 1 : 0;
  // drain: from the gap outward, one run per beat (0.4 s), until one stub is left
  const drainOrder = runs.map((_, i) => Math.abs(i - mid) + (i < mid ? 0.5 : 0));
  const steps = Math.max(0, Math.floor((t - 3.3) / 0.3));
  const litFor = (i: number) => { if (t < crackAt) return shimmer(t, i); if (i === 0) return 0.9 * shimmer(t); if (i === mid) return 0; return drainOrder[i] < steps ? 0 : shimmer(t, i) * (0.8 + 0.2 * rnd(Math.floor(t * 20) + i)); };
  const gap = runs[mid];
  const bw = width + 160;
  const others: Sign[] = [
    { x: 330, y: 170, text: 'BAR', h: 56, color: N.blue, lit: 0.55 * shimmer(t, 3) },
    // the board grows with its word, so a long label slides left to keep the whole board in the shot
    { x: Math.min(1620, W - 60 - (tubeWidth(label ?? 'HOTEL', 56) + 120) / 2), y: 160, text: label ?? 'HOTEL', h: 56, color: N.pink, lit: 0.5 * shimmer(t, 5) },
  ];
  const world = (<>
    <Facade x0={-200} x1={2200} kerb={kerb} />
    {others.map((s2, i) => <SignBoard key={i} s={s2} />)}
    <ellipse cx={W / 2} cy={320} rx={bw * 0.85} ry={380} fill={gradOf(color)} opacity={t < crackAt ? 1 : Math.max(0.12, 0.8 - steps * 0.16)} />
    <path d={`M ${W / 2 - bw / 2 + 40} 210 L ${W / 2 - bw / 2 + 40} 60 M ${W / 2 + bw / 2 - 40} 210 L ${W / 2 + bw / 2 - 40} 60`} stroke="#2c2f36" strokeWidth={8} />
    <rect x={W / 2 - bw / 2} y={210} width={bw} height={250} rx={16} fill={N.oxblood} stroke="#2c3038" strokeWidth={4} />
    <rect x={W / 2 + bw / 2 - 80} y={472} width={60} height={42} rx={4} fill="#24272d" stroke="#383c44" strokeWidth={3} />
    <Tube runs={runs} color={color} lit={litFor} w={15} pale={pale} route />
    {t >= crackAt && gap && (() => { const gx = (gap.a[0] + gap.b[0]) / 2, gy = (gap.a[1] + gap.b[1]) / 2; return <g>
      <path d={`M ${gx - 22} ${gy - 8} l 9 6 l -6 8 l 10 3 M ${gx + 22} ${gy + 8} l -9 -4 l 7 -8 l -10 -3`} stroke="#dfe6ee" strokeWidth={4} fill="none" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={gx - 30 + k * 18} y={gy + 40 + (t - crackAt) * 380 * (0.6 + rnd(k) * 0.6)} width={6} height={4} fill="#cfd8e2" opacity={t < crackAt + 1 ? 1 : 0} />)}
    </g>; })()}
    {/* a passer-by heading home under the sign; it cracks over their head */}
    <Walker x={lerp(1600, 1020, clamp(t / 5.5))} kerb={kerb} t={t} rim={t < crackAt ? color : N.blue} />
  </>);
  return (
    <Stage bg={N.night}>
      <Defs />
      {/* the camera leans in on the sign while it holds, jolts when the tube cracks, then backs off as it drains */}
      {(() => { const z = 1 + 0.05 * inOut(clamp(t / crackAt)) - 0.04 * inOut(clamp((t - crackAt - 0.3) / 2.2)), since = t - crackAt;
        const jx = since > 0 ? 9 * Math.exp(-since * 6) * Math.sin(since * 70) : 0, jy = since > 0 ? 6 * Math.exp(-since * 6) * Math.cos(since * 55) : 0;
        return <g transform={`translate(${W / 2 + jx} ${335 + jy - t * 5}) scale(${z}) translate(${-W / 2} -335)`}>{world}<Wet kerb={kerb} t={t} x0={-200} x1={2200}>{world}</Wet></g>; })()}
      {flash > 0 && <rect width={W} height={H} fill="#fff" opacity={0.85} />}
    </Stage>
  );
};

/** Two circuits: two outlines on one board as cold glass; each gas strikes in turn, they alternate, one holds. */
const TwoCircuits: React.FC<SceneProps> = ({ at = 0, items = ['NIGHT', 'DAY'] }) => {
  const t = useT(at), kerb = 720;
  // A 1.0-2.5, B 2.5-4.0, A 4.0-4.5, B from 4.5 (the named state) and holds
  const which = t < 1.0 ? -1 : t < 2.5 ? 0 : t < 4.0 ? 1 : t < 4.5 ? 0 : 1;
  const swapAt = [1.0, 2.5, 4.0, 4.5].filter((x) => x <= t).pop() ?? 0;
  const L = (k: number) => (which === k ? strikeLit(t, swapAt) * shimmer(t, k) : 0);
  const A = items[0] ?? 'A', B = items[1] ?? 'B';
  const others: Sign[] = [
    { x: 300, y: 150, text: 'CAFE', h: 52, color: N.pink, lit: 0.45 * shimmer(t, 9) },
    { x: 1640, y: 140, text: 'RADIO', h: 52, color: N.amber === '' ? N.red : N.red, lit: 0.4 * shimmer(t, 4) },
  ];
  const cx = W / 2, cy = 400;
  const world = (<>
    <Facade x0={-200} x1={2200} kerb={kerb} />
    {others.map((s2, i) => <SignBoard key={i} s={s2} />)}
    {which >= 0 && <ellipse cx={cx} cy={cy} rx={900} ry={460} fill={gradOf(which === 0 ? N.blue : N.red)} opacity={0.95} />}
    <path d={`M ${cx - 600} ${cy - 210} L ${cx - 600} ${cy - 330} M ${cx + 600} ${cy - 210} L ${cx + 600} ${cy - 330}`} stroke="#2c2f36" strokeWidth={8} />
    <rect x={cx - 660} y={cy - 210} width={1320} height={420} rx={18} fill={N.navy} stroke="#2c3038" strokeWidth={4} />
    <Tube runs={figRuns('moon', cx - 620, cy - 180, 1.8)} color={N.blue} lit={L(0)} w={13} />
    <TubeWord text={A} x={cx - 330 + tubeWidth(A, 110) / 2} y={cy - 30} h={110} color={N.blue} lit={L(0)} w={13} />
    <Tube runs={figRuns('sun', cx + 280, cy - 170, 1.7)} color={N.red} lit={L(1)} w={13} />
    <TubeWord text={B} x={cx + 230 - tubeWidth(B, 110) / 2} y={cy + 170} h={110} color={N.red} lit={L(1)} w={13} />
  </>);
  return (
    <Stage bg={N.night}>
      <Defs />
      {/* a slow push, and the frame leans toward whichever circuit is lit (the moon left, the sun right) */}
      {(() => { const lean = which < 0 ? 0 : which === 0 ? -1 : 1, sway = 34 * lean * inOut(clamp((t - swapAt) / 0.9)) + 34 * (swapAt > 1 ? -lean : 0) * (1 - inOut(clamp((t - swapAt) / 0.9))), z = 1 + 0.06 * inOut(clamp(t / 5.5));
        return <g transform={`translate(${W / 2 - sway} ${H / 2}) scale(${z}) translate(${-W / 2} ${-H / 2})`}>{world}<Wet kerb={kerb} t={t} x0={-200} x1={2200}>{world}</Wet></g>; })()}
    </Stage>
  );
};

/** One sign left: the street switches off one sign per beat until only the message is lit; creep down to its reflection. */
const OneSignLeft: React.FC<SceneProps> = ({ palette, at = 0, title = 'STAY CURIOUS', items = ['BAR', 'TAXI', 'HOTEL', 'NOODLES'] }) => {
  const t = useT(at), hero = heroOf(palette), beat = 0.5, kerb = 640;
  const gases = [N.red, N.blue, N.pink, N.red, N.blue];
  const pos = [[280, 140], [1660, 130], [250, 470], [1690, 460], [960, 90]];
  const others: Sign[] = items.slice(0, 5).map((text, i) => ({ x: pos[i][0], y: pos[i][1], text, h: 56, color: gases[i], lit: t < 0.4 + i * beat ? 0.85 * shimmer(t, i) : t < 0.4 + i * beat + 0.1 ? 0.85 * (Math.floor(t * 30) % 2) : 0 }));
  // a Telugu or Hindi message is traced from the font, not the tube alphabet: its height is what fits the street
  const mh0 = title.length > 10 ? 104 : 136, mh = isIndic(title) ? Math.min(mh0, fitTitle(title, mh0 * 1.45, 1480, { family: SANS, weight: 500 }, 0).size / 1.45) : mh0;
  const msg: Sign = { x: W / 2, y: 330, text: title, h: mh, color: hero, fig: 'walker', lit: shimmer(t, 7) };
  const creep = inOut(clamp((t - 2.5) / 3.0));
  // a passer-by crosses under the signs as they go out, rim-lit by whichever is still on, and ends under the last one
  return <Street signs={[...others, msg]} t={t} camX={0} camY={lerp(0, 200, creep)} zoom={1} kerb={kerb} x0={-300} x1={2300} walker={lerp(220, 1180, clamp(t / 5.5))} />;
};

/** Neon title: the street at night with the title as its big sign. The title strikes first, then its line on a second,
 *  smaller sign under it, which catches twice before it holds; the camera pushes in and settles a little low so the
 *  wet street carries both reflections, and a passer-by crosses under them. Long titles take a smaller tube, never
 *  leave the frame. */
const NeonTitle: React.FC<SceneProps> = ({ palette, at = 0, title = 'OPEN ALL NIGHT', sub = 'the servers never sleep' }) => {
  const t = useT(at), hero = heroOf(palette), kerb = 780;
  const fitH = (text: string, h0: number, room: number) => Math.max(40, Math.min(h0, (h0 * room) / Math.max(1, tubeWidth(text, h0)) - 6));
  const th = fitH(title, 150, 1560), sh = sub ? fitH(sub, 64, 1300) : 0;
  // a tired tube: once lit the sub keeps buzzing, dropping out for a couple of frames now and then the way an old
  // transformer does, so the held street still feels like a street at night
  const buzz = (tt: number) => { const f = tt * 30; return [168, 171, 205, 214, 216].some((k) => f >= k && f < k + 2) ? 0.12 : 1; };
  const subLit = (() => { const at2 = 1.5, f = (t - at2) * 30; if (f < 0) return 0; if (f < 2) return 1; if (f < 5) return 0.05; if (f < 7) return 0.8; if (f < 11) return 0.1; return buzz(t); })();
  const signs: Sign[] = [{ x: W / 2, y: 200, text: title, h: th, color: N.pink, lit: strikeLit(t, 0.5) * shimmer(t, 3) }];
  if (sub) signs.push({ x: W / 2, y: 200 + th / 2 + 55 + sh / 2 + 75, text: sub, h: sh, color: hero, lit: subLit * shimmer(t, 9) });
  const push = inOut(clamp(t / 7.5));
  return <Street signs={signs} t={t} camX={lerp(-20, 20, push)} camY={lerp(-10, 55, push)} zoom={lerp(0.86, 0.96, push)} kerb={kerb} x0={-700} x1={2700} walker={lerp(-120, 1900, clamp(t / 7.5))} />;
};

export const NEON_SIGN_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'neon-sign/strike-in-sequence': StrikeInSequence,
  'neon-sign/crack-and-drain': CrackAndDrain,
  'neon-sign/two-circuits': TwoCircuits,
  'neon-sign/one-sign-left': OneSignLeft,
  'neon-sign/neon-title': NeonTitle,
};
