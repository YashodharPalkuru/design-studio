// Metro Map signature scenes: one metro diagram (Kolkata's network, unofficial) printed on a sheet of warm paper lying
// on a dark table, seen through a perspective camera with depth of field. Lines run only at 0, 45 and 90 degrees with
// one corner radius; a glowing pen tip draws each line (pen-tip), a second line's capsule falls onto the shared
// station (interchange-drop), a line goes dashed inside a casing under the river (under-water), and a paper veil
// leaves one segment and the red "you are here" dot (you-are-here). Names are placed once against the finished map.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, FitLines, back, clamp, fitTitle, easeOut, inOut, lerp, ramp, useT, usePalette, type SceneProps } from './shared.tsx';
import { METRO_MAP } from './where.tsx';
import { measureText } from '@remotion/layout-utils';

const INDIC = '"Noto Sans Telugu", "Noto Sans Devanagari"';
const SANS = `"Inter", ${INDIC}, sans-serif`;
const C = { paper: '#f3eee3', ink: '#1d1b19', grey: '#8a837a', table: '#1b1918', water: '#b7d6e6', blue: '#1f5fbf', green: '#1e9a55', amber: '#f0a020', purple: '#7a3fa0', teal: '#00909a', accent: '#e5484d' };
const SW = 2600, SH = 2240;
/** Paper tooth and fibres as small tiles the browser rasterises once (fixed to the sheet, within about ±3%). */
const tile = (f: string, size: number, seed: number) => `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${f}' numOctaves='3' seed='${seed}' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`)}")`;
const TOOTH = tile('0.8', 360, 3), FIBRE = tile('0.006 0.05', 720, 7);

// ---------------------------------------------------------------- the network (sheet units)

type P = [number, number];
type Stop = { name: string; at: P; side: 'e' | 'w' | 'n' | 's' | 'ne' | 'nw' | 'se' | 'sw'; hub?: boolean };
type MLine = { id: string; color: string; way: P[]; stops: Stop[] };
const S = (name: string, x: number, y: number, side: Stop['side'] = 'e', hub = false): Stop => ({ name, at: [x, y], side, hub });
const BLUE: MLine = { id: 'blue', color: C.blue, way: [[900, 230], [1100, 430], [1100, 1480], [1240, 1620], [1240, 2040]], stops: [
  S('Dakshineswar', 900, 230, 'w'), S('Baranagar', 1000, 330, 'ne'), S('Noapara', 1100, 430, 'e'), S('Dum Dum', 1100, 500, 'e', true), S('Belgachhia', 1100, 570), S('Shyambazar', 1100, 640),
  S('Shobhabazar Sutanuti', 1100, 710), S('Girish Park', 1100, 780), S('Mahatma Gandhi Road', 1100, 850), S('Central', 1100, 920), S('Chandni Chowk', 1100, 990), S('Esplanade', 1100, 1060, 'ne', true),
  S('Park Street', 1100, 1130), S('Maidan', 1100, 1200), S('Rabindra Sadan', 1100, 1270), S('Netaji Bhavan', 1100, 1340), S('Jatin Das Park', 1100, 1410), S('Kalighat', 1100, 1480, 'w'),
  S('Rabindra Sarobar', 1170, 1550, 'e'), S('Mahanayak Uttam Kumar', 1240, 1620, 'e'), S('Netaji', 1240, 1690), S('Masterda Surya Sen', 1240, 1760), S('Gitanjali', 1240, 1830), S('Kavi Nazrul', 1240, 1900), S('Shahid Khudiram', 1240, 1970), S('Kavi Subhash', 1240, 2040, 'w', true)] };
const GREEN: MLine = { id: 'green', color: C.green, way: [[380, 1060], [1350, 1060], [1480, 930], [2300, 930]], stops: [
  S('Howrah Maidan', 380, 1060, 's'), S('Howrah', 560, 1060, 's', true), S('Mahakaran', 880, 1060, 's'), S('Esplanade', 1100, 1060, 'ne', true), S('Sealdah', 1350, 1060, 's', true),
  S('Phoolbagan', 1560, 930, 'n'), S('Salt Lake Stadium', 1680, 930, 's'), S('Bengal Chemical', 1800, 930, 'n'), S('City Centre', 1920, 930, 's'), S('Central Park', 2040, 930, 'n'), S('Karunamoyee', 2160, 930, 's'), S('Salt Lake Sector V', 2300, 930, 'n', true)] };
const PURPLE: MLine = { id: 'purple', color: C.purple, way: [[620, 2060], [620, 1900], [900, 1620]], stops: [
  S('Joka', 620, 2060, 'w', true), S('Thakurpukur', 620, 1980, 'w'), S('Sakherbazar', 620, 1900, 'w'), S('Behala Chowrasta', 690, 1830, 'e'), S('Behala Bazar', 760, 1760, 'e'), S('Taratala', 830, 1690, 'e'), S('Majerhat', 900, 1620, 'ne', true)] };
const ORANGE: MLine = { id: 'orange', color: C.amber, way: [[1240, 2040], [1440, 1840], [1440, 1440]], stops: [
  S('Kavi Subhash', 1240, 2040, 'w', true), S('Satyajit Ray', 1340, 1940, 'e'), S('Jyotirindra Nandi', 1440, 1840, 'e'), S('Kavi Sukanta', 1440, 1740), S('Hemanta Mukhopadhyay', 1440, 1640), S('Beleghata', 1440, 1440, 'e', true)] };
const LINES = [BLUE, GREEN, PURPLE, ORANGE];
/** The Hooghly as an 8-direction band, and Rabindra Sarobar. */
const RIVER: P[] = [[820, -40], [820, 820], [700, 940], [700, 1300], [440, 1560], [440, SH + 40]];
const RIVER_W = 112;

/** Rounded 8-direction polyline as dense points (corner radius r). */
const rounded = (way: P[], r = 46): P[] => {
  const out: P[] = [way[0]];
  for (let i = 1; i < way.length - 1; i++) {
    const [a, b, c] = [way[i - 1], way[i], way[i + 1]];
    const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, d1 / 2, d2 / 2);
    const p1: P = [b[0] - ((b[0] - a[0]) / d1) * k, b[1] - ((b[1] - a[1]) / d1) * k], p2: P = [b[0] + ((c[0] - b[0]) / d2) * k, b[1] + ((c[1] - b[1]) / d2) * k];
    out.push(p1); for (let s = 1; s < 8; s++) { const u = s / 8; out.push([(1 - u) ** 2 * p1[0] + 2 * u * (1 - u) * b[0] + u * u * p2[0], (1 - u) ** 2 * p1[1] + 2 * u * (1 - u) * b[1] + u * u * p2[1]]); } out.push(p2);
  }
  out.push(way[way.length - 1]); return out;
};
type Track = { pts: P[]; cum: number[]; len: number; d: string };
const TRACKS = new Map<string, Track>();
const track = (l: MLine): Track => {
  const hit = TRACKS.get(l.id); if (hit) return hit;
  const pts = rounded(l.way), cum = pts.reduce<number[]>((a, p, i) => { a.push(i ? a[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0); return a; }, []);
  const t = { pts, cum, len: cum[cum.length - 1], d: pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') };
  TRACKS.set(l.id, t); return t;
};
const pointAt = (tr: Track, d: number): P => { const x = clamp(d, 0, tr.len); let i = 1; while (i < tr.cum.length - 1 && tr.cum[i] < x) i++; const u = (x - tr.cum[i - 1]) / (tr.cum[i] - tr.cum[i - 1] || 1); return [lerp(tr.pts[i - 1][0], tr.pts[i][0], u), lerp(tr.pts[i - 1][1], tr.pts[i][1], u)]; };
/** Distance along the track of the nearest point to p (projected onto each segment). */
const distOf = (tr: Track, p: P) => {
  let best = Infinity, at = 0;
  for (let i = 1; i < tr.pts.length; i++) {
    const a = tr.pts[i - 1], b = tr.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2);
    const d = Math.hypot(a[0] + dx * u - p[0], a[1] + dy * u - p[1]); if (d < best) { best = d; at = tr.cum[i - 1] + u * Math.sqrt(L2); }
  }
  return at;
};
const partPath = (tr: Track, from: number, to: number) => { const pts: P[] = [pointAt(tr, from)]; tr.pts.forEach((q, i) => { if (tr.cum[i] > from && tr.cum[i] < to) pts.push(q); }); pts.push(pointAt(tr, to)); return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' '); };

// ---------------------------------------------------------------- drawing on the sheet

const LW = 16;
const Label: React.FC<{ s: Stop; op: number; size?: number; weight?: number; color?: string }> = ({ s, op, size, weight, color = C.ink }) => {
  if (op <= 0) return null;
  const fs = size ?? (s.hub ? 60 : 46), off = 30, [x, y] = s.at;
  const dx = s.side.includes('e') ? 1 : s.side.includes('w') ? -1 : 0, dy = s.side.includes('s') ? 1 : s.side.includes('n') ? -1 : 0;
  const anchor = dx > 0 ? 'start' : dx < 0 ? 'end' : 'middle';
  const tx = x + dx * off, ty = y + (dy > 0 ? off + fs * 0.8 : dy < 0 ? -off : fs * 0.36);
  return <text x={tx} y={ty} textAnchor={anchor} fontFamily={SANS} fontWeight={weight ?? (s.hub ? 700 : 600)} fontSize={fs} fill={color} stroke={C.paper} strokeWidth={12} strokeLinejoin="round" paintOrder="stroke" opacity={op}>{s.name}</text>;
};
const Dot: React.FC<{ s: Stop; k: number; color?: string }> = ({ s, k, color = C.ink }) => k <= 0 ? null : <g transform={`translate(${s.at[0]} ${s.at[1]}) scale(${k})`}><circle r={13} fill="#ffffff" stroke={color} strokeWidth={6} /></g>;
const Capsule: React.FC<{ at: P; k?: number; vertical?: boolean; shadow?: number }> = ({ at, k = 1, vertical = true, shadow = 0 }) => (
  <g transform={`translate(${at[0]} ${at[1]})`}>
    {shadow > 0 && <rect x={-26 + 10 * k} y={-44 + 16 * k} width={52} height={88} rx={26} fill="#000" opacity={0.22 * shadow} filter="url(#mm-soft)" transform={vertical ? undefined : 'rotate(90)'} />}
    <g transform={`scale(${k}) ${vertical ? '' : 'rotate(90)'}`}><rect x={-26} y={-44} width={52} height={88} rx={26} fill="#ffffff" stroke={C.ink} strokeWidth={9} /></g>
  </g>
);
/** The sheet: paper, fibres, water, the cartouche. Lines come from the scene. */
const Paper: React.FC<{ id: string; children?: React.ReactNode; veil?: number; above?: React.ReactNode; plain?: boolean }> = ({ id, children, veil = 0, above, plain }) => {
  const river = rounded(RIVER, 120);
  return (
    <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <defs>
        <filter id="mm-soft"><feGaussianBlur stdDeviation="6" /></filter>
        <radialGradient id={`${id}-tip`}><stop offset="0" stopColor="#fffbe8" stopOpacity={1} /><stop offset="0.25" stopColor="#ffe9a8" stopOpacity={0.85} /><stop offset="1" stopColor="#ffd36a" stopOpacity={0} /></radialGradient>
      </defs>
      <rect width={SW} height={SH} fill={C.paper} />
      {!plain && <>
      <path d={river.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')} fill="none" stroke={C.water} strokeWidth={RIVER_W} strokeLinejoin="round" />
      <rect x={960} y={1570} width={150} height={92} rx={30} fill={C.water} />
      <g data-lint="backdrop">
      <text transform="translate(790 620) rotate(90)" fontFamily={SANS} fontStyle="italic" fontWeight={500} fontSize={60} letterSpacing="0.3em" fill="#5d8aa3">HOOGHLY</text>
      <g transform="translate(1720 1720)">
        <rect width={760} height={400} fill="none" stroke={C.ink} strokeWidth={5} />
        <text x={44} y={112} fontFamily={SANS} fontWeight={800} fontSize={76} fill={C.ink}>Kolkata Metro</text>
        <text x={44} y={184} fontFamily={SANS} fontWeight={500} fontSize={42} fill={C.grey}>Unofficial diagram · not to scale</text>
        {LINES.map((l, i) => <g key={l.id} transform={`translate(${44 + (i % 2) * 340} ${248 + Math.floor(i / 2) * 70})`}><rect width={70} height={16} y={-12} rx={8} fill={l.color} /><text x={92} y={4} fontFamily={SANS} fontWeight={600} fontSize={40} fill={C.ink}>{['Blue Line', 'Green Line', 'Purple Line', 'Orange Line'][i]}</text></g>)}
      </g>
      </g>
      </>}
      {children}
      {veil > 0 && <rect width={SW} height={SH} fill={C.paper} opacity={veil} />}
      {above}
    </svg>
  );
};

/** The camera: a point of the sheet at the screen centre, zoom (screen px per sheet unit), tilt toward the horizon and
 *  a small rotation; the same sheet drawn again blurred outside a focus band gives the depth of field. */
type MCam = { x: number; y: number; z: number; tilt: number; rot?: number; focus?: number; blur?: number };
const Sheet: React.FC<{ cam: MCam; render: (id: string) => React.ReactNode }> = ({ cam, render }) => {
  const tf = `rotateX(${cam.tilt}deg) rotateZ(${cam.rot ?? 0}deg) scale(${cam.z}) translate(${-cam.x}px, ${-cam.y}px)`;
  const f = cam.focus ?? 0.55, b = cam.blur ?? 5;
  const layer = (id: string, extra?: React.CSSProperties) => (
    <AbsoluteFill style={{ perspective: '1500px', perspectiveOrigin: '50% 38%', ...extra }}>
      <div style={{ position: 'absolute', left: W / 2, top: H * 0.55, width: SW, height: SH, transformOrigin: '0 0', transform: tf, boxShadow: '30px 44px 60px rgba(0,0,0,0.55)' }}>
        {render(id)}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: `${FIBRE}, ${TOOTH}`, backgroundSize: '720px 720px, 360px 360px', mixBlendMode: 'multiply', opacity: 0.16, pointerEvents: 'none' }} />
      </div>
    </AbsoluteFill>
  );
  const mask = `linear-gradient(to bottom, black 0%, transparent ${Math.round((f - 0.28) * 100)}%, transparent ${Math.round((f + 0.2) * 100)}%, black 100%)`;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 30%, #2a2624 0%, ${C.table} 70%)` }}>
      {layer('a')}
      {b > 0 && cam.tilt > 8 && layer('b', { filter: `blur(${b}px)`, WebkitMaskImage: mask, maskImage: mask })}
      <AbsoluteFill style={{ background: 'linear-gradient(115deg, rgba(255,248,230,0.10) 0%, rgba(255,248,230,0) 45%, rgba(0,0,0,0.12) 100%)' }} />
    </AbsoluteFill>
  );
};

/** A line drawn up to `upTo` (sheet units) with its pen tip; stops pop as the tip passes. */
const Drawn: React.FC<{ l: MLine; id: string; from?: number; upTo: number; tip?: number; t: number; speed: number; water?: boolean }> = ({ l, id, from = 0, upTo, tip = 0, water }) => {
  const tr = track(l), end = clamp(upTo, from, tr.len), head = pointAt(tr, end);
  const inWater = (p: P) => p[0] > 700 - RIVER_W / 2 - 4 && p[0] < 700 + RIVER_W / 2 + 4 && p[1] > 940 && p[1] < 1300;
  return (
    <g>
      {end > from && (water ? (() => {
        // split the drawn part at the river banks: solid on land, dashed inside a casing under the water
        const a = distOf(tr, [700 - RIVER_W / 2 - 18, 1060]), b = distOf(tr, [700 + RIVER_W / 2 + 18, 1060]);
        return <g fill="none" strokeLinecap="butt">
          <path d={partPath(tr, from, Math.min(end, a))} stroke={l.color} strokeWidth={LW} strokeLinecap="round" />
          {end > a && <><path d={partPath(tr, a, Math.min(end, b))} stroke={C.ink} strokeWidth={LW + 14} /><path d={partPath(tr, a, Math.min(end, b))} stroke={C.paper} strokeWidth={LW + 4} /><path d={partPath(tr, a, Math.min(end, b))} stroke={l.color} strokeWidth={LW - 4} strokeDasharray="22 14" /></>}
          {end > b && <path d={partPath(tr, b, end)} stroke={l.color} strokeWidth={LW} strokeLinecap="round" />}
        </g>;
      })() : <path d={partPath(tr, from, end)} fill="none" stroke={l.color} strokeWidth={LW} strokeLinecap="round" strokeLinejoin="round" />)}
      {l.stops.map((s) => { const d = distOf(tr, s.at); if (d < from - 1) return null; const k = back(clamp((end - d) / 60 + 0.05)); return s.hub ? null : <Dot key={s.name} s={s} k={k * (d <= end + 0.5 ? 1 : 0)} />; })}
      {tip > 0 && <g transform={`translate(${head[0]} ${head[1]})`} opacity={tip}><circle r={70} fill={`url(#${id}-tip)`} /><circle r={11} fill="#fffdf2" /><circle r={11} fill="none" stroke={l.color} strokeWidth={4} /></g>}
      {inWater(head) && null}
    </g>
  );
};
/** A finished line (geometry only), its stops and its interchange capsules. */
const Full: React.FC<{ l: MLine; op?: number }> = ({ l, op = 1 }) => (
  <g opacity={op}>
    <path d={track(l).d} fill="none" stroke={l.color} strokeWidth={LW} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={l.id === 'green' ? undefined : undefined} />
    {l.stops.filter((s) => !s.hub).map((s) => <Dot key={s.name} s={s} k={1} />)}
  </g>
);
const GreenUnderRiver: React.FC = () => {
  const tr = track(GREEN), a = distOf(tr, [700 - RIVER_W / 2 - 18, 1060]), b = distOf(tr, [700 + RIVER_W / 2 + 18, 1060]);
  return <g fill="none"><path d={partPath(tr, 0, a)} stroke={C.green} strokeWidth={LW} strokeLinecap="round" /><path d={partPath(tr, a, b)} stroke={C.ink} strokeWidth={LW + 14} /><path d={partPath(tr, a, b)} stroke={C.paper} strokeWidth={LW + 4} /><path d={partPath(tr, a, b)} stroke={C.green} strokeWidth={LW - 4} strokeDasharray="22 14" /><path d={partPath(tr, b, tr.len)} stroke={C.green} strokeWidth={LW} strokeLinecap="round" strokeLinejoin="round" />{GREEN.stops.filter((s) => !s.hub).map((s) => <Dot key={s.name} s={s} k={1} />)}</g>;
};
const HUBS: Array<{ at: P; vertical: boolean }> = [{ at: [1100, 1060], vertical: true }, { at: [1240, 2040], vertical: true }, { at: [1100, 500], vertical: false }, { at: [560, 1060], vertical: false }, { at: [1350, 1060], vertical: false }, { at: [2300, 930], vertical: false }, { at: [620, 2060], vertical: false }, { at: [900, 1620], vertical: false }, { at: [1440, 1440], vertical: false }];
/** A callout printed on the sheet: big figure and one line of text, wiped on from its leader. */
/** `k` scales the type, for a camera tilted so steeply that the sheet's far half reads small. */
const Callout: React.FC<{ at: P; fig: string; text: string; wipe: number; dir?: 1 | -1; k?: number; room?: number }> = ({ at, fig, text, wipe, dir = 1, k = 1, room = 760 }) => {
  if (wipe <= 0) return null;
  const x = at[0] + dir * 70, y = at[1];
  const { ff, fp, drop, sf } = calloutLayout(fig, text, k, room), lines = sf.lines;
  return <g opacity={clamp(wipe * 1.5)}>
    <line x1={at[0] + dir * 18} y1={at[1]} x2={at[0] + dir * lerp(18, 60, wipe)} y2={at[1]} stroke={C.ink} strokeWidth={6} />
    <g style={{ clipPath: `inset(-200px ${dir > 0 ? (1 - wipe) * 100 : 0}% -200px ${dir < 0 ? (1 - wipe) * 100 : 0}%)` }}>
      <text x={x} y={y + 8} textAnchor={dir > 0 ? 'start' : 'end'} fontFamily={SANS} fontWeight={900} fontSize={ff.size} fill={C.ink} stroke={C.paper} strokeWidth={14} paintOrder="stroke">{ff.lines.map((l, i) => <tspan key={i} x={x} dy={i ? fp : 0}>{l}</tspan>)}</text>
      {lines.map((l, i) => <text key={i} x={x} y={y + drop + 36 * k + sf.size + i * sf.size * 1.2} textAnchor={dir > 0 ? 'start' : 'end'} fontFamily={SANS} fontWeight={600} fontSize={sf.size} fill={C.ink} stroke={C.paper} strokeWidth={12} paintOrder="stroke">{l}</text>)}
    </g>
  </g>;
};
/**
 * How a callout sets its figure and the line under it, and how much sheet it covers (w to the side of its 70 px
 * offset, h below its anchor), so a scene can move its camera to keep a long Telugu or English callout in the shot.
 */
const calloutLayout = (fig: string, text: string, k = 1, room = 760) => {
  // the figure is a short number or word; a long one (a whole headline) breaks onto lines and gets smaller instead of running off the sheet
  const ff = fitTitle(fig, 110 * k, room * k, { family: SANS, weight: 900 }, 0.72), fp = ff.size * 0.98, drop = (ff.lines.length - 1) * fp;
  // The line under the figure stays smaller than the figure and wraps to the same measure, so a long one stays on the sheet.
  // It never drops below 44 px on the sheet (the camera's tilt shrinks the low lines of a callout): a long one wraps instead.
  const ss = Math.min(50 * k, Math.max(ff.size * 0.75, 44 * k)), sf = fitTitle(text, ss, Math.max(room, 560) * k, { family: SANS, weight: 600 }, 0.92);
  const wOf = (l: string, size: number, weight: string) => (l ? measureText({ text: l, fontFamily: SANS, fontWeight: weight, fontSize: size }).width : 0);
  const w = 70 + Math.max(...ff.lines.map((l) => wOf(l, ff.size, '900')), ...sf.lines.map((l) => wOf(l, sf.size, '600')));
  const h = drop + 36 * k + sf.size * (1 + (sf.lines.length - 1) * 1.2) + 12;
  return { ff, fp, drop, sf, w, h };
};
/** How far past a callout's default size (the scene's own default figure and line) a script's callout reaches: what the camera makes up. */
const calloutReach = (fig: string, text: string, base: [string, string], k = 1, room = 760, kBase = k, roomBase = room) => {
  const a = calloutLayout(fig, text, k, room), b = calloutLayout(base[0], base[1], kBase, roomBase);
  return { dw: Math.max(0, a.w - b.w), dh: Math.max(0, a.h - b.h) };
};
const find = (l: MLine, n: string) => l.stops.find((s) => s.name === n)!;

// ---------------------------------------------------------------- pen-tip

/** The first train: three cars that follow the line at `d` (distance along it), drawn on the paper, so the map has a hero. */
const Train: React.FC<{ tr: ReturnType<typeof track>; d: number; op: number; color?: string }> = ({ tr, d, op, color = '#1f5fb8' }) => (
  <g opacity={op}>
    {[0, 1, 2].map((k) => { const a = pointAt(tr, d - k * 58), b = pointAt(tr, d - k * 58 - 4), ang = Math.atan2(a[1] - b[1], a[0] - b[0]) * 180 / Math.PI;
      return <g key={k} transform={`translate(${a[0]} ${a[1]}) rotate(${ang})`}>
        <rect x={-27} y={-15} width={54} height={30} rx={k === 0 ? 14 : 6} fill="#f6f2e8" stroke="#1b1b1b" strokeWidth={3.5} />
        <rect x={-21} y={-7} width={42} height={14} rx={3} fill={color} />
        {k === 0 && <circle cx={24} cy={0} r={4} fill="#ffcf5a" />}
      </g>; })}
  </g>
);

const PenTip: React.FC<SceneProps> = ({ palette, at = 0, title = '1984', sub = "India's first metro line opens" }) => {
  const t = useT(at); usePalette(METRO_MAP, palette);
  const tr = track(BLUE), from = distOf(tr, [1100, 1060]), to = distOf(tr, [1100, 1340]);
  // 0-0.5 s the tip's halo appears at Esplanade; 0.5-2.9 s it draws south, slowing on each station; 2.9-3.3 s it fades
  // at Netaji Bhavan; 3.0-4.0 s the camera rises to a held near-top view; 3.6-4.4 s the names land; hold.
  const ride = ramp(t, 0.5, 2.4, (u) => { const x = clamp(u); return x - Math.sin(x * Math.PI * 8) / (Math.PI * 8) * 0.6; });
  const head = lerp(from, to, ride), hp = pointAt(tr, head);
  const rise = ramp(t, 3.0, 1.1, inOut);
  const cam: MCam = { x: lerp(hp[0] + 40, 1500, rise), y: lerp(hp[1] + 60, 1200, rise), z: lerp(1.55, 0.95, rise), tilt: lerp(40, 16, rise), rot: lerp(-14, -4, rise), focus: 0.52, blur: lerp(6, 2, rise) };
  const names = ['Esplanade', 'Park Street', 'Maidan', 'Rabindra Sadan', 'Netaji Bhavan'];
  return (
    <AbsoluteFill>
      <Sheet cam={cam} render={(id) => <Paper id={id}>
        {LINES.map((l) => <Full key={l.id} l={l} op={0.13} />)}
        <Drawn l={BLUE} id={id} from={from} upTo={head} tip={ramp(t, 0, 0.5) * (1 - ramp(t, 2.9, 0.4))} t={t} speed={1} />
        <Dot s={find(BLUE, 'Esplanade')} k={ramp(t, 0.2, 0.3, back)} />
        {names.map((n, i) => <Label key={n} s={{ ...find(BLUE, n), side: 'e', hub: false }} size={i === 0 ? 56 : 46} op={ramp(t, 3.6 + i * 0.12, 0.3)} />)}
        <Train tr={tr} d={lerp(from + 120, to, ramp(t, 3.0, 2.0, inOut))} op={ramp(t, 3.0, 0.3) } />
        <Callout at={[1520, 1200]} fig={title} text={sub} wipe={ramp(t, 3.9, 0.5, easeOut)} />
      </Paper>} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- interchange-drop

const InterchangeDrop: React.FC<SceneProps> = ({ palette, at = 0, title = '2024', sub = 'Green Line reaches Esplanade' }) => {
  const t = useT(at); usePalette(METRO_MAP, palette);
  const tr = track(GREEN), esp = distOf(tr, [1100, 1060]), start = distOf(tr, [880, 1060]) - 40;
  const head = lerp(start, esp, ramp(t, 0, 2.0, (u) => 1 - Math.pow(1 - clamp(u), 2)));
  const fall = ramp(t, 2.0, 0.4, (u) => clamp(u) ** 2), ring = clamp((t - 2.4) / 0.9);
  // the camera rides with the line as it is drawn, then the capsule's drop lands as a small jolt (a quick push in that
  // settles), and the sheet keeps easing toward a flatter view while the callout reads
  const follow = ramp(t, 0, 2.0, inOut), jolt = t > 2.0 ? Math.sin(Math.PI * clamp((t - 2.0) / 0.5)) * Math.exp(-3 * Math.max(0, t - 2.25)) : 0;
  // a callout wider or deeper than the default one pulls the camera over and down while it reads, so it stays in the shot
  const reach = calloutReach(title, sub, ['2024', 'Green Line reaches Esplanade'], 1, 540), lean = ramp(t, 2.5, 0.9, inOut);
  const cam: MCam = { x: lerp(990, 1080, follow) + 8 * t + lean * reach.dw * 0.6, y: lerp(1095, 1080, follow) + lean * reach.dh * 0.7, z: lerp(1.26, 1.33, follow) + 0.05 * jolt + 0.006 * t - lean * Math.min(0.12, (reach.dw + reach.dh) / 4000),
    tilt: lerp(37, 30, ramp(t, 0, 3.2, inOut)), rot: lerp(-10, -7, ramp(t, 0, 4, inOut)), focus: 0.55, blur: 5 };
  return (
    <AbsoluteFill>
      <Sheet cam={cam} render={(id) => <Paper id={id}>
        <Full l={BLUE} />
        <path d={partPath(track(GREEN), 0, distOf(track(GREEN), [700 - RIVER_W / 2 - 18, 1060]))} fill="none" stroke={C.green} strokeWidth={LW} strokeLinecap="round" />
        <path d={partPath(track(GREEN), distOf(track(GREEN), [700 - RIVER_W / 2 - 18, 1060]), distOf(track(GREEN), [700 + RIVER_W / 2 + 18, 1060]))} fill="none" stroke={C.green} strokeWidth={LW - 4} strokeDasharray="22 14" />
        <Drawn l={GREEN} id={id} from={distOf(track(GREEN), [700 + RIVER_W / 2 + 18, 1060])} upTo={head} tip={1 - ramp(t, 2.0, 0.3)} t={t} speed={1} />
        <Dot s={find(GREEN, 'Howrah')} k={1} /><Dot s={find(GREEN, 'Howrah Maidan')} k={1} />
        {/* once the capsule has landed the station is in service: a Blue Line train runs through it, and the first Green
            Line train comes over from the river side and draws up at the new platform */}
        {(() => { const bt = track(BLUE), gt = track(GREEN), gFrom = distOf(gt, [700 + RIVER_W / 2 + 140, 1060]), gTo = distOf(gt, [1100, 1060]) - 70;
          return <>
            <Train tr={bt} d={lerp(distOf(bt, [1100, 640]), distOf(bt, [1100, 1460]), ramp(t, 2.6, 2.6, inOut))} op={ramp(t, 2.5, 0.3)} />
            {t > 2.9 && <Train tr={gt} d={lerp(gFrom, gTo, ramp(t, 2.9, 1.9, easeOut))} op={ramp(t, 2.9, 0.3)} color={C.green} />}
          </>; })()}
        {[{ at: [1240, 2040] as P }, { at: [1100, 500] as P }].map((h, i) => <Capsule key={i} at={h.at} vertical={i === 0} />)}
        {t < 2.0 ? <Dot s={find(BLUE, 'Esplanade')} k={1} /> : <Capsule at={[1100, 1060]} k={lerp(3, 1, fall)} shadow={1} />}
        {ring > 0 && ring < 1 && [C.blue, C.green].map((c, i) => <circle key={c} cx={1100} cy={1060} r={60 + 170 * easeOut(clamp(ring - i * 0.12))} fill="none" stroke={c} strokeWidth={12} opacity={1 - ring} />)}
        <Label s={{ ...find(GREEN, 'Esplanade'), side: 'ne' }} size={64} op={ramp(t, 2.4, 0.3)} />
        {['Park Street', 'Central', 'Mahakaran'].map((n) => <Label key={n} s={n === 'Mahakaran' ? find(GREEN, n) : find(BLUE, n)} op={0.95} />)}
        <Callout at={[1130, 1230]} fig={title} text={sub} wipe={ramp(t, 2.7, 0.5)} room={540} />
      </Paper>} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- under-water

const UnderWater: React.FC<SceneProps> = ({ palette, at = 0, title = '520 m', sub = 'under the Hooghly' }) => {
  const t = useT(at); usePalette(METRO_MAP, palette);
  const tr = track(GREEN), a = distOf(tr, [700 - RIVER_W / 2 - 18, 1060]), b = distOf(tr, [700 + RIVER_W / 2 + 18, 1060]), mk = distOf(tr, [880, 1060]), start = distOf(tr, [380, 1060]);
  // 0-1 s the camera drops to a low tilt at the river edge; the tip runs from Howrah Maidan; 1.4-3.4 s under the water
  // at half speed inside the casing; 3.4 s it surfaces; 3.9 s at Mahakaran; hold on the far bank.
  const v = (a - start) / 1.4;
  const head = t < 1.4 ? start + v * t : t < 3.4 ? a + ((b - a) * (t - 1.4)) / 2.0 : Math.min(mk, b + v * (t - 3.4));
  const hp = pointAt(tr, head), drop = ramp(t, 0, 1.0, inOut);
  // a headline-length figure prints at sheet size (k 1) with room to wrap; a callout deeper or wider than the default
  // one pulls the camera down and over as it lands, so its last line reads in the shot instead of running off the bottom
  const long = title.length > 12, ck = long ? 1 : 1.3, croom = long ? 620 : 760;
  const reach = calloutReach(title, sub, ['520 m', 'under the Hooghly'], ck, croom, 1.3, 760), lean = ramp(t, 3.7, 0.9, inOut);
  const cam: MCam = { x: lerp(560, hp[0] + 60, 0.7) + 110 * drop + lean * reach.dw * 0.4, y: 1060 + lean * reach.dh * 1.5, z: lerp(1.2, 1.32, drop), tilt: lerp(30, 44, drop) - lean * Math.min(20, reach.dh / 8), rot: -4, focus: lerp(0.5, 0.7, lean * Math.min(1, reach.dh / 120)), blur: lerp(6, 4, lean * Math.min(1, reach.dh / 120)) };
  return (
    <AbsoluteFill>
      <Sheet cam={cam} render={(id) => <Paper id={id}>
        <Full l={BLUE} op={0.95} />
        <Capsule at={[1100, 1060]} />
        <Drawn l={GREEN} id={id} from={start} upTo={head} tip={1 - ramp(t, 3.9, 0.3)} t={t} speed={1} water />
        <Capsule at={[560, 1060]} vertical={false} k={ramp(t, 0.6, 0.3, back)} />
        {/* the first train follows the pen under the river and pulls in at Mahakaran as the figure lands */}
        <Train tr={tr} d={Math.max(start + 150, head - 190 * (1 - ramp(t, 3.9, 1.1, inOut)))} op={ramp(t, 1.5, 0.4)} />
        <Label s={find(GREEN, 'Howrah')} op={ramp(t, 0.7, 0.3)} />
        <Label s={find(GREEN, 'Mahakaran')} size={66} op={ramp(t, 3.9, 0.3)} />
        <Label s={{ ...find(BLUE, 'Esplanade'), side: 'ne' }} op={0.9} />
        {/* a short figure (520 m) prints large for the low tilt; a headline-length one prints at sheet size, with room to wrap */}
        <Callout at={[520, 1250]} fig={title} text={sub} wipe={ramp(t, 3.9, 0.5)} k={ck} room={croom} />
      </Paper>} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- you-are-here

const YouAreHere: React.FC<SceneProps> = ({ palette, at = 0, title = 'You are here', label = 'Park Street', hero }) => {
  const t = useT(at), p = usePalette(METRO_MAP, palette);
  const accent = palette?.accent ?? C.accent;
  void p;
  const veil = 0.7 * ramp(t, 0, 1.0, inOut), lit = ramp(t, 1.0, 0.6);
  const here = find(BLUE, label) ?? find(BLUE, 'Park Street'), dotOn = ramp(t, 2.0, 0.25, back), pulse = t > 2 ? ((t - 2) % 1.2) / 1.2 : 0;
  const tr = track(BLUE), seg = partPath(tr, distOf(tr, [1100, 1060]), distOf(tr, [1100, 1200]));
  const cam: MCam = { x: lerp(1380, 1290, ramp(t, 0, 5, inOut)), y: lerp(1220, 1190, ramp(t, 0, 5, inOut)), z: lerp(0.56, 0.78, ramp(t, 0, 5, inOut)), tilt: 24, rot: -6, focus: 0.5, blur: 4 };
  return (
    <AbsoluteFill>
      <Sheet cam={cam} render={(id) => <Paper id={id} veil={veil} above={<g>
        <g opacity={lit}><path d={seg} fill="none" stroke={C.blue} strokeWidth={LW} strokeLinecap="round" /><Train tr={tr} d={lerp(distOf(tr, [1100, 1060]) + 40, distOf(tr, here.at) - 46, ramp(t, 0.7, 1.4, inOut))} op={1} />{['Esplanade', 'Park Street', 'Maidan'].map((n) => <Dot key={n} s={find(BLUE, n)} k={1} />)}<Label s={{ ...find(BLUE, 'Esplanade'), side: 'w' }} size={66} op={1} /><Label s={{ ...find(BLUE, 'Maidan'), side: 'w' }} size={64} op={1} /></g>
        {/* a shot's picture of the place is a print laid on the map beside the marker, opposite its name: it drops onto
            the sheet with its shadow, a strip of tape holds it, and a pencil line ties it to the dot */}
        {hero && (() => { const u = ramp(t, 2.55, 0.45, easeOut), pw = 440, ph = 310, px = here.at[0] - 330 - pw, py = here.at[1] + 78;
          return u > 0 && <g opacity={clamp(u * 1.6)}>
            <line x1={here.at[0] - 44} y1={here.at[1]} x2={px + pw + 10} y2={py + 20} stroke={C.ink} strokeWidth={5} strokeDasharray="14 10" opacity={0.7 * u} />
            <g transform={`translate(${px + pw / 2} ${py + ph / 2}) rotate(${lerp(-9, -4, u)}) scale(${lerp(1.08, 1, u)}) translate(${-(px + pw / 2)} ${-(py + ph / 2)})`}>
              <rect x={px + 10} y={py + 16} width={pw} height={ph + 60} fill="#000" opacity={0.18 * u} style={{ filter: 'blur(10px)' }} />
              <rect x={px - 16} y={py - 16} width={pw + 32} height={ph + 72} fill="#fbf8f1" stroke="#d9d3c4" strokeWidth={2} />
              <clipPath id="yah-pic"><rect x={px} y={py} width={pw} height={ph} /></clipPath>
              <image href={hero} x={px} y={py} width={pw} height={ph} preserveAspectRatio="xMidYMid slice" clipPath="url(#yah-pic)" style={{ filter: 'saturate(0.85) contrast(1.05)' }} />
              <rect x={px + pw / 2 - 70} y={py - 34} width={140} height={44} fill="#efe6c8" opacity={0.85} transform={`rotate(3 ${px + pw / 2} ${py - 12})`} />
            </g></g>; })()}
        {dotOn > 0 && <g transform={`translate(${here.at[0]} ${here.at[1]})`}>
          <circle r={34 + 60 * pulse} fill="none" stroke={accent} strokeWidth={10} opacity={(1 - pulse) * 0.8} />
          <circle r={34 * dotOn} fill={accent} stroke="#ffffff" strokeWidth={10} />
        </g>}
        <g opacity={ramp(t, 2.3, 0.4)} style={{ clipPath: `inset(-300px ${(1 - ramp(t, 2.3, 0.5)) * 100}% -300px 0)` }}>
          <line x1={here.at[0] + 46} y1={here.at[1]} x2={here.at[0] + 120} y2={here.at[1]} stroke={C.ink} strokeWidth={8} />
          <FitLines text={here.name} x={here.at[0] + 140} y={here.at[1] + 30} size={92} maxW={700} family={SANS} weight={800} fill={C.ink} stroke={C.paper} strokeWidth={14} paintOrder="stroke" />
          <FitLines text={title} x={here.at[0] + 140} y={here.at[1] + 116} size={64} maxW={700} minK={0.6} up={false} family={SANS} weight={700} fill={accent} stroke={C.paper} strokeWidth={14} paintOrder="stroke" />
        </g>
      </g>}>
        <g data-lint="backdrop">
        {LINES.map((l) => l.id === 'green' ? <GreenUnderRiver key={l.id} /> : <Full key={l.id} l={l} />)}
        {HUBS.map((h, i) => <Capsule key={i} at={h.at} vertical={h.vertical} />)}
        {LINES.flatMap((l) => l.stops.filter((s) => s.hub)).filter((s, i, arr) => arr.findIndex((q) => q.name === s.name) === i)
          .filter((s) => Math.hypot(s.at[0] - here.at[0], s.at[1] - here.at[1]) > 320).map((s) => <Label key={s.name} s={s} op={1} size={s.hub ? 66 : 52} />)}
        </g>
      </Paper>} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- the message network (screen units)
type NStop = { name: string; x: number; y: number; side: 'n' | 'e' | 's' | 'w' };
type NLine = { name: string; color: string; pts: [number, number][]; stops: NStop[] };
const st = (name: string, x: number, y: number, side: NStop['side'] = 'n'): NStop => ({ name, x, y, side });
const NETWORK = (p: { accent: string }): NLine[] => [
  { name: 'Red', color: p.accent, pts: [[200, 300], [600, 300], [800, 500], [1300, 500], [1500, 300], [1750, 300]],
    stops: [st('Source', 200, 300), st('Encode', 450, 300), st('Packet', 800, 500, 'w'), st('Router', 1300, 500, 'e'), st('Edge', 1500, 300), st('Phone', 1750, 300)] },
  { name: 'Blue', color: '#1d6fd1', pts: [[500, 850], [800, 850], [800, 500], [800, 200]], stops: [st('Sensor', 500, 850, 's'), st('Gateway', 800, 850, 's'), st('Packet', 800, 500, 'w'), st('Cloud', 800, 200, 'e')] },
  { name: 'Green', color: '#159a55', pts: [[1300, 900], [1300, 500], [1300, 160]], stops: [st('Server', 1300, 900, 'e'), st('Router', 1300, 500, 'e'), st('Backup', 1300, 160, 'w')] },
];
const polyLen = (pts: [number, number][]) => pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
const along = (pts: [number, number][], u: number): [number, number] => {
  const L = polyLen(pts) * clamp(u); let acc = 0;
  for (let i = 1; i < pts.length; i++) { const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + s >= L) { const f = (L - acc) / s; return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; } acc += s; }
  return pts[pts.length - 1];
};
const partial = (pts: [number, number][], u: number) => {
  const L = polyLen(pts) * clamp(u); let acc = 0, d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + s >= L) { const [x, y] = along(pts, u); return d + ` L ${x} ${y}`; } d += ` L ${pts[i][0]} ${pts[i][1]}`; acc += s; }
  return d;
};
/** Where a stop sits along its line (0..1), by the nearest sampled point. */
const stopU = (l: NLine, s: NStop) => { let best = 0, bd = Infinity; for (let i = 0; i <= 400; i++) { const [x, y] = along(l.pts, i / 400); const d = Math.hypot(x - s.x, y - s.y); if (d < bd) { bd = d; best = i / 400; } } return best; };
const LABEL: Record<NStop['side'], [number, number, 'middle' | 'start' | 'end']> = { n: [0, -50, 'middle'], s: [0, 74, 'middle'], e: [48, 12, 'start'], w: [-48, 12, 'end'] };


// ---------------------------------------------------------------- the message network on the same sheet
// network-grow and line-journey draw a small made-up network (not Kolkata's) printed on the same warm paper, under
// the same perspective camera and depth of field; the river and the Kolkata legend are left off this sheet.
const OX = 340, OY = 520;
const NetLines: React.FC<{ net: NLine[]; draw: (li: number) => number; dim?: (li: number) => number }> = ({ net, draw, dim }) => (
  <g transform={`translate(${OX} ${OY})`}>
    {net.map((l, li) => <path key={`g${li}`} d={partial(l.pts, 1)} fill="none" stroke={l.color} strokeOpacity={dim ? dim(li) : 0.13} strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" />)}
    {net.map((l, li) => draw(li) > 0 && <path key={li} d={partial(l.pts, draw(li))} fill="none" stroke={l.color} strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" />)}
  </g>
);
/** The sheet's title block for the network: a ruled box with the title fitted to it, like the Kolkata legend. */
const NetTitle: React.FC<{ title: string; net: NLine[]; op: number }> = ({ title, net, op }) => {
  const f = fitTitle(title, 88, 1420, { family: SANS, weight: 800 }, 0.68), h = 64 + f.lines.length * f.size * 1.12 + 56;
  return <g transform={`translate(${OX - 40} ${OY + 960})`} opacity={op}>
    <rect width={1500} height={h} fill="none" stroke={C.ink} strokeWidth={5} />
    {f.lines.map((l, i) => <text key={i} x={40} y={40 + f.size * (0.95 + i * 1.12)} fontFamily={SANS} fontWeight={800} fontSize={f.size} fill={C.ink}>{l}</text>)}
    {net.map((l, i) => <rect key={i} x={40 + i * 110} y={h - 44} width={80} height={16} rx={8} fill={l.color} />)}
  </g>;
};

const NetworkGrow: React.FC<SceneProps> = ({ palette, at = 0, title = 'How a message travels' }) => {
  const t = useT(at), p = usePalette(METRO_MAP, palette);
  const net = NETWORK(p), lineAt = (li: number) => ramp(t, 0.3 + li * 0.9, 1.3, inOut);
  // the camera starts low over the first line's start, then rises and pulls back over the sheet as the network grows
  const grow = ramp(t, 0, 4.4, inOut), [sx, sy] = along(net[0].pts, lineAt(0) * 0.5);
  // a title that wraps makes the title block deeper, so the held view settles a little lower to keep it all on screen
  const deep = (fitTitle(title, 88, 1420, { family: SANS, weight: 800 }, 0.68).lines.length - 1) * 80;
  const cam: MCam = { x: lerp(OX + sx + 120, 1270, grow) + 10 * Math.sin(t * 0.7), y: lerp(OY + sy + 80, 1290 + deep, grow), z: lerp(1.3, 0.8, grow), tilt: lerp(36, 14, grow), rot: lerp(-9, -3, grow), focus: 0.52, blur: lerp(6, 2, grow) };
  return (
    <AbsoluteFill>
      <Sheet cam={cam} render={(id) => <Paper id={id} plain>
        <NetLines net={net} draw={lineAt} />
        <g transform={`translate(${OX} ${OY})`}>
        {net.map((l, li) => l.stops.map((s, si) => {
          const first = net.findIndex((m) => m.stops.some((q) => q.name === s.name));
          if (first < li) return null; // an interchange is drawn once, by the first line through it
          const on = ramp(t, 0.3 + li * 0.9 + stopU(l, s) * 1.3, 0.25, back);
          const shared = net.some((m, mi) => mi !== li && m.stops.some((q) => q.name === s.name)), [lx, ly, anchor] = LABEL[s.side];
          return <g key={`${li}-${si}`} opacity={clamp(on)} transform={`translate(${s.x} ${s.y}) scale(${on})`}>
            <circle r={shared ? 30 : 20} fill="#ffffff" stroke={C.ink} strokeWidth={shared ? 9 : 7} />
            <text x={lx * 1.15} y={ly * 1.15} textAnchor={anchor} fontFamily={SANS} fontWeight={600} fontSize={58} fill={C.ink}>{s.name}</text>
          </g>;
        }))}
        </g>
        {/* each finished line gets a train that shuttles end to end, so the held map stays in service */}
        <g transform={`translate(${OX} ${OY})`}>{net.map((l, li) => { const done = 0.3 + li * 0.9 + 1.3, L = polyLen(l.pts) || 1;
          if (t < done) return null; const ph = ((t - done) * 170) / L + 0.02, uu = ph % 2 < 1 ? ph % 1 : 1 - (ph % 1);
          const [x0, y0] = along(l.pts, clamp(uu - 20 / L)), [x1, y1] = along(l.pts, clamp(uu + 20 / L)), [cx, cy] = along(l.pts, clamp(uu)), a = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
          return <g key={li} transform={`translate(${cx} ${cy}) rotate(${a})`} opacity={ramp(t, done, 0.3)}>
            <rect x={-44} y={-17} width={88} height={34} rx={12} fill="#f6f2e8" stroke={C.ink} strokeWidth={4} />
            <rect x={-34} y={-7} width={68} height={14} rx={3} fill={l.color} /></g>; })}</g>
        <NetTitle title={title} net={net} op={ramp(t, 2.6, 0.5)} />
      </Paper>} />
    </AbsoluteFill>
  );
};

const LineJourney: React.FC<SceneProps> = ({ palette, at = 0 }) => {
  const t = useT(at), p = usePalette(METRO_MAP, palette);
  const net = NETWORK(p), l = net[0], us = l.stops.map((s) => stopU(l, s)), n = us.length;
  // dwell at each stop 0.35 s, travel 0.55 s to the next
  const leg = 0.9, raw = clamp((t - 0.4) / (leg * (n - 1))) * (n - 1), k = Math.min(n - 2, Math.floor(raw)), f = raw - k;
  const move = clamp((f - 0.35 / leg) / (0.55 / leg));
  const u = lerp(us[k], us[k + 1], inOut(move)), [hx, hy] = along(l.pts, u);
  const next = raw >= n - 1 ? l.stops[n - 1].name : l.stops[Math.min(n - 1, k + 1)].name;
  // a low, tilted camera rides just behind the train across the printed sheet
  const cam: MCam = { x: OX + hx + 60, y: OY + hy + 40, z: 1.45, tilt: 38, rot: -10 + 3 * ramp(t, 0, 5, inOut), focus: 0.5, blur: 6 };
  const len = polyLen(l.pts) || 1;
  return (
    <AbsoluteFill>
      <Sheet cam={cam} render={(id) => <Paper id={id} plain>
        <NetLines net={net} draw={(li) => (li === 0 ? u : 0)} dim={(li) => (li === 0 ? 0.22 : 0.35)} />
        <g transform={`translate(${OX} ${OY})`}>
        {net.map((m, mi) => m.stops.map((s, si) => { if (mi > 0 && net[0].stops.some((q) => q.name === s.name)) return null;
          const on = mi === 0, passed = on && us[si] <= u + 1e-3, [lx, ly, anchor] = LABEL[s.side];
          return <g key={`${mi}-${si}`} opacity={on ? 1 : 0.55}><circle cx={s.x} cy={s.y} r={on ? 20 : 15} fill="#ffffff" stroke={passed ? C.ink : C.grey} strokeWidth={7} />
            <text x={s.x + lx * 1.1} y={s.y + ly * 1.1} textAnchor={anchor} fontFamily={SANS} fontWeight={600} fontSize={on ? 50 : 36} fill={passed ? C.ink : C.grey}>{s.name}</text></g>; }))}
        {/* the train: two cars that each follow the line round the bends, windows lit, a headlight ahead */}
        {[1, 0].map((c) => { const uc = Math.max(0, u - (c * 88) / len), [x0, y0] = along(l.pts, Math.max(0, uc - 30 / len)), [x1, y1] = along(l.pts, Math.min(1, uc + 30 / len));
          const [cx, cy] = along(l.pts, Math.max(0, uc - 2 / len)), a = Math.atan2(y1 - y0, x1 - x0) || 0;
          return <g key={c} transform={`translate(${cx - 42 * Math.cos(a)} ${cy - 42 * Math.sin(a)}) rotate(${(a * 180) / Math.PI})`}>
            <rect x={-40} y={-21} width={80} height={42} rx={c ? 10 : 20} fill="#f6f2e8" stroke={C.ink} strokeWidth={4} />
            <rect x={-40} y={8} width={80} height={6} fill={l.color} />
            {[-26, -6, 14].map((wx, wi) => <rect key={wi} x={wx} y={-12} width={14} height={13} rx={3} fill="#1f5fb8" />)}
            {!c && <circle cx={36} cy={-2} r={5} fill="#ffcf5a" />}</g>; })}
        </g>
      </Paper>} />
      {/* the carriage's next-stop display, over the shot */}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
        <rect x={0} y={0} width={W} height={130} fill={C.ink} />
        <rect x={60} y={33} width={64} height={64} rx={32} fill={l.color} />
        <text x={150} y={84} fontFamily={SANS} fontWeight={600} fontSize={44} fill="#f3eee3">NEXT</text>
        <text x={290} y={84} fontFamily={SANS} fontWeight={700} fontSize={56} fill="#f3eee3">{next}</text>
      </svg>
    </AbsoluteFill>
  );
};

export const METRO_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'metro-map/network-grow': NetworkGrow,
  'metro-map/line-journey': LineJourney,
  'metro-map/pen-tip': PenTip,
  'metro-map/interchange-drop': InterchangeDrop,
  'metro-map/under-water': UnderWater,
  'metro-map/you-are-here': YouAreHere,
};
