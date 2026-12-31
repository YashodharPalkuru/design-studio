// Cartoon History (history-comic), signature scenes: cut-paper puppets of two sides on a printed old map inside comic
// panels, and every change of land is a paper action (cut, pasted, layered, refusing to lie flat, pinned). The map is
// the stage: engraved coast ripples, a dashed graticule, flat fills with a lighter rim, a compass and a scale bar.
// Puppets are card parts joined by brass split pins, moving on twos with a wind-up and a springy settle. Red means
// only "this border is being taken": the scissors' handles and the dashed cut line.
//   cut-and-paste   a dashed border prints, red scissors snip it, the old piece lifts away, the new patch slaps down
//   layer-on-layer  rulers paste patch over patch on one city, a tag each; the page tilts to show the paper stack
//   wont-lie-flat   a puppet presses a patch down; its corner keeps peeling up, and stays up on the last word
//   pin-on-the-map  a slow push to a place; a brass pin drops, its paper label unrolls with the place and year
//   comic-timeline  an engraved road across the old map, a pinned paper tag at each date; a puppet walks it
// A channel can pass its own puppet pictures as `images` [side A, side B] (or `hero` for side A): a cut-out on a 2:3
// transparent canvas, facing right, feet on the bottom edge, no arms, the front shoulder pin at 45% across and 30% down.
// The picture replaces the drawn body; the card arms stay drawn and pinned at that shoulder, so the strikes still play.
// images[2..5] can add the arm pieces as pictures: [upper arm A, forearm A, upper arm B, forearm B], each a cut-out
// hanging straight down, its pin at the top (the forearm ends in the hand), so the arms match the printed coats.
import React from 'react';
import { W, H, back, clamp, easeOut, fitTitle, inOut, lerp, ramp, rnd, useT, usePalette, type Look, type SceneProps } from './shared.tsx';
import { ENGRAVED, HUMANIST, isIndic } from './type.ts';

/** The Cartoon History look. It is defined here, not in worlds.tsx: worlds imports Puppet and withArt from this file, so
 *  importing back would be a cycle (newer Node refuses a cycle loaded through require: ERR_REQUIRE_CYCLE_MODULE). */
export const HISTORY_COMIC: Look = { id: 'history-comic', title: 'Cartoon History', fonts: { display: '"Space Grotesk", "Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', text: '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', mono: '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace' },
  palette: { ground: '#f3e6c8', ground2: '#e8d3a5', ink: '#1d1a17', paper: '#fffaf0', accent: '#d8432f', dim: '#8a7a5c' }, feel: { ease: 'overshoot', maxSpeed: 0.4 } };

const SANS = HUMANIST;
const C = { paper: '#f0e6cf', ink: '#2a2119', sea: '#a4c8cc', seaLine: '#7fa7ad', sideA: '#5f8fcf', sideB: '#c9874a', n1: '#c8b98c', n2: '#a9b494', caption: '#f6e8bf', pin: '#d6ae55', table: '#76665a', card: '#fbf4e2', skin: '#e2b48c', grey: '#b9b2a2' };
type Pal = typeof C & { accent: string };
const palOf = (palette?: SceneProps['palette']): Pal => ({ ...C, accent: usePalette(HISTORY_COMIC, palette).accent === HISTORY_COMIC.palette.accent ? '#c4443a' : usePalette(HISTORY_COMIC, palette).accent });
/** Puppets move on twos: 12 drawings a second. */
const twos = (t: number) => Math.floor(t * 12) / 12;
/** A wind-up (pull back), a strike with ~20 % overshoot and a settle: 0 → 1. */
const strike = (t: number, at: number) => { if (t < at) return 0; const u = t - at; if (u < 0.25) return -0.18 * Math.sin((u / 0.25) * Math.PI / 2); return back(clamp((u - 0.25) / 0.3)); };
const lighten = (hex: string, f: number) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))); return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`; };

// ---------------------------------------------------------------- the printed map

type Pt = [number, number];
const V: Pt[] = [[-80, -80], [560, -80], [1500, -80], [-80, 400], [470, 330], [860, 290], [1500, 380], [-80, 1100], [560, 650], [930, 610], [1500, 1100]];
const REGIONS: number[][] = [[0, 1, 4, 3], [1, 2, 6, 5, 4], [3, 4, 5, 9, 8, 7], [5, 6, 10, 7, 8, 9]];
/** A wobbly shared border between two vertices: the same noise from either end, so neighbours meet exactly. */
const edge = (i: number, j: number): Pt[] => {
  const a = V[Math.min(i, j)], b = V[Math.max(i, j)], n = 9, pts: Pt[] = [];
  for (let s = 0; s <= n; s++) { const u = s / n, w = s === 0 || s === n ? 0 : (rnd(i * 31 + j * 7 + s) - 0.5) * 46; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; pts.push([a[0] + dx * u - (dy / L) * w, a[1] + dy * u + (dx / L) * w]); }
  return i < j ? pts : pts.reverse();
};
const regionD = (r: number[]) => { const pts: Pt[] = []; r.forEach((v, k) => { const e = edge(v, r[(k + 1) % r.length]); pts.push(...e.slice(0, -1)); }); return `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`; };
const LAND = (() => { const pts: Pt[] = []; const cx = 690, cy = 520; for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, r = 470 + Math.sin(a * 3 + 1) * 70 + Math.sin(a * 7) * 28 + (rnd(i) - 0.5) * 30; pts.push([cx + Math.cos(a) * r * 1.22, cy + Math.sin(a) * r * 0.95]); } return `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`; })();

/** The printed old map: sea with engraved ripples off the coast, graticule, regions with lighter rims, compass, scale. */
const MapPrint: React.FC<{ fills: string[]; id: string; names?: { text: string; x: number; y: number; size?: number }[]; skip?: number }> = ({ fills, id, names = [], skip = -1 }) => (
  <g>
    <rect x={-200} y={-200} width={2400} height={1700} fill={C.sea} />
    {[110, 86, 62, 40, 20].map((w, i) => <path key={i} d={LAND} fill="none" stroke={i % 2 ? C.sea : C.seaLine} strokeWidth={w} opacity={i % 2 ? 1 : 0.55 + i * 0.1} strokeLinejoin="round" />)}
    {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${-100 + i * 200} -100 L ${-100 + i * 200} 1200 M -100 ${-60 + i * 160} L 1600 ${-60 + i * 160}`} stroke={C.ink} strokeWidth={2} strokeDasharray="10 12" opacity={0.25} />)}
    <clipPath id={`${id}-land`}><path d={LAND} /></clipPath>
    <g clipPath={`url(#${id}-land)`}>
      {REGIONS.map((r, i) => i === skip ? null : <Patch key={i} d={regionD(r)} fill={fills[i]} id={`${id}-r${i}`} />)}
    </g>
    <path d={LAND} fill="none" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
    <Compass x={1240} y={180} />
    <g transform="translate(980 1000)"><rect width={240} height={14} fill={C.paper} stroke={C.ink} strokeWidth={3} /><rect width={60} height={14} fill={C.ink} /><rect x={120} width={60} height={14} fill={C.ink} /></g>
    {names.map((n, i) => <Engraved key={i} {...n} />)}
  </g>
);
/** A flat print fill with a lighter rim inside its edge, as if the plate inked thin there. */
const Patch: React.FC<{ d: string; fill: string; id: string; rim?: boolean; stroke?: number }> = ({ d, fill, id, rim = true, stroke = 4 }) => (
  <g>
    <clipPath id={id}><path d={d} /></clipPath>
    <path d={d} fill={fill} />
    {rim && <path d={d} fill="none" stroke={lighten(fill, 0.35)} strokeWidth={40} clipPath={`url(#${id})`} opacity={0.8} />}
    <path d={d} fill="none" stroke={C.ink} strokeWidth={stroke} strokeLinejoin="round" />
  </g>
);
/** An engraved place name. With maxW it fits: shrinks a little, then breaks into two lines below the first. */
const Engraved: React.FC<{ text: string; x: number; y: number; size?: number; maxW?: number; minK?: number }> = ({ text, x, y, size = 52, maxW, minK = 0.7 }) => {
  const up = text.toUpperCase(), sp = isIndic(up) ? 0 : 0.12; // spacing splits an Indic vowel sign from its letter
  const font = { family: ENGRAVED, spacing: size * sp };
  let f = maxW ? fitTitle(up, size, maxW, font, minK) : { lines: [up], size };
  // A long name that two lines would shrink below 0.8 of its size takes three lines instead (minK 0 makes fitTitle a plain measure).
  const words = up.split(' ');
  if (maxW && f.size < size * 0.8 && words.length >= 3) {
    const third = [...up].length / 3, l3: string[] = [''];
    for (const w of words) { const cur = l3[l3.length - 1]; if (cur && l3.length < 3 && [...(cur + ' ' + w)].length > third + 2) l3.push(w); else l3[l3.length - 1] = cur ? cur + ' ' + w : w; }
    const s3 = Math.min(size, ...l3.map((l) => fitTitle(l, size, maxW, font, 0).size));
    if (s3 > f.size) f = { lines: l3, size: s3 };
  }
  return <>{f.lines.map((l, i) => <text key={i} x={x} y={y + i * f.size * 1.1} textAnchor="middle" fontFamily={ENGRAVED} fontSize={f.size} letterSpacing={f.size * sp} fill={C.ink} stroke={C.paper} strokeWidth={f.size * 0.12} paintOrder="stroke">{l}</text>)}</>;
};
const Compass: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={62} fill={C.paper} stroke={C.ink} strokeWidth={3} /><circle r={50} fill="none" stroke={C.ink} strokeWidth={1.5} />
    {[0, 90, 180, 270].map((a) => <path key={a} d="M 0 -58 L 11 0 L 0 8 L -11 0 Z" fill={a === 0 ? C.ink : C.paper} stroke={C.ink} strokeWidth={2.5} transform={`rotate(${a})`} />)}
    {/* the compass sits on a map the camera shows at about half size, so its letter is set to read at the 40 px floor there */}
    <text y={-80} textAnchor="middle" fontFamily={ENGRAVED} fontSize={84} fill={C.ink} stroke={C.paper} strokeWidth={10} paintOrder="stroke">N</text>
  </g>
);

// ---------------------------------------------------------------- cut-paper puppets

export type Pose = { arm?: number; fore?: number; arm2?: number; fore2?: number; legA?: number; legB?: number; lean?: number; hop?: number; hat?: number; pop?: number };
/** A cut-paper puppet in profile (about 330 px tall at s = 1, feet at the origin): card parts with a cream cut edge,
 *  brass split pins at the joints, era dress in its side's printed colour. Side A wears a turban and sash; side B a
 *  tricorn and a long coat. `shadow` is its height above the paper. */
/** A puppet picture's box: as tall as the drawn puppet, feet on 0; its shoulder pin (30% down) is ART_DY above the
 *  drawn arm's pivot, so the card arms move up by that much to pin on. */
const ART_H = 400, ART_W = ART_H * (2 / 3), ART_DY = -ART_H * 0.7 + 236;
/** The channel's puppet pictures for this scene, [side A, side B]. */
const PuppetArt = React.createContext<(string | undefined)[]>([]);
/** An arm piece picture in the drawn piece's place: as long as it from the pin down, centred on the pin line. */
const ArmArt: React.FC<{ href: string; top: number; len: number }> = ({ href, top, len }) =>
  <image href={href} x={-len * 0.3} y={top} width={len * 0.6} height={len} preserveAspectRatio="xMidYMin meet" />;
export const Puppet: React.FC<{ x: number; y: number; s?: number; side: 'A' | 'B'; pose?: Pose; facing?: 1 | -1; shadow?: number; cast?: boolean }> = ({ x, y, s = 1, side, pose = {}, facing = 1, shadow = 0, cast = true }) => {
  const arts = React.useContext(PuppetArt), art = arts[side === 'A' ? 0 : 1], [upArt, foreArt] = side === 'A' ? [arts[2], arts[3]] : [arts[4], arts[5]];
  const col = side === 'A' ? C.sideA : C.sideB, deep = lighten(col, -0.3), { arm = 20, fore = -20, arm2 = -10, fore2 = -30, legA = 8, legB = -8, lean = 0, hop = 0, hat = 0, pop = 1 } = pose;
  const part = (d: string, fill: string, k?: string | number) => <g key={k}><path d={d} fill={fill} stroke={C.card} strokeWidth={9} strokeLinejoin="round" paintOrder="stroke" /><path d={d} fill="none" stroke={C.ink} strokeWidth={2.5} strokeLinejoin="round" /></g>;
  const pin = (cx: number, cy: number) => <g><circle cx={cx} cy={cy} r={6.5} fill={C.pin} stroke={C.ink} strokeWidth={2} /><circle cx={cx - 1.5} cy={cy - 1.5} r={2} fill="#fff3c8" /></g>;
  const leg = (rot: number, back: boolean) => (
    <g transform={`rotate(${rot} 0 -138)`}>
      {part('M -15 -140 L 15 -140 L 13 -66 L -13 -66 Z', back ? lighten('#4a3d33', -0.1) : '#4a3d33')}
      {part('M -13 -72 L 13 -72 L 12 -14 L -12 -14 Z', back ? '#d8cbb0' : '#e8dcc0')}
      {part('M -14 -18 L 14 -18 L 40 -4 L 40 6 L -14 6 Z', C.ink)}
      {pin(0, -70)}
    </g>
  );
  const armG = (a: number, f: number, front: boolean) => (
    <g transform={`rotate(${a} 0 -236)`}>
      {upArt ? <ArmArt href={upArt} top={-246} len={76} /> : part('M -12 -240 L 12 -240 L 10 -176 L -10 -176 Z', front ? col : deep)}
      <g transform={`rotate(${f} 0 -180)`}>
        {foreArt ? <ArmArt href={foreArt} top={-190} len={94} /> : <>
          {part('M -10 -184 L 10 -184 L 8 -124 L -8 -124 Z', front ? col : deep)}
          {part('M -11 -128 Q 0 -110 11 -128 Q 14 -104 0 -100 Q -14 -104 -11 -128 Z', C.skin)}</>}
        {pin(0, -180)}
      </g>
      {pin(0, -236)}
    </g>
  );
  // a profile head: round skull, brow, nose, lips, chin, jaw to the neck; an ear, an eye with a brow line
  const face = 'M -24 -262 Q -30 -284 -28 -306 Q -26 -342 6 -346 Q 32 -346 34 -320 L 35 -306 L 46 -296 L 36 -290 L 37 -284 L 33 -280 L 35 -274 Q 30 -262 12 -262 Z';
  const features = (<>
    <path d="M -6 -306 Q -14 -306 -14 -296 Q -14 -286 -6 -288" fill={lighten(C.skin, -0.12)} stroke={C.ink} strokeWidth={2} />
    <circle cx={20} cy={-308} r={3.6} fill={C.ink} /><path d="M 12 -318 L 28 -316" stroke={C.ink} strokeWidth={3} strokeLinecap="round" />
    <path d="M 26 -279 L 33 -280" stroke={C.ink} strokeWidth={2.5} strokeLinecap="round" />
  </>);
  const head = side === 'A'
    ? <>{part(face, C.skin)}{features}
        {part('M 18 -287 Q 30 -292 40 -284 Q 30 -284 22 -280 Z', '#3b2d24')}
        {/* turban: a wrapped dome with folds, a brass jewel and a plume */}
        {part('M -34 -312 Q -40 -360 2 -366 Q 42 -364 38 -318 Q 20 -330 -2 -326 Q -20 -322 -34 -312 Z', '#efe3c7')}
        <path d="M -30 -330 Q 4 -350 34 -332 M -26 -344 Q 6 -360 30 -346" stroke={lighten('#efe3c7', -0.25)} strokeWidth={3} fill="none" />
        <circle cx={22} cy={-340} r={7} fill={C.pin} stroke={C.ink} strokeWidth={2} />
        {part('M 18 -346 Q 34 -396 42 -398 Q 36 -380 28 -346 Z', deep)}</>
    : <>{part(face, C.skin)}{features}
        {part('M -28 -300 Q -40 -290 -36 -270 L -28 -272 Q -30 -288 -22 -296 Z', '#e9e2d4')}
        {part('M -34 -268 L -44 -250 L -30 -252 Z', C.ink)}</>;
  // side B: a tricorn with a paper trim and a brass cockade
  const hatB = side === 'B' ? <>{part('M -56 -320 Q -8 -312 48 -326 L 30 -340 Q 10 -380 -24 -350 Z', C.ink)}<path d="M -50 -322 Q -8 -316 42 -326" stroke="#e9e2d4" strokeWidth={4} fill="none" /><circle cx={-18} cy={-340} r={7} fill={C.pin} stroke={C.ink} strokeWidth={2} /></> : null;
  const coat = side === 'A' ? 'M -30 -254 Q 0 -262 30 -254 L 38 -170 L 46 -112 L -46 -112 L -38 -170 Z' : 'M -32 -254 Q 0 -262 30 -254 L 36 -150 L 52 -100 L 8 -108 L -52 -98 L -38 -150 Z';
  const trim = side === 'A'
    ? <>{part('M -36 -176 L 38 -176 L 39 -158 L -37 -158 Z', '#efe3c7')}{part('M -24 -250 L -10 -250 L 22 -178 L 8 -178 Z', '#efe3c7')}{[0, 1, 2].map((i) => <circle key={i} cx={6} cy={-236 + i * 20} r={3.2} fill={C.pin} stroke={C.ink} strokeWidth={1.5} />)}</>
    : <>{part('M 0 -252 L 26 -252 L 18 -200 L 6 -206 Z', lighten(col, 0.35))}{part('M -4 -250 L 10 -250 L 10 -140 L -4 -140 Z', '#efe3c7')}{[0, 1, 2, 3].map((i) => <circle key={i} cx={3} cy={-232 + i * 24} r={3.4} fill={C.pin} stroke={C.ink} strokeWidth={1.5} />)}</>;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * facing} ${s})`}>
      {cast && <ellipse cx={8 + shadow * 0.3} cy={6 + shadow * 0.2} rx={60 + shadow * 0.3} ry={12} fill="#000" opacity={0.22} />}
      <g transform={`translate(0 ${-hop}) rotate(${lean} 0 -140)`}>
        <g transform={art ? `translate(0 ${ART_DY})` : undefined}>{armG(arm2, fore2, false)}</g>
        {art ? <image href={art} x={-ART_W * 0.45} y={-ART_H} width={ART_W} height={ART_H} preserveAspectRatio="none" /> : <>
          {leg(legB, true)}
          {leg(legA, false)}
          {part(coat, col)}
          {trim}
          <g transform={`translate(0 -262) scale(${pop}) translate(0 262)`}>{head}<g transform={`translate(0 ${-hat})`}>{hatB}</g></g>
          {pin(0, -138)}{pin(0, -262)}
        </>}
        <g transform={art ? `translate(0 ${ART_DY})` : undefined}>{armG(arm, fore, true)}</g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- page, panels, lettering, scissors

/** The page on the table and the reading camera: (cx, cy) the page point at the centre of the frame. */
const PageCam: React.FC<{ cx?: number; cy?: number; zoom?: number; shake?: number; children: React.ReactNode }> = ({ cx = W / 2, cy = H / 2, zoom: z = 1, shake = 0, children }) => { const zoom = z * 0.955; return (
  <div style={{ position: 'absolute', inset: 0, background: C.table, overflow: 'hidden' }}>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
      <defs><filter id="hc-tab"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.4" numOctaves={3} seed={7} /><feColorMatrix type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.16  0 0 0 0 0.12  0 0 0 0.5 0" /></filter></defs>
      <rect width={W} height={H} filter="url(#hc-tab)" />
      <g transform={`translate(${W / 2 + shake} ${H / 2}) scale(${zoom}) translate(${-cx} ${-cy})`}>
        <rect x={14} y={14} width={W - 28} height={H - 28} fill="#000" opacity={0.3} transform="translate(10 12)" />
        <rect x={14} y={14} width={W - 28} height={H - 28} fill={C.paper} />
        {children}
      </g>
    </svg>
  </div>
); };
/** A panel: 8 px ink frame, its art clipped inside. */
const Panel: React.FC<{ x: number; y: number; w: number; h: number; id: string; children: React.ReactNode; bg?: string; dark?: number }> = ({ x, y, w, h, id, children, bg = C.paper, dark = 0 }) => (
  <g>
    <clipPath id={id}><rect x={x} y={y} width={w} height={h} /></clipPath>
    <g clipPath={`url(#${id})`}><rect x={x} y={y} width={w} height={h} fill={bg} /><g transform={`translate(${x} ${y})`}>{children}</g>{dark > 0 && <rect x={x} y={y} width={w} height={h} fill="#1c1a22" opacity={dark} />}</g>
    <rect x={x} y={y} width={w} height={h} fill="none" stroke={C.ink} strokeWidth={8} />
  </g>
);
/** A year tag pasted top left with a thin rule: opaque paper with a small shadow. */
const YearTag: React.FC<{ x: number; y: number; year: string; name?: string; u: number; size?: number }> = ({ x, y, year, name, u, size = 72 }) => {
  if (u <= 0) return null;
  const w = Math.max(year.length * size * 0.5, (name ?? '').length * 25) + 56, h = size + (name ? 60 : 24), lift = (1 - easeOut(u)) * 30;
  return (
    <g transform={`translate(${x} ${y - lift}) rotate(${-1.5 + (1 - u) * 4})`} opacity={clamp(u * 4)}>
      <rect x={4 + lift * 0.5} y={5 + lift * 0.6} width={w} height={h} fill="#000" opacity={0.25} />
      <rect width={w} height={h} fill={C.card} stroke={C.ink} strokeWidth={3} />
      <text x={26} y={size * 0.95} fontFamily={ENGRAVED} fontSize={size} fill={C.ink}>{year}</text>
      <path d={`M 22 ${size + 10} L ${w - 22} ${size + 10}`} stroke={C.ink} strokeWidth={2.5} />
      {name && <text x={26} y={size + 50} fontFamily={ENGRAVED} fontSize={40} letterSpacing={4} fill={C.ink}>{name.toUpperCase()}</text>}
    </g>
  );
};
/** The narration caption: pale yellow box at the bottom of a panel, one line, 44 px. */
const Caption: React.FC<{ x: number; y: number; text: string; u: number; max?: number }> = ({ x, y, text, u, max = 1100 }) => {
  if (u <= 0 || !text) return null;
  // a long caption wraps to two lines (growing up, so the box keeps its bottom edge) before it shrinks, never past its box
  const f = fitTitle(text, 44, max - 50, { family: SANS, weight: 600 }, 0.9), size = f.size, n = f.lines.length;
  const w = Math.min(max, Math.max(...f.lines.map((l) => l.length)) * size * 0.54 + 50), h = size + 34 + (n - 1) * size * 1.15;
  return (
    <g transform={`translate(${x} ${y - (n - 1) * size * 1.15})`} opacity={clamp(u * 4)}>
      <rect x={5} y={6} width={w} height={h} fill="#000" opacity={0.2} />
      <rect width={w} height={h} fill={C.caption} stroke={C.ink} strokeWidth={4} />
      {f.lines.map((l, i) => <text key={i} x={25} y={size + 6 + i * size * 1.15} fontFamily={SANS} fontWeight={600} fontSize={size} fill={C.ink}>{l}</text>)}
    </g>
  );
};
/** A speech bubble above a speaker, tail at its mouth. */
const Bubble: React.FC<{ x: number; y: number; tx: number; ty: number; text: string; u: number }> = ({ x, y, tx, ty, text, u }) => {
  if (u <= 0) return null;
  const size = 48, w = text.length * size * 0.56 + 70, h = size + 50;
  return (
    <g transform={`translate(${x} ${y}) scale(${back(clamp(u))}) translate(${-x} ${-y})`}>
      <path d={`M ${x - 18} ${y + h / 2 - 8} L ${tx} ${ty} L ${x + 22} ${y + h / 2 - 8} Z`} fill={C.card} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
      <ellipse cx={x} cy={y} rx={w / 2} ry={h / 2} fill={C.card} stroke={C.ink} strokeWidth={4} />
      <path d={`M ${x - 14} ${y + h / 2 - 6} L ${x + 18} ${y + h / 2 - 6}`} stroke={C.card} strokeWidth={8} />
      <text x={x} y={y + size * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={size} fill={C.ink}>{text}</text>
    </g>
  );
};
/** Red-handled scissors at (x, y) pointing along angle a (deg), blades open by `open` 0-1. */
const Scissors: React.FC<{ x: number; y: number; a: number; open: number; accent: string; s?: number }> = ({ x, y, a, open, accent, s = 1 }) => {
  const o = 4 + open * 18;
  const blade = 'M 0 -7 L 150 -2 L 156 0 L 0 7 Z';
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s}) translate(-150 0)`}>
      <ellipse cx={30} cy={34} rx={34} ry={10} fill="#000" opacity={0.18} />
      <g transform={`rotate(${-o} 40 0)`}><path d={blade} fill="#dfe2e2" stroke={C.ink} strokeWidth={3} transform="translate(40 0)" /><path d="M 40 0 Q 10 -6 -10 -26" stroke={accent} strokeWidth={14} fill="none" strokeLinecap="round" /><ellipse cx={-28} cy={-34} rx={30} ry={20} fill="none" stroke={accent} strokeWidth={14} /><ellipse cx={-28} cy={-34} rx={30} ry={20} fill="none" stroke={C.ink} strokeWidth={2} /></g>
      <g transform={`rotate(${o} 40 0)`}><path d={blade} fill="#c8cccc" stroke={C.ink} strokeWidth={3} transform="translate(40 0)" /><path d="M 40 0 Q 10 6 -10 26" stroke={accent} strokeWidth={14} fill="none" strokeLinecap="round" /><ellipse cx={-28} cy={34} rx={30} ry={20} fill="none" stroke={accent} strokeWidth={14} /><ellipse cx={-28} cy={34} rx={30} ry={20} fill="none" stroke={C.ink} strokeWidth={2} /></g>
      <circle cx={40} cy={0} r={7} fill={C.pin} stroke={C.ink} strokeWidth={2} />
    </g>
  );
};
/** Points along a region outline (for the dashed line and the scissors' path). */
const outline = (r: number[]) => { const pts: Pt[] = []; r.forEach((v, k) => pts.push(...edge(v, r[(k + 1) % r.length]).slice(0, -1))); return pts; };
const along = (pts: Pt[], u: number): { p: Pt; a: number } => {
  const segs = pts.map((p, i) => Math.hypot(pts[(i + 1) % pts.length][0] - p[0], pts[(i + 1) % pts.length][1] - p[1])), total = segs.reduce((a, b) => a + b, 0);
  let d = clamp(u) * total;
  for (let i = 0; i < pts.length; i++) { if (d <= segs[i] || i === pts.length - 1) { const a = pts[i], b = pts[(i + 1) % pts.length], f = segs[i] ? d / segs[i] : 0; return { p: [lerp(a[0], b[0], f), lerp(a[1], b[1], f)], a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI }; } d -= segs[i]; }
  return { p: pts[0], a: 0 };
};

// main panel geometry (page units) and the map's scale inside it
const MP = { x: 44, y: 44, w: 1390, h: 992 }, SIDE = { x: 1462, w: 414 };
const MAP_S = 0.9, MAP_X = 40, MAP_Y = 30;
/** The border of the middle region that runs over land (where the scissors go). */
const BORDER: Pt[] = [[3, 4], [4, 5], [5, 9], [9, 8], [8, 7]].flatMap(([i, j]) => edge(i, j).slice(0, -1));
/** A paper patch: the region cut to the coast, an opaque card with a printed dashed line inside its edge. */
const PaperPatch: React.FC<{ d: string; fill: string; id: string; land: string }> = ({ d, fill, id, land }) => (
  <g clipPath={`url(#${land})`}>
    <Patch d={d} fill={fill} id={id} />
    <path d={d} fill="none" stroke={C.card} strokeWidth={4} strokeDasharray="16 10" transform="translate(0 0)" opacity={0.9} />
  </g>
);
/** Two bust panels on the right: each side's puppet close, with a speech bubble. */
const Busts: React.FC<{ a: Pose; b: Pose; sayA?: string; sayB?: string; uA: number; uB: number; idp: string }> = ({ a, b, sayA, sayB, uA, uB, idp }) => (
  <>
    <Panel id={`${idp}-a`} x={SIDE.x} y={44} w={SIDE.w} h={480} bg={lighten(C.sideA, 0.6)}>
      <path d="M 0 360 Q 200 330 414 370 L 414 480 L 0 480 Z" fill={lighten(C.sideA, 0.45)} />
      <Puppet x={170} y={860} s={1.75} side="A" pose={a} cast={false} />
      {sayA && <Bubble x={230} y={74} tx={200} ty={170} text={sayA} u={uA} />}
    </Panel>
    <Panel id={`${idp}-b`} x={SIDE.x} y={556} w={SIDE.w} h={480} bg={lighten(C.sideB, 0.6)}>
      <path d="M 0 360 Q 200 330 414 370 L 414 480 L 0 480 Z" fill={lighten(C.sideB, 0.45)} />
      <Puppet x={250} y={860} s={1.75} side="B" facing={-1} pose={b} cast={false} />
      {sayB && <Bubble x={190} y={74} tx={220} ty={170} text={sayB} u={uB} />}
    </Panel>
  </>
);

/** Cut and paste: dashed line prints along the border, red scissors snip, old piece greys and lifts, new one slaps. */
const CutAndPaste: React.FC<SceneProps> = ({ palette, at = 0, title = 'Midland', label = '1799', sub = 'The middle province changes hands', items = ['Ours now!', 'Hey!'] }) => {
  const t = useT(at), tw = twos(t), P = palOf(palette);
  const dash = clamp(t / 0.8), snip = clamp((t - 0.8) / 2.0), lift = clamp((t - 2.8) / 0.4), drop = clamp((t - 3.2) / 0.7), landed = t >= 3.9;
  const slap = landed ? Math.max(0, 1 - (t - 3.9) / 0.15) : 0, shake = slap * 6 * Math.sin(t * 90);
  const sc = along(BORDER, lerp(0.1, 0.92, snip)), d2 = regionD(REGIONS[2]);
  const dropY = (1 - easeOut(drop)) * -200, dropShadow = landed ? 4 : lerp(42, 6, easeOut(drop));
  const fills = [C.n2, C.n1, C.sideB, C.n2];
  const aPose: Pose = { arm: lerp(20, -120, strike(tw, 3.5)), fore: -10, legA: 10, legB: -12, lean: 4 };
  const hit = landed ? clamp((t - 3.9) / 0.5) : 0;
  const bPose: Pose = { arm: 20 + 40 * hit, fore: -60, hat: 30 * Math.sin(hit * Math.PI), hop: 16 * Math.sin(clamp((t - 3.9) / 0.35) * Math.PI) * (landed ? 1 : 0) };
  const borderD = `M${BORDER.map((p) => p.join(' ')).join('L')}`;
  return (
    <PageCam shake={shake}>
      <Panel id="hcp-m" {...MP}>
        <g transform={`translate(${MAP_X} ${MAP_Y}) scale(${MAP_S})`}>
          <MapPrint id="hcp" fills={fills} skip={2} names={[{ text: 'Northmark', x: 300, y: 250 }, { text: 'Eastfold', x: 1080, y: 360 }]} />
          {/* the old piece: greys, lifts, slides away */}
          {lift < 1 && <g transform={`translate(${-lift * 50} ${-lift * 80})`} opacity={1 - lift * 0.9}>
            {lift > 0 && <g clipPath="url(#hcp-land)"><path d={d2} fill="#000" opacity={0.25} transform={`translate(${30 * lift} ${40 * lift})`} /></g>}
            <PaperPatch d={d2} fill={lift > 0 ? C.grey : C.sideB} id="hcp-old" land="hcp-land" />
          </g>}
          {lift >= 1 && <g clipPath="url(#hcp-land)"><path d={d2} fill={lighten(C.paper, -0.06)} stroke={C.ink} strokeWidth={3} strokeDasharray="4 10" /></g>}
          {/* the new patch drops with a big shadow that shrinks, then slaps down */}
          {drop > 0 && <g>
            <g clipPath="url(#hcp-land)"><path d={d2} fill="#000" opacity={0.28} transform={`translate(${dropShadow} ${dropShadow * 1.2})`} /></g>
            <g transform={`translate(0 ${dropY})`}><PaperPatch d={d2} fill={lighten(C.sideA, 0.12)} id="hcp-new" land="hcp-land" /></g>
          </g>}
          {/* the dashed cut line, printed, then followed by the scissors */}
          {t < 3.2 && <g clipPath="url(#hcp-land)"><path d={borderD} fill="none" stroke={P.accent} strokeWidth={9} strokeDasharray="24 14" strokeLinecap="round" opacity={dash} /></g>}
          {snip > 0 && t < 3.0 && <path clipPath="url(#hcp-land)" d={`M${BORDER.slice(0, Math.max(1, Math.floor(BORDER.length * lerp(0.1, 0.92, snip)))).map((p) => p.join(' ')).join('L')}`} fill="none" stroke={C.card} strokeWidth={5} />}
          <Engraved text={title} x={470} y={650 + (drop > 0 && !landed ? dropY : 0)} size={64} maxW={760} />
          {snip > 0 && t < 3.0 && <Scissors x={sc.p[0]} y={sc.p[1]} a={sc.a} open={Math.abs(Math.sin(t * 13))} accent={P.accent} s={1.5} />}
          <Puppet x={170} y={1000} s={0.95} side="A" pose={aPose} shadow={8} />
          <Puppet x={1240} y={1000} s={0.95} side="B" facing={-1} pose={bPose} shadow={8} />
        </g>
        <YearTag x={36} y={36} year={label} u={ramp(t, 3.95, 0.25)} />
        <Caption x={36} y={MP.h - 120} text={sub} u={ramp(t, 0.3, 0.4)} max={MP.w - 300} />
      </Panel>
      <Busts idp="hcp" a={{ arm: lerp(10, -130, strike(tw, 3.5)), fore: -20 }} b={{ ...bPose, arm: -20 - 60 * hit, fore: -70 }} sayA={items[0]} sayB={items[1]} uA={ramp(t, 4.0, 0.3)} uB={ramp(t, 4.3, 0.3)} />
    </PageCam>
  );
};

/** Layer on layer: one city, each ruler pastes a new patch over the last with a tag; tilt to show the stack. */
const LayerOnLayer: React.FC<SceneProps> = ({ palette, at = 0, title = 'Golconda', items = ['Kakatiya', 'Bahmani', 'Qutb Shahi', 'Mughal'], values = [1143, 1364, 1518, 1687], sub = 'One city, four rulers' }) => {
  const t = useT(at), tw = twos(t); palOf(palette);
  const n = Math.min(items.length, 5), cols = [C.sideA, C.sideB, lighten(C.sideA, 0.28), lighten(C.sideB, -0.18), C.n2];
  const pasteAt = (i: number) => 0.2 + i * 0.85, tilt = inOut(clamp((t - (pasteAt(n - 1) + 0.6)) / 0.9));
  const cx = 780, cy = 560;
  const patch = (i: number) => { const r = 200 - i * 14, pts: Pt[] = []; for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2 + i * 0.7, rr = r * (0.86 + rnd(i * 20 + k) * 0.22) * (k % 2 ? 0.97 : 1.03); pts.push([cx + Math.cos(a) * rr * 1.25 + (rnd(i) - 0.5) * 30, cy + Math.sin(a) * rr]); } return `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`; };
  const who = Array.from({ length: n }, (_, i) => i).filter((i) => t >= pasteAt(i)).pop() ?? 0;
  return (
    <PageCam zoom={lerp(1, 1.04, tilt)}>
      <Panel id="hcl-m" {...MP}>
        <g transform={`translate(${MP.w / 2} ${MP.h / 2 + 40 * tilt}) matrix(1 0 ${-0.4 * tilt} ${1 - 0.45 * tilt} 0 0) translate(${-MP.w / 2} ${-MP.h / 2})`}>
          <g transform={`translate(${MAP_X} ${MAP_Y}) scale(${MAP_S})`}>
            <MapPrint id="hcl" fills={[C.n2, C.n1, lighten(C.n1, 0.15), C.n2]} names={[{ text: 'Eastfold', x: 1100, y: 330, size: 80 }]} />
            {Array.from({ length: n }, (_, i) => {
              const u = clamp((t - pasteAt(i)) / 0.4); if (u <= 0) return null;
              const fall = (1 - easeOut(u)) * -150, sh = u < 1 ? lerp(36, 5, easeOut(u)) : 4, stackY = -i * 14 * tilt;
              return (
                <g key={i} transform={`translate(0 ${stackY})`}>
                  {tilt > 0 && <path d={patch(i)} fill={lighten(cols[i], -0.4)} transform="translate(0 14)" />}
                  <path d={patch(i)} fill="#000" opacity={0.25} transform={`translate(${sh} ${sh * 1.2})`} />
                  <g transform={`translate(0 ${fall}) rotate(${(rnd(i * 5) - 0.5) * 8} ${cx} ${cy})`}><Patch d={patch(i)} fill={cols[i]} id={`hcl-p${i}`} /><path d={patch(i)} fill="none" stroke={C.card} strokeWidth={4} strokeDasharray="14 10" /></g>
                </g>
              );
            })}
            <g transform={`translate(0 ${-(n - 1) * 14 * tilt})`}>
              <circle cx={cx} cy={cy} r={22} fill={C.paper} stroke={C.ink} strokeWidth={6} /><circle cx={cx} cy={cy} r={8} fill={C.ink} />
              <Engraved text={title} x={cx} y={cy + 110} size={96} maxW={1040} minK={1} />
            </g>
          </g>
        </g>
        {Array.from({ length: n }, (_, i) => <YearTag key={i} x={36} y={36 + i * 160} year={String(values[i] ?? '')} name={items[i]} size={64} u={ramp(t, pasteAt(i) + 0.35, 0.25)} />)}
        <Caption x={MP.w - 36 - Math.min(700, sub.length * 24 + 50)} y={MP.h - 120} text={sub} u={ramp(t, 0.2, 0.4)} max={700} />
      </Panel>
      <Panel id="hcl-a" x={SIDE.x} y={44} w={SIDE.w} h={992} bg={lighten(who % 2 ? C.sideB : C.sideA, 0.6)}>
        <path d="M 0 800 Q 200 770 414 810 L 414 992 L 0 992 Z" fill={lighten(who % 2 ? C.sideB : C.sideA, 0.45)} />
        {/* each ruler steps in to take the city as their patch is pasted, strikes, and steps aside for the next. Every
            puppet stays mounted (off the panel when not on), so a puppet picture is already loaded when its turn comes,
            never a blank card for a frame */}
        {Array.from({ length: n }, (_, i) => {
          const B = i % 2 === 1, dir = B ? 1 : -1, inU = easeOut(clamp((tw - pasteAt(i) + 0.2) / 0.35)), outU = i < n - 1 ? inOut(clamp((tw - pasteAt(i + 1) + 0.2) / 0.35)) : 0;
          const moving = (inU > 0 && inU < 1) || (outU > 0 && outU < 1), stride = moving ? Math.sin(tw * 16) * 22 : 0;
          const x = 200 + dir * (1 - inU) * 440 + dir * outU * 440;
          return <Puppet key={i} x={x} y={930 - (moving ? Math.abs(Math.sin(tw * 16)) * 10 : 0)} s={2.0} side={B ? 'B' : 'A'} facing={B ? -1 : 1}
            pose={{ arm: i === who ? lerp(10, -110, strike(tw, pasteAt(i) + 0.1)) : 10, fore: -30, legA: 8 + stride, legB: -8 - stride, lean: moving ? 6 : 0, pop: i === who && tw - pasteAt(i) - 0.1 < 0.09 && tw >= pasteAt(i) + 0.1 ? 1.1 : 1 }} cast={false} />;
        })}
      </Panel>
    </PageCam>
  );
};

/** Won't lie flat: a puppet presses a patch down; a corner peels up, gets tugged flat twice, and stays up. */
const WontLieFlat: React.FC<SceneProps> = ({ palette, at = 0, title = 'Eastfold', sub = 'The merger never held', items = ['Stay down!', 'Refused!'] }) => {
  const t = useT(at), tw = twos(t); palOf(palette);
  const tug = (c: number) => Math.max(0, 1 - Math.abs(tw - c) / 0.25);
  const reach = Math.max(tug(2.3), tug(3.2)), press = tw < 1 ? 1 : 0;
  const peel = clamp((tw - 1.0) / 0.5) * (1 - 0.9 * reach) * (tw > 4 ? 1.12 : 1);
  const crinkle = (tw > 2.5 && tw < 2.7) || (tw > 3.4 && tw < 3.6) ? Math.sin(tw * 80) * 3 : 0;
  // a province patch with a ragged edge; its top-right corner folds back along a diagonal
  const px = 360, py = 250, pw = 640, ph = 440, f = 50 + 190 * peel;
  const jag = (x0: number, y0: number, x1: number, y1: number, seed: number, nn = 6) => Array.from({ length: nn }, (_, i) => { const u = (i + 1) / nn; return `L${(lerp(x0, x1, u) + (i < nn - 1 ? (rnd(seed + i) - 0.5) * 30 : 0)).toFixed(1)} ${(lerp(y0, y1, u) + (i < nn - 1 ? (rnd(seed + i * 3) - 0.5) * 30 : 0)).toFixed(1)}`; }).join('');
  const body = `M ${px} ${py + 20} ${jag(px, py + 20, px + pw - f, py, 3)} L ${px + pw} ${py + f} ${jag(px + pw, py + f, px + pw - 20, py + ph, 5, 5)} ${jag(px + pw - 20, py + ph, px + 10, py + ph - 10, 7)} ${jag(px + 10, py + ph - 10, px, py + 20, 9, 5)} Z`;
  const flap = `M ${px + pw - f} ${py} L ${px + pw} ${py + f} L ${px + pw - f * 1.02 + crinkle} ${py + f * 1.02 + crinkle} Z`;
  const pose: Pose = { arm: press ? -95 : lerp(-30, -128, reach), fore: press ? -30 : lerp(-10, -25, reach), arm2: press ? -70 : 10, fore2: -40, lean: press ? 18 : lerp(2, 14, reach), legA: 14, legB: -10 };
  return (
    <PageCam>
      <Panel id="hcw-m" {...MP}>
        <g transform={`translate(${MAP_X} ${MAP_Y}) scale(${MAP_S})`}>
          <MapPrint id="hcw" fills={[C.n2, C.n1, C.sideB, C.n2]} names={[{ text: 'Northmark', x: 230, y: 170 }]} />
          <path d={body} fill="#000" opacity={0.22} transform="translate(5 6)" />
          <Patch d={body} fill={lighten(C.sideA, 0.1)} id="hcw-p" />
          <path d={body} fill="none" stroke={C.card} strokeWidth={4} strokeDasharray="14 10" />
          {peel > 0.02 && <g><path d={flap} fill="#000" opacity={0.25} transform="translate(-12 16)" /><path d={flap} fill="#e9dcc0" stroke={C.ink} strokeWidth={4} strokeLinejoin="round" /></g>}
          <Engraved text={title} x={px + pw / 2 - 30} y={py + ph / 2 + 20} size={64} maxW={760} />
          <Puppet x={px + pw + 150} y={py + ph + 240} s={1.45} side="A" facing={-1} pose={pose} shadow={8} />
        </g>
        <Caption x={36} y={MP.h - 120} text={sub} u={ramp(t, 3.9, 0.3)} max={MP.w - 72} />
      </Panel>
      <Busts idp="hcw" a={{ arm: lerp(-10, -110, reach), fore: -40, pop: reach > 0.9 ? 1.1 : 1 }} b={{ arm: -150 + 12 * Math.sin(tw * 6), fore: -20, hop: tw > 4 ? 14 * Math.abs(Math.sin((tw - 4) * 8)) : 0 }} sayA={items[0]} sayB={items[1]} uA={ramp(t, 1.9, 0.3)} uB={ramp(t, 4.0, 0.3)} />
    </PageCam>
  );
};

/** Pin on the map: a slow push to the place; a brass pin drops in, its paper label unrolls with the place and year. */
const PinOnTheMap: React.FC<SceneProps> = ({ palette, at = 0, title = 'Hampi', label = '1565', sub = 'Where the old capital fell' }) => {
  const t = useT(at), tw = twos(t); palOf(palette);
  const push = inOut(clamp(t / 1.5)), fx = 44 + MAP_X + 900 * MAP_S, fy = 44 + MAP_Y + 560 * MAP_S;
  const drop = clamp((t - 1.5) / 0.45), unroll = easeOut(clamp((t - 2.0) / 0.8));
  const pinY = (1 - easeOut(drop)) * -240, sh = lerp(56, 4, easeOut(drop));
  const tsp = isIndic(title) ? 0 : 6, ft = fitTitle(title.toUpperCase(), 64, 540, { family: ENGRAVED, spacing: tsp }, 0.8), fl = fitTitle(label, 52, 540, { family: ENGRAVED }, 0.8);
  const lw = Math.min(630, Math.max(...ft.lines.map((l) => [...l].length * ft.size * 0.72), ...fl.lines.map((l) => [...l].length * fl.size * 0.6)) + 70), ch = 40 + ft.lines.length * ft.size * 1.15 + fl.lines.length * fl.size * 1.1;
  return (
    // the push stops where the frame still sits inside the map panel, so no page edge shows
    <PageCam cx={clamp(lerp(W / 2, fx + 60, push) + Math.sin(t * 0.6) * 5, 44 + W / 2 / lerp(1, 1.4, push), 1876 - W / 2 / lerp(1, 1.4, push))} cy={clamp(lerp(H / 2, fy - 10, push), 44 + H / 2 / lerp(1, 1.4, push), 1036 - H / 2 / lerp(1, 1.4, push))} zoom={lerp(1, 1.4, push)}>
      <Panel id="hcn-m" x={44} y={44} w={1832} h={992}>
        <g transform={`translate(${MAP_X} ${MAP_Y}) scale(${MAP_S})`}>
          <MapPrint id="hcn" fills={[C.n2, C.sideA, C.sideB, C.n1]} names={[{ text: 'Northmark', x: 470, y: 250 }, { text: 'Eastfold', x: 1080, y: 360 }]} />
          {/* the place: a cut-paper walled city with a temple tower */}
          <g transform="translate(900 560) scale(1.3)">
            {[['M -120 34 L -120 -26 L -100 -26 L -100 -42 L -80 -42 L -80 -26 L -20 -26 L -20 -42 L 0 -42 L 0 -26 L 60 -26 L 60 -42 L 80 -42 L 80 -26 L 120 -26 L 120 34 Z', C.n1], ['M -46 -26 L -46 -64 L -30 -64 L -26 -100 L -14 -100 L -10 -130 L 10 -130 L 14 -100 L 26 -100 L 30 -64 L 46 -64 L 46 -26 Z', C.sideB]].map(([d, f], i) => <g key={i}><path d={d} fill={f} stroke={C.card} strokeWidth={8} paintOrder="stroke" strokeLinejoin="round" /><path d={d} fill="none" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" /></g>)}
            {[-1, 0, 1].map((k) => <path key={k} d={`M -38 ${-50 - k * 0} L 38 -50`} stroke={C.ink} strokeWidth={2} transform={`translate(0 ${k * 14})`} />)}
            <path d="M -14 34 L -14 6 Q 0 -10 14 6 L 14 34 Z" fill={C.ink} />
            <path d="M 0 -130 L 0 -150" stroke={C.ink} strokeWidth={4} />
          </g>
          <Puppet x={760} y={700} s={0.5} side="A" pose={{ arm: lerp(10, -110, strike(tw, 2.3)), fore: -10 }} shadow={4} />
          {drop > 0 && <g transform={`translate(${900 + 130} ${560 - 60})`}>
            <ellipse cx={sh * 0.6} cy={sh * 0.5} rx={18 + sh * 0.15} ry={8} fill="#000" opacity={0.3} />
            <g transform={`translate(0 ${pinY})`}>
              <path d="M 0 0 L -4 -46 L 4 -46 Z" fill="#8a8f8f" stroke={C.ink} strokeWidth={2} />
              <circle cx={0} cy={-62} r={22} fill={C.pin} stroke={C.ink} strokeWidth={4} /><circle cx={-7} cy={-69} r={6} fill="#fff3c8" />
            </g>
            {unroll > 0 && <g transform="translate(40 -20)">
              <rect x={6} y={8} width={lw * unroll} height={ch} fill="#000" opacity={0.22} />
              <rect width={lw * unroll} height={ch} fill={C.card} stroke={C.ink} strokeWidth={4} />
              <clipPath id="hcn-l"><rect width={lw * unroll} height={ch} /></clipPath>
              <g clipPath="url(#hcn-l)">
                {ft.lines.map((l, i) => <text key={i} x={30} y={66 + i * ft.size * 1.15} fontFamily={ENGRAVED} fontSize={ft.size} letterSpacing={tsp} fill={C.ink}>{l}</text>)}
                {fl.lines.map((l, i) => <text key={`l${i}`} x={30} y={66 + ft.lines.length * ft.size * 1.15 + i * fl.size * 1.1} fontFamily={ENGRAVED} fontSize={fl.size} fill={C.ink}>{l}</text>)}
              </g>
              <ellipse cx={lw * unroll} cy={ch / 2} rx={14} ry={ch / 2 + 1} fill="#e3d6b8" stroke={C.ink} strokeWidth={3} opacity={unroll < 1 ? 1 : 0} />
            </g>}
          </g>}
        </g>
      </Panel>
      {sub && <g transform={`translate(${fx - 380} ${fy + 120})`}><Caption x={0} y={0} text={sub} u={ramp(t, 2.8, 0.3)} max={900} /></g>}
    </PageCam>
  );
};

/** Comic timeline: an engraved road across the printed old map, a milestone at each date and a paper tag pinned above
 *  or below it; a puppet walks the road with the camera and points at the last date. The camera pans inside the panel. */
const ComicTimeline: React.FC<SceneProps> = ({ palette, at = 0, title = 'How light got cheap', items = ['1820|Candles', '1850|Gas lamps', '1879|First bulb', '1962|First LED', '2014|LED in every home'] }) => {
  const t = useT(at), tw = twos(t); palOf(palette);
  const PW = 1832, PH = 992, step = 520, y = 560, n = items.length, travel = inOut(clamp((t - 0.6) / (Math.max(1, n - 1) * 0.85)));
  const x0 = 360, last = x0 + (n - 1) * step;
  // the pan ends by about 4 s and rests on the last three tags, all whole; afterwards it keeps a slow drift
  const camX = lerp(PW / 2 - 120, Math.max(PW / 2 - 120, last - PW / 2 + 380), travel) + Math.sin(t * 0.7) * 10;
  const road = (k: number) => y + Math.sin(k / 260) * 26; // the road dips and rises a little, like a hand-drawn route
  const roadD = Array.from({ length: 80 }, (_, i) => { const k = -400 + i * ((last + 900) / 79); return `${i ? 'L' : 'M'}${k.toFixed(1)} ${road(k).toFixed(1)}`; }).join('');
  const walk = travel < 1 ? Math.sin(tw * 9) : 0, px = lerp(x0 - step * 0.8, x0 + (n - 1.6) * step, travel);
  const ft = fitTitle(title.toUpperCase(), 54, 760, { family: ENGRAVED, spacing: isIndic(title) ? 0 : 4 }, 0.8);
  return (
    <PageCam cx={W / 2 + Math.sin(t * 0.5) * 4}>
      <Panel id="hct-p" x={44} y={44} w={PW} h={PH}>
        <g transform={`translate(${(-camX + PW / 2).toFixed(1)} 0)`}>
          {/* the map ground: old paper, a dashed graticule, the sea coast running along the bottom with engraved ripples */}
          {Array.from({ length: Math.ceil((last + 1400) / 220) }, (_, i) => <path key={i} d={`M ${-400 + i * 220} -50 L ${-400 + i * 220} ${PH + 50}`} stroke={C.ink} strokeWidth={2} strokeDasharray="10 12" opacity={0.22} />)}
          {[120, 300, 480, 660, 840].map((gy) => <path key={gy} d={`M -400 ${gy} L ${last + 900} ${gy}`} stroke={C.ink} strokeWidth={2} strokeDasharray="10 12" opacity={0.22} />)}
          <rect x={-400} y={-50} width={last + 1300} height={PH + 100} fill={C.sea} />
          {[0, 1, 2, 3].map((i) => <path key={i} d={Array.from({ length: Math.ceil((last + 1300) / 90) }, (_, j) => { const k = -400 + j * 90 + (i % 2) * 45, yy = i < 2 ? 70 + i * 30 : PH - 70 - (i - 2) * 30; return `M ${k} ${yy} q 20 -8 40 0`; }).join(' ')} stroke={C.seaLine} strokeWidth={3} fill="none" opacity={0.8} />)}
          {/* the land: one printed region per era, split by wobbly borders midway between the dates, each with the plate's
              lighter rim; a sea along the top as well, so the road crosses a strip of coast-to-coast country */}
          {(() => { const top = (k: number) => 150 + Math.sin(k / 170 + 1) * 22 + Math.sin(k / 61) * 8, bot = (k: number) => PH - 150 + Math.sin(k / 210) * 18 + Math.sin(k / 53 + 2) * 7;
            const cuts = [-400, ...items.map((_, i) => x0 + (i + 0.5) * step).slice(0, -1), last + 900];
            const edgeV = (k: number) => Array.from({ length: 9 }, (_, j) => { const yy = lerp(top(k) - 4, bot(k) + 4, j / 8); return `${(k + (j % 2 ? 1 : -1) * (6 + rnd(k + j) * 10)).toFixed(1)} ${yy.toFixed(1)}`; });
            return cuts.slice(0, -1).map((c0, i) => { const c1 = cuts[i + 1], N = 14;
              const tp = Array.from({ length: N + 1 }, (_, j) => { const k = lerp(c0, c1, j / N); return `${k.toFixed(1)} ${top(k).toFixed(1)}`; });
              const bt = Array.from({ length: N + 1 }, (_, j) => { const k = lerp(c1, c0, j / N); return `${k.toFixed(1)} ${bot(k).toFixed(1)}`; });
              const d = `M${[...tp, ...edgeV(c1), ...bt, ...edgeV(c0).reverse()].join('L')}Z`;
              return <Patch key={i} d={d} fill={[C.n1, C.n2][i % 2]} id={`hct-r${i}`} />; }); })()}
          {/* hills and trees engraved on the land, a few per era */}
          <g stroke={C.ink} strokeWidth={3} fill="none" opacity={0.55}>{Array.from({ length: Math.ceil((last + 900) / 160) }, (_, i) => { const hx = -300 + i * 160 + rnd(i * 5) * 60, hy = (i % 2 ? 250 : 790) + rnd(i * 3) * 40; return i % 3 === 2
            ? <path key={i} d={`M ${hx} ${hy} L ${hx} ${hy - 16} M ${hx - 14} ${hy - 14} L ${hx} ${hy - 40} L ${hx + 14} ${hy - 14} Z`} />
            : <path key={i} d={`M ${hx - 34} ${hy} Q ${hx} ${hy - 34} ${hx + 34} ${hy} M ${hx - 16} ${hy - 10} L ${hx - 8} ${hy - 4} M ${hx + 2} ${hy - 16} L ${hx + 10} ${hy - 8}`} />; })}</g>
          {/* the road: a cased paper line, inked edges, with a dashed centre that runs on as time passes */}
          <path d={roadD} fill="none" stroke={C.ink} strokeWidth={30} strokeLinecap="round" />
          <path d={roadD} fill="none" stroke={C.n1} strokeWidth={20} strokeLinecap="round" />
          <path d={roadD} fill="none" stroke={C.ink} strokeWidth={3} strokeDasharray="18 14" strokeDashoffset={-t * 40} opacity={0.7} />
          {/* the walker is drawn under the tags: passing one it goes behind it, never over its words */}
          <Puppet x={px} y={road(px) - 6} s={0.95} side="A" facing={-1} shadow={4} pose={{ legA: 18 * walk, legB: -18 * walk, arm: 10 + 20 * walk, fore: -15, arm2: travel >= 1 ? lerp(-10, 120, ramp(t, 4.3, 0.4, back)) : -10 - 20 * walk, fore2: -30, hop: 5 * Math.abs(walk) }} />
          {items.map((it, i) => { const [year, what = ''] = it.split('|'), x = x0 + i * step, ry = road(x), up = i % 2 === 0;
            const on = ramp(t, 0.5 + i * 0.85 * (n / (n + 0.4)), 0.45, back), ty = up ? ry - 330 : ry + 90;
            const fw = fitTitle(what.toUpperCase(), 40, 330, { family: ENGRAVED, spacing: isIndic(what) ? 0 : 3 }, 0.9), lh = fw.size * 1.12;
            const th = 112 + fw.lines.length * lh;
            // a date the pan has passed fades as it nears the panel's left edge, so no tag is left cut by the frame
            const past = clamp((x - camX + PW / 2 - 40) / 240);
            return <g key={i} opacity={past}>
              {/* the milestone: a cut-paper stone with the road's mark */}
              <path d={`M ${x - 22} ${ry + 14} L ${x - 22} ${ry - 26} Q ${x} ${ry - 50} ${x + 22} ${ry - 26} L ${x + 22} ${ry + 14} Z`} fill={C.card} stroke={C.ink} strokeWidth={5} />
              <circle cx={x} cy={ry - 16} r={6} fill={C.ink} />
              <g opacity={clamp(on * 3)} transform={`translate(${x} ${ty + (1 - clamp(on)) * (up ? -30 : 30)}) rotate(${(i % 2 ? 2 : -2) * on})`}>
                <path d={up ? `M 0 ${th} L 0 ${ry - 30 - ty}` : `M 0 0 L 0 ${ry + 16 - ty}`} stroke={C.ink} strokeWidth={3} strokeDasharray="8 8" />
                <rect x={-196} y={6} width={392} height={th} fill="#000" opacity={0.22} />
                <rect x={-200} y={0} width={392} height={th} fill={C.card} stroke={C.ink} strokeWidth={4} />
                <text x={-4} y={78} textAnchor="middle" fontFamily={ENGRAVED} fontSize={70} fill={C.ink}>{year}</text>
                <path d={`M -170 98 L 162 98`} stroke={C.ink} strokeWidth={2.5} />
                {fw.lines.map((l, k) => <text key={k} x={-4} y={98 + 12 + fw.size * 0.95 + k * lh} textAnchor="middle" fontFamily={ENGRAVED} fontSize={fw.size} letterSpacing={isIndic(what) ? 0 : 3} fill={C.ink}>{l}</text>)}
                {/* a brass split pin holds each tag to the map */}
                <circle cx={-4} cy={18} r={11} fill={C.pin} stroke={C.ink} strokeWidth={3} /><circle cx={-7} cy={15} r={3} fill="#fff3c8" />
              </g>
            </g>; })}
        </g>
        {/* fixed to the panel: the title cartouche, the compass and the scale */}
        <g transform="translate(40 36)">
          <rect x={6} y={8} width={Math.min(840, Math.max(...ft.lines.map((l) => [...l].length * ft.size * 0.74)) + 70)} height={36 + ft.lines.length * ft.size * 1.12} fill="#000" opacity={0.2} />
          <rect width={Math.min(840, Math.max(...ft.lines.map((l) => [...l].length * ft.size * 0.74)) + 70)} height={36 + ft.lines.length * ft.size * 1.12} fill={C.caption} stroke={C.ink} strokeWidth={4} />
          {ft.lines.map((l, i) => <text key={i} x={32} y={18 + ft.size * 0.95 + i * ft.size * 1.12} fontFamily={ENGRAVED} fontSize={ft.size} letterSpacing={isIndic(title) ? 0 : 4} fill={C.ink}>{l}</text>)}
        </g>
        <g transform="scale(0.7)"><Compass x={(PW - 110) / 0.7} y={150 / 0.7} /></g>
        <g transform={`translate(${PW - 330} ${PH - 60})`}><rect width={240} height={14} fill={C.paper} stroke={C.ink} strokeWidth={3} /><rect width={60} height={14} fill={C.ink} /><rect x={120} width={60} height={14} fill={C.ink} /></g>
      </Panel>
    </PageCam>
  );
};

/** An engraved prop for a strip panel, feet on (x, y): 0 a candle, 1 a telegraph pole, 2 an electric bulb on a stand.
 *  `glow` 0-1 lights it. Card-cut like the puppets: a cream rim round each piece, then an ink line. */
const StripProp: React.FC<{ kind: number; x: number; y: number; s: number; glow: number; t: number; accent: string }> = ({ kind, x, y, s, glow, t, accent }) => {
  const part = (d: string, fill: string, k?: string | number) => <g key={k}><path d={d} fill={fill} stroke={C.card} strokeWidth={9 / s} strokeLinejoin="round" paintOrder="stroke" /><path d={d} fill="none" stroke={C.ink} strokeWidth={2.5 / s} strokeLinejoin="round" /></g>;
  const flick = 1 + 0.08 * Math.sin(t * 17) + 0.05 * Math.sin(t * 29);
  if (kind === 0) return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-150} r={120 * flick} fill="#ffd98a" opacity={0.35 * glow} /><circle cx={0} cy={-150} r={60 * flick} fill="#ffe9b0" opacity={0.5 * glow} />
      {part('M -46 0 L 46 0 L 40 -16 L -40 -16 Z', C.pin)}
      {part('M -18 -16 L 18 -16 L 18 -120 Q 0 -128 -18 -120 Z', C.card)}
      <path d="M 0 -122 L 0 -134" stroke={C.ink} strokeWidth={3} />
      {glow > 0 && <path d={`M 0 ${-134} Q ${-12 * flick} ${-150} 0 ${-134 - 40 * flick * glow} Q ${12 * flick} ${-150} 0 ${-134} Z`} fill="#ffb347" stroke={C.ink} strokeWidth={2.5} />}
    </g>
  );
  if (kind === 1) return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {part('M -9 0 L 9 0 L 6 -420 L -6 -420 Z', '#8a6a4a')}
      {part('M -70 -392 L 70 -392 L 70 -380 L -70 -380 Z', '#8a6a4a')}
      {[-55, 0, 55].map((dx) => <g key={dx}>{part(`M ${dx - 6} -392 L ${dx + 6} -392 L ${dx + 5} -404 L ${dx - 5} -404 Z`, C.grey)}</g>)}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <path key={i} d={`M ${Math.cos(a) * 70} ${-230 + Math.sin(a) * 70} L ${Math.cos(a) * (70 + 50 * glow)} ${-230 + Math.sin(a) * (70 + 50 * glow)}`} stroke={accent} strokeWidth={6} strokeLinecap="round" opacity={glow} />; })}
      <circle cx={0} cy={-230} r={150} fill="#fff1b8" opacity={0.3 * glow} />
      {part('M -40 0 L 40 0 L 30 -18 L -30 -18 Z', C.table)}
      {part('M -5 -18 L 5 -18 L 5 -150 L -5 -150 Z', C.grey)}
      {part('M -22 -150 L 22 -150 L 20 -176 L -20 -176 Z', C.pin)}
      {part('M -20 -176 Q -58 -200 -54 -238 Q -50 -284 0 -286 Q 50 -284 54 -238 Q 58 -200 20 -176 Z', glow > 0.5 ? '#fff4c4' : '#e6efee')}
      <path d="M -10 -178 L -12 -228 Q -6 -240 0 -228 Q 6 -240 12 -228 L 10 -178" fill="none" stroke={glow > 0.5 ? '#e08a2a' : C.ink} strokeWidth={3} />
    </g>
  );
};

/** Panel strip: three tall panels paste down on the old paper one after another, each a year with its own colour of
 *  light. A puppet stands in each, big, beside the light of its day: it cups a candle, follows a message running the
 *  telegraph wire, then flinches as a bulb lights the panel that was dark. The narration sits in a caption under each
 *  year tag; the page drifts slowly across. */
const PanelStrip: React.FC<SceneProps> = ({ palette, at = 0, items = ['1820|A candle was the only light at night.', '1870|Wires began to carry messages.', '1879|Then a glass bulb glowed for hours!'] }) => {
  const t = useT(at), tw = twos(t), pl = palOf(palette);
  const pw = 584, ph = 992, gap = 30, x0 = (W - (pw * 3 + gap * 2)) / 2, y0 = 44;
  const tints = [lighten(C.n1, 0.25), lighten(C.sea, 0.25), lighten(C.sideB, 0.55)];
  return (
    <PageCam cx={W / 2 + lerp(-24, 24, inOut(clamp(t / 6)))} zoom={lerp(1, 1.025, inOut(clamp(t / 6)))}>
      {items.slice(0, 3).map((it, i) => {
        const [year, line = ''] = it.split('|'), at0 = 0.2 + i * 1.1, on = clamp((t - at0) / 0.45), x = x0 + i * (pw + gap);
        const kind = i, lit = kind === 2 ? ramp(t, at0 + 1.1, 0.25) : ramp(t, at0 + 0.5, 0.4);
        // the bulb panel is dark until the bulb lights; a flinch as it does
        const dark = kind === 2 ? 0.5 * (1 - lit) : kind === 0 ? 0.18 : 0;
        const flinch = kind === 2 ? Math.max(0, 1 - Math.abs(tw - (at0 + 1.2)) / 0.3) : 0;
        const pose: Pose = kind === 0 ? { arm: -60, fore: -70, arm2: -20, fore2: -40, lean: 8 }
          : kind === 1 ? { arm: lerp(-30, -115, ramp(tw, at0 + 0.6, 0.6, back)), fore: -10, arm2: 10, lean: -4, hat: 0 }
          : { arm: lerp(-20, -120, flinch), fore: -60, arm2: lerp(-10, -70, flinch), fore2: -50, lean: -12 * flinch, hop: 10 * flinch, pop: 1 + 0.06 * flinch };
        const drop = (1 - easeOut(on)) * 40;
        // a message (a bright dot) runs the wire in the telegraph panel, left to right, again and again
        const msg = ((t - at0 - 0.4) * 0.6) % 1;
        return on > 0 && <g key={i} opacity={clamp(on * 3)} transform={`translate(0 ${-drop}) rotate(${(1 - on) * (i % 2 ? 2 : -2)} ${x + pw / 2} ${y0 + ph / 2})`}>
          <rect x={x + 6} y={y0 + 8} width={pw} height={ph} fill="#000" opacity={0.22 * on} />
          <Panel id={`hcs-${i}`} x={x} y={y0} w={pw} h={ph} bg={tints[i]} dark={dark}>
            <path d={`M 0 ${ph - 150} Q ${pw / 2} ${ph - 190} ${pw} ${ph - 140} L ${pw} ${ph} L 0 ${ph} Z`} fill={lighten(tints[i], -0.12)} stroke={C.ink} strokeWidth={3} />
            {kind === 1 && <g>
              <path d={`M -10 ${ph - 600} Q ${pw * 0.37} ${ph - 560} ${pw * 0.74} ${ph - 640} Q ${pw * 0.88} ${ph - 600} ${pw + 10} ${ph - 610}`} fill="none" stroke={C.ink} strokeWidth={3} />
              {msg > 0 && t > at0 + 0.4 && <circle cx={lerp(-10, pw + 10, msg)} cy={msg < 0.74 ? lerp(ph - 600, ph - 640, msg / 0.74) + Math.sin((msg / 0.74) * Math.PI) * 26 : lerp(ph - 640, ph - 610, (msg - 0.74) / 0.26) + Math.sin(((msg - 0.74) / 0.26) * Math.PI) * 12} r={11} fill="#ffe14d" stroke={C.ink} strokeWidth={3} />}
            </g>}
            <StripProp kind={kind} x={pw * (kind === 1 ? 0.74 : 0.72)} y={ph - 156} s={kind === 1 ? 1.2 : 1.7} glow={kind === 1 ? 0 : lit} t={t} accent={pl.accent} />
            <Puppet x={pw * 0.3} y={ph - 130} s={1.55} side={i % 2 ? 'B' : 'A'} facing={1} pose={pose} shadow={8} />
            <YearTag x={26} y={30} year={year} u={ramp(t, at0 + 0.25, 0.35)} size={64} />
            <Caption x={26} y={200} text={line} u={ramp(t, at0 + 0.45, 0.3)} max={pw - 52} />
          </Panel>
        </g>;
      })}
    </PageCam>
  );
};

/** Hands the scene's puppet pictures to every puppet in it. */
export const withArt = (Scene: React.FC<SceneProps>): React.FC<SceneProps> => {
  const WithArt: React.FC<SceneProps> = (props) => <PuppetArt.Provider value={[props.images?.[0] ?? props.hero, ...(props.images?.slice(1) ?? [])]}><Scene {...props} /></PuppetArt.Provider>;
  return WithArt;
};

export const HISTORY_COMIC_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'history-comic/cut-and-paste': withArt(CutAndPaste),
  'history-comic/layer-on-layer': withArt(LayerOnLayer),
  'history-comic/wont-lie-flat': withArt(WontLieFlat),
  'history-comic/pin-on-the-map': withArt(PinOnTheMap),
  'history-comic/comic-timeline': withArt(ComicTimeline),
  'history-comic/panel-strip': withArt(PanelStrip),
};
