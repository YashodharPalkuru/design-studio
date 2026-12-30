// Etched Journey (print-scroll), signature scenes: a world in depth drawn only in ink and paper, every tone a density
// of knife cuts fixed to its layer, crossed by one slow glide. One small red subject is the only colour; a warm yellow
// is only light. Layers (sky, far mountains, forest band, river ground, foreground) slide past each other at their
// own depth, so the camera travels through the print instead of over a page.
//   sky-carved-open   the ink sky is cut open row by row from the horizon up, then the glide starts
//   one-red-waking    a held riverbank: red lamps wake one by one, far to near; the count carved on a board
//   printed-again     a locked frame of one place; the top print peels from the corner onto the next year's print
//   type-in-the-sky   the camera tilts up and the title is cut into an ink block in the sky, chips at the knife
//   paper-scroll      one glide along the river past a row of numbered boards, each carved as the camera slows to it
import React from 'react';
import { W, H, Stage, clamp, easeOut, fitTitle, inOut, lerp, ramp, rnd, useT, usePalette, type SceneProps } from './shared.tsx';
import { PRINT_SCROLL } from './titles.tsx';
import { BOOK, isIndic } from './type.ts';

const SERIF = BOOK;
const PAPER2 = '#ddd2b4', LAMP = '#dfa443';
type Ink = { ink: string; paper: string; red: string };
const inksOf = (palette?: SceneProps['palette']): Ink => { const p = usePalette(PRINT_SCROLL, palette); return { ink: p.ink, paper: p.paper, red: p.accent }; };
/** The paper flickers at 12 steps a second like a worn sheet. */
const step12 = (t: number) => Math.floor(t * 12);

// ---------------------------------------------------------------- the knife

/** One knife cut along angle `a` (radians): blunt start at (x, y), tapered end `len` away, width `w`. */
const cut = (x: number, y: number, len: number, w: number, a = 0) => {
  const c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c;
  const P = (u: number, v: number) => `${(x + c * u + nx * v).toFixed(1)} ${(y + s * u + ny * v).toFixed(1)}`;
  return `M${P(0, -w / 2)}L${P(len * 0.62, -w * 0.38)}L${P(len, 0)}L${P(len * 0.62, w * 0.38)}L${P(0, w / 2)}Z`;
};
/** Many cuts as one path (fast to draw). */
const Cuts: React.FC<{ d: string[]; fill: string; op?: number }> = ({ d, fill, op = 1 }) => <path d={d.join('')} fill={fill} opacity={op} />;

// ---------------------------------------------------------------- sky: ink field, horizontal paper cuts

/** Sky rows from the horizon up: near the horizon the cuts are wide (light), higher up thin and sparse.
 *  `open` 0-1 carves rows from the horizon up (the newest row still running across); `dense` 1 = day. */
const skyRows = (horizon: number, top: number, seed: number, dense: number) => {
  const rows: { y: number; cuts: { x: number; len: number; w: number }[] }[] = [];
  let y = horizon - 6, i = 0;
  while (y > top) {
    const near = clamp((horizon - y) / 520), w = lerp(9, 2.2, near) * lerp(0.75, 1.15, dense);
    const cuts: { x: number; len: number; w: number }[] = [];
    let x = -60 - rnd(seed + i) * 200;
    while (x < W + 60) {
      const len = lerp(260, 90, near) * (0.5 + rnd(seed + i * 31 + x) * 1.1) * lerp(0.7, 1.3, dense);
      if (rnd(seed + i * 7 + x * 0.3) > lerp(0.05, 0.55, near) * (1.4 - dense)) cuts.push({ x, len, w: w * (0.7 + rnd(i + x) * 0.6) });
      x += len + lerp(14, 70, near) * (0.5 + rnd(seed + i * 3 + x));
    }
    rows.push({ y, cuts });
    y -= lerp(13, 22, near) * lerp(1.15, 0.85, dense); i++;
  }
  return rows;
};
const Sky: React.FC<{ k: Ink; horizon: number; top?: number; open?: number; dense?: number; seed?: number; dy?: number }> = ({ k, horizon, top = -700, open = 1, dense = 0.6, seed = 11, dy = 0 }) => {
  const rows = React.useMemo(() => skyRows(horizon, top, seed, dense), [horizon, top, seed, dense]);
  const shown = open * rows.length, d: string[] = [];
  rows.forEach((r, i) => {
    if (i >= shown) return;
    const run = clamp(shown - i) * (W + 200) - 100; // the newest row is still running across
    for (const c of r.cuts) if (c.x < run) d.push(cut(c.x, r.y, Math.min(c.len, run - c.x), c.w));
  });
  return <g transform={`translate(0 ${dy})`}><rect x={-100} y={top - 200} width={W + 200} height={horizon - top + 400} fill={k.ink} /><Cuts d={d} fill={k.paper} /></g>;
};

// ---------------------------------------------------------------- faceted mountains

type Facet = { pts: [number, number][]; lit: boolean; cuts: string[] };
/** A faceted mountain: a peak and two shoulders, ridges running down to an irregular base. Lit facets (light from the
 *  left) are paper with a few ink cuts along their shaded edge; shadow facets are ink with paper cuts down the fall
 *  line, spread over the whole face so the cut width makes the tone. `fine` scales density (it fades with distance). */
const mountain = (px: number, py: number, base: number, half: number, seed: number, fine: number): Facet[] => {
  const hgt = base - py, skew = (rnd(seed) - 0.5) * half * 0.4;
  const top: [number, number] = [px + skew, py];
  const shL: [number, number] = [px - half * (0.45 + rnd(seed + 1) * 0.15), py + hgt * (0.42 + rnd(seed + 2) * 0.15)];
  const shR: [number, number] = [px + half * (0.4 + rnd(seed + 3) * 0.2), py + hgt * (0.35 + rnd(seed + 4) * 0.2)];
  const b = Array.from({ length: 7 }, (_, i): [number, number] => [px - half + (2 * half * i) / 6 + (i > 0 && i < 6 ? (rnd(seed + 9 + i) - 0.5) * half * 0.18 : 0), base]);
  // triangles: (apex, a, c) with a known light side
  const tris: { p: [number, number][]; lit: boolean }[] = [
    { p: [top, shL, b[2]], lit: true }, { p: [shL, b[0], b[1]], lit: true }, { p: [shL, b[1], b[2]], lit: rnd(seed + 5) > 0.3 },
    { p: [top, b[2], b[3]], lit: rnd(seed + 6) > 0.5 }, { p: [top, b[3], b[4]], lit: false }, { p: [top, b[4], shR], lit: false },
    { p: [shR, b[4], b[5]], lit: rnd(seed + 7) > 0.6 }, { p: [shR, b[5], b[6]], lit: false },
  ];
  return tris.map(({ p, lit }, i) => {
    const [A, B, Cc] = p, mid: [number, number] = [(B[0] + Cc[0]) / 2, (B[1] + Cc[1]) / 2];
    const ang = Math.atan2(mid[1] - A[1], mid[0] - A[0]);
    const area = Math.abs((B[0] - A[0]) * (Cc[1] - A[1]) - (Cc[0] - A[0]) * (B[1] - A[1])) / 2;
    const count = Math.round((lit ? 0.00012 : 0.0011) * area * fine);
    const cuts: string[] = [];
    for (let j = 0; j < count; j++) {
      let u = rnd(seed * 3 + i * 17 + j), v = rnd(seed * 5 + i * 13 + j * 3);
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      if (lit) v = Math.max(v, 0.75 - u); // lit cuts hug the shaded (right) edge
      const x = A[0] + (B[0] - A[0]) * u + (Cc[0] - A[0]) * v, y = A[1] + (B[1] - A[1]) * u + (Cc[1] - A[1]) * v;
      const depth = clamp((y - py) / hgt);
      cuts.push(cut(x, y, (30 + 90 * rnd(seed + j * 9 + i)) * (0.6 + depth * 0.6), (lit ? 2.6 : lerp(2.4, 5.2, depth)) * (0.7 + 0.5 * rnd(j + i * 3)), ang + (rnd(j * 2 + i) - 0.5) * 0.06));
    }
    return { pts: p, lit, cuts };
  });
};
const Mountains: React.FC<{ k: Ink; list: Facet[][]; id: string }> = ({ k, list, id }) => (
  <g>
    {list.map((m, mi) => m.map((f, fi) => {
      const cid = `${id}-${mi}-${fi}`, d = `M${f.pts.map((p) => p.join(' ')).join('L')}Z`;
      return (
        <g key={cid}>
          <clipPath id={cid}><path d={d} /></clipPath>
          <path d={d} fill={f.lit ? k.paper : k.ink} stroke={f.lit ? k.paper : k.ink} strokeWidth={1.5} strokeLinejoin="round" />
          <g clipPath={`url(#${cid})`}><Cuts d={f.cuts} fill={f.lit ? k.ink : k.paper} /></g>
        </g>
      );
    }))}
  </g>
);

// ---------------------------------------------------------------- forest band, ground, river

/** A solid ink forest band with a jagged pine top and a few paper ticks of frost. */
const forestPath = (x0: number, x1: number, top: number, bottom: number, seed: number) => {
  let d = `M${x0} ${bottom}L${x0} ${top}`;
  for (let x = x0, i = 0; x < x1; i++) {
    const w = 22 + rnd(seed + i) * 26, h = 50 + rnd(seed + i * 3) * 90, tiers = 3;
    for (let k2 = 0; k2 < tiers; k2++) { const y0 = top - h * (k2 / tiers), y1 = top - h * ((k2 + 1) / tiers); d += `L${x + w * (0.08 + k2 * 0.12)} ${y0}L${x + w * 0.5} ${y1}`; }
    d += `L${x + w * 0.92} ${top}L${x + w} ${top + rnd(seed + i * 5) * 10}`; x += w * 0.8;
  }
  return d + `L${x1} ${bottom}Z`;
};
const forestTicks = (x0: number, x1: number, top: number, seed: number) => {
  const d: string[] = [];
  for (let i = 0; i < (x1 - x0) / 30; i++) { const x = x0 + rnd(seed + i * 7) * (x1 - x0), y = top - 20 - rnd(seed + i * 11) * 60; d.push(cut(x, y, 8 + rnd(i) * 12, 2.4, 0.55)); }
  return d;
};
/** A near pine standing in the foreground: ink with paper frost cuts on its lit flank, so it reads on ink sky too. */
const nearPine = (x: number, base: number, h: number, seed: number) => {
  // a tall pine: a straight trunk and drooping, ragged boughs that shorten toward the top
  let d = `M${x - 9} ${base}L${x - 7} ${base - h}L${x + 7} ${base - h}L${x + 9} ${base}Z`;
  const frost: string[] = [];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const u = i / n, y = base - h * (0.18 + 0.8 * u), len = (1 - u) * h * 0.17 + 22, droop = len * 0.35;
    for (const side of [-1, 1]) {
      const l = len * (0.8 + rnd(seed + i * 2 + side) * 0.4);
      d += `M${x} ${y - 10}L${x + side * l * 0.5} ${y + droop * 0.3 - 6}L${x + side * l} ${y + droop}L${x + side * l * 0.55} ${y + droop * 0.55 + 6}L${x + side * l * 0.6} ${y + droop * 0.9 + 8}L${x} ${y + 12}Z`;
      if (side < 0) for (let j = 0; j < 3; j++) frost.push(cut(x - l * (0.3 + 0.2 * j), y + droop * (0.1 + 0.25 * j) - 4, l * 0.28, 3, 0.35));
    }
  }
  return { d, frost };
};
/** The river: an ink ribbon across the ground with a narrow paper lip and short paper ripples, irregular. */
const riverEdge = (x: number, y0: number, side: number) => y0 + Math.sin(x / 520) * 46 + Math.sin(x / 137 + side) * 6 + side * (56 + Math.sin(x / 290) * 14 + Math.max(0, Math.sin(x / 700)) * 18);
const riverPath = (x0: number, x1: number, y0: number) => {
  const top: string[] = [], bot: string[] = [];
  for (let x = x0; x <= x1; x += 20) { top.push(`${x} ${riverEdge(x, y0, -1).toFixed(1)}`); bot.unshift(`${x} ${riverEdge(x, y0, 1).toFixed(1)}`); }
  return `M${top.join('L')}L${bot.join('L')}Z`;
};
const ripples = (x0: number, x1: number, y0: number, seed: number) => {
  const d: string[] = [];
  for (let i = 0; i < (x1 - x0) / 9; i++) {
    const x = x0 + rnd(seed + i) * (x1 - x0), a = riverEdge(x, y0, -1), b = riverEdge(x, y0, 1);
    const v = rnd(seed + i * 3), y = lerp(a + 8, b - 6, v);
    d.push(cut(x, y, 18 + rnd(i * 5) * 46 * (0.5 + v), 2.4 + v * 3.2));
  }
  return d;
};
const drifts = (x0: number, x1: number, y0: number, y1: number, seed: number, n: number) => {
  const d: string[] = [];
  for (let i = 0; i < n; i++) { const v = rnd(seed + i * 3), y = lerp(y0, y1, v); d.push(cut(x0 + rnd(seed + i) * (x1 - x0), y, 20 + v * 80 * rnd(i + 1), 2.2 + v * 4, (rnd(i * 7) - 0.5) * 0.12)); }
  return d;
};

// ---------------------------------------------------------------- the red subject and small things

/** The red subject: a small lamp-boat. Red hull and sail, a thin paper ring where it sits on ink, a lamp flame. */
const RedBoat: React.FC<{ x: number; y: number; s?: number; k: Ink; t: number; flame?: boolean }> = ({ x, y, s = 1, k, t, flame = true }) => {
  const bob = Math.sin(t * 2.1) * 2.5;
  const hull = 'M -46 -6 L 46 -6 L 34 12 L -36 12 Z', sail = 'M -4 -10 L -4 -64 L 30 -14 Z';
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s})`}>
      <path d={hull} fill="none" stroke={k.paper} strokeWidth={6} strokeLinejoin="round" />
      <path d={sail} fill="none" stroke={k.paper} strokeWidth={6} strokeLinejoin="round" />
      <path d="M -4 -6 L -4 -68" stroke={k.paper} strokeWidth={8} />
      <path d={hull} fill={k.red} /><path d={sail} fill={k.red} /><path d="M -4 -6 L -4 -68" stroke={k.red} strokeWidth={4} />
      {flame && <g transform="translate(-26 -14)"><circle r={13} fill={LAMP} opacity={0.35} /><path d="M 0 -12 Q 6 -2 0 4 Q -6 -2 0 -12 Z" fill={LAMP} /></g>}
      {/* its own trail: a few red-free paper ripples behind it */}
      <path d={[cut(50, 10, 60, 3), cut(66, 3, 40, 2.4), cut(60, 17, 46, 2.2)].join('')} fill={k.paper} opacity={0.9} />
    </g>
  );
};
/** A red lantern (one waking point): never under 6 px, a paper ring on ink, a lamp-yellow flame inside. */
const RedLamp: React.FC<{ x: number; y: number; s: number; u: number; k: Ink }> = ({ x, y, s, u, k }) => u <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${s * (0.6 + 0.4 * easeOut(u * 1.6))})`}>
    <circle r={30} fill={LAMP} opacity={0.18 * clamp(u * 2)} />
    <path d="M -9 -12 L 9 -12 L 12 10 L -12 10 Z" fill={k.red} stroke={k.paper} strokeWidth={3} strokeLinejoin="round" />
    <path d="M -5 -18 L 5 -18 L 5 -12 L -5 -12 Z" fill={k.red} />
    <path d={u * 12 % 2 < 1 ? 'M 0 -6 Q 4 0 0 5 Q -4 0 0 -6 Z' : 'M 1 -8 Q 5 0 0 5 Q -4 0 1 -8 Z'} fill={LAMP} />
    <path d={[cut(-14, 22, 28, 3), cut(-10, 32, 20, 2.6), cut(-6, 41, 12, 2.2)].join('')} fill={LAMP} opacity={0.75 * clamp(u * 2)} transform={`translate(${(Math.floor(u * 12) % 2) * 3} 0)`} />
  </g>
);
/** A carved board on a post: ink board, paper letters cut into it; `u` cuts the letters left to right. */
const Board: React.FC<{ x: number; y: number; w: number; lines: { text: string; size: number }[]; k: Ink; u: number; id: string; post?: number; /** where it sits on screen, when a parallax layer moves it */ sx?: number }> = ({ x, y, w: want, lines: given, k, u, id, post = 260, sx = x }) => {
  // A board never runs off the frame: it is at most as wide as the space right of it, and each line fits inside
  // (shrunk a little, then broken into two) so a long title or a Telugu line is carved whole.
  const w = Math.min(want, W - Math.max(0, sx) - 80);
  const lines = given.flatMap((l) => { const f = fitTitle(l.text, l.size, w - 56, { family: SERIF, weight: 700 }, l.size <= 64 ? 1 : 0.6); return f.lines.map((text) => ({ text, size: f.size })); });
  const h = lines.reduce((a, l) => a + l.size * 1.12, 0) + 56;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M ${w * 0.18} ${h} L ${w * 0.18 + 22} ${h} L ${w * 0.18 + 26} ${h + post} L ${w * 0.18 - 4} ${h + post} Z`} fill={k.ink} />
      <path d={`M ${w * 0.78} ${h} L ${w * 0.78 + 22} ${h} L ${w * 0.78 + 26} ${h + post} L ${w * 0.78 - 4} ${h + post} Z`} fill={k.ink} />
      {/* board with thickness at a 3/4 angle */}
      <path d={`M 0 0 L ${w} -14 L ${w + 18} -2 L ${w + 18} ${h - 16} L ${w} ${h - 4} L 0 ${h} Z`} fill={k.ink} stroke={k.paper} strokeWidth={3} strokeLinejoin="round" />
      <path d={[cut(10, h - 10, w * 0.5, 3), cut(w * 0.4, 8, w * 0.5, 2.5)].join('')} fill={k.paper} opacity={0.6} />
      <clipPath id={id}><rect x={0} y={-40} width={(w + 20) * clamp(u)} height={h + 80} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {lines.map((l, i) => {
          const yy = 30 + lines.slice(0, i + 1).reduce((a, q) => a + q.size * 1.05, 0) - l.size * 0.18;
          return <text key={i} x={28} y={yy} fontFamily={SERIF} fontWeight={700} fontSize={l.size} fill={k.paper}>{l.text}</text>;
        })}
      </g>
      {u > 0 && u < 1 && <Chips x={28 + (w - 40) * u} y={h / 2} t={u * 20} k={k} />}
    </g>
  );
};
/** Paper chips flying off the knife point. */
const Chips: React.FC<{ x: number; y: number; t: number; k: Ink }> = ({ x, y, t, k }) => (
  <g>{Array.from({ length: 7 }, (_, i) => { const f = (t + rnd(i) * 3) % 1, a = -2.2 + rnd(i * 3) * 1.6; return <rect key={i} x={x + Math.cos(a) * 70 * f} y={y + Math.sin(a) * 70 * f + 50 * f * f} width={6} height={6} fill={k.paper} transform={`rotate(${i * 40} ${x} ${y})`} opacity={1 - f} />; })}</g>
);
/** Reeds and grasses in the foreground: tapered ink blades. */
const reeds = (x0: number, x1: number, y: number, seed: number, hmax = 220) => {
  let d = '';
  for (let i = 0; i < (x1 - x0) / 11; i++) {
    const x = x0 + rnd(seed + i) * (x1 - x0), h = 40 + rnd(seed + i * 3) * hmax, lean = (rnd(seed + i * 5) - 0.4) * 60, w = 4 + rnd(i) * 5;
    d += `M${x - w} ${y}Q${x + lean * 0.3} ${y - h * 0.5} ${x + lean} ${y - h}Q${x + lean * 0.3 + w} ${y - h * 0.5} ${x + w} ${y}Z`;
  }
  return d;
};
/** Small houses on the far bank: ink walls, paper roofs with cuts, warm windows (light, not an accent). */
const Houses: React.FC<{ k: Ink; xs: number[]; y: number; seed: number; lit?: number }> = ({ k, xs, y, seed, lit = 0 }) => (
  <g>{xs.map((x, i) => {
    const w = 60 + rnd(seed + i) * 50, h = 46 + rnd(seed + i * 3) * 40;
    return (
      <g key={i}>
        <path d={`M ${x} ${y} L ${x} ${y - h} L ${x + w / 2} ${y - h - 38} L ${x + w} ${y - h} L ${x + w} ${y} Z`} fill={k.ink} />
        <path d={`M ${x - 6} ${y - h + 2} L ${x + w / 2} ${y - h - 40} L ${x + w + 6} ${y - h + 2} L ${x + w / 2} ${y - h - 28} Z`} fill={k.paper} />
        <path d={[cut(x + 8, y - h - 4, w * 0.4, 2.4, -0.62), cut(x + w * 0.55, y - h - 26, w * 0.35, 2.4, 0.62)].join('')} fill={k.ink} />
        <rect x={x + w * 0.3} y={y - h * 0.65} width={12} height={16} fill={rnd(seed + i * 9) < lit ? LAMP : k.paper} opacity={rnd(seed + i * 9) < lit ? 1 : 0.5} />
      </g>
    );
  })}</g>
);

// ---------------------------------------------------------------- one world, many scenes

type WorldOpts = { camX: number; camY?: number; horizon?: number; open?: number; dense?: number; seed?: number; houses?: number; lit?: number; boat?: { x: number; y: number; s?: number } | null; extraMid?: React.ReactNode; extraFg?: React.ReactNode; t: number; k: Ink; id: string; ghat?: boolean; pineX?: number; bridge?: number; sun?: { x: number; y: number; u: number } };
/** The layered valley. Each layer moves with the camera at its own depth k (sky barely, foreground fastest). */
const Valley: React.FC<WorldOpts> = ({ camX, camY = 0, horizon = 560, open = 1, dense = 0.6, seed = 3, houses = 0, lit = 0, boat, extraMid, extraFg, t, k, id, ghat, pineX, bridge, sun }) => {
  const far = React.useMemo(() => [0, 1, 2, 3, 4, 5].map((i) => mountain(-100 + i * 560 + rnd(seed + i) * 180, horizon - 300 + rnd(seed + i * 3) * 120, horizon + 60, 330 + rnd(seed + i * 5) * 160, seed * 7 + i, 0.55)), [horizon, seed]);
  const near = React.useMemo(() => [0, 1, 2, 3].map((i) => mountain(120 + i * 860 + rnd(seed + i * 9) * 200, horizon - 190 + rnd(seed + i * 4) * 110, horizon + 110, 420 + rnd(seed + i * 6) * 180, seed * 11 + i, 1)), [horizon, seed]);
  const forest = React.useMemo(() => ({ d: forestPath(-600, 4200, horizon + 110, horizon + 200, seed), ticks: forestTicks(-600, 4200, horizon + 110, seed) }), [horizon, seed]);
  const ry = horizon + 300;
  const ground = React.useMemo(() => ({ river: riverPath(-900, 5200, ry), rip: ripples(-900, 5200, ry, seed), dr: drifts(-900, 5200, horizon + 190, ry - 70, seed + 9, 260), dr2: drifts(-900, 5200, ry + 80, H + 200, seed + 19, 320) }), [ry, horizon, seed]);
  const fg = React.useMemo(() => ({ r: reeds(-900, 6400, H + 10, seed + 2), pine: nearPine(pineX ?? 140, H + 20, 900, seed) }), [seed, pineX]);
  const L = (kk: number, ky = kk) => `translate(${(-camX * kk).toFixed(2)} ${(-camY * ky).toFixed(2)})`;
  const flick = step12(t) % 2;
  return (
    <>
      <g transform={L(0.04, 0.35)}><Sky k={k} horizon={horizon + 60} open={open} dense={dense} seed={seed + 40} />
        {sun && sun.u > 0 && <g opacity={clamp(sun.u * 2)}>
          {/* the sun is light, not an accent: a lamp-yellow disc crossed by the sky's own ink cuts */}
          <circle cx={sun.x} cy={sun.y} r={92} fill={LAMP} />
          <path d={Array.from({ length: 9 }, (_, i) => cut(sun.x - 110 + rnd(i) * 40, sun.y - 70 + i * 17, 160 + rnd(i * 3) * 60, 2 + i * 0.7)).join('')} fill={k.ink} />
        </g>}
      </g>
      <g transform={L(0.08, 0.4)}><Mountains k={k} list={far} id={`${id}-f`} /></g>
      <g transform={L(0.18, 0.5)}><Mountains k={k} list={near} id={`${id}-m`} /></g>
      <g transform={L(0.3, 0.6)}><path d={forest.d} fill={k.ink} /><Cuts d={forest.ticks} fill={k.paper} op={0.9} /></g>
      <g transform={L(0.62, 0.8)}>
        <rect x={-3000} y={horizon + 196} width={12000} height={900} fill={k.paper} />
        <Cuts d={ground.dr} fill={k.ink} op={0.9} />
        {houses > 0 && <Houses k={k} xs={Array.from({ length: houses }, (_, i) => 120 + i * (2600 / houses) + rnd(i) * 90)} y={ry - 66} seed={seed} lit={lit} />}
        {ghat && <Ghat k={k} y={ry - 58} />}
        <path d={ground.river} fill={k.ink} />
        <path d={ground.river} fill="none" stroke={k.paper} strokeWidth={3} />
        <Cuts d={ground.rip} fill={k.paper} op={flick ? 0.95 : 0.9} />
        {sun && sun.u > 0 && <path d={Array.from({ length: 14 }, (_, i) => { const x = sun.x + camX * (0.62 - 0.04) + (rnd(i * 7) - 0.5) * (60 + i * 10); const y = lerp(riverEdge(x, ry, -1) + 10, riverEdge(x, ry, 1) - 8, i / 13); return cut(x - 30, y, 40 + rnd(i) * 50, 3 + (i / 13) * 3); }).join('')} fill={LAMP} opacity={clamp(sun.u * 2)} />}
        <Cuts d={ground.dr2} fill={k.ink} op={0.9} />
        {bridge !== undefined && <Bridge k={k} x={bridge} y={ry - 40} />}
        {extraMid}
        {boat && <RedBoat x={boat.x} y={(riverEdge(boat.x, ry, -1) + riverEdge(boat.x, ry, 1)) / 2 + 8} s={boat.s ?? 1} k={k} t={t} />}
      </g>
      <g transform={L(1.35, 1.1)}>
        <path d={fg.r} fill={k.ink} />
        {extraFg}
      </g>
      {pineX !== undefined && <g transform={L(1.6, 1.2)}><path d={fg.pine.d} fill={k.ink} /><Cuts d={fg.pine.frost} fill={k.paper} /></g>}
    </>
  );
};
/** Stone steps down to the water on the far bank (x0..x1): ink treads with paper risers, a small temple on top. */
const Ghat: React.FC<{ k: Ink; y: number; x0?: number; x1?: number }> = ({ k, y, x0 = 700, x1 = 1750 }) => (
  <g>
    {Array.from({ length: 5 }, (_, i) => { const a0 = x0 - i * 34, a1 = x1 + i * 34, ty = y - 112 + i * 24; return <g key={i}>
      {/* a tread (paper, lit from above) and its riser (ink) with stone joints cut into it */}
      <path d={`M ${a0} ${ty} L ${a1} ${ty} L ${a1 + 8} ${ty + 8} L ${a0 - 8} ${ty + 8} Z`} fill={k.paper} />
      <rect x={a0 - 8} y={ty + 8} width={a1 - a0 + 16} height={16} fill={k.ink} />
      <path d={Array.from({ length: Math.floor((a1 - a0) / 70) }, (_, j) => `M${a0 + 30 + j * 70 + (i % 2) * 35} ${ty + 10}L${a0 + 30 + j * 70 + (i % 2) * 35} ${ty + 22}`).join('')} stroke={k.paper} strokeWidth={3} />
      <path d={Array.from({ length: Math.floor((a1 - a0) / 110) }, (_, j) => cut(a0 + 20 + j * 110 + rnd(i * 30 + j) * 50, ty + 4, 36, 2.4)).join('')} fill={k.ink} />
    </g>; })}
    <g transform={`translate(${(x0 + x1) / 2} ${y - 110})`}>
      {/* a temple gateway tower (gopuram): stacked tiers narrowing upward, each a dark band with paper-cut niches, a barrel roof and a pot finial */}
      <path d="M -130 0 L -130 -110 L 130 -110 L 130 0 Z" fill={k.ink} />
      <path d="M -30 0 L -30 -78 Q 0 -104 30 -78 L 30 0 Z" fill={k.paper} />
      {Array.from({ length: 5 }, (_, i) => { const b = -110 - i * 62, w0 = 140 - i * 20, w1 = 140 - (i + 1) * 20; return <g key={i}>
        <path d={`M ${-w0} ${b} L ${w0} ${b} L ${w1} ${b - 62} L ${-w1} ${b - 62} Z`} fill={k.ink} stroke={k.paper} strokeWidth={3} />
        <path d={`M ${-w0 - 8} ${b} L ${w0 + 8} ${b} L ${w0 + 8} ${b - 6} L ${-w0 - 8} ${b - 6} Z`} fill={k.paper} />
        {Array.from({ length: 5 - Math.floor(i / 2) }, (_, j) => { const n = 5 - Math.floor(i / 2), x = -w1 + 18 + (j + 0.5) * ((2 * w1 - 36) / n); return <path key={j} d={`M ${x - 7} ${b - 10} L ${x - 7} ${b - 34} Q ${x} ${b - 46} ${x + 7} ${b - 34} L ${x + 7} ${b - 10} Z`} fill={k.paper} />; })}
        <path d={cut(-w1 + 10, b - 52, w1 * 0.8, 2.4)} fill={k.paper} opacity={0.7} />
      </g>; })}
      <path d="M -50 -420 L 50 -420 Q 58 -470 0 -478 Q -58 -470 -50 -420 Z" fill={k.ink} stroke={k.paper} strokeWidth={3} />
      {[-30, 0, 30].map((x) => <g key={x}><circle cx={x} cy={-486} r={8} fill={k.ink} /><path d={`M ${x} -494 L ${x} -512`} stroke={k.ink} strokeWidth={5} /></g>)}
    </g>
  </g>
);
/** An arched stone bridge over the river: ink with paper cuts along its courses. */
const Bridge: React.FC<{ k: Ink; x: number; y: number }> = ({ k, x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    {/* lit stone face (paper) with ink courses; the arches' shadow is ink */}
    <path d="M -420 -40 L 420 -40 L 420 70 L 300 70 Q 210 -20 120 70 L 60 70 Q -30 -30 -120 70 L -180 70 Q -270 -20 -360 70 L -420 70 Z" fill={k.paper} stroke={k.ink} strokeWidth={5} />
    <path d={Array.from({ length: 18 }, (_, j) => cut(-410 + (j % 6) * 140 + rnd(j) * 40, -26 + Math.floor(j / 6) * 16, 70 + rnd(j * 3) * 50, 3)).join('')} fill={k.ink} />
    <path d="M -420 -48 L 420 -48 L 420 -40 L -420 -40 Z" fill={k.ink} />
    {[[-270, -360, -180], [-30, -120, 60], [210, 120, 300]].map(([c, a, b], i) => <path key={i} d={`M ${a} 70 Q ${c} ${i === 1 ? -30 : -20} ${b} 70 Z`} fill={k.ink} />)}
  </g>
);

// ---------------------------------------------------------------- scenes

/** Sky carved open: an uncut ink sky over the valley; rows cut from the horizon up; the glide starts as the last lands. */
const SkyCarvedOpen: React.FC<SceneProps> = ({ palette, at = 0, title }) => {
  const t = useT(at), k = inksOf(palette);
  const open = clamp((t - 0.4) / 3.4), glide = Math.max(0, t - 3.4);
  const camX = 110 * glide * easeOut(glide / 1.5) - 30;
  return (
    <Stage bg={k.ink}>
      <Valley k={k} t={t} id="psk" camX={camX} open={open} horizon={520} dense={0.45} seed={3} boat={{ x: 900 + t * 70, y: 818, s: 1.5 }} houses={4} ghat pineX={1720} sun={{ x: 1180, y: 300 - 110 * easeOut(clamp((t - 1.2) / 3.5)), u: clamp((t - 1.2) / 1.2) }} />
      {/* the board rides the foreground layer (which moves 1.35x the camera), so it is placed against that: on screen it
          drifts left a little as the camera glides instead of racing off the frame */}
      {title && <Board k={k} id="psk-b" x={180 + camX * 1.15} sx={180 - camX * 0.2} y={600} w={Math.max(380, title.length * 30)} lines={[{ text: title, size: 64 }]} u={ramp(t, 3.6, 1.0, (u) => u)} post={300} />}
    </Stage>
  );
};

/** One red waking: a held wide of the riverbank, no red; then each red lamp wakes, far to near; the count carved. */
const OneRedWaking: React.FC<SceneProps> = ({ palette, at = 0, title = '108', sub = 'LAMPS', values }) => {
  const t = useT(at), k = inksOf(palette);
  const n = clamp(Math.round(values?.[0] ?? 7), 3, 12), gapS = Math.min(0.5, 2.6 / n);
  // far to near: from the far steps (small, right) to the near water (bigger, centre)
  const pts = Array.from({ length: n }, (_, i) => { const v = i / (n - 1); return { x: lerp(1660, 760, v) + (rnd(i * 3) - 0.5) * 80, y: lerp(672, 830, v) + (rnd(i * 7) - 0.5) * 24, s: lerp(1.3, 2.4, v) }; });
  const camX = -60 + 34 * t + 10 * Math.sin(t * 0.5); // a slow glide along the bank as the lamps wake
  const lastAt = 1.4 + (n - 1) * gapS;
  return (
    <Stage bg={k.ink}>
      <Valley k={k} t={t} id="prw" camX={camX} horizon={420} dense={0.35} seed={7} ghat
        // a lamp once lit is let go: it drifts off downstream on the current, nearer ones faster, and rides the ripples
        extraMid={pts.map((p, i) => { const on = 1.4 + i * gapS, a = Math.max(0, t - on - 0.3); return <RedLamp key={i} x={p.x - a * 14 * p.s - a * a * 2 * p.s} y={p.y - a * 9 * p.s + Math.sin(t * 2.4 + i * 1.3) * 2.2 * p.s} s={p.s} u={(t - on) / 0.3} k={k} />; })}
        extraFg={<Board k={k} id="prw-b" x={210 + camX * 1.15} sx={210 - camX * 0.2} y={520 + 760 * (1 - easeOut(clamp((t - lastAt + 0.5) / 0.6)))} w={Math.max(340, Math.max(title.length * 80, sub.length * 36) + 70)} lines={[{ text: title, size: 150 }, { text: sub, size: 62 }]} u={ramp(t, lastAt - 0.1, 0.6, (u) => u)} post={380} />} />
    </Stage>
  );
};

/** Clip a polygon by the half-plane n·p <= c. */
const clipHalf = (poly: [number, number][], n: [number, number], c: number) => {
  const out: [number, number][] = [], f = (p: [number, number]) => n[0] * p[0] + n[1] * p[1] - c;
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a);
    if ((fa < 0) !== (fb < 0) && fa !== fb) { const u = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } });
  return out;
};
const polyD = (p: [number, number][]) => p.length ? `M${p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}Z` : '';

/** Printed again: a locked frame of one place with its year plate; the top print peels from the corner onto the next. */
const PrintedAgain: React.FC<SceneProps> = ({ palette, at = 0, items = ['1975', '2025'], sub }) => {
  const t = useT(at), k = inksOf(palette);
  const peel = inOut(clamp((t - 1.8) / 1.8)), fresh = 1 - clamp((t - 3.4) / 1.6);
  const wide = !!sub && [...sub].length > 14; // a sentence under the year gets a wider board, set further left
  const year = (s: string, id: string) => <Board k={k} id={id} x={wide ? 1120 : 1400} y={640} w={wide ? 700 : 420} lines={[{ text: s, size: 110 }, ...(sub ? [{ text: sub, size: 48 }] : [])]} u={1} post={260} />;
  // fold line: perpendicular to the diagonal, travelling from the bottom-right corner to the top-left
  const diag = Math.hypot(W, H), nx = W / diag, ny = H / diag;
  const c = (W * nx + H * ny) - peel * (diag * 1.25) - 1;
  const sheet: [number, number][] = [[0, 0], [W, 0], [W, H], [0, H]];
  const keep = clipHalf(sheet, [nx, ny], c), flapSrc = clipHalf(sheet, [-nx, -ny], -c);
  const refl = (p: [number, number]): [number, number] => { const d = nx * p[0] + ny * p[1] - c; return [p[0] - 2 * d * nx, p[1] - 2 * d * ny]; };
  const flap = flapSrc.map(refl);
  return (
    <Stage bg={k.ink}>
      {/* beneath: the next year's print, ink not quite taken */}
      <g>
        <Valley k={k} t={t} id="ppb" camX={0} horizon={470} seed={5} houses={12} lit={0.7} dense={0.55} bridge={880} boat={{ x: 300, y: 776, s: 1.4 }} extraFg={year(items[1] ?? '', 'ppb-y')} />
        <defs><filter id="pp-fresh"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.6" numOctaves={2} seed={4} /><feColorMatrix type="matrix" values="0 0 0 0 0.93  0 0 0 0 0.9  0 0 0 0 0.8  0 0 0 -2.4 1.25" /></filter></defs>
        <rect width={W} height={H} filter="url(#pp-fresh)" opacity={0.5 * fresh} />
      </g>
      {/* on top: this year's print, peeling away */}
      <clipPath id="pp-keep"><path d={polyD(keep)} /></clipPath>
      {keep.length > 2 && <g clipPath="url(#pp-keep)">
        <Valley k={k} t={t} id="ppa" camX={0} horizon={470} seed={5} houses={3} dense={0.55} boat={{ x: 300, y: 776, s: 1.4 }} extraFg={year(items[0] ?? '', 'ppa-y')} />
      </g>}
      {flap.length > 2 && peel > 0 && <g>
        <path d={polyD(flap)} fill="#000" opacity={0.35} transform="translate(14 18)" />
        <path d={polyD(flap)} fill={PAPER2} stroke={k.ink} strokeWidth={3} />
        <clipPath id="pp-flap"><path d={polyD(flap)} /></clipPath>
        <g clipPath="url(#pp-flap)"><g opacity={0.22} transform={`matrix(${1 - 2 * nx * nx} ${-2 * nx * ny} ${-2 * nx * ny} ${1 - 2 * ny * ny} ${2 * c * nx} ${2 * c * ny})`}>
          <Valley k={k} t={t} id="ppf" camX={0} horizon={470} seed={5} houses={3} dense={0.55} boat={null} extraFg={year(items[0] ?? '', 'ppf-y')} />
        </g></g>
        <g clipPath="url(#pp-flap)" opacity={0.25}><path d={Array.from({ length: 40 }, (_, i) => cut(rnd(i) * W, rnd(i * 3) * H, 120, 3)).join('')} fill={k.ink} /></g>
      </g>}
    </Stage>
  );
};

/** A plate of type in the sky: tilt up into open sky, the title cut into an ink block left to right, a red bird. */
const TypeInTheSky: React.FC<SceneProps> = ({ palette, at = 0, title = 'The River Festival', sub }) => {
  const t = useT(at), k = inksOf(palette);
  const tilt = inOut(clamp(t / 1.4)), camY = -lerp(0, 360, tilt), camX = 40 + t * 55;
  const cutU = clamp((t - 1.2) / 1.6);
  const em = /^[\x00-\x7F]*$/.test(title) ? 0.52 : 0.55; // Noto Serif bold: about half an em per letter; Indic clusters a little wider
  const size = Math.min(170, 1380 / Math.max(6, title.length * em)), bw = Math.min(1560, title.length * size * em + 110);
  const ind = isIndic(title) || isIndic(sub ?? ''), gap = ind ? size * 0.42 + 64 : 70;
  const bx = 200, by = 200 + (1 - tilt) * 280, bh = size * (ind ? 1.45 : 1.25) + (sub ? gap + 10 : 30);
  // the bird: flat silhouette, three wing frames on fixed frames
  const wing = Math.floor(t * 8) % 3, bxp = 1640 - t * 90, byp = 560 + Math.sin(t * 2) * 12 + (1 - tilt) * 280;
  // a flat bird silhouette: body, head and beak, forked tail; wings in three fixed poses
  const wings = ['M -6 -4 Q -30 -44 -58 -40 Q -34 -24 -18 4 Z M 6 -4 Q 22 -40 46 -44 Q 30 -22 16 4 Z', 'M -6 -2 Q -34 -12 -64 -2 Q -34 4 -14 6 Z M 6 -2 Q 30 -12 56 -4 Q 32 4 14 6 Z', 'M -6 2 Q -30 22 -54 30 Q -32 10 -14 -2 Z M 6 2 Q 26 24 48 28 Q 28 8 14 -2 Z'][wing];
  const bird = 'M -40 2 Q -20 -10 10 -6 Q 26 -12 34 -6 L 46 -4 L 34 0 Q 24 8 8 8 Q -16 10 -40 2 Z M -38 2 L -62 -8 L -54 4 L -62 14 Z';
  return (
    <Stage bg={k.ink}>
      <Valley k={k} t={t} id="pts" camX={camX} camY={camY} horizon={640} dense={0.85} seed={9} boat={{ x: 900 + t * 40, y: 936 }} houses={5} />
      <g transform={`translate(${bx} ${by})`}>
        <path d={`M -8 6 L ${bw} -4 L ${bw + 10} ${bh + 4} L 0 ${bh + 10} Z`} fill={k.ink} stroke={k.paper} strokeWidth={4} strokeLinejoin="round" />
        <clipPath id="pts-c"><rect x={0} y={-30} width={40 + (bw - 40) * cutU} height={bh + 60} /></clipPath>
        <g clipPath="url(#pts-c)">
          <text x={50} y={size * 1.02} fontFamily={SERIF} fontWeight={700} fontSize={size} fill={k.paper}>{title}</text>
          {sub && <text x={54} y={size * 1.02 + gap} fontFamily={SERIF} fontSize={ind ? 56 : 52} fill={k.paper}>{sub}</text>}
        </g>
        {cutU > 0 && cutU < 1 && <Chips x={40 + (bw - 40) * cutU} y={bh / 2} t={t * 4} k={k} />}
      </g>
      <g transform={`translate(${bxp} ${byp}) scale(-1.5 1.5)`}>
        <path d={bird} fill="none" stroke={k.paper} strokeWidth={6} strokeLinejoin="round" /><path d={wings} fill="none" stroke={k.paper} strokeWidth={6} strokeLinejoin="round" />
        <path d={bird} fill={k.red} /><path d={wings} fill={k.red} />
      </g>
    </Stage>
  );
};

/** Paper scroll: a chain of steps carried by one glide along the river. Each step is a board planted on the bank,
 *  carved as the camera slows to it, numbered like a print in a series; the red boat sails on ahead the whole way. */
const PaperScroll: React.FC<SceneProps> = ({ palette, at = 0, items = ['A clock in orbit', 'A signal at light speed', 'A delay you can measure', 'A position, to metres'] }) => {
  const t = useT(at), k = inksOf(palette), n = clamp(items.length, 1, 5), gap = 1150, sx = 520, fg = 1.35;
  // the glide eases from board to board and slows into a hold on each one (moves at 1.2 s, then every 1.3 s)
  const leg = (i: number) => inOut(clamp((t - (1.2 + (i - 1) * 1.3)) / 0.8));
  const pos = Array.from({ length: n - 1 }, (_, i) => leg(i + 1)).reduce((a, b) => a + b, 0);
  // the boards stand in the foreground layer (it moves 1.35x the camera), so the camera only travels gap/1.35 per
  // step; a slow drift on top keeps a held board sliding gently left
  const camX = pos * gap / fg + 24 * t - 40;
  // the step is broken onto lines here with a margin, since the board's own fit can measure before the serif loads
  // and let a line run past its edge; each line then fits the board whole
  const stepLines = (it: string) => { const f = fitTitle(it, 64, (640 - 56) * 0.84, { family: SERIF, weight: 700 }, 1); return f.lines.map((text) => ({ text, size: f.size })); };
  const arrive = (i: number) => (i === 0 ? 0.5 : 1.2 + (i - 1) * 1.3 + 0.5);
  const boards = items.slice(0, n).map((it, i) => <Board key={i} k={k} id={`pss-b${i}`} x={sx + i * gap} sx={sx} y={400} w={640}
    lines={[{ text: String(i + 1).padStart(2, '0'), size: 44 }, ...stepLines(it)]} u={ramp(t, arrive(i), 0.7, (u) => u)} post={420} />);
  return (
    <Stage bg={k.ink}>
      <Valley k={k} t={t} id="pss" camX={camX} horizon={500} dense={0.5} seed={13} houses={6} boat={{ x: 1150 + camX * 0.62 + t * 30, y: 800, s: 1.3 }} extraFg={<g>{boards}</g>} />
    </Stage>
  );
};

/** press-reveal: the print is pulled. An inked block, its title carved in mirror, comes down onto a sheet of paper
 *  and presses; it lifts away and the print is there: a vignette of the valley (still gliding, as the world does),
 *  the title in ink under it, the red rule, then the line below. The impression is a little uneven, as a hand
 *  pull is. */
const PressReveal: React.FC<SceneProps> = ({ palette, at = 0, title = 'Time is the measurement', sub = 'Position is the answer' }) => {
  const t = useT(at), k = inksOf(palette);
  const sx = 200, sy = 70, sw = W - 400, sh = H - 140; // the sheet
  const down = easeOut(clamp((t - 0.15) / 0.55)), press = t > 0.7 && t < 1.05 ? Math.sin(((t - 0.7) / 0.35) * Math.PI) : 0;
  const lift = inOut(clamp((t - 1.05) / 0.6)), by = lerp(-H - 40, sy, down) - lift * (H + 120), rot = -lift * 9;
  const printed = t > 0.85;
  // fitted with a margin: the bold serif is measured before its font has loaded, and then runs a little wider
  const ft = fitTitle(title, 128, (sw - 200) * 0.82, { family: SERIF, weight: 700 }, 0.6), fs = fitTitle(sub ?? '', 56, (sw - 240) * 0.86, { family: SERIF, italic: true }, 0.8);
  // the vignette gives up height to a title that wraps, so the line below always stays on the sheet
  const below = 40 + ft.size + (ft.lines.length - 1) * ft.size * 1.08 + 86 + (sub ? fs.size + 40 : 0) + 30;
  const vy = sy + 50, vh = Math.min(470, sy + sh - vy - below), ty = vy + vh + 40 + ft.size, lead = ft.size * 1.08;
  const ruleY = ty + (ft.lines.length - 1) * lead + 46, subY = ruleY + 40 + fs.size;
  const ruleU = easeOut(clamp((t - 1.5) / 0.5)), subU = clamp((t - 1.9) / 0.5);
  return (
    <Stage bg={k.ink}>
      <defs>
        <filter id="psp-ink"><feTurbulence type="fractalNoise" baseFrequency={0.05} numOctaves={2} seed={7 + (step12(t) % 2)} /><feDisplacementMap in="SourceGraphic" scale={5} /></filter>
        <clipPath id="psp-v"><rect x={sx + 50} y={vy} width={sw - 100} height={vh} /></clipPath>
      </defs>
      {/* the bench: ink with a few knife marks */}
      <path d={[cut(60, 120, 260, 4), cut(1700, 980, 180, 4, Math.PI), cut(90, 900, 120, 3, -0.2), cut(1760, 160, 120, 3, 2.9)].join('')} fill={k.paper} opacity={0.35} />
      {/* the sheet, slightly pressed down under the block */}
      <g transform={`translate(${W / 2} ${H / 2}) scale(${1 - press * 0.006}) translate(${-W / 2} ${-H / 2})`}>
        <rect x={sx + 14} y={sy + 16} width={sw} height={sh} fill="#000" opacity={0.35} />
        <rect x={sx} y={sy} width={sw} height={sh} fill={k.paper} />
        {printed && <g>
          <g clipPath="url(#psp-v)"><g transform={`translate(${sx + 50} ${vy}) scale(0.78) translate(0 ${-(960 - vh / 0.78)})`}>
            {/* the window's bottom stays on the river (where the boat sails); a shorter window loses sky, not water */}
            <rect x={0} y={960 - vh / 0.78} width={W} height={vh / 0.78} fill={k.ink} />
            <Valley k={k} t={t} id="psp" camX={60 + t * 40} horizon={560} dense={0.7} seed={6} boat={{ x: 1100 + t * 30, y: 846 }} houses={4} />
          </g></g>
          <rect x={sx + 50} y={vy} width={sw - 100} height={vh} fill="none" stroke={k.ink} strokeWidth={6} />
          <g filter="url(#psp-ink)">{ft.lines.map((l, i) => <text key={i} x={W / 2} y={ty + i * lead} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={ft.size} fill={k.ink}>{l}</text>)}</g>
          <rect x={W / 2 - 280} y={ruleY} width={560 * ruleU} height={12} fill={k.red} />
          {sub && <text x={W / 2} y={subY} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={fs.size} fill={k.ink} opacity={0.85 * subU}>{fs.lines.join(' ')}</text>}
          {/* an uneven hand pull: a few pale patches where the ink took lightly */}
          {[0, 1, 2].map((i) => <ellipse key={i} cx={sx + 260 + i * 520 + rnd(i) * 200} cy={ty - ft.size * 0.4} rx={90 + rnd(i * 3) * 60} ry={24} fill={k.paper} opacity={0.22} />)}
        </g>}
      </g>
      {/* the block: ink, carved title in mirror, lowered on, pressed, lifted off and away */}
      {by > -H && <g transform={`translate(${sx} ${by}) rotate(${rot} ${sw} 0)`}>
        <rect x={-10} y={-10} width={sw + 20} height={sh + 20} fill="#2a2622" stroke={k.paper} strokeWidth={4} />
        <rect x={0} y={0} width={sw} height={sh} fill={k.ink} />
        <g transform={`translate(${sw} 0) scale(-1 1)`} opacity={0.55}>
          {ft.lines.map((l, i) => <text key={i} x={sw / 2} y={ty - sy + i * lead} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={ft.size} fill="none" stroke={k.paper} strokeWidth={3}>{l}</text>)}
          <rect x={50} y={vy - sy} width={sw - 100} height={vh} fill="none" stroke={k.paper} strokeWidth={3} />
        </g>
        <path d={Array.from({ length: 26 }, (_, i) => cut(70 + rnd(i) * (sw - 200), 40 + rnd(i + 9) * (sh - 80), 60 + rnd(i * 3) * 120, 3)).join('')} fill={k.paper} opacity={0.3} />
      </g>}
    </Stage>
  );
};

export const PRINT_SCROLL_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'print-scroll/sky-carved-open': SkyCarvedOpen,
  'print-scroll/paper-scroll': PaperScroll,
  'print-scroll/one-red-waking': OneRedWaking,
  'print-scroll/printed-again': PrintedAgain,
  'print-scroll/type-in-the-sky': TypeInTheSky,
  'print-scroll/press-reveal': PressReveal,
};
