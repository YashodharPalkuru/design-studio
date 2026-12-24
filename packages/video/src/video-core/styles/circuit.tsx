// Circuit Flow: a real-looking board seen from above. Copper sits dull under the green mask until current
// reaches it; then the trace lights from its start to a hot head, and each part it passes wakes up and gets
// its silkscreen name. The camera rides the current, then pulls back to show the whole lit path.
//   Power path   current travels from the connector through each part to the chip (the journey scene)
//   Trace flow   buses light one by one into a chip; the board around it is dense and real
//   Chip zoom    the lid lifts off the chip; the die shows its blocks; the pins get their names
//   Map board    a region routed as copper: river slot, towns as test pads, corridors as buses
import React from 'react';
import { W, H, Stage, Cam, HeroImage, clamp, inOut, lerp, ramp, rnd, useT, usePalette, type Look, type Palette, type SceneProps } from './shared.tsx';

const GROT = '"Space Grotesk", "Noto Sans Telugu", "Noto Sans Devanagari", "Inter", sans-serif', INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace';

export const CIRCUIT_FLOW: Look = { id: 'circuit-flow', title: 'Circuit Flow', fonts: { display: GROT, text: INTER, mono: MONO },
  // ground = solder mask, ground2 = copper pour under mask, dim = trace under mask, ink = bare copper/gold,
  // paper = silkscreen, accent = current
  palette: { ground: '#08291d', ground2: '#0b3324', ink: '#caa55a', paper: '#e6efe4', accent: '#fff0bd', dim: '#1b5039' }, feel: { ease: 'linear', maxSpeed: 0.6 } };

type Pt = [number, number];
const pathD = (pts: Pt[]) => pts.map((q, i) => `${i ? 'L' : 'M'} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
const lenOf = (pts: Pt[]) => pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
/** Point at fraction u of a polyline's length. */
export const along = (pts: Pt[], u: number): Pt => {
  const L = lenOf(pts) * clamp(u); let acc = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= L) { const f = d ? (L - acc) / d : 0; return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; } acc += d; }
  return pts[pts.length - 1];
};
/** Fraction of a polyline's length at which it comes closest to x (for parts placed on a trace). */
const uAtX = (pts: Pt[], x: number) => { let best = 0, bd = 1e9; for (let k = 0; k <= 400; k++) { const d = Math.abs(along(pts, k / 400)[0] - x); if (d < bd) { bd = d; best = k / 400; } } return best; };

/** Shared filters and patterns; one per scene, ids prefixed. */
const BoardDefs: React.FC<{ id: string; p: Palette }> = ({ id, p }) => (
  <defs>
    <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={9} result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={22} /></filter>
    <filter id={`${id}-sh`} x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx={0} dy={10} stdDeviation={9} floodColor="#000" floodOpacity={0.55} /></filter>
    <pattern id={`${id}-weave`} width={14} height={14} patternUnits="userSpaceOnUse"><path d="M 0 7 H 14 M 7 0 V 14" stroke="#000" strokeOpacity={0.08} strokeWidth={1.5} /></pattern>
    <pattern id={`${id}-hatch`} width={18} height={18} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={18} height={18} fill={p.ground2} /><path d="M 0 0 V 18" stroke="#000" strokeOpacity={0.12} strokeWidth={3} /></pattern>
    <linearGradient id={`${id}-lid`} x1="0" y1="0" x2="0.5" y2="1"><stop offset={0} stopColor="#34373c" /><stop offset={0.5} stopColor="#1b1d21" /><stop offset={1} stopColor="#121316" /></linearGradient>
    <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1"><stop offset={0} stopColor="#f1f3f5" /><stop offset={0.45} stopColor="#a9afb6" /><stop offset={1} stopColor="#6b7178" /></linearGradient>
    <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1"><stop offset={0} stopColor="#f6dc93" /><stop offset={1} stopColor="#b98c3c" /></linearGradient>
    <radialGradient id={`${id}-cap`} cx="40%" cy="35%" r="70%"><stop offset={0} stopColor="#3a4a66" /><stop offset={1} stopColor="#141b2a" /></radialGradient>
  </defs>
);

/** The mask with its weave, a few copper pours and a light pool. Drawn in board units (w × h). */
const BoardGround: React.FC<{ id: string; p: Palette; w: number; h: number; pours?: [number, number, number, number][] }> = ({ id, p, w, h, pours = [] }) => (
  <g>
    <rect x={-400} y={-400} width={w + 800} height={h + 800} fill={p.ground} />
    {pours.map(([x, y, pw, ph], i) => <rect key={i} x={x} y={y} width={pw} height={ph} rx={18} fill={`url(#${id}-hatch)`} opacity={0.6} />)}
    <rect x={-400} y={-400} width={w + 800} height={h + 800} fill={`url(#${id}-weave)`} />
    <FineTraces p={p} w={w} h={h} />
    {Array.from({ length: Math.round(w * h / 26000) }, (_, i) => <circle key={i} cx={rnd(i * 5.1) * w} cy={rnd(i * 5.1 + 2) * h} r={4} fill={p.ink} opacity={0.55} stroke="#06180f" strokeWidth={2} />)}
  </g>
);

/** The fine signal layer a real board has everywhere: thin trace groups with one 45° jog, ending in via rows,
 *  and via clusters. Dim, under the mask, so the hero traces still own the frame. */
const FineTraces: React.FC<{ p: Palette; w: number; h: number }> = ({ p, w, h }) => {
  const cw = 460, ch = 300, groups: React.ReactNode[] = [];
  for (let gy = -1; gy * ch < h + ch; gy++) for (let gx = -1; gx * cw < w + cw; gx++) {
    const k = (gx + 7) * 131 + (gy + 5) * 17, r = (n: number) => rnd(k * 1.7 + n);
    if (r(0) < 0.3) continue;
    const x0 = gx * cw + r(1) * cw * 0.3, y0 = gy * ch + r(2) * ch * 0.6, n = 3 + Math.floor(r(3) * 4), gap = 13, len = 220 + r(4) * 220, jog = (r(5) > 0.5 ? 1 : -1) * (30 + r(6) * 60), at = len * (0.3 + 0.4 * r(7)), vert = r(8) > 0.7;
    const lines = Array.from({ length: n }, (_, i) => { const o = i * gap, a = at - i * 5;
      const d = vert ? `M ${x0 + o} ${y0} V ${y0 + a} l ${jog} ${Math.abs(jog)} V ${y0 + len}` : `M ${x0} ${y0 + o} H ${x0 + a} l ${Math.abs(jog)} ${jog} H ${x0 + len}`;
      const ex = vert ? x0 + o + jog : x0 + len, ey = vert ? y0 + len : y0 + o + jog;
      return <g key={i}><path d={d} /><circle cx={ex} cy={ey} r={5.5} fill={p.dim} stroke="none" /><circle cx={ex} cy={ey} r={2.2} fill="#06180f" stroke="none" /></g>; });
    groups.push(<g key={k}>{lines}</g>);
    if (r(9) > 0.55) { const vx = x0 + len * r(10), vy = y0 + ch * 0.55 * r(11);
      groups.push(<g key={`v${k}`}>{Array.from({ length: 6 }, (_, i) => <circle key={i} cx={vx + (i % 3) * 18} cy={vy + Math.floor(i / 3) * 18} r={5} fill={p.dim} stroke="none" />)}</g>); }
  }
  return <g fill="none" stroke={p.dim} strokeWidth={3} strokeLinejoin="round" opacity={0.42}>{groups}</g>;
};

/** Bundles of dull parallel traces in the given boxes, so the board is dense like a real one. */
const Bundles: React.FC<{ boxes: [number, number, number, number][]; p: Palette; seed?: number }> = ({ boxes, p, seed = 1 }) => (
  <g fill="none" stroke={p.dim} strokeWidth={6} strokeLinejoin="round" opacity={0.85}>
    {boxes.map(([x, y, w, h], b) => { const n = 3 + Math.floor(rnd(b * 9 + seed) * 4), gap = 22, jog = 40 + rnd(b * 9 + seed + 1) * 80, jx = x + w * (0.3 + 0.4 * rnd(b * 9 + seed + 2)), up = rnd(b * 9 + seed + 3) > 0.5 ? -1 : 1;
      return <g key={b}>{Array.from({ length: n }, (_, i) => { const yy = y + h / 2 + (i - n / 2) * gap; return <path key={i} d={`M ${x} ${yy} H ${jx - i * 4} l ${jog} ${up * jog} H ${x + w}`} />; })}
        {Array.from({ length: n }, (_, i) => <circle key={`v${i}`} cx={x + w} cy={y + h / 2 + (i - n / 2) * gap + up * jog} r={7} fill={p.ink} stroke="#06180f" strokeWidth={2} opacity={0.7} />)}</g>; })}
  </g>
);

/** A trace: dull under the mask; lit from its start up to `lit` (0-1) with a hot head. */
export const Trace: React.FC<{ pts: Pt[]; lit?: number; w?: number; p: Palette; id: string; head?: boolean; heat?: number; packets?: number; t?: number }> = ({ pts, lit = 0, w = 10, p, id, head = true, heat = 1, packets = 0, t = 0 }) => {
  const d = pathD(pts), on = clamp(lit), [hx, hy] = along(pts, on);
  // A straight horizontal or vertical trace has a flat box, and a filter sized by that box (the default) draws nothing:
  // such a trace glows through its own filter, sized in user space around the line.
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const flat = x1 - x0 < 0.5 || y1 - y0 < 0.5, m = w + 60, glow = flat ? `${id}-gl-${Math.round(x0)}-${Math.round(y0)}-${Math.round(x1)}-${Math.round(y1)}` : `${id}-glow`;
  return (
    <g>
      {flat && on > 0 && <defs><filter id={glow} filterUnits="userSpaceOnUse" x={x0 - m} y={y0 - m} width={x1 - x0 + 2 * m} height={y1 - y0 + 2 * m}><feGaussianBlur stdDeviation={9} result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>}
      <path d={d} fill="none" stroke="#061a11" strokeWidth={w + 6} strokeLinejoin="round" strokeLinecap="round" opacity={0.45} />
      <path d={d} fill="none" stroke={p.dim} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#fff" strokeOpacity={0.08} strokeWidth={w * 0.3} strokeLinejoin="round" transform={`translate(${-w * 0.15} ${-w * 0.15})`} />
      {on > 0 && <>
        <path d={d} pathLength={1} strokeDasharray={`${on} 2`} fill="none" stroke={p.ink} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" filter={`url(#${glow})`} opacity={0.35 + 0.55 * heat} />
        <path d={d} pathLength={1} strokeDasharray={`${on} 2`} fill="none" stroke={p.accent} strokeWidth={w * 0.35} strokeLinejoin="round" strokeLinecap="round" opacity={0.25 + 0.6 * heat} />
        {on >= 1 && Array.from({ length: packets }, (_, k) => { const [px, py] = along(pts, ((t * 0.45 + k / packets + rnd(pts[0][1]) ) % 1)); return <circle key={k} cx={px} cy={py} r={w * 0.7} fill="#fff" filter={`url(#${id}-glow)`} />; })}
        {head && on < 1 && <><circle cx={hx} cy={hy} r={w * 3.2} fill={p.accent} opacity={0.35} filter={`url(#${id}-soft)`} /><circle cx={hx} cy={hy} r={w * 0.9} fill="#fff" filter={`url(#${id}-glow)`} /></>}
      </>}
    </g>
  );
};

/** Silkscreen: the board's own printed names. A big name with a small line under it, or a designator. */
export const Silk: React.FC<{ x: number; y: number; text: string; sub?: string; size?: number; p: Palette; on?: number; anchor?: 'start' | 'middle' | 'end' }> = ({ x, y, text, sub, size = 30, p, on = 1, anchor = 'middle' }) => (
  <g opacity={clamp(on)} transform={`translate(0 ${(1 - clamp(on)) * 10})`}>
    <text x={x} y={y} textAnchor={anchor} fontFamily={GROT} fontWeight={500} fontSize={size} letterSpacing={size * 0.06} fill={p.paper}>{text}</text>
    {sub && (() => { const fs = Math.max(40, size * 0.42); // a sub is read, never texture: 40 px floor
      return <text x={x} y={y + size * 0.42 + fs * 0.74} textAnchor={anchor} fontFamily={INTER} fontWeight={500} fontSize={fs} letterSpacing={fs * 0.06} fill={p.paper} opacity={0.75}>{sub.toUpperCase()}</text>; })()}
  </g>
);
const SilkBox: React.FC<{ x: number; y: number; w: number; h: number; p: Palette; des?: string; dot?: boolean }> = ({ x, y, w, h, p, des, dot = true }) => (
  <g stroke={p.paper} strokeWidth={2.5} fill="none" opacity={0.8}>
    <rect x={x} y={y} width={w} height={h} rx={4} />
    {dot && <circle cx={x - 12} cy={y + 8} r={4} fill={p.paper} stroke="none" />}
    {des && <text x={x} y={y - 12} fontFamily={MONO} fontSize={18} fill={p.paper} stroke="none">{des}</text>}
  </g>
);

const Pad: React.FC<{ x: number; y: number; r?: number; id: string; hole?: boolean }> = ({ x, y, r = 14, id, hole = true }) => (
  <g><circle cx={x} cy={y} r={r} fill={`url(#${id}-gold)`} />{hole && <circle cx={x} cy={y} r={r * 0.42} fill="#05140d" />}</g>
);

/** Parts, top view, centred on (x, y). `glow` 0-1 = current is in it. */
type PartProps = { x: number; y: number; id: string; p: Palette; glow?: number; label?: string };
const Halo: React.FC<{ x: number; y: number; r: number; p: Palette; id: string; glow: number }> = ({ x, y, r, p, id, glow }) => glow > 0 ? <circle cx={x} cy={y} r={r} fill={p.accent} opacity={0.22 * glow} filter={`url(#${id}-soft)`} /> : null;

export const UsbC: React.FC<PartProps> = ({ x, y, id, p, glow = 0 }) => (
  <g>
    <Halo x={x} y={y} r={120} p={p} id={id} glow={glow} />
    <rect x={x - 110} y={y - 70} width={170} height={140} rx={26} fill={`url(#${id}-metal)`} filter={`url(#${id}-sh)`} />
    <rect x={x - 100} y={y - 34} width={40} height={68} rx={16} fill="#1b1d20" />
    {Array.from({ length: 6 }, (_, i) => <rect key={i} x={x + 66} y={y - 52 + i * 20} width={34} height={9} rx={2} fill={`url(#${id}-gold)`} />)}
    <SilkBox x={x - 122} y={y - 82} w={232} h={164} p={p} des="J1" dot={false} />
  </g>
);
export const Fuse: React.FC<PartProps> = ({ x, y, id, p, glow = 0 }) => (
  <g>
    <Halo x={x} y={y} r={90} p={p} id={id} glow={glow} />
    <rect x={x - 70} y={y - 22} width={140} height={44} rx={8} fill="#d8e4e6" opacity={0.35} filter={`url(#${id}-sh)`} />
    <rect x={x - 70} y={y - 22} width={30} height={44} rx={5} fill={`url(#${id}-metal)`} /><rect x={x + 40} y={y - 22} width={30} height={44} rx={5} fill={`url(#${id}-metal)`} />
    <path d={`M ${x - 40} ${y} q 10 -10 20 0 t 20 0 t 20 0 t 20 0`} fill="none" stroke={glow > 0.2 ? p.accent : '#cfcfcf'} strokeWidth={3} />
    <SilkBox x={x - 84} y={y - 36} w={168} h={72} p={p} des="F1" dot={false} />
  </g>
);
/** Bridge rectifier: square body with its pins, and the four-diode diamond printed beside it. */
export const Bridge: React.FC<PartProps> = ({ x, y, id, p, glow = 0 }) => {
  const dio = (ax: number, ay: number, bx: number, by: number, k: number) => { const mx = (ax + bx) / 2, my = (ay + by) / 2, a = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
    return <g key={k}><line x1={ax} y1={ay} x2={bx} y2={by} stroke={p.paper} strokeWidth={3} />
      <g transform={`translate(${mx} ${my}) rotate(${a})`}><path d="M -12 -13 L 12 0 L -12 13 Z" fill={glow > 0.3 ? p.accent : p.paper} /><line x1={13} y1={-14} x2={13} y2={14} stroke={p.paper} strokeWidth={4} /></g></g>; };
  const c = 95, dx = x + 175;
  return (
    <g>
      <Halo x={x} y={y} r={170} p={p} id={id} glow={glow} />
      <rect x={x - 80} y={y - 80} width={160} height={160} rx={10} fill={`url(#${id}-lid)`} filter={`url(#${id}-sh)`} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => <Pad key={i} x={x + sx * 100} y={y + sy * 100} r={16} id={id} />)}
      <text x={x} y={y - 10} textAnchor="middle" fontFamily={MONO} fontSize={24} fill="#9aa0a6">~ +</text>
      <text x={x} y={y + 28} textAnchor="middle" fontFamily={MONO} fontSize={24} fill="#9aa0a6">~ −</text>
      <g opacity={0.9}>{dio(dx, y - c, dx + c, y, 0)}{dio(dx - c, y, dx, y - c, 1)}{dio(dx, y + c, dx + c, y, 2)}{dio(dx - c, y, dx, y + c, 3)}</g>
      <text x={x - 112} y={y - 118} fontFamily={MONO} fontSize={18} fill={p.paper} opacity={0.8}>DB1</text>
    </g>
  );
};
export const Electrolytic: React.FC<PartProps & { r?: number; tagBelow?: boolean }> = ({ x, y, id, p, glow = 0, r = 92, tagBelow = false }) => (
  <g>
    <Halo x={x} y={y} r={r * 1.6} p={p} id={id} glow={glow} />
    <circle cx={x} cy={y} r={r + 12} fill="none" stroke={p.paper} strokeWidth={2.5} opacity={0.8} />
    <path d={`M ${x - r - 12} ${y} A ${r + 12} ${r + 12} 0 0 1 ${x} ${y - r - 12} L ${x} ${y + r + 12} A ${r + 12} ${r + 12} 0 0 1 ${x - r - 12} ${y}`} fill={p.paper} opacity={0.16} />
    <circle cx={x} cy={y} r={r} fill={`url(#${id}-cap)`} filter={`url(#${id}-sh)`} />
    <circle cx={x} cy={y} r={r * 0.72} fill={`url(#${id}-metal)`} />
    <path d={`M ${x - r * 0.5} ${y} H ${x + r * 0.5} M ${x} ${y - r * 0.5} V ${y + r * 0.5}`} stroke="#6b7178" strokeWidth={5} />
    <path d={`M ${x - r * 0.95} ${y - r * 0.3} A ${r} ${r} 0 0 1 ${x - r * 0.3} ${y - r * 0.95}`} fill="none" stroke="#cfd6e4" strokeWidth={10} opacity={0.5} />
    <rect x={x - r - 4} y={y - 5} width={14} height={10} fill={glow > 0.2 ? p.accent : '#6b7178'} opacity={0.6 + 0.4 * glow} />
    <text x={x + r + 18} y={tagBelow ? y + r + 24 : y - r} fontFamily={MONO} fontSize={18} fill={p.paper} opacity={0.8}>C1</text>
  </g>
);
export const Inductor: React.FC<PartProps> = ({ x, y, id, p, glow = 0 }) => (
  <g>
    <Halo x={x} y={y} r={110} p={p} id={id} glow={glow} />
    <rect x={x - 62} y={y - 62} width={124} height={124} rx={22} fill="#2b2d31" filter={`url(#${id}-sh)`} />
    <circle cx={x} cy={y} r={40} fill="none" stroke="#45484e" strokeWidth={10} />
    <text x={x} y={y + 10} textAnchor="middle" fontFamily={MONO} fontSize={26} fill="#8b9097">4R7</text>
    <text x={x - 62} y={y - 74} fontFamily={MONO} fontSize={18} fill={p.paper} opacity={0.8}>L1</text>
  </g>
);
/** A chip package: pins on all four sides, lid, laser mark, pin-1 dot. */
export const Chip: React.FC<PartProps & { w?: number; mark?: string; part?: string; des?: string; pins?: number }> = ({ x, y, id, p, glow = 0, w = 220, mark = '', part = 'SX7-2412', des = 'U1', pins = 12 }) => {
  const h = w, x0 = x - w / 2, y0 = y - h / 2, pitch = (w - 40) / (pins - 1), pl = Math.max(16, w * 0.09);
  return (
    <g>
      <Halo x={x} y={y} r={w * 0.9} p={p} id={id} glow={glow} />
      {Array.from({ length: pins }, (_, i) => { const o = 20 + i * pitch; return <g key={i} fill={`url(#${id}-gold)`}>
        <rect x={x0 + o - 5} y={y0 - pl} width={10} height={pl + 6} rx={2} /><rect x={x0 + o - 5} y={y0 + h - 6} width={10} height={pl + 6} rx={2} />
        <rect x={x0 - pl} y={y0 + o - 5} width={pl + 6} height={10} rx={2} /><rect x={x0 + w - 6} y={y0 + o - 5} width={pl + 6} height={10} rx={2} /></g>; })}
      <rect x={x0} y={y0} width={w} height={h} rx={w * 0.04} fill={`url(#${id}-lid)`} stroke="#4d5157" strokeWidth={2} filter={`url(#${id}-sh)`} />
      <rect x={x0 + 8} y={y0 + 6} width={w - 16} height={h * 0.22} rx={6} fill="#fff" opacity={0.05} />
      <circle cx={x0 + w * 0.12} cy={y0 + h * 0.88} r={w * 0.035} fill="none" stroke="#6b6f75" strokeWidth={2.5} />
      <rect x={x - w * 0.12} y={y - h * 0.22} width={w * 0.24} height={w * 0.24} rx={3} fill="none" stroke="#7d828a" strokeWidth={3} />
      <path d={`M ${x - w * 0.07} ${y - h * 0.1} h ${w * 0.14} M ${x} ${y - h * 0.17} v ${w * 0.14}`} stroke="#7d828a" strokeWidth={3} />
      {mark && <text x={x} y={y + h * 0.14} textAnchor="middle" fontFamily={GROT} fontWeight={600} fontSize={w * 0.11} fill="#a9aeb5" letterSpacing={2}>{mark}</text>}
      <text x={x} y={y + h * 0.26} textAnchor="middle" fontFamily={MONO} fontSize={Math.max(14, w * 0.06)} fill="#80858c">{part}</text>
      <rect x={x0 + 10} y={y0 + 10} width={w - 20} height={h - 20} rx={6} fill="none" stroke={p.accent} strokeWidth={3} opacity={0.6 * glow} />
      <text x={x0 - pl} y={y0 - pl - 14} fontFamily={MONO} fontSize={18} fill={p.paper} opacity={0.8}>{des}</text>
    </g>
  );
};
/** Small surface parts, scattered off the traces so the board reads as real. */
const Smd: React.FC<{ x: number; y: number; kind: number; rot: number; n: number; p: Palette }> = ({ x, y, kind, rot, n, p }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    {kind === 0 && <><rect x={-18} y={-8} width={36} height={16} fill="#17181a" /><rect x={-18} y={-8} width={8} height={16} fill="#d4d7da" /><rect x={10} y={-8} width={8} height={16} fill="#d4d7da" /><text x={0} y={-15} textAnchor="middle" fontFamily={MONO} fontSize={13} fill={p.paper} opacity={0.7}>{`R${n}`}</text></>}
    {kind === 1 && <><rect x={-14} y={-9} width={28} height={18} fill="#a98457" /><rect x={-14} y={-9} width={6} height={18} fill="#d4d7da" /><rect x={8} y={-9} width={6} height={18} fill="#d4d7da" /><text x={0} y={-15} textAnchor="middle" fontFamily={MONO} fontSize={13} fill={p.paper} opacity={0.7}>{`C${n}`}</text></>}
    {kind === 2 && <><rect x={-22} y={-14} width={44} height={28} rx={3} fill="#1d1f22" />{[-12, 0, 12].map((o) => <rect key={o} x={o - 3} y={-20} width={6} height={7} fill="#d4d7da" />)}<rect x={-5} y={14} width={10} height={7} fill="#d4d7da" /><text x={0} y={-25} textAnchor="middle" fontFamily={MONO} fontSize={13} fill={p.paper} opacity={0.7}>{`Q${n}`}</text></>}
    {kind === 3 && <><circle r={22} fill="none" stroke={p.paper} strokeWidth={2} opacity={0.7} /><circle r={11} fill="#d4d7da" /><text x={28} y={6} fontFamily={MONO} fontSize={13} fill={p.paper} opacity={0.7}>{`TP${n}`}</text></>}
  </g>
);
const Scatter: React.FC<{ w: number; h: number; n: number; p: Palette; avoid: (x: number, y: number) => boolean; seed?: number }> = ({ w, h, n, p, avoid, seed = 0 }) => (
  <g>{Array.from({ length: n }, (_, i) => { const k = i + seed * 1000, x = 40 + rnd(k * 3) * (w - 80), y = 40 + rnd(k * 3 + 1) * (h - 80);
    return avoid(x, y) ? null : <Smd key={i} x={x} y={y} kind={Math.floor(rnd(k * 3 + 2) * 4)} rot={rnd(k * 7) > 0.5 ? 90 : 0} n={10 + i} p={p} />; })}</g>
);
const MountHole: React.FC<{ x: number; y: number; id: string }> = ({ x, y, id }) => <g><circle cx={x} cy={y} r={40} fill={`url(#${id}-gold)`} /><circle cx={x} cy={y} r={26} fill="#04100a" /></g>;
/** Distance from a point to a polyline (to keep scattered parts off traces). */
const nearPath = (pts: Pt[], x: number, y: number, m: number) => pts.slice(1).some((b, i) => { const a = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
  const u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L), px = a[0] + u * dx, py = a[1] + u * dy; return Math.hypot(x - px, y - py) < m; });

// ------------------------------------------------------------------ Power path (the journey)
const PP_W = 4400, PP_H = 1500;
/** Main power trace with 45° bends between the parts. */
const PP_PATH: Pt[] = [[300, 760], [780, 760], [900, 760], [1060, 760], [1230, 760], [1330, 660], [1560, 660], [1900, 660], [2000, 760], [2300, 760], [2480, 760], [2580, 860], [2960, 860], [3200, 860], [3300, 760], [3760, 760]];
const PP_PARTS: { x: number; y: number; kind: 'usb' | 'fuse' | 'bridge' | 'cap' | 'ind' | 'chip' }[] = [
  { x: 260, y: 760, kind: 'usb' }, { x: 980, y: 760, kind: 'fuse' }, { x: 1640, y: 660, kind: 'bridge' }, { x: 2390, y: 760, kind: 'cap' }, { x: 3080, y: 860, kind: 'ind' }, { x: 3760, y: 760, kind: 'chip' }];
const PP_NAMES = ['Power in', 'Fuse', 'Rectifier', 'Smoothing', 'Regulator', 'The chip'];
const PP_SUBS = ['USB-C · 20 V', 'stops a short', 'one way only', 'fills the gaps', 'steps down to 1 V', 'gets clean power'];
/** Volts after each part (the plot under the path and the live readout). */
const PP_VOLTS = [20, 20, 18.6, 18.6, 1, 1];
/** Voltage along the path, plotted on the board below it like a silkscreened scope trace; drawn up to the current's head. */
const VoltPlot: React.FC<{ x0: number; x1: number; y: number; h: number; head: number; on: number; t: number; p: Palette; id: string; volts: number[]; xs: number[] }> = ({ x0, x1, y, h, head, on, t, p, id, volts, xs }) => {
  if (on <= 0) return null;
  const vmax = Math.max(...volts) * 1.1, Y = (v: number) => y + h - (v / vmax) * h;
  const vAt = (x: number) => { let i = 0; while (i < xs.length - 1 && x >= xs[i + 1]) i++; return volts[i]; };
  const pts: string[] = [];
  for (let x = x0; x <= Math.min(head, x1); x += 12) {
    const between = x > xs[2] && x < xs[3], ripple = between ? Math.sin(x / 28 + t * 9) * 1.4 : x > xs[3] && x < xs[4] ? Math.sin(x / 28 + t * 9) * 0.25 : 0;
    pts.push(`${pts.length ? 'L' : 'M'}${x} ${Y(vAt(x) + ripple).toFixed(1)}`);
  }
  return (
    <g opacity={clamp(on)}>
      <rect x={x0 - 140} y={y - 70} width={x1 - x0 + 280} height={h + 220} rx={18} fill={p.ground} opacity={0.72} stroke={p.dim} strokeWidth={4} />
      {[0, 0.5, 1].map((k) => <line key={k} x1={x0} x2={x1} y1={y + h * k} y2={y + h * k} stroke={p.paper} strokeWidth={2} opacity={0.15} strokeDasharray="10 14" />)}
      {xs.map((x, i) => <line key={i} x1={x} x2={x} y1={y - 20} y2={y + h + 20} stroke={p.paper} strokeWidth={2} opacity={0.12} />)}
      <path d={pts.join('')} fill="none" stroke={p.accent} strokeWidth={22} opacity={0.25} filter={`url(#${id}-soft)`} />
      <path d={pts.join('')} fill="none" stroke={p.accent} strokeWidth={8} strokeLinejoin="round" />
      <text x={x0 - 110} y={y + h + 120} fontFamily={MONO} fontSize={96} fill={p.paper} opacity={0.7} letterSpacing={8}>VOLTS ALONG THE PATH</text>
      {[[xs[0], volts[0]], [xs[3], volts[3]], [xs[5], volts[5]]].map(([x, v], i) => head >= x - 10 &&
        <text key={i} x={x + 30} y={Y(v) - 26} fontFamily={MONO} fontWeight={700} fontSize={84} fill={p.accent}>{`${v.toFixed(1)} V`}</text>)}
    </g>
  );
};

const PowerPath: React.FC<SceneProps> = ({ palette, at = 0, items = PP_NAMES, values, title = 'From the wall to the chip', sub = 'one path, six parts' }) => {
  const t = useT(at), p = usePalette(CIRCUIT_FLOW, palette), id = 'pp';
  const subs = values ? values.map((v) => `${v}`) : PP_SUBS;
  // Current travels 0.3 s → 3.8 s, slowing at each part (smooth steps between part stops).
  const stops = PP_PARTS.map((q) => uAtX(PP_PATH, q.x)), n = stops.length, seg = 3.5 / (n - 1);
  const k = clamp(Math.floor((t - 0.3) / seg), 0, n - 2), f = inOut(clamp((t - 0.3 - k * seg) / seg));
  const lit = t < 0.3 ? 0 : lerp(stops[k], stops[k + 1], f);
  const [hx, hy] = along(PP_PATH, lit);
  const pull = ramp(t, 3.85, 0.7, inOut);
  const cx = lerp(clamp(hx, 700, PP_W - 700), (PP_PARTS[0].x + PP_PARTS[PP_PARTS.length - 1].x) / 2, pull), cy = lerp(hy - 40, PP_H / 2 + 260, pull), zoom = lerp(1.25, 0.43, pull);
  const reached = (i: number) => clamp((lit - stops[i] + 0.015) * 70);
  const avoid = (x: number, y: number) => nearPath(PP_PATH, x, y, 170) || PP_PARTS.some((q) => Math.hypot(x - q.x, y - q.y) < 280) || PP_PARTS.some((q) => Math.abs(x - q.x) < 260 && y > q.y - 470 && y < q.y - 150);
  const side: Pt[][] = [[[1060, 760], [1060, 1060], [1500, 1060]], [[2300, 760], [2300, 460], [2700, 460]], [[3200, 860], [3200, 1160], [3700, 1160], [3760, 1100], [3760, 890]], [[1900, 660], [1900, 360], [2100, 360]]];
  return (
    <Stage bg={p.ground}>
      <BoardDefs id={id} p={p} />
      <Cam cx={cx} cy={cy} zoom={zoom}>
        <BoardGround id={id} p={p} w={PP_W} h={PP_H} pours={[[80, 1180, 1300, 260], [2650, 80, 1500, 300], [1450, 1250, 1000, 220]]} />
        <Bundles p={p} boxes={[[120, 140, 700, 160], [900, 230, 600, 120], [2050, 1000, 700, 140], [2900, 300, 700, 150], [1500, 1150, 600, 120], [3350, 1180, 700, 140], [400, 1050, 500, 120], [3700, 240, 450, 130]]} />
        <Scatter w={PP_W} h={PP_H} n={150} p={p} avoid={avoid} />
        {[[70, 70], [PP_W - 70, 70], [70, PP_H - 70], [PP_W - 70, PP_H - 70]].map(([x, y], i) => <MountHole key={i} x={x} y={y} id={id} />)}
        {side.map((s, i) => <Trace key={i} pts={s} w={8} p={p} id={id} lit={reached([1, 3, 4, 2][i]) * ramp(t, 0.3 + [1, 3, 4, 2][i] * seg, 0.6)} head={false} />)}
        <Trace pts={PP_PATH} w={16} p={p} id={id} lit={lit} />
        {PP_PARTS.map((q, i) => { const g = reached(i) * (0.55 + 0.45 * Math.sin(t * 7 + i));
          const P = { x: q.x, y: q.y, id, p, glow: g };
          return <g key={i}>{q.kind === 'usb' ? <UsbC {...P} /> : q.kind === 'fuse' ? <Fuse {...P} /> : q.kind === 'bridge' ? <Bridge {...P} /> : q.kind === 'cap' ? <Electrolytic {...P} /> : q.kind === 'ind' ? <Inductor {...P} /> : <Chip {...P} w={260} mark="SoC" />}</g>; })}
        {PP_PARTS.map((q, i) => <Silk key={`s${i}`} x={q.x} y={q.y + lerp(-250, i % 2 ? 330 : -260, pull)} text={items[i] ?? ''} sub={subs[i]} size={58 * lerp(1, 1.75, pull)} p={p} on={reached(i) * ramp(t, 0.3 + i * seg - 0.1, 0.35)} />)}
        <text x={PP_W - 340} y={PP_H - 40} fontFamily={MONO} fontSize={22} fill={p.paper} opacity={0.5}>PWR-01 · REV C · 4 LAYER</text>
        <VoltPlot x0={PP_PARTS[0].x} x1={PP_PARTS[PP_PARTS.length - 1].x} y={1250} h={540} head={pull > 0 ? lerp(PP_PARTS[0].x, PP_PARTS[PP_PARTS.length - 1].x, ramp(t, 4.2, 0.7, inOut)) : 0} on={ramp(t, 4.1, 0.4)} t={t} p={p} id={id} volts={PP_VOLTS} xs={PP_PARTS.map((q) => q.x)} />
      </Cam>
      {/* live meter while the camera rides the current: volts count to each part's value */}
      {(() => { const v = lit <= 0 ? 0 : (() => { let i = 0; while (i < n - 1 && lit >= stops[i + 1] - 0.002) i++; const nx = Math.min(n - 1, i + 1), u = clamp((lit - stops[i]) / Math.max(1e-3, stops[nx] - stops[i]));
          return i === 0 ? lerp(0, PP_VOLTS[0], clamp(u * 4)) : lerp(PP_VOLTS[i], PP_VOLTS[nx], clamp((u - 0.7) / 0.3)); })();
        return <g opacity={ramp(t, 0.3, 0.3) * (1 - pull)}>
          <rect x={70} y={H - 205} width={500} height={160} rx={14} fill={p.ground} opacity={0.85} stroke={p.dim} strokeWidth={2} />
          <text x={100} y={H - 150} fontFamily={MONO} fontSize={40} fill={p.paper} opacity={0.75}>PROBE · MAIN RAIL</text>
          <text x={100} y={H - 72} fontFamily={MONO} fontWeight={700} fontSize={60} fill={p.accent}>{`${v.toFixed(1)} V`}</text></g>; })()}
      <g opacity={pull}><Silk x={W / 2} y={150} text={title} sub={sub} size={64} p={p} /></g>
    </Stage>
  );
};

// ------------------------------------------------------------------ Trace flow
/** Buses from the board edges into the chip, routed with 45° bends; left side in, right side out. */
const BUSES: Pt[][] = Array.from({ length: 12 }, (_, i) => {
  const left = i < 6, k = i % 6, y = 230 + k * 124, cy = 440 + k * 40;
  return left ? [[-200, y], [400, y], [400 + Math.abs(cy - y), cy], [800, cy]] : [[2120, H - y], [1520, H - y], [1520 - Math.abs(cy - y), H - cy], [1120, H - cy]];
});

const TraceFlow: React.FC<SceneProps> = ({ palette, at = 0, title = 'Data in', sub = 'every nanosecond', label = 'SX7', items }) => {
  const t = useT(at), p = usePalette(CIRCUIT_FLOW, palette), id = 'tf';
  const names = items ?? ['D0', 'D1', 'D2', 'D3', 'CLK', 'VCC', 'Q0', 'Q1', 'Q2', 'Q3', 'RDY', 'GND'];
  const litOf = (i: number) => ramp(t, 0.35 + (i % 6) * 0.16 + (i >= 6 ? 1.15 : 0), 0.75, (u) => u);
  const chipOn = clamp(litOf(5) * 2) * (0.6 + 0.4 * Math.sin(t * 6));
  const avoid = (x: number, y: number) => (x > 700 && x < 1220 && y > 250 && y < 830) || BUSES.some((b) => nearPath(b, x, y, 60)) || (y < 190 && x > 560 && x < 1360) || y > 960;
  return (
    <Stage bg={p.ground}>
      <BoardDefs id={id} p={p} />
      <Cam zoom={1.04 + 0.1 * inOut(t / 5)} cx={W / 2 + 40 * inOut(t / 5)}>
        <BoardGround id={id} p={p} w={W} h={H} pours={[[60, 860, 560, 170], [1330, 60, 520, 150]]} />
        <Scatter w={W} h={H} n={90} p={p} avoid={avoid} />
        {[[90, 90], [W - 90, 90], [90, H - 90], [W - 90, H - 90]].map(([x, y], i) => <MountHole key={i} x={x} y={y} id={id} />)}
        <Electrolytic x={560} y={150} id={id} p={p} r={58} glow={0} tagBelow />
        <Electrolytic x={1340} y={930} id={id} p={p} r={58} glow={0} />
        {BUSES.map((b, i) => <Trace key={i} pts={b} w={11} p={p} id={id} lit={litOf(i)} heat={1 - 0.75 * ramp(t, 0.35 + (i % 6) * 0.16 + (i >= 6 ? 1.15 : 0) + 0.8, 0.6)} packets={2} t={t} />)}
        {BUSES.map((b, i) => <text key={`n${i}`} x={i < 6 ? 250 : 1670} y={b[i < 6 ? 0 : 0][1] - 18} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={p.paper} opacity={0.75}>{names[i]}</text>)}
        <SilkBox x={715} y={265} w={490} h={550} p={p} />
        <Bundles p={p} boxes={[[1250, 160, 300, 70], [420, 880, 300, 70]]} seed={4} />
        <Chip x={960} y={540} w={420} id={id} p={p} glow={chipOn * 0.5} mark={label} part="8 CORE · 3.2 GHZ · 2412" pins={14} />
        <g transform="translate(560 1000)">{Array.from({ length: 20 }, (_, i) => <rect key={i} x={i * 40} y={0} width={26} height={120} rx={4} fill={`url(#${id}-gold)`} />)}</g>
      </Cam>
      <Silk x={W / 2} y={118} text={title} sub={sub} size={66} p={p} on={ramp(t, 0.2, 0.5)} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Chip zoom
const ChipZoom: React.FC<SceneProps> = ({ palette, at = 0, items = ['Power', 'Clock', 'Data in', 'Data out', 'Ground'], title = 'Inside the package', sub = 'eight cores, one die', hero }) => {
  const t = useT(at), p = usePalette(CIRCUIT_FLOW, palette), id = 'cz';
  const z = lerp(0.8, 1.08, ramp(t, 0, 2.4, inOut));
  const lid = ramp(t, 0.5, 0.9, inOut);
  const pinY = (i: number) => 330 + i * (420 / Math.max(1, items.length - 1));
  return (
    <Stage bg={p.ground}>
      <BoardDefs id={id} p={p} />
      <Cam zoom={z} cx={W * 0.5} cy={H / 2 - 70}>
        <BoardGround id={id} p={p} w={W} h={H} />
        <Bundles p={p} boxes={[[-300, 120, 800, 140], [-300, 820, 800, 160], [1500, 880, 700, 140], [1500, 90, 700, 120]]} seed={7} />
        {Array.from({ length: 12 }, (_, i) => <g key={i} fill={`url(#${id}-gold)`}>
          <rect x={612 + i * 44} y={190} width={22} height={46} rx={3} /><rect x={612 + i * 44} y={844} width={22} height={46} rx={3} />
          <rect x={530} y={272 + i * 44} width={46} height={22} rx={3} /><rect x={1144} y={272 + i * 44} width={46} height={22} rx={3} /></g>)}
        <rect x={576} y={236} width={568} height={608} rx={20} fill="#123d2c" stroke="#2b6248" strokeWidth={5} filter={`url(#${id}-sh)`} />
        {Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, r1 = 205, r2 = 285; return <line key={i} x1={860 + Math.cos(a) * r1} y1={540 + Math.sin(a) * r1} x2={860 + Math.cos(a) * r2} y2={540 + Math.sin(a) * r2} stroke="#e1c57a" strokeWidth={1.6} opacity={0.6 * lid} />; })}
        {hero ? <HeroImage href={hero} x={660} y={340} w={400} h={400} treat="none" id={`${id}-hero`} />
          : <DieShot x={660} y={340} size={400} t={t} accent={p.accent} reveal={ramp(t, 0.9, 1.4)} id={`${id}-die`} />}
        <g transform={`translate(0 ${-lid * 700}) rotate(${-lid * 8} 860 540)`} opacity={1 - lid * 0.9}>
          <rect x={596} y={256} width={528} height={568} rx={16} fill={`url(#${id}-lid)`} stroke="#55595f" strokeWidth={3} filter={`url(#${id}-sh)`} />
          <text x={860} y={560} textAnchor="middle" fontFamily={GROT} fontWeight={600} fontSize={60} fill="#a9aeb5" letterSpacing={4}>SX7</text>
        </g>
        {items.map((it, i) => { const on = ramp(t, 1.9 + i * 0.28, 0.35), y = pinY(i), pinYy = 283 + Math.round((y - 283) / 44) * 44;
          return <g key={i} opacity={on}>
            <path d={`M 1190 ${pinYy} H 1250 L 1290 ${y} H 1360`} fill="none" stroke={p.paper} strokeWidth={3} opacity={0.85} />
            <circle cx={1190} cy={pinYy} r={8} fill={p.accent} filter={`url(#${id}-glow)`} />
            <text x={1380} y={y + 15} fontFamily={GROT} fontWeight={500} fontSize={44} fill={p.paper} letterSpacing={2}>{it}</text></g>; })}
      </Cam>
      <Silk x={W / 2} y={120} text={title} sub={sub} size={62} p={p} on={ramp(t, 0.2, 0.4)} />
    </Stage>
  );
};

/** A die seen under the microscope: cores, cache banks, a graphics block, memory edges and a pad ring, with a sheen. */
export const DieShot: React.FC<{ x: number; y: number; size: number; t: number; accent: string; reveal?: number; id: string }> = ({ x, y, size: S, t, accent, reveal = 1, id }) => {
  const u = S / 100, on = (i: number) => clamp(reveal * 1.6 - i * 0.04);
  const core = (cx: number, cy: number, i: number) => <g key={`c${i}`} opacity={on(i)}>
    <rect x={cx} y={cy} width={18 * u} height={22 * u} fill="#3a3050" stroke="#8a7bb0" strokeWidth={0.25 * u} />
    {Array.from({ length: 6 }, (_, k) => <rect key={k} x={cx + 1.2 * u} y={cy + (1.2 + k * 2.1) * u} width={9 * u} height={1.4 * u} fill={k % 2 ? '#5b4a7e' : '#4a6a7a'} />)}
    <rect x={cx + 11 * u} y={cy + 1.2 * u} width={5.6 * u} height={12 * u} fill="#6d5a3a" />
    {Array.from({ length: 4 }, (_, k) => <rect key={k} x={cx + (1.2 + k * 4.2) * u} y={cy + 15.5 * u} width={3.4 * u} height={5.4 * u} fill="#2f4f5f" stroke="#7fb0c0" strokeWidth={0.15 * u} />)}
  </g>;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <pattern id={`${id}-sram`} width={1.2 * u} height={0.9 * u} patternUnits="userSpaceOnUse"><rect width={1.2 * u} height={0.9 * u} fill="#24324a" /><rect width={1 * u} height={0.5 * u} fill="#3d5878" /></pattern>
        <pattern id={`${id}-gpu`} width={3 * u} height={3 * u} patternUnits="userSpaceOnUse"><rect width={3 * u} height={3 * u} fill="#2a3a2c" /><rect x={0.3 * u} y={0.3 * u} width={2.4 * u} height={2.4 * u} fill="#40603f" /><rect x={0.8 * u} y={0.8 * u} width={1.4 * u} height={1.4 * u} fill="#5f8a4a" /></pattern>
        <clipPath id={`${id}-clip`}><rect width={S} height={S} /></clipPath>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1"><stop offset={0} stopColor="#fff" stopOpacity={0} /><stop offset={0.48} stopColor="#fff" stopOpacity={0} /><stop offset={0.5} stopColor="#e9d8ff" stopOpacity={0.28} /><stop offset={0.53} stopColor="#9ff" stopOpacity={0.12} /><stop offset={0.58} stopColor="#fff" stopOpacity={0} /></linearGradient>
      </defs>
      <rect width={S} height={S} fill="#1c1826" stroke="#b9a66a" strokeWidth={0.6 * u} />
      {Array.from({ length: 4 * 24 }, (_, i) => { const side = Math.floor(i / 24), k = i % 24, q = (3 + k * 3.95) * u;
        const [px, py] = side === 0 ? [q, 0.8 * u] : side === 1 ? [S - 2.6 * u, q] : side === 2 ? [q, S - 2.6 * u] : [0.8 * u, q];
        return <rect key={`p${i}`} x={px} y={py} width={1.8 * u} height={1.8 * u} fill="#c9b273" opacity={on(0)} />; })}
      {[0, 1, 2, 3].map((i) => core((5 + i * 20) * u, 5 * u, i))}
      {[0, 1, 2, 3].map((i) => core((5 + i * 20) * u, 31 * u, i + 4))}
      <rect x={5 * u} y={57 * u} width={78 * u} height={10 * u} fill={`url(#${id}-sram)`} stroke="#7a95c0" strokeWidth={0.2 * u} opacity={on(8)} />
      <rect x={5 * u} y={70 * u} width={52 * u} height={25 * u} fill={`url(#${id}-gpu)`} stroke="#8fc07a" strokeWidth={0.2 * u} opacity={on(10)} />
      <rect x={60 * u} y={70 * u} width={23 * u} height={25 * u} fill="#3b2e2a" stroke="#c0907a" strokeWidth={0.2 * u} opacity={on(12)} />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={62 * u} y={(72 + k * 3.8) * u} width={19 * u} height={2.4 * u} fill="#6a4a3a" opacity={on(12)} />)}
      <rect x={86 * u} y={5 * u} width={9 * u} height={90 * u} fill="#2c2a3e" stroke="#8a7bb0" strokeWidth={0.2 * u} opacity={on(13)} />
      {Array.from({ length: 14 }, (_, k) => <rect key={k} x={87.5 * u} y={(7 + k * 6.2) * u} width={6 * u} height={4 * u} fill="#4b4570" opacity={on(13)} />)}
      <g clipPath={`url(#${id}-clip)`}><rect width={S} height={S} fill={`url(#${id}-sheen)`} transform={`translate(${(((t * 0.18) % 1.6) - 0.8) * S} 0)`} style={{ mixBlendMode: 'screen' }} /></g>
      <rect width={S} height={S} fill="none" stroke={accent} strokeWidth={0.5 * u} opacity={0.4 + 0.3 * Math.sin(t * 3)} />
    </g>
  );
};

// ------------------------------------------------------------------ Timestamp tags (signature)
/** A signal leaves a sensor, runs a length-matched (serpentine) trace and reaches the chip. Silk frames print the time
 *  at both ends, the second repeating the first's format above its own value, and the gap is plotted between them. */
const TS_PATH: Pt[] = (() => {
  const pts: Pt[] = [[360, 600], [580, 600]];
  for (let i = 0; i < 8; i++) { const x = 620 + i * 84; pts.push([x, 600], [x, i % 2 ? 600 : 430], [x + 43, i % 2 ? 600 : 430], [x + 43, 600]); }
  pts.push([1300, 600], [1450, 600]);
  return pts;
})();
const TimestampTags: React.FC<SceneProps> = ({ palette, at = 0, title = 'How fast is a signal?', sub = '36 cm of copper, sensor to chip', values }) => {
  const t = useT(at), p = usePalette(CIRCUIT_FLOW, palette), id = 'ts';
  const [ns, cm] = (values ?? [2.4, 36]).map(Number);
  const t0 = 0.7, t1 = 3.1, lit = clamp((t - t0) / (t1 - t0)), clock = lit * ns, arrived = t >= t1;
  const fmt = (v: number) => `t = ${v.toFixed(1)} ns`;
  const tag1 = ramp(t, t0 - 0.2, 0.3), tag2 = ramp(t, t1 + 0.05, 0.3), gap = ramp(t, t1 + 0.4, 0.5, inOut);
  const avoid = (x: number, y: number) => (x > 140 && x < 1800 && y > 200 && y < 720) || (y > 760 && x > 200 && x < 1700 && y < 1000) || (y < 200 && x > 480 && x < 1440) || (x < 460 && y > 900);
  return (
    <Stage bg={p.ground}>
      <BoardDefs id={id} p={p} />
      <Cam zoom={lerp(0.97, 1.0, ramp(t, 0, 5, inOut))} cx={W / 2} cy={H / 2 + 10}>
        <BoardGround id={id} p={p} w={W} h={H} pours={[[60, 900, 520, 150], [1380, 860, 500, 170]]} />
        <Bundles p={p} boxes={[[80, 120, 520, 120], [1260, 110, 560, 110], [700, 960, 520, 100]]} seed={11} />
        <Scatter w={W} h={H} n={70} p={p} avoid={avoid} seed={3} />
        {[[90, 90], [W - 90, 90], [90, H - 90], [W - 90, H - 90]].map(([x, y], i) => <MountHole key={i} x={x} y={y} id={id} />)}
        <Trace pts={TS_PATH} w={12} p={p} id={id} lit={lit} heat={arrived ? 0.6 : 1} />
        <Chip x={265} y={600} w={150} id={id} p={p} glow={ramp(t, t0 - 0.3, 0.3) * (1 - lit)} des="U3" part="IMU" pins={6} />
        <Chip x={1600} y={600} w={300} id={id} p={p} glow={arrived ? 0.6 + 0.4 * Math.sin(t * 7) : 0} des="U1" part="8 CORE · 2412" pins={12} />
        <Silk x={620 + 4 * 84} y={395} text="length-matched" size={40} p={p} on={ramp(t, 1.4, 0.4)} />
        {/* the two time tags: the second repeats the first's format above its own value */}
        <g opacity={tag1}><rect x={140} y={330} width={330} height={84} rx={6} fill={p.ground} stroke={p.paper} strokeWidth={3} />
          <text x={305} y={386} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={44} fill={p.paper}>{fmt(0)}</text>
          <text x={305} y={300} textAnchor="middle" fontFamily={GROT} fontSize={40} fill={p.paper} opacity={0.8}>leaves the sensor</text></g>
        <g opacity={tag2}><rect x={1420} y={262} width={360} height={140} rx={6} fill={p.ground} stroke={p.accent} strokeWidth={3} />
          <text x={1600} y={312} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.paper} opacity={0.6}>{fmt(0)}</text>
          <text x={1600} y={378} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={48} fill={p.accent}>{fmt(ns)}</text>
          <text x={1600} y={230} textAnchor="middle" fontFamily={GROT} fontSize={40} fill={p.paper} opacity={0.8}>reaches the chip</text></g>
        {/* the gap, plotted between the two stations */}
        {gap > 0 && <g stroke={p.paper} strokeWidth={3} fill="none">
          <path d={`M 360 800 v -30 M 360 785 H ${lerp(360, 1600, gap)}`} />{gap >= 1 && <path d="M 1600 800 v -30" />}
          <text x={950} y={870} textAnchor="middle" fontFamily={GROT} fontWeight={600} fontSize={56} fill={p.accent} stroke="none" opacity={ramp(t, t1 + 0.8, 0.3)}>{`${ns} ns for ${cm} cm`}</text>
          <text x={950} y={930} textAnchor="middle" fontFamily={GROT} fontSize={40} fill={p.paper} stroke="none" opacity={ramp(t, t1 + 1.1, 0.3) * 0.85}>{`about ${Math.round((cm / ns / 30) * 100)}% of the speed of light`}</text>
        </g>}
      </Cam>
      <g opacity={ramp(t, 0.2, 0.3)}>
        <rect x={70} y={H - 205} width={500} height={160} rx={14} fill={p.ground} opacity={0.88} stroke={p.dim} strokeWidth={2} />
        <text x={100} y={H - 150} fontFamily={MONO} fontSize={40} fill={p.paper} opacity={0.75}>SCOPE · CH1 → CH2</text>
        <text x={100} y={H - 72} fontFamily={MONO} fontWeight={700} fontSize={60} fill={p.accent}>{fmt(clock)}</text>
      </g>
      <Silk x={W / 2} y={118} text={title} sub={sub} size={66} p={p} on={ramp(t, 0.1, 0.5)} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Map board (signature)
/** Geography as a system: the region is routed as copper at 0/45/90 degrees, a river cuts in as a milled slot,
 *  towns light as test pads one per spoken name, and corridors fill last as buses of parallel traces. */
const MB_REGION: Pt[] = [[300, 300], [880, 300], [1000, 420], [1500, 420], [1640, 560], [1640, 860], [1540, 960], [560, 960], [420, 820], [300, 820], [300, 300]];
const MB_RIVER: Pt[] = [[1180, 420], [1180, 480], [1100, 560], [1100, 700], [1220, 820], [1220, 960]];
const MB_TOWNS: Pt[] = [[500, 440], [960, 600], [1400, 600], [1460, 840], [760, 840]];
const MB_ROUTES: [number, Pt[]][] = [
  [0, [[500, 440], [660, 600], [960, 600]]], [1, [[960, 600], [1400, 600]]], [1, [[960, 600], [960, 720], [840, 840], [760, 840]]], [2, [[1400, 600], [1460, 660], [1460, 840]]]];
/** The same polyline moved sideways by d (simple mitre at each corner). */
const offsetPath = (pts: Pt[], d: number): Pt[] => pts.map((q, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], nIn = i > 0 ? norm(a, q) : norm(q, b), nOut = i < pts.length - 1 ? norm(q, b) : nIn;
  const nx = nIn[0] + nOut[0], ny = nIn[1] + nOut[1], L = Math.hypot(nx, ny) || 1, k = d / Math.max(0.5, (nx * nIn[0] + ny * nIn[1]) / L);
  return [q[0] + (nx / L) * k, q[1] + (ny / L) * k];
});
const norm = (a: Pt, b: Pt): Pt => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };
const MapBoard: React.FC<SceneProps> = ({ palette, at = 0, title = 'A power grid, as a board', sub = 'towns are test pads, corridors are buses', items = ['Capital', 'Junction', 'Mill town', 'Port', 'Dam'] }) => {
  const t = useT(at), p = usePalette(CIRCUIT_FLOW, palette), id = 'mb';
  const outline = ramp(t, 0.2, 1.5, (u) => u), pour = ramp(t, 1.5, 0.5), river = ramp(t, 1.7, 0.6, inOut);
  const townAt = (i: number) => 2.2 + i * 0.32, routeAt = (r: number) => 3.6 + r * 0.25;
  const avoid = (x: number, y: number) => (x > 260 && x < 1680 && y > 200 && y < 1000) || y < 260;
  const poly = pathD(MB_REGION) + ' Z';
  return (
    <Stage bg={p.ground}>
      <BoardDefs id={id} p={p} />
      <defs><clipPath id={`${id}-reg`}><path d={poly} /></clipPath></defs>
      <Cam zoom={lerp(1.0, 1.04, ramp(t, 0, 5, inOut))} cx={W / 2 + 10} cy={H / 2 + 50}>
        <BoardGround id={id} p={p} w={W} h={H} />
        <Scatter w={W} h={H} n={46} p={p} avoid={avoid} seed={5} />
        {[[90, 90], [W - 90, 90], [90, H - 90], [W - 90, H - 90]].map(([x, y], i) => <MountHole key={i} x={x} y={y} id={id} />)}
        {/* the region: a copper pour inside, the outline routed first */}
        <g clipPath={`url(#${id}-reg)`} opacity={pour}><rect x={0} y={0} width={W} height={H} fill={`url(#${id}-hatch)`} opacity={0.8} />
          <Bundles p={p} boxes={[[340, 700, 300, 90], [1240, 460, 300, 80], [600, 880, 400, 60]]} seed={7} /></g>
        <Trace pts={MB_REGION} w={12} p={p} id={id} lit={outline} heat={outline >= 1 ? 0.45 : 1} />
        {/* the river: a milled slot with plated edges, cut from the top down */}
        {river > 0 && (() => { const n = Math.max(2, Math.ceil(river * MB_RIVER.length)), pts = MB_RIVER.slice(0, n - 1).concat([along(MB_RIVER, river)]); const d = pathD(pts);
          return <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={d} stroke={`url(#${id}-gold)`} strokeWidth={50} /><path d={d} stroke="#020a06" strokeWidth={38} />
            <Silk x={1150} y={470} text="RIVER" size={40} p={p} anchor="end" on={ramp(t, 2.2, 0.3)} /></g>; })()}
        {/* corridors: buses of four parallel traces, lit last */}
        {MB_ROUTES.map(([from, pts], r) => <g key={r}>{[-1.5, -0.5, 0.5, 1.5].map((k) => <Trace key={k} pts={offsetPath(pts, k * 16)} w={7} p={p} id={id} lit={ramp(t, routeAt(r), 0.6, (u) => u)} heat={0.8} head={k === 0.5} />)}{void from}</g>)}
        {/* towns: test pads that light one per name */}
        {MB_TOWNS.map(([x, y], i) => { const on = ramp(t, townAt(i), 0.25), [n] = (items[i] ?? '').split('|');
          return <g key={i}>
            <Halo x={x} y={y} r={70} p={p} id={id} glow={on * (t < townAt(i) + 0.6 ? 1 : 0.5)} />
            <circle cx={x} cy={y} r={34} fill="none" stroke={p.paper} strokeWidth={3} opacity={0.4 + 0.5 * on} />
            <Pad x={x} y={y} r={22} id={id} />
            {on > 0 && <circle cx={x} cy={y} r={10} fill={p.accent} opacity={on} filter={`url(#${id}-glow)`} />}
            <Silk x={x} y={y + (i < 3 ? -56 : 76)} text={n} size={38} p={p} on={on} />
          </g>; })}
      </Cam>
      <Silk x={W / 2} y={118} text={title} sub={sub} size={62} p={p} on={ramp(t, 0.1, 0.5)} />
    </Stage>
  );
};

export const CIRCUIT_LOOKS = [CIRCUIT_FLOW];
export const CIRCUIT_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'circuit-flow/power-path': PowerPath,
  'circuit-flow/timestamp-tags': TimestampTags,
  'circuit-flow/map-board': MapBoard,
  'circuit-flow/trace-flow': TraceFlow,
  'circuit-flow/chip-zoom': ChipZoom,
};
