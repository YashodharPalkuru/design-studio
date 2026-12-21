// Blueprint Cutaway ("Inside View"): a technical line drawing on warm gridded paper. One real object in black ink
// with line tiers and light flat greys; a section plane crosses it and the cut faces hatch; parts lift apart on
// dashed guides; labels write on from pin dots; one accent colour is the one thing that travels through it.
//   Cutaway callouts  the section plane sweeps across a kettle, the inside shows, current runs to the element
//   Spec sheet        the kettle lifts apart layer by layer, each with a numbered leader and one spec line,
//                     and a dimension line measures it
//   Layer lift        a phone in six layers rises one by one on dashed guides, each with a numbered pin
import React from 'react';
import { FitLines, W, H, Stage, Cam, clamp, inOut, lerp, ramp, rnd, useT, usePalette, type Look, type Palette, type SceneProps } from './shared.tsx';

const GROT = '"Space Grotesk", "Noto Sans Telugu", "Noto Sans Devanagari", "Inter", sans-serif', INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace';

export const BLUEPRINT_CUTAWAY: Look = { id: 'blueprint-cutaway', title: 'Inside View', fonts: { display: GROT, text: INTER, mono: MONO },
  // ground = paper, ground2 = grid, ink = outline, paper = lightest fill, dim = graphite (thin lines, spec text)
  palette: { ground: '#f6f4ee', ground2: '#e6e3da', ink: '#161514', paper: '#fbfaf7', accent: '#ff5521', dim: '#5c5a55' }, feel: { ease: 'in-out', maxSpeed: 0.2 } };
const FILL2 = '#ebe9e3', FILL3 = '#d6d4cd', DENSE = '#4b4a47';

/** Paper: drafting stock with an uneven tone and fibre, a faint 40 px grid with small crosses every 200 px. It never moves. */
const Paper: React.FC<{ p: Palette }> = ({ p }) => (
  <g>
    <defs>
      <radialGradient id="cw-tone" cx="0.32" cy="0.28" r="0.9"><stop offset="0" stopColor="#fffdf6" stopOpacity={0.55} /><stop offset="0.6" stopColor="#fffdf6" stopOpacity={0} /><stop offset="1" stopColor="#8a7350" stopOpacity={0.16} /></radialGradient>
      <filter id="cw-fibre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.35" numOctaves={2} seed={4} /><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.29  0 0 0 0 0.2  0 0 0 0.09 0" /></filter>
      <filter id="cw-blot" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004" numOctaves={3} seed={9} /><feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0.22 -0.06" /></filter>
    </defs>
    <rect width={W} height={H} fill={p.ground} />
    <rect width={W} height={H} filter="url(#cw-blot)" />
    <rect width={W} height={H} fill="url(#cw-tone)" />
    <rect width={W} height={H} filter="url(#cw-fibre)" />
    {Array.from({ length: 49 }, (_, i) => <line key={`v${i}`} x1={i * 40} x2={i * 40} y1={0} y2={H} stroke={p.ground2} strokeWidth={1} />)}
    {Array.from({ length: 28 }, (_, i) => <line key={`h${i}`} x1={0} x2={W} y1={i * 40} y2={i * 40} stroke={p.ground2} strokeWidth={1} />)}
    {Array.from({ length: 10 * 6 }, (_, i) => { const x = (i % 10) * 200 + 200, y = Math.floor(i / 10) * 200 + 200; return <path key={`c${i}`} d={`M ${x - 7} ${y} H ${x + 7} M ${x} ${y - 7} V ${y + 7}`} stroke={p.dim} strokeWidth={1.2} opacity={0.45} />; })}
  </g>
);

/** Drawing furniture: a title block top right, like a sheet. */
const Sheet: React.FC<{ p: Palette; no: string; name: string }> = ({ p, no, name }) => (
  <g fontFamily={MONO} fill={p.dim} opacity={0.75}>
    <text x={W - 70} y={64} textAnchor="end" fontSize={20} letterSpacing={2}>{`${name.toUpperCase()}  ·  SHEET ${no}  ·  MM`}</text>
    <line x1={W - 560} x2={W - 70} y1={78} y2={78} stroke={p.dim} strokeWidth={1} />
    {/* the sheet's own frame: a heavy border inside a thin one, with zone letters and numbers in the margin */}
    <rect x={14} y={14} width={W - 28} height={H - 28} fill="none" stroke={p.dim} strokeWidth={1} />
    <rect x={30} y={30} width={W - 60} height={H - 60} fill="none" stroke={p.dim} strokeWidth={2.5} />
    {Array.from({ length: 8 }, (_, i) => { const x = 30 + ((W - 60) / 8) * (i + 0.5), bx = 30 + ((W - 60) / 8) * i; return <g key={`zx${i}`}>
      {i > 0 && <><line x1={bx} x2={bx} y1={14} y2={30} stroke={p.dim} strokeWidth={1} /><line x1={bx} x2={bx} y1={H - 30} y2={H - 14} stroke={p.dim} strokeWidth={1} /></>}
      <text x={x} y={27} textAnchor="middle" fontSize={12}>{i + 1}</text><text x={x} y={H - 18} textAnchor="middle" fontSize={12}>{i + 1}</text></g>; })}
    {Array.from({ length: 4 }, (_, i) => { const y = 30 + ((H - 60) / 4) * (i + 0.5), by = 30 + ((H - 60) / 4) * i; return <g key={`zy${i}`}>
      {i > 0 && <><line x1={14} x2={30} y1={by} y2={by} stroke={p.dim} strokeWidth={1} /><line x1={W - 30} x2={W - 14} y1={by} y2={by} stroke={p.dim} strokeWidth={1} /></>}
      <text x={22} y={y + 4} textAnchor="middle" fontSize={12}>{'ABCD'[i]}</text><text x={W - 22} y={y + 4} textAnchor="middle" fontSize={12}>{'ABCD'[i]}</text></g>; })}
  </g>
);

const hatchDefs = (id: string, p: Palette) => (
  <defs>
    <pattern id={`${id}-h1`} width={12} height={12} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={12} height={12} fill={p.paper} /><line x1={0} y1={0} x2={0} y2={12} stroke={p.ink} strokeWidth={2} /></pattern>
    <pattern id={`${id}-h2`} width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width={16} height={16} fill={FILL2} /><line x1={0} y1={0} x2={0} y2={16} stroke={p.dim} strokeWidth={1.4} /></pattern>
    <pattern id={`${id}-water`} width={30} height={14} patternUnits="userSpaceOnUse"><rect width={30} height={14} fill={p.paper} /><line x1={4} y1={7} x2={18} y2={7} stroke={p.dim} strokeWidth={1.2} opacity={0.5} /></pattern>
  </defs>
);

/** A pin label: dot on the part, straight leader, name (writes on like a plotter), one mono spec line. */
const Pin: React.FC<{ x: number; y: number; tx: number; ty: number; name: string; spec?: string; on: number; p: Palette; num?: number; hot?: boolean }> = ({ x, y, tx, ty, name, spec, on, p, num, hot }) => {
  if (on <= 0) return null;
  const right = tx >= x, lead = clamp(on / 0.45), txt = clamp((on - 0.35) / 0.65), n = Math.ceil(name.length * txt);
  const ex = lerp(x, tx, lead), ey = lerp(y, ty, lead);
  return (
    <g>
      <circle cx={x} cy={y} r={7} fill={hot ? p.accent : p.ink} />
      <path d={`M ${x} ${y} L ${ex} ${ey}`} stroke={p.ink} strokeWidth={2} />
      {lead >= 1 && <line x1={tx} y1={ty} x2={tx + (right ? 40 : -40)} y2={ty} stroke={p.ink} strokeWidth={2} />}
      {num !== undefined && txt > 0 && <g><circle cx={tx + (right ? 70 : -70)} cy={ty} r={28} fill="none" stroke={p.ink} strokeWidth={2} /><text x={tx + (right ? 70 : -70)} y={ty + 11} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={32} fill={p.ink}>{num}</text></g>}
      <text x={tx + (right ? (num !== undefined ? 108 : 52) : (num !== undefined ? -108 : -52))} y={ty + 14} textAnchor={right ? 'start' : 'end'} fontFamily={GROT} fontWeight={600} fontSize={48} fill={hot ? p.accent : p.ink}>{name.slice(0, n)}</text>
      {spec && txt >= 1 && <text x={tx + (right ? (num !== undefined ? 108 : 52) : (num !== undefined ? -108 : -52))} y={ty + 62} textAnchor={right ? 'start' : 'end'} fontFamily={MONO} fontSize={36} fill={p.dim}>{spec}</text>}
    </g>
  );
};

/** A dimension line: grows from its middle, arrowheads land, then the number. Vertical when x1 === x2. */
const Dim: React.FC<{ x1: number; y1: number; x2: number; y2: number; text: string; on: number; p: Palette }> = ({ x1, y1, x2, y2, text, on, p }) => {
  if (on <= 0) return null;
  const g = ramp(on, 0, 0.5, inOut), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ax = lerp(mx, x1, g), ay = lerp(my, y1, g), bx = lerp(mx, x2, g), by = lerp(my, y2, g);
  const vert = x1 === x2, arrows = ramp(on, 0.5, 0.15), num = ramp(on, 0.65, 0.3);
  return (
    <g stroke={p.ink} strokeWidth={1.8} fill={p.ink}>
      <line x1={ax} y1={ay} x2={bx} y2={by} />
      {arrows > 0 && (vert ? <><path d={`M ${x1} ${y1} l -8 22 h 16 Z`} opacity={arrows} /><path d={`M ${x2} ${y2} l -8 -22 h 16 Z`} opacity={arrows} /></>
        : <><path d={`M ${x1} ${y1} l 22 -8 v 16 Z`} opacity={arrows} /><path d={`M ${x2} ${y2} l -22 -8 v 16 Z`} opacity={arrows} /></>)}
      {num > 0 && <text x={vert ? mx - 20 : mx} y={vert ? my + 14 : my - 18} textAnchor={vert ? 'end' : 'middle'} fontFamily={MONO} fontSize={40} stroke="none" opacity={num}>{text}</text>}
    </g>
  );
};

// ------------------------------------------------------------------ the kettle (screen units, iso view)
// The body is a cylinder standing on z. In this view a horizontal circle of radius r draws as an ellipse
// rx = 1.2247 r, ry = 0.7071 r; a vertical plane through the axis parallel to the screen is a true 2D section.
const S = 1.95, KX = 1190, KZ0 = 850;
const RX = (r: number) => 1.2247 * r * S, RY = (r: number) => 0.7071 * r * S, ZY = (z: number) => KZ0 - z * S;
const BASE_R = 96, BASE_H = 26, BODY_R = 80, BODY_Z0 = 30, BODY_Z1 = 240, WALL = 5, WATER = 170, PLATE = 46;

/** A cylinder side + top ellipse, filled with flat greys (a right band one step darker). */
const Cyl: React.FC<{ r: number; z0: number; z1: number; fill: string; band: string; p: Palette; dy?: number; top?: boolean }> = ({ r, z0, z1, fill, band, p, dy = 0, top = true }) => {
  const rx = RX(r), ry = RY(r), y0 = ZY(z0) + dy, y1 = ZY(z1) + dy;
  const side = `M ${KX - rx} ${y1} V ${y0} A ${rx} ${ry} 0 0 0 ${KX + rx} ${y0} V ${y1} Z`;
  const bandD = `M ${KX + rx * 0.45} ${y1 + ry * 0.89} V ${y0 + ry * 0.89} A ${rx} ${ry} 0 0 0 ${KX + rx} ${y0} V ${y1} A ${rx} ${ry} 0 0 1 ${KX + rx * 0.45} ${y1 + ry * 0.89} Z`;
  return (
    <g>
      <path d={side} fill={fill} />
      <path d={bandD} fill={band} />
      <path d={side} fill="none" stroke={p.ink} strokeWidth={3} strokeLinejoin="round" />
      {top && <ellipse cx={KX} cy={y1} rx={rx} ry={ry} fill={fill} stroke={p.ink} strokeWidth={3} />}
    </g>
  );
};

/** Handle (right) and spout (left), drawn as outlined thick strokes. */
const Handle: React.FC<{ p: Palette; dy?: number }> = ({ p, dy = 0 }) => {
  const x = KX + RX(BODY_R) - 6, a = ZY(222) + dy, b = ZY(90) + dy;
  const d = `M ${x} ${a} H ${x + 70} Q ${x + 120} ${a} ${x + 120} ${a + 50} V ${b - 50} Q ${x + 120} ${b} ${x + 70} ${b} H ${x}`;
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={p.ink} strokeWidth={40} /><path d={d} stroke={FILL2} strokeWidth={34} /><path d={d} stroke={p.dim} strokeWidth={1} opacity={0.6} transform="translate(-4 0)" /></g>;
};
const Spout: React.FC<{ p: Palette; dy?: number }> = ({ p, dy = 0 }) => {
  const x = KX - RX(BODY_R) + 8, y = ZY(232) + dy;
  return <path d={`M ${x} ${y + 10} L ${x - 78} ${y - 26} L ${x - 84} ${y - 6} L ${x} ${y + 64} Z`} fill={p.paper} stroke={p.ink} strokeWidth={3} strokeLinejoin="round" />;
};
const Lid: React.FC<{ p: Palette; dy?: number }> = ({ p, dy = 0 }) => {
  const y = ZY(BODY_Z1) + dy;
  return <g><ellipse cx={KX} cy={y} rx={RX(BODY_R) * 0.82} ry={RY(BODY_R) * 0.82} fill={FILL2} stroke={p.ink} strokeWidth={2} />
    <path d={`M ${KX - 50} ${y - 6} q 50 -46 100 0`} fill={FILL3} stroke={p.ink} strokeWidth={2.5} /></g>;
};
/** Water window on the body, with level ticks. */
const Gauge: React.FC<{ p: Palette; dy?: number }> = ({ p, dy = 0 }) => {
  const x = KX - RX(BODY_R) * 0.55, y0 = ZY(70) + dy + 40, y1 = ZY(200) + dy + 40;
  return <g><rect x={x - 18} y={y1} width={36} height={y0 - y1} rx={18} fill={FILL3} stroke={p.ink} strokeWidth={2} />
    {Array.from({ length: 5 }, (_, i) => <line key={i} x1={x + 22} x2={x + 36} y1={y1 + 30 + i * ((y0 - y1 - 60) / 4)} y2={y1 + 30 + i * ((y0 - y1 - 60) / 4)} stroke={p.dim} strokeWidth={1.5} />)}</g>;
};
const Cord: React.FC<{ p: Palette; lit?: number }> = ({ p, lit = 0 }) => {
  const y = ZY(8) + RY(BASE_R) * 0.6, x0 = KX - RX(BASE_R) * 0.8;
  const d = `M ${x0} ${y} C ${x0 - 160} ${y + 10} ${x0 - 200} ${y + 90} ${x0 - 420} ${y + 80}`;
  return <g><path d={d} fill="none" stroke={p.ink} strokeWidth={13} strokeLinecap="round" /><path d={d} fill="none" stroke={FILL2} strokeWidth={8} strokeLinecap="round" />
    {lit > 0 && <path d={d} pathLength={1} strokeDasharray={`${lit} 2`} fill="none" stroke={p.accent} strokeWidth={8} strokeLinecap="round" transform="" style={{ transformOrigin: 'center' }} />}
    <rect x={x0 - 470} y={y + 56} width={56} height={48} rx={8} fill={FILL3} stroke={p.ink} strokeWidth={2.5} /></g>;
};

/** The closed kettle. */
const Closed: React.FC<{ p: Palette }> = ({ p }) => (
  <g>
    <Cyl r={BASE_R} z0={0} z1={BASE_H} fill={FILL3} band={DENSE} p={p} />
    <Handle p={p} />
    <Cyl r={BODY_R} z0={BODY_Z0} z1={BODY_Z1} fill={p.paper} band={FILL2} p={p} />
    <Spout p={p} />
    <Gauge p={p} />
    <Lid p={p} />
  </g>
);

/** Section geometry in screen units (half width of a radius in the section plane = RX). */
const sec = (r: number) => RX(r);
/** The kettle cut in half by the plane through its axis: walls hatched, water, plate and the coil. */
const Section: React.FC<{ p: Palette; id: string; flood: number; path: number; boil?: number; t?: number }> = ({ p, id, flood, path, boil = 0, t = 0 }) => {
  const bx = sec(BODY_R), w = WALL * S * 1.22, top = ZY(BODY_Z1), bot = ZY(BODY_Z0), bb = ZY(0), bt = ZY(BASE_H), base = sec(BASE_R);
  const wy = ZY(WATER), py = ZY(PLATE), coilY = py + 22;
  const coil = Array.from({ length: 7 }, (_, i) => KX - bx * 0.7 + (i * bx * 1.4) / 6);
  // current: cord end -> contact in the base centre -> up the post -> along the coil
  const route = `M ${KX - base * 0.8} ${bt + 40} H ${KX - 20} V ${coilY} H ${coil[0]} H ${coil[6]}`;
  return (
    <g>
      {/* back half inside: far wall and the far half of the rim and water surface */}
      <path d={`M ${KX - bx} ${top} A ${bx} ${RY(BODY_R)} 0 0 1 ${KX + bx} ${top} V ${bot} H ${KX - bx} Z`} fill={FILL2} />
      <path d={`M ${KX - bx} ${top} A ${bx} ${RY(BODY_R)} 0 0 1 ${KX + bx} ${top}`} fill="none" stroke={p.ink} strokeWidth={3} />
      <path d={`M ${KX - bx + w} ${wy} A ${bx - w} ${RY(BODY_R) * 0.95} 0 0 1 ${KX + bx - w} ${wy} V ${py} H ${KX - bx + w} Z`} fill={`url(#${id}-water)`} />
      <path d={`M ${KX - bx + w} ${wy} A ${bx - w} ${RY(BODY_R) * 0.95} 0 0 1 ${KX + bx - w} ${wy}`} fill="none" stroke={p.dim} strokeWidth={2} />
      <line x1={KX - bx + w} x2={KX + bx - w} y1={wy} y2={wy} stroke={p.dim} strokeWidth={2} />
      {/* cut walls: body (dense hatch), base (light hatch) */}
      <rect x={KX - bx} y={top} width={w} height={bot - top} fill={`url(#${id}-h1)`} stroke={p.ink} strokeWidth={2} />
      <rect x={KX + bx - w} y={top} width={w} height={bot - top} fill={`url(#${id}-h1)`} stroke={p.ink} strokeWidth={2} />
      <path d={`M ${KX - base} ${bt} H ${KX + base} V ${bb} H ${KX - base} Z M ${KX - base + 22} ${bt + 14} H ${KX + base - 22} V ${bb - 12} H ${KX - base + 22} Z`} fill={`url(#${id}-h2)`} fillRule="evenodd" stroke={p.ink} strokeWidth={2} />
      <rect x={KX - base + 22} y={bt + 14} width={base * 2 - 44} height={bb - bt - 26} fill={p.paper} />
      <rect x={KX - bx} y={bot - 6} width={bx * 2} height={bt - bot + 6} fill={`url(#${id}-h2)`} stroke={p.ink} strokeWidth={2} />
      {/* plate, coil, contact post, thermostat */}
      <rect x={KX - bx + w} y={py} width={(bx - w) * 2} height={12} fill={DENSE} stroke={p.ink} strokeWidth={2} />
      {coil.map((x, i) => <circle key={i} cx={x} cy={coilY} r={11} fill={flood > 0 ? p.accent : DENSE} opacity={flood > 0 ? 0.35 + 0.65 * flood : 1} stroke={p.ink} strokeWidth={2} />)}
      <rect x={KX - 26} y={coilY + 14} width={52} height={bt + 30 - coilY} fill={FILL3} stroke={p.ink} strokeWidth={2} />
      <rect x={KX + bx * 0.45} y={coilY + 20} width={56} height={36} rx={4} fill={FILL3} stroke={p.ink} strokeWidth={2} />
      <line x1={KX - bx} x2={KX + bx} y1={ZY(BODY_Z0 + 120) - 0} y2={ZY(BODY_Z0 + 120)} stroke="none" />
      {/* once the coil is hot: bubbles rise off the plate, convection loops in the water, the temperature counts up */}
      {boil > 0 && <g>
        <clipPath id={`${id}-wat`}><rect x={KX - bx + w} y={wy - RY(BODY_R)} width={(bx - w) * 2} height={py - wy + RY(BODY_R)} /></clipPath>
        <g clipPath={`url(#${id}-wat)`}>
          {Array.from({ length: 26 }, (_, i) => { const life = 1.1 + rnd(i * 3) * 0.7, start = rnd(i * 7) * life, u = ((t * 1.1 + start) % life) / life, x0 = coil[i % 7] + (rnd(i * 11) - 0.5) * 30;
            const y = lerp(coilY - 18, wy + 12, u), x = x0 + Math.sin(u * 9 + i) * 10, r = (3 + rnd(i * 5) * 6) * (0.5 + u * 0.7);
            return <circle key={i} cx={x} cy={y} r={r} fill={p.paper} stroke={p.ink} strokeWidth={1.8} opacity={clamp(boil * 1.5) * (u < 0.92 ? 1 : (1 - u) * 12)} />; })}
          {[-1, 1].map((sd) => { const cx = KX + sd * bx * 0.42, rx = bx * 0.28, top = wy + 50, botY = py - 40;
            const d = `M ${cx - sd * rx * 0.2} ${botY} C ${cx - sd * rx * 0.2} ${top + 40}, ${cx + sd * rx} ${top - 10}, ${cx + sd * rx} ${top + 80} S ${cx + sd * rx * 0.6} ${botY - 10}, ${cx + sd * rx * 0.2} ${botY - 6}`;
            return <g key={sd}><path d={d} pathLength={1} strokeDasharray={`${clamp(boil * 1.3)} 2`} fill="none" stroke={p.accent} strokeWidth={4} strokeLinecap="round" opacity={0.75} />
              {boil > 0.75 && <path d={`M ${cx + sd * rx * 0.2 + sd * 18} ${botY - 18} l ${-sd * 20} 12 l ${sd * 20} 12`} fill="none" stroke={p.accent} strokeWidth={4} strokeLinejoin="round" opacity={0.75} />}</g>; })}
        </g>
        <g opacity={clamp(boil * 2)}>
          <rect x={KX - 92} y={wy + 26} width={184} height={62} rx={8} fill={p.paper} stroke={p.ink} strokeWidth={2} />
          <text x={KX} y={wy + 70} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={34} fill={boil > 0.97 ? p.accent : p.ink}>{`${Math.round(lerp(22, 100, boil))} °C`}</text>
        </g>
      </g>}
      {path > 0 && <path d={route} pathLength={1} strokeDasharray={`${path} 2`} fill="none" stroke={p.accent} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />}
    </g>
  );
};

export const PART_AT = {
  coil: () => [KX - sec(BODY_R) * 0.47, ZY(PLATE) + 22] as const,
  water: () => [KX + sec(BODY_R) * 0.3, ZY(110)] as const,
  thermostat: () => [KX + sec(BODY_R) * 0.45 + 56, ZY(PLATE) + 60] as const,
  contact: () => [KX, ZY(BASE_H) + 30] as const,
};

// ------------------------------------------------------------------ Cutaway callouts (section sweep)
const CutawayCallouts: React.FC<SceneProps> = ({ palette, at = 0, title = 'Where does the heat come from?', sub = 'An electric kettle, cut in half',
  items = ['Heating coil|2,200 W', 'Water|1.7 L', 'Thermostat|off at 100 °C', 'Power contact|230 V'] }) => {
  const t = useT(at), p = usePalette(BLUEPRINT_CUTAWAY, palette), id = 'cc';
  const sweep = ramp(t, 0.7, 1.4, inOut);
  const left = KX - RX(BASE_R) - 200, right = KX + RX(BODY_R) + 220, sx = lerp(left, right, sweep);
  const path = ramp(t, 2.3, 0.9, (u) => u), flood = ramp(t, 3.15, 0.4);
  const at4 = [PART_AT.coil(), PART_AT.water(), PART_AT.thermostat(), PART_AT.contact()];
  const tgt: [number, number][] = [[KX - 400, ZY(PLATE) - 40], [KX + 400, ZY(150)], [KX + 290, ZY(PLATE) + 60], [KX + 290, ZY(0) + 88]];
  const ons = [ramp(t, 3.3, 0.8, (u) => u), ramp(t, 2.2, 0.8, (u) => u), ramp(t, 3.9, 0.8, (u) => u), ramp(t, 1.9, 0.8, (u) => u)];
  const z = lerp(1, 1.05, ramp(t, 0, 5, inOut));
  return (
    <Stage bg={p.ground}>
      <Paper p={p} />
      {hatchDefs(id, p)}
      <defs><clipPath id={`${id}-cut`}><rect x={0} y={0} width={sx} height={H} /></clipPath><clipPath id={`${id}-whole`}><rect x={sx} y={0} width={W} height={H} /></clipPath></defs>
      <Cam zoom={z} cx={W / 2 + 40} cy={H / 2 + 10}>
        <Cord p={p} lit={ramp(t, 1.9, 0.5, (u) => u)} />
        <g clipPath={`url(#${id}-whole)`}><Closed p={p} /></g>
        <g clipPath={`url(#${id}-cut)`}><Cyl r={BASE_R} z0={0} z1={BASE_H} fill={FILL3} band={DENSE} p={p} top={false} /><Handle p={p} /><Section p={p} id={id} flood={flood} path={path} boil={ramp(t, 3.3, 1.6, inOut)} t={t} /></g>
        {sweep > 0 && sweep < 1 && <g stroke={p.dim} strokeWidth={2}>
          <line x1={sx} x2={sx} y1={ZY(BODY_Z1) - 90} y2={ZY(0) + 120} strokeDasharray="26 8 4 8" />
          {[ZY(BODY_Z1) - 90, ZY(0) + 120].map((y, i) => <g key={i}><path d={`M ${sx} ${y} l -26 ${i ? -12 : 12} M ${sx} ${y} l -26 ${i ? 12 : -12}`} /><text x={sx + 14} y={y + (i ? 32 : -8)} fontFamily={MONO} fontSize={28} fill={p.dim} stroke="none">A</text></g>)}
        </g>}
        {items.map((it, i) => { const [name, spec] = it.split('|'); const [x, y] = at4[i] ?? at4[0], [tx, ty] = tgt[i] ?? tgt[0];
          return <Pin key={i} x={x} y={y} tx={tx} ty={ty} name={name} spec={spec} on={ons[i] ?? 0} p={p} hot={i === 0 && flood > 0.5} />; })}
      </Cam>
      <g opacity={ramp(t, 0.1, 0.5)}>
        <FitLines text={title} x={110} y={190} size={64} maxW={820} family={GROT} weight={700} minK={0.75} fill={p.ink} />
        <FitLines text={sub} x={110} y={250} size={40} maxW={820} family={INTER} minK={0.8} up={false} fill={p.dim} />
      </g>
      <Sheet p={p} no="01" name="section A-A" />
    </Stage>
  );
};

// ------------------------------------------------------------------ Spec sheet (layer lift + dimension)
const SpecSheet: React.FC<SceneProps> = ({ palette, at = 0, title = 'Four parts', sub = 'Lifted apart, bottom to top',
  items = ['Base|power contact, 360°', 'Element|stainless plate', 'Body|1.7 L, double wall', 'Lid|hinged, one piece'], label = '240 mm' }) => {
  const t = useT(at), p = usePalette(BLUEPRINT_CUTAWAY, palette), id = 'ss';
  // layers rise one at a time: fast start, long settle, tiny overshoot
  const rise = (i: number) => { const u = clamp((t - 0.5 - i * 0.45) / 0.9); const e = 1 - Math.pow(1 - u, 3); return e + 0.04 * Math.sin(u * Math.PI) * (1 - u); };
  const lift = [0, 1, 2, 3].map((i) => -rise(i) * [0, 110, 200, 330][i]);
  const plateY = ZY(PLATE);
  const pins: [number, number][] = [[KX - RX(BASE_R) + 20, ZY(10)], [KX - RX(BODY_R) * 0.6, plateY + lift[1] + 6], [KX + RX(BODY_R) * 0.6, ZY(150) + lift[2]], [KX + 70, ZY(BODY_Z1) + lift[3] - 10]];
  const tg: [number, number][] = [[KX - 420, ZY(0) + 70], [KX - 420, plateY + lift[1] - 10], [KX + 420, ZY(150) + lift[2]], [KX + 420, ZY(BODY_Z1) + lift[3] - 70]];
  const dimOn = ramp(t, 2.8, 1.2, (u) => u);
  return (
    <Stage bg={p.ground}>
      <Paper p={p} />
      {hatchDefs(id, p)}
      <Cam zoom={lerp(0.92, 0.8, ramp(t, 0.4, 2.2, inOut))} cx={W / 2 + 40} cy={lerp(590, 430, ramp(t, 0.4, 2.2, inOut))}>
        {/* dashed guides grow as the parts rise */}
        {[-1, 1].map((s) => <line key={s} x1={KX + s * RX(BODY_R)} x2={KX + s * RX(BODY_R)} y1={ZY(BASE_H)} y2={ZY(BASE_H) + Math.min(...lift) - 60} stroke={p.dim} strokeWidth={1.5} strokeDasharray="10 8" opacity={ramp(t, 0.5, 0.3)} />)}
        <Cyl r={BASE_R} z0={0} z1={BASE_H} fill={FILL3} band={DENSE} p={p} />
        <ellipse cx={KX} cy={ZY(BASE_H)} rx={28} ry={16} fill={DENSE} />
        <g transform={`translate(0 ${lift[1]})`}><Cyl r={BODY_R - 6} z0={PLATE - 6} z1={PLATE} fill={DENSE} band={'#3a3937'} p={p} />
          <ellipse cx={KX} cy={plateY} rx={RX(BODY_R - 6) * 0.7} ry={RY(BODY_R - 6) * 0.7} fill="none" stroke={rise(1) > 0.9 ? p.accent : '#77756f'} strokeWidth={6} /></g>
        <g transform={`translate(0 ${lift[2]})`}><Handle p={p} /><Cyl r={BODY_R} z0={BODY_Z0 + 22} z1={BODY_Z1 - 4} fill={p.paper} band={FILL2} p={p} /><Spout p={p} /><Gauge p={p} /></g>
        <g transform={`translate(0 ${lift[3]})`}><Cyl r={BODY_R * 0.86} z0={BODY_Z1 - 4} z1={BODY_Z1 + 4} fill={FILL2} band={FILL3} p={p} /><Lid p={p} dy={-8 * S} /></g>
        {items.map((it, i) => { const [name, spec] = it.split('|'); return <Pin key={i} x={pins[i][0]} y={pins[i][1]} tx={tg[i][0]} ty={tg[i][1]} name={name} spec={spec} num={i + 1} p={p} on={ramp(t, 1.4 + i * 0.45, 0.8, (u) => u)} hot={i === 1} />; })}
        <Dim x1={KX - RX(BASE_R) - 70} y1={ZY(0) + RY(BASE_R)} x2={KX - RX(BASE_R) - 70} y2={ZY(BODY_Z1) + lift[3] - 40} text={label} on={dimOn} p={p} />
      </Cam>
      <g opacity={ramp(t, 0.1, 0.5)}>
        <FitLines text={title} x={110} y={190} size={64} maxW={820} family={GROT} weight={700} minK={0.75} fill={p.ink} />
        <FitLines text={sub} x={110} y={250} size={40} maxW={820} family={INTER} minK={0.8} up={false} fill={p.dim} />
      </g>
      <Sheet p={p} no="02" name="exploded view" />
    </Stage>
  );
};

// ------------------------------------------------------------------ Ruler at scale (signature)
/** A drafting scale drawn beside an object in the drawing's own millimetres: the bar grows, ticks land, then the
 *  number; a second object at the same scale gets its own ruler, and a dashed line compares the two heights. */
const Ruler: React.FC<{ x: number; mm: number; on: number; p: Palette; side?: 1 | -1 }> = ({ x, mm, on, p, side = -1 }) => {
  if (on <= 0) return null;
  const bar = ramp(on, 0, 0.45, inOut), ticks = clamp((on - 0.4) / 0.35), num = ramp(on, 0.75, 0.25), y0 = ZY(0), y1 = ZY(mm), n = Math.floor(mm / 10);
  return (
    <g>
      <rect x={x - 14} y={lerp(y0, y1, bar)} width={28} height={(y0 - y1) * bar} fill={p.paper} stroke={p.ink} strokeWidth={3} />
      {Array.from({ length: n + 1 }, (_, i) => { const y = ZY(i * 10), big = i % 5 === 0; if (i / n > ticks) return null;
        return <line key={i} x1={x + side * 14} x2={x + side * (big ? 40 : 26)} y1={y} y2={y} stroke={p.ink} strokeWidth={big ? 3 : 2} />; })}
      {[0, 100, 200].filter((v) => v <= mm && v / mm <= ticks).map((v) => <text key={v} x={x + side * 52} y={ZY(v) + 14} textAnchor={side < 0 ? 'end' : 'start'} fontFamily={MONO} fontSize={40} fill={p.dim}>{v}</text>)}
      {num > 0 && <g opacity={num}><line x1={x - 40} x2={x + 40} y1={y1} y2={y1} stroke={p.ink} strokeWidth={3} />
        <text x={x} y={y1 - 26} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={48} fill={p.ink}>{`${mm} mm`}</text></g>}
    </g>
  );
};
const RulerAtScale: React.FC<SceneProps> = ({ palette, at = 0, title = 'How big is it?', sub = 'Both drawn at one scale', values }) => {
  const t = useT(at), p = usePalette(BLUEPRINT_CUTAWAY, palette), id = 'rs';
  const [tall, small] = (values ?? [240, 95]).map(Number);
  const kx = 760, mx = 1490, dk = kx - KX, dm = mx - KX;
  const ratio = ramp(t, 3.55, 0.6, inOut), mugOn = ramp(t, 0.15, 0.4);
  const mugHandle = `M ${KX + RX(40) - 4} ${ZY(80)} h 34 q 34 0 34 34 v 6 q 0 34 -34 34 h -34`;
  return (
    <Stage bg={p.ground}>
      <Paper p={p} />
      {hatchDefs(id, p)}
      <Cam zoom={lerp(0.98, 1.03, ramp(t, 0, 5, inOut))} cx={W / 2 + 20} cy={H / 2 + 40}>
        <g transform={`translate(${dk} 0)`}><Closed p={p} /></g>
        <g transform={`translate(${dm} 0)`} opacity={mugOn}>
          <path d={mugHandle} fill="none" stroke={p.ink} strokeWidth={24} strokeLinecap="round" />
          <path d={mugHandle} fill="none" stroke={FILL2} strokeWidth={18} strokeLinecap="round" />
          <Cyl r={40} z0={0} z1={small} fill={p.paper} band={FILL2} p={p} />
          <ellipse cx={KX} cy={ZY(small)} rx={RX(40) * 0.86} ry={RY(40) * 0.86} fill={FILL3} stroke={p.ink} strokeWidth={2} />
        </g>
        {/* centre axes and the ground line through both centres: the rulers measure along these */}
        <g stroke={p.dim} strokeWidth={2} strokeDasharray="26 8 4 8" opacity={ramp(t, 0.4, 0.5)}>
          <line x1={kx} x2={kx} y1={ZY(0) + 40} y2={ZY(tall) - 60} /><line x1={mx} x2={mx} y1={ZY(0) + 40} y2={ZY(small) - 60} />
          <line x1={kx - RX(BASE_R) - 150} x2={mx + RX(40) + 150} y1={ZY(0)} y2={ZY(0)} />
        </g>
        <Ruler x={kx - RX(BASE_R) - 150} mm={tall} on={clamp((t - 0.4) / 1.6)} p={p} />
        <Ruler x={mx + RX(40) + 150} mm={small} on={clamp((t - 2.1) / 1.4)} p={p} side={1} />
        {ratio > 0 && <g>
          <line x1={mx + RX(40) + 110} x2={lerp(mx + RX(40) + 110, kx - RX(BASE_R) - 110, ratio)} y1={ZY(small)} y2={ZY(small)} stroke={p.dim} strokeWidth={2} strokeDasharray="12 10" />
          <text x={(kx + RX(BODY_R) + 144 + mx - RX(40)) / 2} y={ZY(small) + 66} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={44} fill={p.ink} opacity={ramp(t, 4.0, 0.3)}>{`${(tall / small).toFixed(1)}× as tall`}</text>
        </g>}
      </Cam>
      <g opacity={ramp(t, 0.1, 0.5)}>
        <FitLines text={title} x={110} y={170} size={64} maxW={820} family={GROT} weight={700} minK={0.75} fill={p.ink} />
        <FitLines text={sub} x={110} y={230} size={40} maxW={820} family={INTER} minK={0.8} up={false} fill={p.dim} />
      </g>
      <Sheet p={p} no="03" name="scale 1:1 · mm" />
    </Stage>
  );
};

// ------------------------------------------------------------------ Layer lift (signature): a phone, six layers
// An isometric view in millimetres: x across the phone, y along it, z up. Layers are slabs with rounded corners.
const ISO_S = 3.0;
const iso = (cx: number, cy: number) => (x: number, y: number, z: number): [number, number] => [cx + (x - y) * 0.866 * ISO_S, cy + (x + y) * 0.5 * ISO_S - z * ISO_S];
/** A rounded rectangle in the x-y plane, as points (counter-clockwise seen from above). */
const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 6): [number, number][] => {
  const out: [number, number][] = [], c: [number, number, number][] = [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270]];
  for (const [cx, cy, a0] of c) for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
};
const ptsD = (pts: [number, number][]) => `M ${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')} Z`;
/** A slab: visible side faces (outward normal facing the viewer) in the band grey, then the top face. */
const Slab: React.FC<{ pr: ReturnType<typeof iso>; outline: [number, number][]; z: number; h: number; top: string; side: string; p: Palette; hole?: [number, number][]; children?: React.ReactNode }> = ({ pr, outline, z, h, top, side, p, hole, children }) => {
  const n = outline.length, quads: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) { const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % n], nx = by - ay, ny = -(bx - ax);
    if (nx + ny <= 0) continue; // faces away
    const q = [pr(ax, ay, z), pr(bx, by, z), pr(bx, by, z + h), pr(ax, ay, z + h)];
    quads.push(<path key={i} d={ptsD(q)} fill={side} stroke={side} strokeWidth={1} />); }
  const topPts = outline.map(([x, y]) => pr(x, y, z + h)), botPts = outline.map(([x, y]) => pr(x, y, z));
  const d = ptsD(topPts) + (hole ? ' ' + ptsD(hole.map(([x, y]) => pr(x, y, z + h))) : '');
  return (
    <g>
      {quads}
      <path d={ptsD(botPts)} fill="none" stroke={p.ink} strokeWidth={3} strokeLinejoin="round" opacity={0} />
      <path d={d} fill={top} fillRule="evenodd" stroke={p.ink} strokeWidth={3} strokeLinejoin="round" />
      {/* the silhouette's outer side edges */}
      {(() => { const xs = topPts.map((v, i) => [v[0], i] as const).sort((a, b) => a[0] - b[0]), l = xs[0][1], r = xs[xs.length - 1][1];
        return [l, r].map((i) => <line key={i} x1={topPts[i][0]} y1={topPts[i][1]} x2={botPts[i][0]} y2={botPts[i][1]} stroke={p.ink} strokeWidth={3} />); })()}
      {(() => { const front = outline.map((_, i) => i).filter((i) => { const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % n]; return (by - ay) - (bx - ax) > 0; });
        return front.map((i) => { const a = botPts[i], b = botPts[(i + 1) % n]; return <line key={`b${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={p.ink} strokeWidth={3} strokeLinecap="round" />; }); })()}
      {children}
    </g>
  );
};
const PHONE = { w: 72, l: 150, r: 9 };
const LayerLift: React.FC<SceneProps> = ({ palette, at = 0, title = 'Six layers', sub = 'A phone, lifted apart',
  items = ['Cover glass|0.6 mm, toughened', 'Display|OLED, 2,400 × 1,080', 'Frame|aluminium band', 'Battery|4,500 mAh', 'Logic board|chips on both sides', 'Back glass|wireless coil under it'] }) => {
  const t = useT(at), p = usePalette(BLUEPRINT_CUTAWAY, palette), id = 'll';
  const pr = iso(1230, 560);
  const { w, l, r } = PHONE, out = rrect(0, 0, w, l, r);
  // layers from the bottom: back, board, battery, frame, display, glass. Each rises 0.45 s after the one above it,
  // settles over 0.9 s with a small overshoot; the top layer goes first and highest.
  const N = 6, gap = 18, order = [5, 4, 3, 2, 1, 0];
  const rise = (k: number) => { const u = clamp((t - 0.45 - order[k] * 0.45) / 0.9); const e = 1 - Math.pow(1 - u, 3); return e + 0.05 * Math.sin(u * Math.PI) * (1 - u); };
  const th = [1.2, 1.6, 4.5, 3, 1.4, 0.8].map((v) => v * 2.2); // drawn thicker than true so each reads
  const z0 = th.reduce<number[]>((a, v, i) => [...a, i ? a[i - 1] + th[i - 1] : 0], []);
  const z = (k: number) => z0[k] + rise(k) * k * gap;
  const names = items.map((s) => s.split('|'));
  // pins sit on each layer's own side face (the only part of a lower layer that is never covered)
  const B = [[0, 0, w, l], [4, 4, w - 4, 52], [6, 58, w - 6, l - 10], [0, 0, w, l], [1.5, 1.5, w - 1.5, l - 1.5], [0, 0, w, l]];
  const pinAt = (k: number): [number, number] => { const [x0, y0, x1, y1] = B[k]; return k % 2 ? pr(x1, lerp(y0, y1, 0.45), z(k) + th[k] / 2) : pr(lerp(x0, x1, 0.3), y1, z(k) + th[k] / 2); };
  const target = (k: number): [number, number] => { const [x, y] = pinAt(k); return k % 2 ? [1440, ({ 5: 390, 3: 590, 1: 790 } as Record<number, number>)[k]] : [Math.max(x - 230, 650), y]; };
  return (
    <Stage bg={p.ground}>
      <Paper p={p} />
      {hatchDefs(id, p)}
      <Cam zoom={lerp(1.04, 0.97, ramp(t, 0.3, 2.6, inOut))} cx={W / 2 + 60} cy={lerp(600, 540, ramp(t, 0.3, 2.6, inOut))}>
        {/* dashed guides at two corners, growing as the layers rise */}
        {[[w, 0], [0, l]].map(([x, y], i) => { const a = pr(x, y, 0), b = pr(x, y, z(N - 1) + th[N - 1] + 10);
          return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={p.dim} strokeWidth={1.5} strokeDasharray="10 8" opacity={ramp(t, 0.4, 0.3)} />; })}
        {/* back glass with its camera plate */}
        <Slab pr={pr} outline={out} z={z(0)} h={th[0]} top={FILL2} side={FILL3} p={p}>
          <path d={ptsD(rrect(8, 8, 38, 40, 6).map(([x, y]) => pr(x, y, z(0) + th[0])))} fill={FILL3} stroke={p.ink} strokeWidth={2} />
          <ellipse cx={pr(w / 2, l * 0.6, z(0) + th[0])[0]} cy={pr(w / 2, l * 0.6, z(0) + th[0])[1]} rx={30 * ISO_S * 0.87} ry={30 * ISO_S * 0.5} fill="none" stroke={p.dim} strokeWidth={2} strokeDasharray="6 5" />
        </Slab>
        {/* logic board: an L of dense board with chips */}
        <Slab pr={pr} outline={rrect(4, 4, w - 4, 52, 5)} z={z(1)} h={th[1]} top={DENSE} side={'#3a3937'} p={p}>
          {[[10, 12, 34, 34], [40, 12, 62, 26], [40, 30, 62, 46]].map(([a, b, c, d], i) => <path key={i} d={ptsD([[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => pr(x, y, z(1) + th[1])) as [number, number][])} fill={i === 0 ? p.paper : FILL3} stroke={p.ink} strokeWidth={2} />)}
        </Slab>
        {/* battery: a big pouch in the middle */}
        <Slab pr={pr} outline={rrect(6, 58, w - 6, l - 10, 4)} z={z(2)} h={th[2]} top={p.paper} side={FILL2} p={p}>
          {[0.3, 0.5, 0.7].map((f) => { const a = pr(10, 58 + (l - 68) * f, z(2) + th[2]), b = pr(w - 10, 58 + (l - 68) * f, z(2) + th[2]); return <line key={f} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={p.dim} strokeWidth={1.5} />; })}
        </Slab>
        {/* frame: a ring with an open middle */}
        <Slab pr={pr} outline={out} z={z(3)} h={th[3]} top={FILL3} side={DENSE} p={p} hole={rrect(5, 5, w - 5, l - 5, 5).slice().reverse()} />
        {/* display and cover glass */}
        <Slab pr={pr} outline={rrect(1.5, 1.5, w - 1.5, l - 1.5, r - 1)} z={z(4)} h={th[4]} top={'#2b2a28'} side={DENSE} p={p} />
        <g opacity={0.92}><Slab pr={pr} outline={out} z={z(5)} h={th[5]} top={p.paper} side={FILL2} p={p}>
          {(() => { const a = pr(w * 0.15, l * 0.1, z(5) + th[5]), b = pr(w * 0.55, l * 0.1, z(5) + th[5]), c = pr(w * 0.15, l * 0.45, z(5) + th[5]); return <path d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]} M ${a[0]} ${a[1]} L ${c[0]} ${c[1]}`} stroke={p.dim} strokeWidth={2} opacity={0.5} />; })()}
        </Slab></g>
        {names.map((_, j) => { const k = N - 1 - j, [n, spec] = names[j], [x, y] = pinAt(k), [tx, ty] = target(k);
          return <Pin key={k} x={x} y={y} tx={tx} ty={ty} name={n} spec={spec} num={j + 1} p={p} hot={k === 2} on={ramp(t, 0.45 + order[k] * 0.45 + 0.7, 0.8, (u) => u)} />; })}
      </Cam>
      <g opacity={ramp(t, 0.1, 0.5)}>
        <FitLines text={title} x={110} y={170} size={64} maxW={820} family={GROT} weight={700} minK={0.75} fill={p.ink} />
        <FitLines text={sub} x={110} y={230} size={40} maxW={820} family={INTER} minK={0.8} up={false} fill={p.dim} />
      </g>
      <Sheet p={p} no="04" name="exploded view" />
    </Stage>
  );
};

export const CUTAWAY_LOOKS = [BLUEPRINT_CUTAWAY];
export const CUTAWAY_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'blueprint-cutaway/cutaway-callouts': CutawayCallouts,
  'blueprint-cutaway/spec-sheet': SpecSheet,
  'blueprint-cutaway/ruler-at-scale': RulerAtScale,
  'blueprint-cutaway/layer-lift': LayerLift,
};
