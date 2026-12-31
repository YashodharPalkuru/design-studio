// Size Zoom signature scenes: flat two-tone shapes on a deep night blue (each shape one colour plus a darker crescent
// toward the lower right), bright things on two rings slightly lighter than the night, sun yellow only for "look here"
// (the guide, rings, sight-line dots, progress), and a corner readout that always says how far we have zoomed. The
// camera zooms evenly in log space; a round guide with a zoom lens for an eye leads the way. No grain.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, back, clamp, easeOut, fitTitle, inOut, lerp, rnd, useT, usePalette, type Palette, type SceneProps } from './shared.tsx';
import { SCALE_ZOOM } from './worlds.tsx';
import { SANS, blob, fit, isIndic } from './type.ts';

const C = { blue: '#4d7cfe', blueS: '#3a5fd9', mint: '#3fd8ae', mintS: '#22b38c', coral: '#ff6b5e', coralS: '#e14b45', sunS: '#f2a12f', creamS: '#f0dcc0', ring1: '#252a63', ring2: '#30367c' };

// ---------------------------------------------------------------- drawing kit

/** A shape in two tones: the shade colour, then the base colour shifted toward the light (upper left) and clipped. */
const Two: React.FC<{ d: string; base: string; shade: string; k?: number; id: string }> = ({ d, base, shade, k = 0.08, id }) => (
  <g><defs><clipPath id={id}><path d={d} /></clipPath></defs><path d={d} fill={shade} />
    <g clipPath={`url(#${id})`}><path d={d} fill={base} transform={`translate(${-k * 300} ${-k * 300})`} /></g></g>
);
const circ = (x: number, y: number, r: number) => `M ${x - r} ${y} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
const rrect = (x: number, y: number, w: number, h: number, r: number) => `M ${x + r} ${y} h ${w - 2 * r} a ${r} ${r} 0 0 1 ${r} ${r} v ${h - 2 * r} a ${r} ${r} 0 0 1 ${-r} ${r} h ${-(w - 2 * r)} a ${r} ${r} 0 0 1 ${-r} ${-r} v ${-(h - 2 * r)} a ${r} ${r} 0 0 1 ${r} ${-r} Z`;

/** Still stars in three colours, a few four-point sparkles breathing slowly. Laid well beyond the frame. */
const Stars: React.FC<{ p: Palette; t: number; seed?: number; zoom?: number }> = ({ p, t, seed = 1, zoom = 1 }) => (
  <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-W / 2} ${-H / 2})`}>
    {Array.from({ length: 170 }, (_, i) => <circle key={i} cx={-600 + rnd(i + seed) * 3100} cy={-400 + rnd(i * 3 + seed) * 1900} r={1.5 + rnd(i * 7) * 2.6} fill={[p.dim, p.ink, p.accent][i % 3]} opacity={0.75} />)}
    {Array.from({ length: 9 }, (_, i) => { const x = 100 + rnd(i * 11 + seed) * 1720, y = 60 + rnd(i * 13 + seed) * 900, s = 14 * (1 + 0.16 * Math.sin(t * 1.9 + i * 2)); return <path key={`s${i}`} d={`M ${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z`} fill={i % 3 ? p.ink : p.accent} />; })}
  </g>
);

/** The guide: a round sun-yellow pod with a zoom lens for an eye. `eye` 0.6 squint .. 1.3 wide; `blink` 0..1; `lens` steps the barrel out. */
const Guide: React.FC<{ x: number; y: number; s: number; p: Palette; t: number; eye?: number; blink?: number; lens?: number; look?: number[]; id: string }> = ({ x, y, s, p, t, eye = 1, blink = 0, lens = 0, look = [0, 0], id }) => {
  const bob = Math.sin(t * 2.2) * 6;
  return (
    <g transform={`translate(${x} ${y + bob * s}) scale(${s})`}>
      <path d="M -26 92 Q 0 150 26 92 Z" fill={C.coral} opacity={0.9 + 0.1 * Math.sin(t * 20)} />
      <path d="M -12 96 Q 0 126 12 96 Z" fill={p.accent} />
      <path d="M -4 -96 Q -10 -130 6 -150" fill="none" stroke={p.dim} strokeWidth={8} strokeLinecap="round" />
      <circle cx={8} cy={-156} r={16} fill={C.coral} />
      <Two id={`${id}-fl`} d="M -96 10 Q -150 -10 -138 50 Q -120 70 -88 50 Z" base={C.mint} shade={C.mintS} k={0.03} />
      <Two id={`${id}-fr`} d="M 96 10 Q 150 -10 138 50 Q 120 70 88 50 Z" base={C.mint} shade={C.mintS} k={0.03} />
      <Two id={`${id}-b`} d={circ(0, 0, 100)} base={p.accent} shade={C.sunS} k={0.06} />
      <circle cx={-62} cy={36} r={13} fill={C.coral} opacity={0.85} /><circle cx={62} cy={36} r={13} fill={C.coral} opacity={0.85} />
      <g transform={`translate(${look[0] * 8} ${look[1] * 8}) scale(${1 + lens * 0.12})`}>
        <circle r={66} fill={p.ink} /><circle r={56} fill={C.blueS} />
        <g transform={`scale(1 ${eye * (1 - blink * 0.92)})`}>
          <circle r={44} fill={p.ground} /><circle cx={look[0] * 6} cy={look[1] * 6} r={26 * (0.8 + eye * 0.2)} fill={C.ring2} />
          <path d="M -26 -10 A 28 28 0 0 1 10 -30" fill="none" stroke={p.ink} strokeWidth={8} strokeLinecap="round" />
          <circle cx={16} cy={14} r={6} fill={p.ink} />
        </g>
      </g>
    </g>
  );
};

/** Earth: blue ocean, mint land with shade, cream cloud swirls, a soft ring of atmosphere; r in px. */
const Earth: React.FC<{ x: number; y: number; r: number; id: string; spin?: number }> = ({ x, y, r, id, spin = 0 }) => {
  const land = [
    [[-0.1, -0.55], [0.25, -0.62], [0.45, -0.3], [0.3, -0.05], [0.42, 0.25], [0.2, 0.42], [0.05, 0.1], [-0.15, -0.1], [-0.25, -0.35]],
    [[-0.75, -0.15], [-0.5, -0.4], [-0.3, -0.2], [-0.42, 0.15], [-0.6, 0.3], [-0.78, 0.1]],
    [[0.5, 0.45], [0.72, 0.38], [0.76, 0.6], [0.55, 0.66]],
  ];
  const sm = (pts: number[][]) => blob(pts.map((q) => [x + (q[0] + spin) * r, y + q[1] * r] as [number, number]));
  return (
    <g>
      <circle cx={x} cy={y} r={r * 1.22} fill={C.ring1} /><circle cx={x} cy={y} r={r * 1.1} fill={C.ring2} />
      <defs><clipPath id={`${id}-c`}><circle cx={x} cy={y} r={r} /></clipPath></defs>
      <circle cx={x} cy={y} r={r} fill={C.blue} />
      <g clipPath={`url(#${id}-c)`}>
        {land.map((l, i) => <g key={i}><path d={sm(l)} fill={C.mintS} /><path d={sm(l)} fill={C.mint} transform={`translate(${-r * 0.03} ${-r * 0.03})`} /></g>)}
        {[[-0.2, -0.75, 0.5], [0.35, 0.05, 0.42], [-0.55, 0.5, 0.36], [0.1, 0.75, 0.4]].map(([cx, cy, w], i) => <path key={i} d={`M ${x + (cx + spin * 1.4) * r} ${y + cy * r} q ${w * r * 0.5} ${-r * 0.1} ${w * r} 0`} fill="none" stroke={p0.ink} strokeWidth={r * 0.07} strokeLinecap="round" opacity={0.9} />)}
        <path d={`M ${x + r * 0.2} ${y - r * 1.1} A ${r} ${r} 0 0 1 ${x + r * 0.2} ${y + r * 1.1} A ${r * 1.15} ${r * 1.15} 0 0 0 ${x + r * 0.2} ${y - r * 1.1} Z`} fill="#1d2052" opacity={0.35} transform={`translate(${r * 0.55} 0)`} />
      </g>
    </g>
  );
};
const p0 = SCALE_ZOOM.palette;

/** A small tag above, one cream line below, joined to (tx, ty) by a thin leader; wipes in left to right. */
const Label: React.FC<{ x: number; y: number; tx: number; ty: number; tag: string; line: string; u: number; p: Palette; plate?: boolean; up?: boolean }> = ({ x, y: y0, tx, ty, tag, line, u, p, plate, up }) => {
  if (u <= 0) return null;
  // the line fits the room right of the label (measured, not guessed), breaking into two before it shrinks far
  const room = Math.min(620, W - x - 60), fl = fitTitle(line, 60, room, { family: SANS, weight: 600 }, 0.75), s = fl.size;
  // the tag fits the same room: a long tag shrinks, then breaks, its extra line going upward so the line below stays put
  const sp = isIndic(tag) ? 0 : 6, tf = fitTitle(tag.toUpperCase(), 40, room, { family: SANS, weight: 700, spacing: sp }, 0.8), tn = tf.lines.length;
  // `up`: a label near the bottom edge grows upward when its line breaks in two, so the second line stays in frame
  const y = up ? y0 - (fl.lines.length - 1) * s * 1.1 : y0;
  const w = Math.max(Math.max(...tf.lines.map((l) => l.length)) * tf.size * 0.65, Math.max(...fl.lines.map((l) => l.length)) * s * 0.55) + 40;
  return <g>
    {/* the leader meets the label on the side it comes from: above the tag, below the line, or at its left edge */}
    <path d={`M ${tx} ${ty} L ${ty < y - 90 ? `${x + 24} ${y - 88 - (tn - 1) * tf.size * 1.1}` : ty > y + 50 ? `${x + 24} ${y + 58 + (fl.lines.length - 1) * s * 1.1}` : `${x - 26} ${ty > y ? y + 20 : y - 54}`}`} stroke={p.accent} strokeWidth={6} strokeLinecap="round" opacity={clamp(u * 3)} />
    <g style={{ clipPath: `inset(-20px ${100 - clamp(u) * 100}% -40px -20px)` }}>
      {plate && <rect x={x - 24} y={y - 92 - (tn - 1) * tf.size * 1.1} width={w} height={170 + (tn - 1) * tf.size * 1.1 + (fl.lines.length - 1) * s * 1.1} rx={24} fill={p.ground} />}
      {tf.lines.map((l, i) => <text key={i} x={x} y={y - 40 - (tn - 1 - i) * tf.size * 1.1} fontFamily={SANS} fontWeight={700} fontSize={tf.size} letterSpacing={sp} fill={p.accent}>{l}</text>)}
      {fl.lines.map((l, i) => <text key={i} x={x} y={y + 30 + i * s * 1.1} fontFamily={SANS} fontWeight={600} fontSize={s} fill={p.ink}>{l}</text>)}
    </g>
  </g>;
};

/** A ring that marks the next stop: two thin rings and a dotted outer ring, locking with one small overshoot. */
const StopRing: React.FC<{ x: number; y: number; r: number; u: number; p: Palette; t: number; dot?: boolean }> = ({ x, y, r, u, p, t, dot = true }) => u <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${back(u)})`}>
    <circle r={r} fill="none" stroke={p.accent} strokeWidth={7} />
    <circle r={r * 1.35} fill="none" stroke={p.accent} strokeWidth={5} strokeDasharray="4 16" strokeLinecap="round" transform={`rotate(${t * 20})`} />
    {dot && <circle r={Math.min(r * 0.22, 14)} fill={p.accent} />}
  </g>
);

/** The corner readout: what we are looking at and how wide the view is, a ribbon of stops with the progress in sun. */
const Readout: React.FC<{ p: Palette; value: string; unit: string; prog: number; tag?: string; x?: number; y?: number; s?: number }> = ({ p, value, unit, prog, tag = 'FIELD OF VIEW', x = 1230, y = 860, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-30} y={-62} width={640} height={230} rx={28} fill={p.ground} opacity={0.92} />
    <text x={0} y={0} fontFamily={SANS} fontWeight={700} fontSize={40} letterSpacing={isIndic(tag) ? 0 : 6} fill={p.dim}>{tag}</text>
    <text x={0} y={92} fontFamily={SANS} fontWeight={700} fontSize={88} fill={p.ink}>{value}<tspan fontSize={48} fontWeight={500} fill={p.dim} dx={14}>{unit}</tspan></text>
    <rect x={0} y={126} width={580} height={16} rx={8} fill={C.ring2} />
    <rect x={0} y={126} width={580 * clamp(prog)} height={16} rx={8} fill={p.accent} />
  </g>
);
const roll = (from: number, to: number, u: number) => Math.round(Math.exp(lerp(Math.log(from), Math.log(to), clamp(u))));
const fmt = (n: number) => n.toLocaleString('en-IN');

/** A city seen from above: blocks split into buildings of three hues with their shade, avenues, parks and a lake. */
const City: React.FC<{ p: Palette; id: string }> = ({ p, id }) => (
  <g>
    <rect x={-20000} y={-20000} width={40000} height={40000} fill={C.ring1} />
    {Array.from({ length: 16 }, (_, i) => Array.from({ length: 11 }, (_, j) => {
      const x = -1100 + i * 260, y = -800 + j * 250, k = rnd(i * 31 + j * 7);
      if (Math.hypot(x + 110 - 760, y + 100 - 470) < 380) return null;
      if (k > 0.86) return <g key={`${i}-${j}`}><Two id={`${id}-p${i}-${j}`} d={rrect(x, y, 220, 200, 30)} base={C.mint} shade={C.mintS} k={0.03} />{[0, 1, 2].map((q) => <circle key={q} cx={x + 50 + q * 60} cy={y + 60 + (q % 2) * 70} r={26} fill={C.mintS} />)}</g>;
      const n = 1 + Math.floor(rnd(i * 5 + j * 11) * 4), cols = n > 1 ? 2 : 1, rows = n > 2 ? 2 : 1;
      return <g key={`${i}-${j}`}>{Array.from({ length: cols * rows }, (_, q) => { const c = q % cols, rr = Math.floor(q / cols), w = (220 - (cols - 1) * 16) / cols, h = (200 - (rows - 1) * 16) / rows, hue = [[C.coral, C.coralS], [C.blue, C.blueS], [p.ink, C.creamS]][Math.floor(rnd(i * 13 + j * 17 + q * 3) * 3)];
        return <Two key={q} id={`${id}-b${i}-${j}-${q}`} d={rrect(x + c * (w + 16), y + rr * (h + 16), w, h, 14)} base={hue[0]} shade={hue[1]} k={0.025} />; })}</g>;
    }))}
    {[-1100 + 4 * 260 - 22, -1100 + 9 * 260 - 22].map((x, i) => <rect key={`v${i}`} x={x} y={-1000} width={22} height={3100} fill={C.ring2} />)}
    {[-800 + 3 * 250 - 25, -800 + 7 * 250 - 25].map((y, i) => <rect key={`h${i}`} x={-1400} y={y} width={4800} height={25} fill={C.ring2} />)}
    <Two id={`${id}-lake`} d={`M 520 300 C 600 150 980 180 1060 360 C 1130 560 960 760 760 740 C 540 720 440 470 520 300 Z`} base={C.blue} shade={C.blueS} k={0.05} />
    <circle cx={780} cy={460} r={26} fill={p.ink} />
  </g>
);

// ---------------------------------------------------------------- scenes

/** The next-stop ring grows to fill the frame while the planet blows past; the city grows inside the ring. */
const ThroughTheRing: React.FC<SceneProps> = ({ palette, at = 0, items = ['Earth|12,742 km', 'Hyderabad|40 km'], values = [12742, 40] }) => {
  const t = useT(at), p = usePalette(SCALE_ZOOM, palette);
  const [a, b] = items.map((s) => s.split('|'));
  const ex = 820, ey = 560, er = 330, sx = ex + er * 0.28, sy = ey - er * 0.22, Z = values[0] / values[1];
  const dive = clamp((t - 1.6) / 1.9), z = Math.exp(Math.log(Z) * inOut(dive));
  const ringR = 34, rs = ringR * z;
  const camX = lerp(W / 2, sx, inOut(clamp(dive * 3))), camY = lerp(H / 2, sy, inOut(clamp(dive * 3)));
  const inner = Math.exp(Math.log(Z) * (inOut(dive) - 1) * 0.8);
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Stars p={p} t={t} zoom={1 + Math.log(z) * 0.08} />
        <defs><clipPath id="ttr-in"><circle cx={W / 2 + (sx - camX) * z} cy={H / 2 + (sy - camY) * z} r={rs} /></clipPath></defs>
        {rs < 2600 && <g transform={`translate(${W / 2} ${H / 2}) scale(${z}) translate(${-camX} ${-camY})`}>
          <Earth x={ex} y={ey} r={er} id="ttr-e" spin={t * 0.01} />
        </g>}
        {dive > 0 && <g clipPath="url(#ttr-in)">
          <g transform={`translate(${W / 2 + (sx - camX) * z} ${H / 2 + (sy - camY) * z}) scale(${inner}) translate(-760 -470)`}><City p={p} id="ttr-c" /></g>
        </g>}
        {rs < 2600 && <StopRing x={W / 2 + (sx - camX) * z} y={H / 2 + (sy - camY) * z} r={rs} u={(t - 0.5) / 0.35} p={p} t={t} dot={dive === 0} />}
        <Label x={1290} y={300} tx={W / 2 + (sx - camX) * z + 40} ty={H / 2 + (sy - camY) * z - 30} tag="next stop" line={b[0]} u={Math.min(1, (t - 0.8) / 0.4) - dive * 8} p={p} />
        <Label x={1080} y={300} tx={900} ty={460} tag="you are here" line={b[0]} u={(t - 3.7) / 0.4} p={p} plate />
        <Guide x={lerp(300, -200, inOut(dive))} y={780} s={0.9} p={p} t={t} id="ttr-g" lens={clamp((t - 1.2) / 0.3)} look={[1, -0.6]} eye={t > 3.6 ? 1.25 : 1} />
        <Readout p={p} value={fmt(roll(values[0], values[1], inOut(dive)))} unit="km" prog={0.25 + 0.3 * inOut(dive)} tag={dive < 0.5 ? a[0].toUpperCase() : b[0].toUpperCase()} />
      </svg>
    </AbsoluteFill>
  );
};

/** The guide, always drawn larger, is shown once at true scale beside an everyday object. */
const TrueSize: React.FC<SceneProps> = ({ palette, at = 0, label = 'A one-rupee coin', title = 'True size', sub = 'The guide', values = [20, 2] }) => {
  const t = useT(at), p = usePalette(SCALE_ZOOM, palette), [objMm, trueMm] = [values[0] ?? 20, values[1] ?? 2];
  const cx = 1180, cy = 520, R = 260, pxPerMm = (2 * R) / objMm;
  const shrink = clamp((t - 1.7) / 0.9), squash = t > 1.45 && t < 1.7 ? Math.sin(((t - 1.45) / 0.25) * Math.PI) * 0.12 : 0;
  const guideR = lerp(1.4, (trueMm * pxPerMm) / 200, easeOut(shrink));
  const gx = lerp(470, cx + R + 70, inOut(shrink)), gy = lerp(560, cy + R - 30, inOut(shrink));
  // the coin rolls in on its edge from the right and settles, turning as far as it travels; when the tiny guide
  // lands on its rim it rocks once, a small damped tip, so the 2 mm guide is felt against the 20 mm coin
  const roll = easeOut(clamp(t / 0.9)), off = (1 - roll) * 900, land = t - 2.55;
  const rock = land > 0 ? Math.sin(land * 9) * Math.exp(-land * 3) * 4 : 0, spin = (-off / R) * (180 / Math.PI) + rock;
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Stars p={p} t={t} seed={4} />
        {/* the halo opens once the coin has arrived */}<g opacity={clamp((t - 0.6) / 0.3)}><circle cx={cx} cy={cy} r={R * (1 + 0.3 * back(clamp((t - 0.6) / 0.5)))} fill={C.ring1} /><circle cx={cx} cy={cy} r={R * (1 + 0.14 * back(clamp((t - 0.6) / 0.5)))} fill={C.ring2} /></g>
        <g transform={`translate(${off} 0) rotate(${spin} ${cx} ${cy})`}>
        <Two id="ts-coin" d={circ(cx, cy, R)} base={C.creamS} shade="#c9b394" k={0.05} />
        <circle cx={cx} cy={cy} r={R * 0.84} fill="none" stroke="#c9b394" strokeWidth={10} />
        {Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2; return <path key={i} d={`M ${cx + Math.cos(a) * R * 0.9} ${cy + Math.sin(a) * R * 0.9} L ${cx + Math.cos(a) * R * 0.97} ${cy + Math.sin(a) * R * 0.97}`} stroke="#c9b394" strokeWidth={6} strokeLinecap="round" />; })}
        <text x={cx - 10} y={cy + 70} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={230} fill="#c9b394">1</text>
        <text x={cx + 8} y={cy + 62} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={230} fill={p.ink} opacity={0.55}>1</text>
        </g>
        <Guide x={gx} y={gy} s={guideR * (1 + squash)} p={p} t={t} id="ts-g" eye={shrink > 0.9 ? 1.3 : t > 1.2 ? 0.8 : 1} blink={t > 0.8 && t < 0.95 ? 1 : 0} look={[1, 0]} />
        {shrink >= 1 && <StopRing x={gx} y={gy} r={34} u={(t - 2.7) / 0.35} p={p} t={t} />}
        <Label x={cx - R} y={140} tx={cx - R * 0.6} ty={cy - R * 0.85} tag="everyday object" line={`${label}, ${objMm} mm`} u={(t - 0.8) / 0.4} p={p} />
        <Label x={1180} y={960} tx={gx - 10} ty={gy + 30} tag={title} line={`${sub}: ${trueMm} mm`} u={(t - 2.9) / 0.4} p={p} up />
        <Readout p={p} value={String(Math.round(lerp(140, objMm * 2, easeOut(shrink))))} unit="mm" prog={0.6} x={90} y={860} />
      </svg>
    </AbsoluteFill>
  );
};

/** The guide's lens fires a dotted line at the next stop; dots pop one by one, then stream; the distance rolls in. */
const SightLine: React.FC<SceneProps> = ({ palette, at = 0, label = 'Space station', values = [408] }) => {
  const t = useT(at), p = usePalette(SCALE_ZOOM, palette), km = values[0] ?? 408;
  const R = 6371, px = 300 / km, er = R * px, ecx = 520, ecy = 860 + er, ty = 860 - km * px, tx = 1300;
  const gx = 420, gy = 700, n = 22;
  const fire = clamp((t - 0.9) / 1.1), stream = Math.max(0, t - 2.1);
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Stars p={p} t={t} seed={9} />
        <circle cx={ecx} cy={ecy} r={er + 70} fill={C.ring1} /><circle cx={ecx} cy={ecy} r={er + 34} fill={C.ring2} />
        <defs><clipPath id="sl-e"><circle cx={ecx} cy={ecy} r={er} /></clipPath></defs>
        <circle cx={ecx} cy={ecy} r={er} fill={C.blue} />
        <g clipPath="url(#sl-e)">
          {[[-700, 820, 1300, 300], [800, 900, 900, 200], [1500, 870, 700, 260]].map(([x, y, w, h], i) => <Two key={i} id={`sl-l${i}`} d={`M ${x} ${y + h} C ${x + w * 0.2} ${y - h * 0.2} ${x + w * 0.7} ${y} ${x + w} ${y + h * 0.7} Z`} base={C.mint} shade={C.mintS} k={0.04} />)}
          {[[100, 905, 260], [900, 895, 320], [1600, 915, 240]].map(([x, y, w], i) => <path key={i} d={`M ${x + t * 8} ${y} q ${w / 2} -18 ${w} 0`} fill="none" stroke={p.ink} strokeWidth={14} strokeLinecap="round" />)}
        </g>
        {/* the station: a dot with a ring and a label, it is far too small to draw */}
        <StopRing x={tx} y={ty} r={36} u={(t - 0.4) / 0.35} p={p} t={t} />
        {Array.from({ length: n }, (_, i) => { const f = i / (n - 1), on = 0.9 + f * 1.1; if (t < on) return null;
          const s = ((f + stream * 0.5) % 1), x = lerp(gx + 60, tx - 40, stream > 0 ? s : f), y = lerp(gy - 40, ty + 30, stream > 0 ? s : f);
          return <circle key={i} cx={x} cy={y} r={9 * back((t - on) / 0.2)} fill={p.accent} />; })}
        <Guide x={gx} y={gy} s={0.9} p={p} t={t} id="sl-g" lens={fire > 0 ? 1 : 0} look={[0.8, -0.6]} eye={t > 2.8 ? 1.2 : 1} />
        <Label x={1420} y={300} tx={tx + 40} ty={ty - 30} tag="next stop" line={label} u={(t - 0.6) / 0.4} p={p} />
        <Label x={700} y={470} tx={(gx + tx) / 2} ty={(gy + ty) / 2 - 20} tag="distance" line={`${fmt(Math.round(km * clamp((t - 2.2) / 1.2)))} km`} u={(t - 2.2) / 0.4} p={p} />
        <Readout p={p} value={fmt(Math.round(lerp(2000, km * 3, inOut(clamp(t / 1.5)))))} unit="km" prog={0.42} x={90} y={110} />
      </svg>
    </AbsoluteFill>
  );
};

/** Small two-tone pictures of each level, drawn in a 200-unit box. */
const Icon: React.FC<{ kind: string; id: string; p: Palette }> = ({ kind, id, p }) => {
  if (kind === 'galaxy') return <g transform="rotate(-20) scale(1 0.46)">
    {/* a spiral: a soft disc, two arms of speckled stars wound on a log spiral, a bright bulge */}
    <circle r={104} fill={C.ring2} opacity={0.55} /><circle r={70} fill={C.blueS} opacity={0.6} />
    {[0, 1].flatMap((arm) => Array.from({ length: 46 }, (_, i) => { const u = i / 45, a = arm * Math.PI + u * 3.4 * Math.PI / 1.4, r = 14 + 88 * u, j = (rnd(arm * 97 + i) - 0.5) * 16 * (0.4 + u);
      return <circle key={`${arm}-${i}`} cx={Math.cos(a) * r + j} cy={Math.sin(a) * r + (rnd(arm * 31 + i * 7) - 0.5) * 12} r={(1 - u) * 6 + 2.5 + rnd(i * 5 + arm) * 2.5} fill={[C.blue, p.ink, C.creamS, C.blue][(i + arm) % 4]} />; }))}
    {Array.from({ length: 30 }, (_, i) => <circle key={`d${i}`} cx={(rnd(i * 11 + 3) - 0.5) * 200} cy={(rnd(i * 13 + 5) - 0.5) * 200} r={2 + rnd(i) * 2} fill={p.ink} opacity={0.7} />)}
    <circle r={30} fill={C.coral} /><circle r={18} fill={p.accent} />
  </g>;
  if (kind === 'sun') return <g>{Array.from({ length: 12 }, (_, i) => <path key={i} d="M 0 -96 L 10 -76 L -10 -76 Z" fill={C.coral} transform={`rotate(${i * 30})`} />)}<Two id={`${id}-s`} d={circ(0, 0, 66)} base={p.accent} shade={C.sunS} k={0.05} /></g>;
  if (kind === 'earth') return <Earth x={0} y={0} r={80} id={`${id}-e`} />;
  if (kind === 'city') return <g>{[[-90, 40, 50, 90, C.blue, C.blueS], [-36, 60, 50, 150, C.coral, C.coralS], [20, 30, 46, 120, p.ink, C.creamS], [70, 50, 40, 70, C.mint, C.mintS]].map(([x, w, ww, hh, b, s], i) => <Two key={i} id={`${id}-c${i}`} d={rrect(x as number, 80 - (hh as number), ww as number, hh as number, 8)} base={b as string} shade={s as string} k={0.03} />)}<rect x={-110} y={80} width={220} height={10} rx={5} fill={C.ring2} /></g>;
  if (kind === 'cell') return <g><Two id={`${id}-m`} d="M -90 0 C -96 -70 -10 -96 50 -70 C 110 -40 100 50 40 80 C -20 104 -86 70 -90 0 Z" base={C.mint} shade={C.mintS} k={0.05} /><Two id={`${id}-n`} d={circ(-6, -4, 32)} base={C.blue} shade={C.blueS} k={0.04} /><ellipse cx={46} cy={30} rx={20} ry={10} fill={C.coral} /><ellipse cx={-50} cy={40} rx={14} ry={8} fill={C.coral} /></g>;
  return <g>{[0, 60, 120].map((r) => <ellipse key={r} rx={96} ry={34} fill="none" stroke={p.ink} strokeWidth={7} transform={`rotate(${r})`} />)}<Two id={`${id}-a`} d={circ(0, 0, 24)} base={C.coral} shade={C.coralS} k={0.03} />{[0, 60, 120].map((r, i) => <circle key={i} cx={96} cy={0} r={10} fill={p.accent} transform={`rotate(${r + i * 40})`} />)}</g>;
};

/** The corner ribbon moves to centre stage and its stops light one by one as the progress bar fills. */
const ScaleRibbon: React.FC<SceneProps> = ({ palette, at = 0, title = 'From a galaxy to an atom', items = ['galaxy|Galaxy|10²¹ m', 'sun|Sun|10⁹ m', 'earth|Earth|10⁷ m', 'city|City|10⁴ m', 'cell|Cell|10⁻⁵ m', 'atom|Atom|10⁻¹⁰ m'], values = [0.5] }) => {
  const t = useT(at), p = usePalette(SCALE_ZOOM, palette), gap = values[0] ?? 0.5;
  const stops = items.map((s) => { const [kind, name, size] = s.split('|'); return { kind, name, size }; });
  const mv = inOut((t - 0.2) / 0.7), x0 = lerp(1230, 210, mv), y0 = lerp(990, 880, mv), wR = lerp(580, 1500, mv);
  const start = 1.0, k = Math.min(stops.length - 1, Math.floor(Math.max(0, t - start) / gap)), lit = t < start ? -1 : k;
  const prog = clamp((t - start) / (gap * (stops.length - 1)));
  const cur = stops[Math.max(0, lit)], rise = (t - start - Math.max(0, lit) * gap) / 0.3;
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Stars p={p} t={t} seed={13} />
        <g style={{ clipPath: `inset(0 0 ${100 - clamp((t - 0.2) / 0.5) * 100}% 0)` }}>
          <text x={210} y={150} fontFamily={SANS} fontWeight={700} fontSize={fit(title, 84, 1500, 0.55)} fill={p.ink}>{title}</text>
        </g>
        {lit >= 0 && <g transform={`translate(${W / 2 - 160} 450) scale(${1.95 * (0.55 + 0.45 * back(rise))})`}>
          <circle r={150} fill={C.ring1} /><circle r={124} fill={C.ring2} />
          <Icon kind={cur.kind} id={`sr-big-${lit}`} p={p} />
        </g>}
        {lit >= 0 && <g style={{ clipPath: `inset(0 ${100 - clamp(rise) * 100}% 0 0)` }}>
          <text x={1180} y={440} fontFamily={SANS} fontWeight={700} fontSize={40} letterSpacing={isIndic(cur.name) ? 0 : 6} fill={p.accent}>{cur.name.toUpperCase()}</text>
          <text x={1180} y={530} fontFamily={SANS} fontWeight={600} fontSize={96} fill={p.ink}>{cur.size}</text>
        </g>}
        <g>
          <rect x={x0} y={y0} width={wR} height={18} rx={9} fill={C.ring2} />
          <rect x={x0} y={y0} width={wR * prog} height={18} rx={9} fill={p.accent} />
          {stops.map((s, i) => { const f = i / (stops.length - 1), x = x0 + wR * f, on = i <= lit, pop = back((t - start - i * gap) / 0.25);
            return <g key={i}>
              <g transform={`translate(${x} ${y0 - 90}) scale(${(0.36 + (on ? 0.06 * pop : 0)) * lerp(0.55, 1, mv)})`} opacity={on ? 1 : 0.4}><Icon kind={s.kind} id={`sr-${i}`} p={p} /></g>
              <circle cx={x} cy={y0 + 9} r={on ? 16 : 10} fill={on ? p.accent : p.dim} />
              {mv > 0.9 && <text x={x} y={y0 + 90} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={40} fill={on ? p.ink : p.dim}>{s.size}</text>}
            </g>; })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- size-compare

const TONES: Array<[string, string]> = [[C.coral, C.coralS], [C.blue, C.blueS], [C.mint, C.mintS], ['#fbeed8', C.creamS]];
const sizeLabel = (m: number) => m < 0.01 ? `${+(m * 1000).toPrecision(2)} mm` : m < 1 ? `${+(m * 100).toPrecision(2)} cm` : m < 1000 ? `${+m.toPrecision(3)} m` : `${Math.round(m / 1000).toLocaleString('en-IN')} km`;
/** One thing of `kind`, `h` px tall standing on (x, base), in the style's two tones; anything unknown is a ball. */
const Shape: React.FC<{ kind: string; x: number; base: number; h: number; tone: [string, string]; id: string; p: Palette }> = ({ kind, x, base: b, h, tone, id, p }) => {
  const [c, s] = tone;
  switch (kind) {
    case 'person': return <Two id={id} base={c} shade={s} k={0.02} d={`${circ(x, b - h * 0.88, h * 0.12)} ${rrect(x - h * 0.15, b - h * 0.74, h * 0.3, h * 0.42, h * 0.1)} ${rrect(x - h * 0.13, b - h * 0.36, h * 0.11, h * 0.36, h * 0.05)} ${rrect(x + h * 0.02, b - h * 0.36, h * 0.11, h * 0.36, h * 0.05)}`} />;
    case 'box': return <g><Two id={id} base={c} shade={s} k={0.03} d={rrect(x - h * 1.6, b - h * 0.95, h * 3.2, h * 0.82, h * 0.16)} />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={x - h * 1.42 + i * h * 0.6} y={b - h * 0.8} width={h * 0.46} height={h * 0.32} rx={h * 0.06} fill={p.ink} opacity={0.85} />)}
      {[-1, 1].map((k) => <circle key={k} cx={x + k * h} cy={b - h * 0.13} r={h * 0.14} fill={p.ground} stroke={p.dim} strokeWidth={Math.max(2, h * 0.03)} />)}</g>;
    case 'tree': return <g><rect x={x - h * 0.05} y={b - h * 0.5} width={h * 0.1} height={h * 0.5} rx={h * 0.03} fill="#a0704a" />
      <Two id={id} base={c} shade={s} k={0.04} d={`${circ(x, b - h * 0.7, h * 0.3)} ${circ(x - h * 0.18, b - h * 0.58, h * 0.2)} ${circ(x + h * 0.18, b - h * 0.6, h * 0.2)}`} /></g>;
    case 'tower': return <Two id={id} base={c} shade={s} k={0.02} d={`M ${x - h * 0.15} ${b} L ${x - h * 0.03} ${b - h * 0.86} L ${x + h * 0.03} ${b - h * 0.86} L ${x + h * 0.15} ${b} Z M ${x - h * 0.008} ${b - h * 0.86} h ${h * 0.016} v ${-h * 0.14} h ${-h * 0.016} Z`} />;
    case 'mountain': return <g><Two id={id} base={c} shade={s} k={0.05} d={`M ${x - h * 1.25} ${b} Q ${x - h * 0.4} ${b - h * 0.6} ${x} ${b - h} Q ${x + h * 0.5} ${b - h * 0.5} ${x + h * 1.25} ${b} Z`} />
      <path d={`M ${x - h * 0.22} ${b - h * 0.8} Q ${x - h * 0.1} ${b - h * 0.92} ${x} ${b - h} Q ${x + h * 0.12} ${b - h * 0.9} ${x + h * 0.24} ${b - h * 0.78} Q ${x + h * 0.05} ${b - h * 0.84} ${x - h * 0.22} ${b - h * 0.8} Z`} fill={p.ink} /></g>;
    case 'bug': return <g>{[-1, 0, 1].map((k) => <path key={k} d={`M ${x + k * h * 0.35} ${b - h * 0.5} L ${x + k * h * 0.5} ${b}`} stroke={s} strokeWidth={Math.max(1.5, h * 0.06)} strokeLinecap="round" />)}
      <Two id={id} base={c} shade={s} k={0.04} d={`${circ(x - h * 0.55, b - h * 0.55, h * 0.24)} ${circ(x, b - h * 0.55, h * 0.2)} ${circ(x + h * 0.62, b - h * 0.6, h * 0.34)}`} />
      <path d={`M ${x - h * 0.7} ${b - h * 0.72} Q ${x - h * 0.9} ${b - h * 1.05} ${x - h * 1.05} ${b - h * 1.0}`} fill="none" stroke={s} strokeWidth={Math.max(1.5, h * 0.05)} strokeLinecap="round" /></g>;
    default: return <Two id={id} base={c} shade={s} k={0.05} d={circ(x, b - h / 2, h / 2)} />;
  }
};

/** Size compare: things stand side by side on a small round world, each growing up to its true height against the
 *  others while its ring halo opens behind it; the guide hops from top to top and settles on the tallest, a ring
 *  locking on it, and the corner readout says how tall that is. */
const SizeCompare: React.FC<SceneProps> = ({ palette, at = 0, title = 'How tall?', items = ['Person|1.75|person', 'Bus|3.2|box', 'Tree|12|tree'] }) => {
  const t = useT(at), p = usePalette(SCALE_ZOOM, palette);
  const things = items.slice(0, 5).map((s) => { const [name, size = '1', kind = 'dot'] = s.split('|'); return { name, size: Math.max(1e-9, +size || 1), kind }; });
  const n = things.length, base = 840, maxH = 470, k = maxH / Math.max(...things.map((x) => x.size)), slotW = 1500 / n, x0 = 960 - 750;
  const at_ = (i: number) => 0.4 + i * 0.6, tallest = things.reduce((a, b, i) => (b.size > things[a].size ? i : a), 0);
  const grow = (i: number) => back(clamp((t - at_(i)) / 0.55));
  const xs = things.map((_, i) => x0 + slotW * (i + 0.5));
  const tops = things.map((th, i) => base - Math.max(6, th.size * k * clamp(grow(i), 0, 1.2)));
  // the guide hops: each hop starts when the next thing has grown, an arc from one top to the next
  const hopAt = (i: number) => at_(i) + 0.45, hops = things.map((_, i) => i).filter((i) => i > 0);
  let gi = 0, gu = 1; for (const i of hops) { if (t >= hopAt(i)) { gi = i; gu = clamp((t - hopAt(i)) / 0.4); } }
  const final = t >= hopAt(n - 1) + 0.6 ? clamp((t - hopAt(n - 1) - 0.6) / 0.5) : 0, from = gi > 0 ? gi - 1 : 0;
  const hopTo = (i: number) => [xs[i], tops[i] - 160] as [number, number];
  const [ax, ay] = hopTo(from), [bx, by] = hopTo(gi), [fx, fy] = hopTo(tallest);
  let gx = lerp(ax, bx, inOut(gu)), gy = lerp(ay, by, inOut(gu)) - Math.sin(gu * Math.PI) * 120;
  if (final > 0) { gx = lerp(bx, fx, inOut(final)); gy = lerp(by, fy, inOut(final)) - Math.sin(final * Math.PI) * 120; }
  const ft = fitTitle(title, 64, 1000, { family: SANS, weight: 700 }, 0.75);
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Stars p={p} t={t} seed={6} />
        {/* the small round world they stand on: its rim curves away at both ends */}
        {/* ring halos first, so the world and every thing stand in front of them */}
        {things.map((th, i) => { const g = grow(i), cy = base - Math.min(maxH, th.size * k) / 2, rr = Math.min(slotW * 0.46, Math.max(60, Math.min(maxH, th.size * k) * 0.62));
          return <g key={i} opacity={clamp(g * 2)}><circle cx={xs[i]} cy={cy} r={rr * 1.2 * clamp(g)} fill={C.ring1} /><circle cx={xs[i]} cy={cy} r={rr * 1.06 * clamp(g)} fill={C.ring2} /></g>; })}
        <Two id="sc-w" d={circ(960, base + 5200, 5200)} base={C.mint} shade={C.mintS} k={0.006} />
        <path d={`M -100 ${base + 40} Q 960 ${base - 20} 2020 ${base + 40}`} fill="none" stroke={p.ground} strokeWidth={8} opacity={0.25} />
        {things.map((th, i) => { const g = grow(i), h = Math.max(1, th.size * k * clamp(g, 0, 1.2));
          return <g key={i}>
            {g > 0 && <Shape kind={th.kind} x={xs[i]} base={base} h={h} tone={TONES[i % TONES.length]} id={`sc-s${i}`} p={p} />}
            <g opacity={clamp((t - at_(i) - 0.35) / 0.3)}>
              <text x={xs[i]} y={base + 96} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={fitTitle(th.name, 48, slotW - 40, { family: SANS, weight: 600 }, 0.7).size} fill={p.ground}>{th.name}</text>
            </g>
            <g opacity={clamp((t - at_(i) - 0.5) / 0.3)}>
              <text x={xs[i]} y={tops[i] - 36} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={44} fill={p.accent}>{sizeLabel(th.size)}</text>
            </g>
          </g>; })}
        <Guide x={gx} y={gy} s={0.36} p={p} t={t} id="sc-g" eye={final >= 1 ? 1.3 : 1} blink={t > 1.0 && t < 1.12 ? 1 : 0} look={[final > 0 ? 1 : 0, 1]} />
        {final >= 1 && <StopRing x={fx} y={fy} r={58} dot={false} u={(t - hopAt(n - 1) - 1.1) / 0.35} p={p} t={t} />}
        {ft.lines.map((l, i) => <text key={i} x={110} y={140 + i * ft.size * 1.1} fontFamily={SANS} fontWeight={700} fontSize={ft.size} fill={p.ink}>{l}</text>)}
        <g opacity={clamp((t - hopAt(n - 1) - 1.0) / 0.4)}><Readout p={p} tag="TALLEST" value={sizeLabel(things[tallest].size).split(' ')[0]} unit={sizeLabel(things[tallest].size).split(' ')[1] ?? ''} prog={1} x={140} y={350} /></g>
      </svg>
    </AbsoluteFill>
  );
};

/** Size ladder: one log zoom out, a step a second, from the smallest thing to the largest, each standing on the
 *  same small world that grows into the planet. The current thing stands in its ring halo with its name and size on
 *  a label; the guide floats beside it, turning to the next; the corner readout rolls the size; the last step lifts
 *  the whole Earth into frame. */
const SizeLadder: React.FC<SceneProps> = ({ palette, at = 0, title = 'From a grain of sand to Earth', items = ['Grain of sand|0.001|dot', 'Ant|0.004|bug', 'Child|1.1|person', 'Tower|330|tower', 'Mountain|8849|mountain', 'Earth|12742000|planet'] }) => {
  const t = useT(at), p = usePalette(SCALE_ZOOM, palette);
  const things = items.slice(0, 7).map((x) => { const [name, size = '1', kind = 'dot'] = x.split('|'); return { name, size: Math.max(1e-12, +size || 1), kind }; });
  const n = things.length, base = 860, target = 420, slot = 1.0, move = 0.6;
  const lk = things.map((th) => Math.log10(target / th.size));
  const sp = clamp((t - 0.5) / slot, 0, n - 1), i0 = Math.min(n - 2, Math.floor(sp)), fr = sp - i0, e = inOut(clamp(fr / move));
  const k = Math.pow(10, lerp(lk[i0], lk[i0 + 1], e)), pos = i0 + e, cur = Math.round(pos);
  const planet = things.find((th) => th.kind === 'planet'), pr = planet ? (planet.size / 2) * k : 1e6;
  // the ground is the planet's own surface; on the last step it rises from under the line to sit whole in frame
  const lift = planet && things[n - 1] === planet && i0 === n - 2 ? e : 0, R = Math.min(pr, 1e6);
  // the rise is eased hard (lift to the 4th) because the radius is falling by orders of magnitude at the same time:
  // the horizon climbs steadily instead of jumping, and ends with the whole Earth centred in frame
  const pcy = base + R - Math.pow(lift, 4) * (base + R - (H / 2 + 40));
  const ft = fitTitle(title, 64, 1100, { family: SANS, weight: 700 }, 0.75);
  const th = things[cur], hp = th.kind === 'planet' ? pr * 2 : th.size * k, top = th.kind === 'planet' ? pcy - pr : base - hp;
  const [val, unit = ''] = sizeLabel(th.size).split(' ');
  const gx = W / 2 + 330 + Math.sin(t * 1.1) * 20, gy = Math.max(300, top - 40) + Math.cos(t * 1.4) * 14;
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Stars p={p} t={t} seed={8} zoom={1 + 0.04 * pos} />
        {/* the current thing's ring halo opens behind it */}
        {th.kind !== 'planet' && (() => { const rr = clamp(hp * 0.7, 70, 330), cy = base - Math.min(hp, target) / 2, u = clamp(1 - Math.abs(pos - cur) * 2.5);
          return <g opacity={u}><circle cx={W / 2} cy={cy} r={rr * 1.25} fill={C.ring1} /><circle cx={W / 2} cy={cy} r={rr * 1.08} fill={C.ring2} /></g>; })()}
        {planet && (pr <= 2000 ? <Earth x={W / 2} y={pcy} r={pr} id="sl-e" spin={t * 0.05} />
          : <Two id="sl-w" d={circ(W / 2, pcy, R)} base={C.mint} shade={C.mintS} k={0.006} />)}
        {things.map((x, i) => ({ x, i })).reverse().filter(({ x }) => x.kind !== 'planet').map(({ x, i }) => {
          const h = x.size * k; if (h < 0.8 || h > target * 3.4) return null;
          return <g key={i} opacity={clamp((target * 3.4 - h) / target)}><Shape kind={x.kind} x={W / 2} base={base} h={h} tone={TONES[i % TONES.length]} id={`sl-s${i}`} p={p} /></g>;
        })}
        {/* a thing too small to see yet still gets its ring, so the eye knows where to look */}
        {th.kind !== 'planet' && hp < 24 && <StopRing x={W / 2} y={base - 8} r={40} u={clamp(1 - Math.abs(pos - cur) * 2.5) * clamp((t - 0.3) / 0.3)} p={p} t={t} dot={false} />}
        <Guide x={gx} y={gy} s={0.3} p={p} t={t} id="sl-g" look={[-1, 0.4]} blink={fr > 0.9 && fr < 0.97 ? 1 : 0} />
        {ft.lines.map((l, i) => <text key={i} x={110} y={130 + i * ft.size * 1.1} fontFamily={SANS} fontWeight={700} fontSize={ft.size} fill={p.ink}>{l}</text>)}
        <Label x={140} y={330 + (ft.lines.length - 1) * ft.size * 1.1} tx={W / 2 - 40} ty={Math.max(top, 420)} tag={`${cur + 1} of ${n}`} line={th.name} u={clamp(1.5 - Math.abs(pos - cur) * 3)} p={p} plate />
        <Readout p={p} tag="SIZE" value={val} unit={unit} prog={pos / (n - 1)} />
      </svg>
    </AbsoluteFill>
  );
};

export const SCALE_ZOOM_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'scale-zoom/through-the-ring': ThroughTheRing,
  'scale-zoom/true-size': TrueSize,
  'scale-zoom/sight-line': SightLine,
  'scale-zoom/scale-ribbon': ScaleRibbon,
  'scale-zoom/size-compare': SizeCompare,
  'scale-zoom/size-ladder': SizeLadder,
};
