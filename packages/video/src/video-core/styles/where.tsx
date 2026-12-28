// Where family: a place on Earth, a route, a network.
//   Orbit View  a globe turns to the place, then zooms in steps to street level with a reticle lock; a measured line
//               between two places with a running distance
//   Map Story   a route draws across a printed map city by city; regions fill one by one with their values
//   Metro Map   a transit network grows line by line; a ride along one line, station by station
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { MAPS } from '../maps/index.ts';
import { project } from '../maps/projection.ts';
import { WORLD_LAND } from './data/world-land.ts';
import { W, H, Stage, Cam, Grain, Vignette, back, clamp, easeOut, fitTitle, inOut, lerp, ramp, rnd, useT, usePalette, type Look, type SceneProps } from './shared.tsx';
import { solid } from './type.ts';

const GROT = '"Space Grotesk", "Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace', SERIF = '"Instrument Serif", "Noto Sans Telugu", "Noto Sans Devanagari", serif';  // Indic fallbacks: a Telugu or Hindi title shapes in Noto, not the system monospace
const RAD = Math.PI / 180;

// ------------------------------------------------------------------ Orbit View
export const ORBIT_VIEW: Look = { id: 'orbit-view', title: 'Satellite Zoom', fonts: { display: MONO, text: INTER, mono: MONO },
  palette: { ground: '#070b14', ground2: '#16213a', ink: '#e8eef8', paper: '#f4efe3', accent: '#ff5a3c', dim: '#4d5c7a' }, feel: { ease: 'stepped', maxSpeed: 0.3 } };

/** Orthographic projection centred on (lon0, lat0), globe radius r px: [x, y, visible]. */
const ortho = (lon0: number, lat0: number, r: number) => {
  const s0 = Math.sin(lat0 * RAD), c0 = Math.cos(lat0 * RAD);
  return (lon: number, lat: number): [number, number, boolean] => {
    const l = (lon - lon0) * RAD, p = lat * RAD, cp = Math.cos(p);
    const cosc = s0 * Math.sin(p) + c0 * cp * Math.cos(l);
    return [W / 2 + r * cp * Math.sin(l), H / 2 - r * (c0 * Math.sin(p) - s0 * cp * Math.cos(l)), cosc > 0];
  };
};
/** Land as fill + coast paths. Points on the far side are pushed onto the globe's edge for the fill, so a ring that
 *  wraps behind the horizon still fills the right area (no chords); the coast line is drawn only where visible. */
const landPaths = (pr: ReturnType<typeof ortho>, r: number) => WORLD_LAND.map((ring) => {
  let fill = '', coast = '', pen = false;
  for (let i = 0; i < ring.length; i += 2) {
    let [x, y, v] = pr(ring[i], ring[i + 1]);
    if (!v) { const dx = x - W / 2, dy = y - H / 2, k = r / (Math.hypot(dx, dy) || 1); x = W / 2 + dx * k; y = H / 2 + dy * k; }
    fill += `${fill ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    if (v) { coast += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; pen = true; } else pen = false;
  }
  return { fill: fill && fill + 'Z', coast };
});
/** Land as a flat fill, or (`imagery`) as satellite-like ground: earth-tone terrain noise inside the coastline, a dark
 *  sea, and a drifting cloud layer; `id` keeps the defs apart, `t` drifts the clouds, `seed` picks the terrain. */
const Land: React.FC<{ pr: ReturnType<typeof ortho>; r: number; ink: string; op?: number; imagery?: { id: string; t: number; seed?: number; scale?: number; /** clip sea and clouds to the globe's disc of this radius (frame centre) */ disc?: number } }> = ({ pr, r, ink, op = 1, imagery }) => {
  const paths = landPaths(pr, r);
  if (imagery) {
    const { id, t, seed = 7, scale = 1, disc } = imagery, f = (0.0016 / scale).toFixed(5), f2 = (0.03 / scale).toFixed(5);
    return <g opacity={op}>
      <defs>
        <clipPath id={`${id}-land`}>{paths.map((d, i) => d.fill && <path key={i} d={d.fill} />)}</clipPath>
        <filter id={`${id}-ter`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={f} numOctaves={5} seed={seed} result="lo" />
          <feTurbulence type="fractalNoise" baseFrequency={f2} numOctaves={4} seed={seed + 3} result="hi" />
          <feBlend in="lo" in2="hi" mode="multiply" result="mix" />
          <feColorMatrix in="mix" type="matrix" values="0.95 0.35 0 0 -0.12  0.55 0.62 0 0 -0.12  0.25 0.3 0.1 0 -0.1  0 0 0 0 1" />
        </filter>
        <filter id={`${id}-sea`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.004" numOctaves={3} seed={seed + 9} /><feColorMatrix type="matrix" values="0 0 0 0 0.04  0 0 0 0 0.09  0.12 0 0 0 0.17  0 0 0 0 1" /></filter>
        <filter id={`${id}-cl`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.0035 0.006" numOctaves={4} seed={seed + 21} /><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.4 0 0 0 -0.72" /></filter>
      </defs>
      {disc !== undefined && disc < Math.hypot(W, H) && <clipPath id={`${id}-disc`}><circle cx={W / 2} cy={H / 2} r={disc} /></clipPath>}
      <g clipPath={disc !== undefined && disc < Math.hypot(W, H) ? `url(#${id}-disc)` : undefined}>
      <rect x={-200} y={-200} width={W + 400} height={H + 400} filter={`url(#${id}-sea)`} />
      <g clipPath={`url(#${id}-land)`}><rect x={-200} y={-200} width={W + 400} height={H + 400} filter={`url(#${id}-ter)`} /></g>
      <rect x={-400 + (t * 14) % 200} y={-300} width={W + 800} height={H + 600} filter={`url(#${id}-cl)`} opacity={0.5} />
      </g>
      <rect width={W} height={H} fill="#0c1424" opacity={0.28} />
      <g fill="none" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" opacity={0.7}>{paths.map((d, i) => d.coast && <path key={i} d={d.coast} />)}</g>
    </g>;
  }
  return <g opacity={op}>
    <g fill="#22314f" stroke="none">{paths.map((d, i) => d.fill && <path key={i} d={d.fill} />)}</g>
    <g fill="none" stroke={ink} strokeWidth={2.4} strokeLinejoin="round">{paths.map((d, i) => d.coast && <path key={i} d={d.coast} />)}</g>
  </g>;
};
const fmtLL = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(4)}°${v >= 0 ? pos : neg}`;
const KM_PER_DEG = 111.32;
const haversine = (a: [number, number], b: [number, number]) => {
  const [l1, p1] = [a[0] * RAD, a[1] * RAD], [l2, p2] = [b[0] * RAD, b[1] * RAD];
  const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

/** A town seen from above: blocks thinning out from the centre, a grid of roads, one marked site. Units are km. */
const Town: React.FC<{ kpp: number; op: number; p: { ink: string; dim: string; ground2: string } }> = ({ kpp, op, p }) => {
  if (op <= 0) return null;
  const P = (x: number, y: number) => [W / 2 + x / kpp, H / 2 + y / kpp];
  const blocks: React.ReactNode[] = [];
  for (let i = 0; i < 520; i++) {
    const r = 14 * Math.pow(rnd(i * 3 + 1), 1.8), a = rnd(i * 3 + 2) * Math.PI * 2;
    const bx = Math.cos(a) * r, by = Math.sin(a) * r, s = 0.08 + 0.14 * rnd(i);
    const [X, Y] = P(bx, by), w = s / kpp;
    if (w < 0.6 || X < -50 || X > W + 50 || Y < -50 || Y > H + 50) continue;
    blocks.push(<rect key={i} x={X} y={Y} width={w} height={w * (0.6 + rnd(i + 9) * 0.8)} />);
  }
  const roads: React.ReactNode[] = [];
  for (let i = -8; i <= 8; i++) {
    const [a1, b1] = P(i * 0.9, -20), [a2, b2] = P(i * 0.9 + 1.2, 20), [c1, d1] = P(-20, i * 0.9), [c2, d2] = P(20, i * 0.9 - 0.8);
    roads.push(<line key={`v${i}`} x1={a1} y1={b1} x2={a2} y2={b2} />, <line key={`h${i}`} x1={c1} y1={d1} x2={c2} y2={d2} />);
  }
  const [sx, sy] = P(-0.35, -0.25);
  return (
    <g opacity={op}>
      <g stroke={p.dim} strokeWidth={Math.max(1, 0.03 / kpp)} opacity={0.7}>{roads}</g>
      <g fill="none" stroke={p.ink} strokeWidth={1.6} opacity={0.5}>{blocks}</g>
      <rect x={sx} y={sy} width={0.7 / kpp} height={0.5 / kpp} fill={p.ground2} stroke={p.ink} strokeWidth={4} />
    </g>
  );
};

const HudFrame: React.FC<{ p: { ink: string; dim: string; accent: string }; lines: [string, string, string, string]; alert?: string }> = ({ p, lines, alert }) => (
  <g fontFamily={MONO} fontWeight={700} fill={p.ink} stroke="#06101f" strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">
    <path d="M 60 150 V 60 H 150 M 1770 60 H 1860 V 150 M 60 930 V 1020 H 150 M 1860 930 V 1020 H 1770" stroke={p.ink} strokeWidth={6} fill="none" />
    {/* a set, like an instrument panel: the name in bold tracked caps over a hairline, the reading under it in a lighter
        weight; the coordinates set right in a lighter weight too, so the eye reads name, then numbers */}
    <text x={92} y={122} fontSize={44} letterSpacing={solid(lines[0], 5)}>{lines[0]}</text>
    <line x1={92} x2={420} y1={140} y2={140} stroke={p.ink} strokeOpacity={0.45} strokeWidth={2} />
    <text x={92} y={186} fontSize={40} fontWeight={400} letterSpacing={solid(lines[1], 2)} fill={p.ink} opacity={0.78}>{lines[1]}</text>
    <text x={1828} y={122} fontSize={44} fontWeight={400} letterSpacing={solid(lines[2], 1)} textAnchor="end">{lines[2]}</text>
    <text x={1828} y={176} fontSize={44} fontWeight={400} letterSpacing={solid(lines[3], 1)} textAnchor="end">{lines[3]}</text>
    {alert && <g><rect x={W / 2 - 230} y={958} width={460} height={66} fill={p.accent} /><text x={W / 2} y={1005} textAnchor="middle" fontSize={40} fill="#fff">{alert}</text></g>}
  </g>
);

/** `images`: real imagery of the site (closest last); the last zoom step lands on it instead of the drawn town. */
const ZoomToSite: React.FC<SceneProps> = ({ palette, at = 0, images = [], values = [78.38, 17.44], title = 'HYDERABAD', sub = 'INDIA' }) => {
  const t = useT(at), p = usePalette(ORBIT_VIEW, palette);
  const [lon, lat] = [values[0] ?? 0, values[1] ?? 0];
  // establish: the globe turns to the place; focus: stepped zooms that snap; reveal: the town fades in
  const turn = ramp(t, 0, 1.6, inOut);
  const lon0 = lerp(lon - 75, lon, turn), lat0 = lerp(lat - 20, lat, turn);
  const steps: [number, number][] = [[1.9, 4200], [2.9, 42000], [3.9, 900000]];
  let logR = Math.log(380), moving = 0;
  // each step is a lens snap: it lands a touch past its mark and settles back (a third of a back-ease mixed into the in-out)
  const snapEase = (x: number) => lerp(inOut(x), back(x), 0.35);
  for (const [s, r] of steps) { const lin = clamp((t - s) / 0.75), u = lin <= 0 ? 0 : lin >= 1 ? 1 : snapEase(lin); if (lin <= 0) break; logR = lerp(logR, Math.log(r), u); if (lin < 1) moving = Math.sin(lin * Math.PI); }
  const R = Math.exp(logR), pr = ortho(lon0, lat0, R), kpp = 6371 / R;
  // with a real picture the soft ground stays under it all the way down (the picture is the town), so the dive never shows a bare grid
  const real = images.length > 0, landOp = real ? 1 : 1 - clamp((R - 30000) / 30000), townOp = real ? 0 : clamp((R - 20000) / 60000);
  const lock = ramp(t, 1.7, 0.35, back), label = ramp(t, 4.8, 0.4);
  const frameKm = kpp * W;
  const grat: string[] = [];
  const step = R < 3000 ? 15 : R < 30000 ? 2 : 0.2;
  // only the visible part of the grid: half the frame diagonal in degrees, plus a margin (whole globe when zoomed out)
  const half = Math.min(180, ((Math.hypot(W, H) / 2 / R) * 180) / Math.PI * 1.5 + step);
  const snap = (v: number) => Math.floor(v / step) * step;
  const gLo = Math.max(-90, snap(lat0 - half)), gHi = Math.min(90, lat0 + half);
  const oLo = half >= 180 ? -180 : snap(lon0 - half / Math.max(0.2, Math.cos((lat0 * Math.PI) / 180))), oHi = half >= 180 ? 180 : lon0 + half / Math.max(0.2, Math.cos((lat0 * Math.PI) / 180));
  const subO = Math.max(step / 4, (oHi - oLo) / 240), subG = Math.max(step / 4, (gHi - gLo) / 240);
  for (let g = gLo; g <= gHi; g += step) { let d = ''; for (let o = oLo; o <= oHi; o += subO) { const [x, y, v] = pr(o, g); d += v ? `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}` : ''; } grat.push(d); }
  for (let o = oLo; o < oHi; o += step) { let d = ''; for (let g = Math.max(-88, gLo); g <= Math.min(88, gHi); g += subG) { const [x, y, v] = pr(o, g); d += v ? `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}` : ''; } grat.push(d); }
  const nice = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((v) => v / kpp > 200) ?? 5000;
  return (
    <Stage bg={p.ground}>
      <defs><radialGradient id="ov-atm" cx="50%" cy="50%" r="50%"><stop offset="88%" stopColor={p.ground2} stopOpacity={0} /><stop offset="100%" stopColor="#5b8cff" stopOpacity={0.35} /></radialGradient></defs>
      {R < 2000 && <circle cx={W / 2} cy={H / 2} r={R * 1.08} fill="url(#ov-atm)" />}
      <circle cx={W / 2} cy={H / 2} r={Math.min(R, 5e6)} fill={p.ground2} opacity={R < 2000 ? 1 : 0.6} />
      <g stroke={p.dim} strokeWidth={1.5} fill="none" opacity={0.45}>{grat.map((d, i) => <path key={i} d={d} />)}</g>
      {/* with a real picture coming, the soft ground drains toward its grey as the zoom closes in, so the photo grows out of ground of the same tone */}
      <g style={real ? { filter: `saturate(${lerp(1, 0.2, clamp((R - 4200) / 37800))})` } : undefined}>
      <Land pr={pr} r={R} ink={p.ink} op={landOp} imagery={{ id: 'zs-img', t, seed: 5, scale: clamp(380 / R, 0.05, 1), disc: R }} /></g>
      <Town kpp={kpp} op={townOp} p={p} />
      {/* the real picture sits on the ground at its true size: the frame it fills at the last step is about 13.6 km wide, so one zoom
          earlier it is a sharp patch of real streets in the soft ground, and it grows with the zoom until it fills the frame */}
      {images.length > 0 && (() => { const k = clamp(R / 900000), pw = W * k * (1 + 0.02 * Math.max(0, t - 5)), ph = (pw * H) / W, u = clamp((R - 20000) / 40000);
        // a soft-edged oval while it is a patch in the ground; the square corners come in over the last 15% of the zoom
        const mask = `radial-gradient(closest-side, #000 ${lerp(35, 80, k)}%, transparent 100%)`, sq = clamp((k - 0.85) / 0.15), st = { width: '100%', height: '100%', objectFit: 'cover' as const, filter: 'grayscale(0.85) contrast(1.15) brightness(0.92)' };
        return u > 0 && <g opacity={u}>
          <foreignObject x={W / 2 - pw / 2} y={H / 2 - ph / 2} width={pw} height={ph}><Img src={images[images.length - 1]} style={{ ...st, WebkitMaskImage: mask, maskImage: mask }} /></foreignObject>
          {sq > 0 && <foreignObject x={W / 2 - pw / 2} y={H / 2 - ph / 2} width={pw} height={ph} opacity={sq}><Img src={images[images.length - 1]} style={st} /></foreignObject>}</g>; })()}
      {moving > 0.25 && <rect width={W} height={H} fill={p.ink} opacity={moving * 0.06} />}
      {/* while a step is moving, the frame streaks outward from the centre like a fast zoom, strongest mid-move */}
      {moving > 0.05 && <g stroke={p.ink} strokeLinecap="round" opacity={0.28 * moving}>{Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2 + rnd(i * 3) * 0.12, r0 = 300 + rnd(i * 5) * 260, len = (120 + rnd(i * 7) * 220) * moving;
        return <line key={i} x1={W / 2 + Math.cos(a) * r0} y1={H / 2 + Math.sin(a) * r0} x2={W / 2 + Math.cos(a) * (r0 + len)} y2={H / 2 + Math.sin(a) * (r0 + len)} strokeWidth={2 + rnd(i * 9) * 2} />; })}</g>}
      <g transform={`translate(${W / 2} ${H / 2}) scale(${lerp(2.4, 1, lock)})`} opacity={clamp(lock)} stroke={p.accent} strokeWidth={6} fill="none">
        <circle r={78} />
        <path d="M -140 0 H -92 M 92 0 H 140 M 0 -140 V -92 M 0 92 V 140" />
        <path d="M -170 -170 h 52 M -170 -170 v 52 M 170 -170 h -52 M 170 -170 v 52 M -170 170 h 52 M -170 170 v -52 M 170 170 h -52 M 170 170 v -52" />
        <circle r={9} fill={p.accent} />
      </g>
      {label > 0 && <g opacity={label} transform={`translate(${lerp(30, 0, label)} 0)`}>
        <line x1={1010} y1={470} x2={1150} y2={330} stroke={p.accent} strokeWidth={5} />
        {(() => { const ll = `${fmtLL(lat, 'N', 'S')} ${fmtLL(lon, 'E', 'W')}`, one = fitTitle(`${sub} · ${ll}`, 40, 700, { family: MONO, weight: 700 }, 1);
          const ft = fitTitle(title, 60, 700, { family: GROT, weight: 700 }, 0.8), sl = one.lines.length === 1 ? one.lines : [...fitTitle(sub, 40, 700, { family: MONO, weight: 700 }, 1).lines, ll];
          const h = 60 + ft.lines.length * ft.size * 1.05 + sl.length * 50; return <>
          <rect x={1150} y={230} width={Math.min(760, Math.max(600, 60 + Math.max(...ft.lines.map((l) => l.length * ft.size * 0.62), ...sl.map((l) => l.length * 25))))} height={h} fill={p.accent} />
          {ft.lines.map((l, i) => <text key={`t${i}`} x={1180} y={292 + i * ft.size * 1.05} fontFamily={GROT} fontWeight={700} fontSize={ft.size} letterSpacing={solid(l, 2)} fill="#fff">{l}</text>)}
          {sl.map((l, i) => <text key={`s${i}`} x={1180} y={292 + ft.lines.length * ft.size * 1.05 + i * 50} fontFamily={MONO} fontWeight={700} fontSize={40} fill="#fff">{l}</text>)}</>; })()}
      </g>}
      <HudFrame p={p} lines={['ORBIT VIEW', `FRAME ${frameKm >= 10 ? Math.round(frameKm).toLocaleString('en-US') : frameKm.toFixed(1)} KM`, fmtLL(lat0, 'N', 'S'), fmtLL(lon0, 'E', 'W')]} alert={moving > 0.1 ? 'ACQUIRING' : undefined} />
      <g transform="translate(1828 1000)" fontFamily={MONO} fontWeight={700} fill={p.ink}>
        <line x1={-nice / kpp} x2={0} y1={-50} y2={-50} stroke={p.ink} strokeWidth={6} />
        <line x1={-nice / kpp} x2={-nice / kpp} y1={-66} y2={-34} stroke={p.ink} strokeWidth={6} /><line x1={0} x2={0} y1={-66} y2={-34} stroke={p.ink} strokeWidth={6} />
        <text x={0} y={-4} textAnchor="end" fontSize={40}>{`${nice.toLocaleString('en-US')} KM`}</text>
      </g>
    </Stage>
  );
};

const RangeLine: React.FC<SceneProps> = ({ palette, at = 0, values = [78.48, 17.39, 77.59, 12.97], items = ['HYDERABAD', 'BENGALURU'] }) => {
  const t = useT(at), p = usePalette(ORBIT_VIEW, palette);
  const a: [number, number] = [values[0], values[1]], b: [number, number] = [values[2], values[3]];
  const km = haversine(a, b), cLon = (a[0] + b[0]) / 2, cLat = (a[1] + b[1]) / 2;
  const R = (6371 / (km * 4.2)) * W * 0.9 * (1 + 0.08 * inOut(t / 6));
  // the satellite is moving: the ground slides slowly under the frame along its track
  const nLon = cLon + lerp(0.35, -0.35, t / 6), nLat = cLat + lerp(-0.18, 0.18, t / 6), pr = ortho(nLon, nLat, R);
  const [ax, ay] = pr(a[0], a[1]), [bx, by] = pr(b[0], b[1]);
  const u = ramp(t, 0.8, 2.2, inOut), hx = lerp(ax, bx, u), hy = lerp(ay, by, u);
  const len = Math.hypot(bx - ax, by - ay), nx = (by - ay) / len, ny = -(bx - ax) / len;
  const ticks = Math.floor(km / 50);
  return (
    <Stage bg={p.ground}>
      <Land pr={pr} r={R} ink={p.ink} imagery={{ id: 'rl-img', t, seed: 11 }} />
      {Array.from({ length: ticks }, (_, i) => { const f = ((i + 1) * 50) / km; if (f > u) return null; const x = lerp(ax, bx, f), y = lerp(ay, by, f), k = (i + 1) % 2 ? 14 : 26; return <line key={i} x1={x - nx * k} y1={y - ny * k} x2={x + nx * k} y2={y + ny * k} stroke={p.accent} strokeWidth={5} />; })}
      <line x1={ax} y1={ay} x2={hx} y2={hy} stroke={p.accent} strokeWidth={7} />
      {u > 0 && u < 1 && <circle cx={hx} cy={hy} r={14 + 10 * Math.abs(Math.sin(t * 9))} fill="none" stroke={p.accent} strokeWidth={4} />}
      {[[ax, ay, items[0], 0.2], [bx, by, items[1], 3.0]].map(([x, y, n, s], i) => {
        const on = ramp(t, s as number, 0.3, back);
        return <g key={i} opacity={clamp(on)}><circle cx={x as number} cy={y as number} r={16 * on} fill={p.accent} /><circle cx={x as number} cy={y as number} r={34 * on} fill="none" stroke={p.ink} strokeWidth={4} />
          <text x={(x as number) + 50} y={(y as number) + 14} fontFamily={GROT} fontWeight={700} fontSize={52} letterSpacing={solid(n as string, 3)} fill={p.ink} stroke="#06101f" strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">{n as string}</text></g>;
      })}
      {/* the count rides the line's head while it grows, then settles beside the middle of the line, on the side away
          from the place names, like a dimension on a drawing; a short tick ties it to the line */}
      {(() => { const st = ramp(t, 3.2, 0.6, inOut), mx = (ax + bx) / 2, my = (ay + by) / 2, side = nx > 0 ? -1 : 1;
        const ox = side * 70 * nx, oy = side * 70 * ny, tx = mx + ox - (side * nx < 0 ? 330 : 0), ty = my + oy - 42;
        const bx0 = lerp(hx - 380, tx, st), by0 = lerp(hy - 42, ty, st);
        return <g opacity={ramp(t, 0.8, 0.3)}>
          {st > 0 && <line x1={mx} y1={my} x2={mx + ox * st} y2={my + oy * st} stroke={p.accent} strokeWidth={4} />}
          <rect x={bx0} y={by0} width={330} height={84} fill={p.accent} />
          <text x={bx0 + 20} y={by0 + 62} fontFamily={GROT} fontWeight={700} fontSize={58} fill="#fff">{`${Math.round(km * u)} KM`}</text></g>; })()}
      <HudFrame p={p} lines={['RANGE', 'STRAIGHT LINE', fmtLL(nLat, 'N', 'S'), fmtLL(nLon, 'E', 'W')]} />
    </Stage>
  );
};

/** Satellite ground seen straight down, without a globe: terrain and fields from noise, in analyst grey (`grey`) or in
 *  true colour; `id` keeps the defs apart. */
const Ground: React.FC<{ id: string; seed?: number; grey?: boolean; tone?: 'earth' | 'forest' }> = ({ id, seed = 5, grey = false, tone = 'earth' }) => {
  return <g>
    <defs><filter id={`${id}-g`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.0026" numOctaves={5} seed={seed} result="lo" />
      <feTurbulence type="fractalNoise" baseFrequency="0.05 0.022" numOctaves={3} seed={seed + 4} result="hi0" />
      <feComponentTransfer in="hi0" result="hi"><feFuncR type="linear" slope={0.35} intercept={0.55} /><feFuncG type="linear" slope={0.35} intercept={0.55} /><feFuncB type="linear" slope={0.35} intercept={0.55} /></feComponentTransfer>
      <feBlend in="lo" in2="hi" mode="multiply" />
      <feColorMatrix type="matrix" values="0.9 0 0 0 0.15  0.9 0 0 0 0.15  0.9 0 0 0 0.15  0 0 0 0 1" />
      <feColorMatrix type="matrix" values="1.2 0 0 0 0.25  1.2 0 0 0 0.25  1.2 0 0 0 0.25  0 0 0 0 1" />
    </filter></defs>
    {/* the land is parcelled: fields in a skewed grid, each its own tone, the way farmland reads from orbit; a forest is
        canopy instead, crowns packed with shadow between them */}
    {tone === 'forest'
      ? <g><rect x={-60} y={-60} width={W + 120} height={H + 120} fill={grey ? '#3a4150' : '#1f3a1c'} />
          {Array.from({ length: 2600 }, (_, k) => { const x = rnd(k * 3 + seed) * (W + 80) - 40, y = rnd(k * 5 + seed + 1) * (H + 80) - 40, r = 5 + rnd(k + seed * 7) * 7, l = rnd(k * 11 + seed) * 0.6;
            return <circle key={k} cx={x} cy={y} r={r} fill={grey ? `rgb(${80 + l * 60},${86 + l * 60},${98 + l * 60})` : `rgb(${38 + l * 40},${70 + l * 55},${30 + l * 25})`} />; })}</g>
      : <g transform={`rotate(-8 ${W / 2} ${H / 2})`}>
          <rect x={-300} y={-300} width={W + 600} height={H + 600} fill={grey ? '#6d7482' : '#8a7a5c'} />
          {/* fields in strips of uneven width, butted edge to edge with a hairline between, tones close together */}
          {Array.from({ length: 13 }, (_, r) => { let x = -300 + rnd(r * 13 + seed) * 120; const out: React.ReactNode[] = [], ch = 95 + rnd(r + seed * 3) * 50, y = -260 + r * 118;
            for (let c = 0; x < W + 300; c++) { const k = r * 40 + c, w = 70 + rnd(k * 7 + seed) * 190, l = rnd(k * 5 + seed + 2);
              const g = grey ? `rgb(${Math.round(92 + l * 52)},${Math.round(98 + l * 52)},${Math.round(110 + l * 50)})` : (l < 0.3 ? `rgb(${Math.round(96 + l * 50)},${Math.round(112 + l * 50)},${Math.round(66 + l * 30)})` : `rgb(${Math.round(138 + l * 40)},${Math.round(120 + l * 34)},${Math.round(88 + l * 24)})`);
              out.push(<rect key={k} x={x} y={y} width={w - 2} height={ch} fill={g} />); x += w; }
            return <g key={r}>{out}</g>; })}
        </g>}
    {/* texture over it: soil, crop rows and haze, multiplied in so the parcels keep their tone */}
    <rect x={-60} y={-60} width={W + 120} height={H + 120} filter={`url(#${id}-g)`} style={{ mixBlendMode: 'multiply' }} opacity={0.9} />
    <rect x={-60} y={-60} width={W + 120} height={H + 120} fill="#0c1424" opacity={0.18} />
    {/* tracks and a road, pale against the fields */}
    {tone !== 'forest' && <g stroke={grey ? '#c9ced6' : '#d6ccb4'} strokeOpacity={0.3} fill="none">
      {Array.from({ length: 3 }, (_, j) => <path key={j} strokeWidth={j === 0 ? 6 : 2.5} d={`M ${-80} ${rnd(j * 7 + seed) * H} Q ${W / 2} ${rnd(j * 3 + seed + 2) * H} ${W + 80} ${rnd(j * 5 + seed + 1) * H}`} />)}
    </g>}
  </g>;
};
/** A lake's shoreline: a lobed closed curve, scaled by sqrt(area) so the drawn area tracks the number. */
const shore = (cx: number, cy: number, r: number, seed = 1) => {
  let d = '';
  for (let i = 0; i <= 72; i++) { const a = (i / 72) * Math.PI * 2, k = 1 + 0.17 * Math.sin(3 * a + seed) + 0.09 * Math.sin(5 * a + seed * 2.3) + 0.05 * Math.sin(9 * a + seed);
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r * 1.35 * k).toFixed(1)} ${(cy + Math.sin(a) * r * 0.85 * k).toFixed(1)}`; }
  return d + 'Z';
};

/** time-rings: a locked frame; the oldest plate with its year, then each later plate scans in north to south and leaves
 *  the shoreline it replaced as a thin ring; the gaps shrink so time speeds up; on the last year the band lost between
 *  the first and last ring flashes once and the area lands. items = years (2-5), values = the area for each year (km²),
 *  `images` = optional real plates, one per year, oldest first. */
const TimeRings: React.FC<SceneProps> = ({ palette, at = 0, items = ['1990', '2002', '2014', '2024'], values = [620, 540, 430, 330], title = 'THE LAKE', images = [] }) => {
  const t = useT(at), p = usePalette(ORBIT_VIEW, palette), n = Math.max(2, Math.min(5, items.length));
  const durs = [1.5, 1.2, 0.9, 0.7], starts = [0]; for (let k = 1; k < n; k++) starts.push(starts[k - 1] + (k === 1 ? 1 : durs[k - 2]));
  const scanDur = 1.2, scan = (k: number) => k === 0 ? 1 : clamp((t - starts[k]) / scanDur);
  const end = starts[n - 1] + scanDur, a0 = values[0] ?? 1;
  const R = 330, geo = (k: number) => { const f = Math.sqrt(Math.max(0.05, (values[k] ?? a0) / a0)); return { r: R * f, cx: W * 0.48 - (1 - f) * 160, cy: H * 0.55 + (1 - f) * 70 }; };
  const path = (k: number) => { const g = geo(k); return shore(g.cx, g.cy, g.r, 1.3); };
  const cur = Array.from({ length: n }, (_, k) => k).filter((k) => scan(k) > 0).pop() ?? 0;
  const flash = t >= end ? Math.exp(-(t - end) * 5) : 0, band = ramp(t, end, 0.3);
  const lost = Math.round(a0 - (values[n - 1] ?? a0)), pct = Math.round((lost / a0) * 100);
  const plate = (k: number) => images[k]
    ? <Img src={images[k]} style={{ width: W, height: H, objectFit: 'cover', filter: 'grayscale(1) contrast(1.1)' }} />
    : null;
  return (
    <AbsoluteFill style={{ background: '#111' }}>
      {Array.from({ length: n }, (_, k) => scan(k) > 0 && images[k] && <AbsoluteFill key={`i${k}`} style={{ clipPath: `inset(0 0 ${(1 - scan(k)) * 100}% 0)` }}>{plate(k)}</AbsoluteFill>)}
      <Stage bg="transparent">
        <defs>{Array.from({ length: n }, (_, k) => <clipPath key={k} id={`tr-c${k}`}><rect x={0} y={0} width={W} height={H * scan(k)} /></clipPath>)}
          {/* dried lake bed: pale silt broken into crack polygons; deep water darker at the middle */}
          <pattern id="tr-crack" width={64} height={56} patternUnits="userSpaceOnUse"><rect width={64} height={56} fill="#aeb3ba" /><path d="M0 14 L18 8 L34 18 L52 10 L64 16 M18 8 L14 30 L30 40 L34 18 M30 40 L50 34 L52 10 M50 34 L64 44 M14 30 L0 38 M30 40 L26 56 M50 34 L46 56" stroke="#7d848e" strokeWidth={1.6} fill="none" /><circle cx={40} cy={26} r={1.2} fill="#8d939c" /></pattern>
          <radialGradient id="tr-deep" cx="0.5" cy="0.5" r="0.6"><stop offset="0" stopColor="#060b12" /><stop offset="0.7" stopColor="#0b121c" /><stop offset="1" stopColor="#1a2532" /></radialGradient>
          <filter id="tr-w" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={2} seed={4} /><feColorMatrix type="matrix" values="0 0 0 0 0.06  0 0 0 0 0.09  0 0 0 0 0.13  0 0 0 0.35 0.75" /></filter></defs>
        {!images.length && <Ground id="tr-gr" seed={8} grey />}
        {/* each plate: the water of its year, scanned in from the north over the last */}
        {Array.from({ length: n }, (_, k) => scan(k) > 0 && <g key={k} clipPath={`url(#tr-c${k})`}>
          {!images[k] && <><Ground id={`tr-g${k}`} seed={8} grey />
            {/* the old shore's villages, a road around it, the river that feeds it; in later plates the bed the water left */}
            {(() => { const g = geo(0); return <g>
              <path d={`M ${-40} ${g.cy - g.r * 1.1} C ${g.cx - g.r * 1.6} ${g.cy - g.r * 0.9} ${g.cx - g.r * 1.5} ${g.cy - g.r * 0.2} ${g.cx - g.r * 1.18} ${g.cy - g.r * 0.15}`} stroke="#121a24" strokeWidth={14} fill="none" strokeLinecap="round" />
              <path d={shore(g.cx, g.cy, g.r * 1.12, 1.3)} fill="none" stroke="#c9cdd3" strokeWidth={4} opacity={0.55} />
              {[[0.95, -0.9], [1.25, 0.2], [-0.2, 1.08], [-1.2, -0.75]].map(([ax, ay], j) => <g key={j}>{Array.from({ length: 14 }, (_, q) => <rect key={q} x={g.cx + ax * g.r * 1.2 + (q % 5) * 15 + rnd(j * 40 + q) * 6} y={g.cy + ay * g.r * 0.78 + Math.floor(q / 5) * 14} width={10} height={9} fill={rnd(j * 9 + q) > 0.5 ? '#d9dce0' : '#9da3ab'} />)}</g>)}
            </g>; })()}
            {k > 0 && <path d={`${path(0)} ${path(k)}`} fillRule="evenodd" fill="url(#tr-crack)" opacity={0.85} />}
            {k > 0 && (() => { const g0 = geo(0), g = geo(k); return <path d={`M ${g0.cx - g0.r * 1.18} ${g0.cy - g0.r * 0.15} C ${lerp(g0.cx - g0.r * 1.18, g.cx - g.r, 0.4)} ${g0.cy + 30} ${lerp(g0.cx - g0.r * 1.18, g.cx - g.r, 0.7)} ${g.cy - 50} ${g.cx - g.r * 1.2} ${g.cy - g.r * 0.1}`} stroke="#18222e" strokeWidth={6} fill="none" />; })()}
            <path d={path(k)} fill="url(#tr-deep)" />
            <clipPath id={`tr-s${k}`}><path d={path(k)} /></clipPath><g clipPath={`url(#tr-s${k})`}><rect width={W} height={H} filter="url(#tr-w)" opacity={0.6} /></g>
            {/* a pale fringe of exposed bed along the shore, as the water stands back from it */}
            <path d={path(k)} fill="none" stroke="#9aa3ad" strokeWidth={6} opacity={0.35} /></>}
        </g>)}
        {/* the scan front */}
        {cur > 0 && scan(cur) < 1 && <g><rect x={0} y={H * scan(cur) - 40} width={W} height={40} fill={p.ink} opacity={0.08} /><line x1={0} x2={W} y1={H * scan(cur)} y2={H * scan(cur)} stroke={p.ink} strokeWidth={3} opacity={0.9} /></g>}
        {/* the shorelines each later plate replaced, kept as thin rings; the oldest a touch stronger */}
        {Array.from({ length: n - 1 }, (_, k) => scan(k + 1) >= 1 && <path key={k} d={path(k)} fill="none" stroke={p.ink} strokeWidth={k === 0 ? 4 : 2.5} strokeDasharray={k === 0 ? undefined : '14 8'} opacity={k === 0 ? 0.9 : 0.6} />)}
        {/* the band lost between the first and the last ring: one flash, then a steady tint */}
        {band > 0 && <path d={`${path(0)} ${path(n - 1)}`} fillRule="evenodd" fill={p.accent} opacity={0.28 * band + 0.5 * flash} />}
        {band > 0 && <path d={path(n - 1)} fill="none" stroke={p.accent} strokeWidth={4} opacity={band} />}
        {/* the year in the corner: the plate on screen */}
        <g fontFamily={MONO} fontWeight={700} stroke="#06101f" strokeWidth={8} paintOrder="stroke" strokeLinejoin="round">
          <text x={92} y={980} fontSize={110} fill={p.ink}>{items[cur] ?? ''}</text>
          <g>{Array.from({ length: n }, (_, k) => <rect key={k} x={96 + k * 64} y={1000} width={52} height={10} fill={k <= cur ? p.ink : p.dim} stroke="none" />)}</g>
        </g>
        {band > 0 && (() => { const g = geo(0), x = g.cx + g.r * 1.45 + 40, y = g.cy - 90, u = ramp(t, end + 0.1, 0.35, back);
          return <g opacity={clamp(u)} transform={`translate(${x} ${y}) scale(${lerp(0.8, 1, clamp(u))})`}>
            <line x1={-40} y1={60} x2={0} y2={60} stroke={p.accent} strokeWidth={4} />
            <rect x={0} y={0} width={420} height={150} fill={p.accent} />
            <text x={24} y={70} fontFamily={GROT} fontWeight={700} fontSize={64} fill="#fff">{`−${lost} KM²`}</text>
            <text x={24} y={122} fontFamily={MONO} fontWeight={700} fontSize={40} fill="#fff" opacity={0.9}>{`${pct}% SINCE ${items[0]}`}</text></g>; })()}
        <HudFrame p={p} lines={[fitTitle(title, 44, 600, { family: MONO, weight: 700 }, 0.7).lines[0], `PLATE ${cur + 1} OF ${n}`, 'TIME SERIES', `${items[0]}–${items[n - 1]}`]} />
      </Stage>
      <Stage bg="transparent"><Grain id="tr-grain" seed={Math.floor(t * 15)} op={0.14} /><Vignette id="tr-vig" op={0.5} /></Stage>
    </AbsoluteFill>
  );
};

/** colour-returns: the grey frame held with a creep, the subject outlined; a beat; then only inside the outline true
 *  colour floods back from one edge while the rest stays analyst grey; the reading lands beside it.
 *  values = [cx, cy, rx, ry] (fractions of the frame) for the subject; items[0] = the reading; title, sub = the place and
 *  what changed; images[0] = an optional real frame (grey outside, true colour inside). */
const ColourReturns: React.FC<SceneProps> = ({ palette, at = 0, values = [0.46, 0.55, 0.2, 0.22], items = ['+1,240 HA'], title = 'ARAVALLI RIDGE', sub = 'replanted since 2016', images = [] }) => {
  const t = useT(at), p = usePalette(ORBIT_VIEW, palette);
  const cx = (values[0] ?? 0.46) * W, cy = (values[1] ?? 0.55) * H, rx = (values[2] ?? 0.2) * W, ry = (values[3] ?? 0.22) * H;
  const outline = (() => { let d = ''; for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2, k = 1 + 0.12 * Math.sin(4 * a + 0.7) + 0.06 * Math.sin(7 * a + 2); d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`; } return d + 'Z'; })();
  const draw = ramp(t, 0.3, 1.2, inOut), flood = ramp(t, 2.3, 1.2, inOut), creep = 1 + 0.035 * ramp(t, 0, 6.5), land = ramp(t, 3.5, 0.35, back);
  const fx = lerp(cx - rx * 1.3, cx + rx * 1.3, flood), perim = 2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2) * 1.1;
  const img = images[0];
  return (
    <Stage bg="#111">
      <defs><clipPath id="cr-in"><path d={outline} /></clipPath><clipPath id="cr-fl"><rect x={-100} y={-100} width={Math.max(0, fx + 100)} height={H + 200} /></clipPath>
        <filter id="cr-grey" colorInterpolationFilters="sRGB"><feColorMatrix type="saturate" values="0" /><feComponentTransfer><feFuncR type="linear" slope={1.15} intercept={0.03} /><feFuncG type="linear" slope={1.15} intercept={0.04} /><feFuncB type="linear" slope={1.15} intercept={0.07} /></feComponentTransfer></filter></defs>
      <g transform={`translate(${cx} ${cy}) scale(${creep}) translate(${-cx} ${-cy})`}>
        {img ? <image href={img} x={0} y={0} width={W} height={H} preserveAspectRatio="xMidYMid slice" filter="url(#cr-grey)" /> : <Ground id="cr-g0" seed={13} grey />}
        {/* inside the outline only, true colour floods back from the west edge */}
        {flood > 0 && <g clipPath="url(#cr-in)"><g clipPath="url(#cr-fl)">
          {img ? <image href={img} x={0} y={0} width={W} height={H} preserveAspectRatio="xMidYMid slice" /> : <Ground id="cr-g1" seed={13} tone="forest" />}
        </g></g>}
        {flood > 0 && flood < 1 && <g clipPath="url(#cr-in)"><line x1={fx} x2={fx} y1={0} y2={H} stroke="#fff" strokeWidth={4} opacity={0.85} /></g>}
        <path d={outline} fill="none" stroke={p.accent} strokeWidth={5} strokeDasharray={`${perim * draw} ${perim}`} />
        <path d={outline} fill="none" stroke="#06101f" strokeWidth={11} strokeDasharray={`${perim * draw} ${perim}`} opacity={0.35} style={{ mixBlendMode: 'multiply' }} />
      </g>
      {land > 0 && (() => { const right = cx + rx * 1.15 * creep + 70, y = cy - 120, f = fitTitle(items[0] ?? '', 68, 640, { family: GROT, weight: 700 }, 0.7), fs = fitTitle(sub, 40, 640, { family: MONO }, 1), w = 700, xh = (fs.lines.length - 1) * 48;
        // the tag sits beside the subject on whichever side has room, so it never covers what it names
        const flip = right + w > W - 80, x = flip ? cx - rx * 1.15 * creep - 70 - w : right;
        return <g opacity={clamp(land)} transform={`translate(${Math.max(80, x)} ${y}) scale(${lerp(0.85, 1, clamp(land))})`}>
          <line x1={flip ? w : -60} y1={70} x2={flip ? w + 60 : 0} y2={70} stroke={p.accent} strokeWidth={4} />
          <rect x={0} y={0} width={w} height={170 + xh} fill={p.accent} />
          <text x={26} y={80} fontFamily={GROT} fontWeight={700} fontSize={f.size} letterSpacing={solid(f.lines[0], 2)} fill="#fff">{f.lines[0]}</text>
          {fs.lines.map((l, i) => <text key={i} x={26} y={138 + i * 48} fontFamily={MONO} fontSize={fs.size} fill="#fff" opacity={0.92}>{l}</text>)}</g>; })()}
      <HudFrame p={p} lines={[fitTitle(title, 44, 600, { family: MONO, weight: 700 }, 0.7).lines[0], flood >= 1 ? 'TRUE COLOUR · SUBJECT' : 'ANALYST GREY', 'CHANGE', flood > 0 ? 'DETECTED' : 'SCANNING']} />
      <Grain id="cr-grain" seed={Math.floor(t * 15)} op={0.14} /><Vignette id="cr-vig" op={0.5} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Map Story
export const MAP_STORY: Look = { id: 'map-story', title: '3D Map', fonts: { display: SERIF, text: INTER, mono: MONO },
  palette: { ground: '#efe7d6', ground2: '#e2d6bd', ink: '#2a2620', paper: '#f8f2e4', accent: '#c8402c', dim: '#a49980' }, feel: { ease: 'in-out', maxSpeed: 0.15 } };

const CITIES: Record<string, [number, number]> = { Delhi: [77.21, 28.61], Mumbai: [72.88, 19.08], Hyderabad: [78.48, 17.39], Bengaluru: [77.59, 12.97], Chennai: [80.27, 13.08], Kolkata: [88.36, 22.57], Pune: [73.86, 18.52] };

const RouteDraw: React.FC<SceneProps> = ({ palette, at = 0, items = ['Delhi', 'Hyderabad', 'Bengaluru', 'Chennai'], title = 'The route' }) => {
  const t = useT(at), p = usePalette(MAP_STORY, palette);
  const map = MAPS.india, [, , vw, vh] = map.viewBox;
  const s = (H * 0.92) / vh, ox = W * 0.62 - (vw * s) / 2, oy = H * 0.04;
  const pts = items.map((c) => { const ll = CITIES[c] ?? [78, 20]; const [x, y] = project(map, ll[0], ll[1]); return [ox + x * s, oy + y * s] as [number, number]; });
  const legs = pts.length - 1, per = 1.2, u = clamp((t - 0.6) / (legs * per));
  const k = Math.min(legs - 1, Math.floor(u * legs)), f = u * legs - k;
  const head = u >= 1 ? pts[legs] : [lerp(pts[k][0], pts[k + 1][0], inOut(f)), lerp(pts[k][1], pts[k + 1][1], inOut(f))];
  let d = `M ${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i <= Math.min(legs, k + (u >= 1 ? 1 : 0)); i++) d += ` L ${pts[i][0]} ${pts[i][1]}`; d += ` L ${head[0]} ${head[1]}`;
  // the camera tracks the head of the route a little
  const cx = lerp(W / 2, head[0], 0.35), cy = lerp(H / 2, head[1], 0.35);
  return (
    <Stage bg={p.ground}>
      <Cam cx={cx} cy={cy} zoom={1.15 + 0.1 * inOut(t / 6)}>
        <g transform={`translate(${ox} ${oy}) scale(${s})`}>
          {map.context.map((c) => <path key={c.id} d={c.d} fill={p.ground2} stroke={p.dim} strokeWidth={1 / s} />)}
          {map.regions.map((r) => <path key={r.id} d={r.d} fill={p.paper} stroke={p.dim} strokeWidth={1.2 / s * 1.5} />)}
          {map.outline && <path d={map.outline} fill="none" stroke={p.ink} strokeWidth={2.5 / s * 1.5} />}
        </g>
        <path d={d} fill="none" stroke={p.accent} strokeWidth={9} strokeDasharray="22 12" strokeLinecap="round" />
        {pts.map(([x, y], i) => { const on = i === 0 ? ramp(t, 0.2, 0.3, back) : ramp(t, 0.6 + i * per - 0.05, 0.3, back);
          return <g key={i} opacity={clamp(on)}><circle cx={x} cy={y} r={14 * on} fill={p.ink} /><circle cx={x} cy={y} r={26 * on} fill="none" stroke={p.ink} strokeWidth={3} />
            {(() => { const left = pts.some(([qx, qy], j) => j !== i && qx > x && qx - x < 320 && Math.abs(qy - y) < 70);
              return <text x={left ? x - 36 : x + 36} y={y + 12} textAnchor={left ? 'end' : 'start'} fontFamily={SERIF} fontSize={52} fill={p.ink} stroke={p.paper} strokeWidth={10} strokeLinejoin="round" paintOrder="stroke">{items[i]}</text>; })()}</g>; })}
        <circle cx={head[0]} cy={head[1]} r={18} fill={p.accent} />
      </Cam>
      {(() => { const ft = fitTitle(title, 96, 860, { family: SERIF }, 0.6); return ft.lines.map((l, i) => <text key={`tt${i}`} x={90} y={150 + i * ft.size * 1.1} fontFamily={SERIF} fontSize={ft.size} fill={p.ink} opacity={ramp(t, 0, 0.5)}>{l}</text>); })()}
      <line x1={90} x2={90 + 360 * ramp(t, 0.2, 0.6)} y1={185} y2={185} stroke={p.accent} strokeWidth={6} />
      <Grain id="ms-g" seed={2} op={0.1} freq={0.7} />
    </Stage>
  );
};

const RegionFill: React.FC<SceneProps> = ({ palette, at = 0, items = ['IN-TG', 'IN-AP', 'IN-KA', 'IN-TN', 'IN-KL'], values = [5, 4, 9, 8, 3], title = 'Southern states', label = 'per state' }) => {
  const t = useT(at), p = usePalette(MAP_STORY, palette);
  const map = MAPS.india, [, , vw, vh] = map.viewBox;
  const s = (H * 0.92) / vh, ox = W * 0.66 - (vw * s) / 2, oy = H * 0.04;
  const max = Math.max(...values, 1);
  // focus on the named regions: the camera pushes towards their middle
  const boxes = items.map((id) => map.regions.find((r) => r.id === id)).filter((r): r is NonNullable<typeof r> => !!r);
  const mx = boxes.reduce((a, r) => a + r.bbox[0] + r.bbox[2] / 2, 0) / Math.max(1, boxes.length), my = boxes.reduce((a, r) => a + r.bbox[1] + r.bbox[3] / 2, 0) / Math.max(1, boxes.length);
  const push = ramp(t, 0.2, 1.6, inOut);
  return (
    <Stage bg={p.ground}>
      <Cam cx={lerp(W / 2, ox + mx * s, push)} cy={lerp(H / 2, oy + my * s, push)} zoom={lerp(1, 1.7, push)}>
        <g transform={`translate(${ox} ${oy}) scale(${s})`}>
          {map.regions.map((r) => { const i = items.indexOf(r.id); const on = i < 0 ? 0 : ramp(t, 1.2 + i * 0.45, 0.4);
            return <path key={r.id} d={r.d} fill={i < 0 ? p.paper : `color-mix(in srgb, ${p.accent} ${Math.round(25 + 75 * (values[i] / max) * on)}%, ${p.paper})`} stroke={i < 0 ? p.dim : p.ink} strokeWidth={(i < 0 ? 1 : 2) / s * 1.5} />; })}
          {boxes.map((r, i) => { const on = ramp(t, 1.4 + i * 0.45, 0.3);
            return <text key={r.id} x={r.label[0]} y={r.label[1]} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={26 / s} fill={p.ink} stroke={p.paper} strokeWidth={3 / s} paintOrder="stroke" opacity={on}>{values[i]}</text>; })}
        </g>
      </Cam>
      <g transform="translate(90 150)">
        <text fontFamily={SERIF} fontSize={96} fill={p.ink}>{title}</text>
        {boxes.map((r, i) => { const on = ramp(t, 1.2 + i * 0.45, 0.4); const y = 120 + i * 112;
          return <g key={r.id} opacity={on}><rect x={0} y={y} width={360 * (values[i] / max) * on} height={52} fill={p.accent} />
            <text x={0} y={y - 10} fontFamily={INTER} fontWeight={600} fontSize={40} fill={p.ink}>{`${r.name.en}`}</text>
            <text x={370 * (values[i] / max) * on + 16} y={y + 40} fontFamily={MONO} fontWeight={700} fontSize={46} fill={p.ink}>{values[i]}</text></g>; })}
        <text y={160 + boxes.length * 112} fontFamily={INTER} fontStyle="italic" fontSize={40} fill={p.dim}>{label}</text>
      </g>
      <Grain id="rf-g" seed={4} op={0.1} freq={0.7} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Metro Map
export const METRO_MAP: Look = { id: 'metro-map', title: 'Metro Map', fonts: { display: INTER, text: INTER, mono: MONO },
  palette: { ground: '#f6f5f1', ground2: '#e8e6df', ink: '#1b1b1b', paper: '#ffffff', accent: '#e4312b', dim: '#9b988f' }, feel: { ease: 'in-out', maxSpeed: 0.25 } };

type Stop = { name: string; x: number; y: number; side: 'n' | 'e' | 's' | 'w' };
type Line = { name: string; color: string; pts: [number, number][]; stops: Stop[] };
const st = (name: string, x: number, y: number, side: Stop['side'] = 'n'): Stop => ({ name, x, y, side });
const NETWORK = (p: { accent: string }): Line[] => [
  { name: 'Red', color: p.accent, pts: [[200, 300], [600, 300], [800, 500], [1300, 500], [1500, 300], [1750, 300]],
    stops: [st('Source', 200, 300), st('Encode', 450, 300), st('Packet', 800, 500, 'w'), st('Router', 1300, 500, 'e'), st('Edge', 1500, 300), st('Phone', 1750, 300)] },
  { name: 'Blue', color: '#1d6fd1', pts: [[500, 850], [800, 850], [800, 500], [800, 200]], stops: [st('Sensor', 500, 850, 's'), st('Gateway', 800, 850, 's'), st('Packet', 800, 500, 'w'), st('Cloud', 800, 200, 'e')] },
  { name: 'Green', color: '#159a55', pts: [[1300, 900], [1300, 500], [1300, 160]], stops: [st('Server', 1300, 900, 'e'), st('Router', 1300, 500, 'e'), st('Backup', 1300, 160, 'e')] },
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
const stopU = (l: Line, s: Stop) => { let best = 0, bd = Infinity; for (let i = 0; i <= 400; i++) { const [x, y] = along(l.pts, i / 400); const d = Math.hypot(x - s.x, y - s.y); if (d < bd) { bd = d; best = i / 400; } } return best; };
const LABEL: Record<Stop['side'], [number, number, 'middle' | 'start' | 'end']> = { n: [0, -50, 'middle'], s: [0, 74, 'middle'], e: [48, 12, 'start'], w: [-48, 12, 'end'] };

const NetworkGrow: React.FC<SceneProps> = ({ palette, at = 0, title = 'How a message travels' }) => {
  const t = useT(at), p = usePalette(METRO_MAP, palette);
  const net = NETWORK(p);
  // the camera eases back as the network grows and keeps a slow drift, so the map never sits frozen
  const grow = ramp(t, 0, 4.4, inOut);
  return (
    <Stage bg={p.ground}>
      <Cam zoom={lerp(1.05, 1, grow) + 0.01 * Math.sin(t * 1.1)} cx={W / 2 + 12 * Math.sin(t * 0.7)} cy={lerp(H / 2 + 40, H / 2, grow)}>
      {net.map((l, li) => { const u = ramp(t, 0.3 + li * 0.9, 1.3, inOut); return <path key={li} d={partial(l.pts, u)} fill="none" stroke={l.color} strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" />; })}
      {net.map((l, li) => l.stops.map((s, si) => {
        const first = net.findIndex((m) => m.stops.some((q) => q.name === s.name));
        if (first < li) return null; // an interchange is drawn once, by the first line through it
        const on = ramp(t, 0.3 + li * 0.9 + stopU(l, s) * 1.3, 0.25, back);
        const shared = net.some((m, mi) => mi !== li && m.stops.some((q) => q.name === s.name)), [lx, ly, anchor] = LABEL[s.side];
        return <g key={`${li}-${si}`} opacity={clamp(on)} transform={`translate(${s.x} ${s.y}) scale(${on})`}>
          <circle r={shared ? 30 : 20} fill={p.paper} stroke={p.ink} strokeWidth={shared ? 9 : 7} />
          <text x={lx} y={ly} textAnchor={anchor} fontFamily={INTER} fontWeight={600} fontSize={40} fill={p.ink}>{s.name}</text>
        </g>;
      }))}
      </Cam>
      <text x={90} y={1000} fontFamily={INTER} fontWeight={700} fontSize={64} fill={p.ink} opacity={ramp(t, 0, 0.4)}>{title}</text>
    </Stage>
  );
};

const LineJourney: React.FC<SceneProps> = ({ palette, at = 0 }) => {
  const t = useT(at), p = usePalette(METRO_MAP, palette);
  const l = NETWORK(p)[0], us = l.stops.map((s) => stopU(l, s)), n = us.length;
  // dwell at each stop 0.35 s, travel 0.55 s to the next
  const leg = 0.9, raw = clamp((t - 0.4) / (leg * (n - 1))) * (n - 1), k = Math.min(n - 2, Math.floor(raw)), f = raw - k;
  const move = clamp((f - 0.35 / leg) / (0.55 / leg));
  const u = lerp(us[k], us[k + 1], inOut(move)), [hx, hy] = along(l.pts, u);
  const next = raw >= n - 1 ? l.stops[n - 1].name : l.stops[Math.min(n - 1, k + 1)].name;
  return (
    <Stage bg={p.ground}>
      <Cam cx={lerp(W / 2, hx, 0.8)} cy={lerp(H / 2, hy, 0.8) + 40} zoom={1.5}>
        <path d={partial(l.pts, 1)} fill="none" stroke={p.ground2} strokeWidth={26} strokeLinejoin="round" />
        <path d={partial(l.pts, u)} fill="none" stroke={l.color} strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" />
        {l.stops.map((s, si) => { const passed = us[si] <= u + 1e-3;
          return <g key={si}><circle cx={s.x} cy={s.y} r={20} fill={p.paper} stroke={passed ? p.ink : p.dim} strokeWidth={7} />
            <text x={s.x} y={s.y + 64} textAnchor="middle" fontFamily={INTER} fontWeight={600} fontSize={32} fill={passed ? p.ink : p.dim}>{s.name}</text></g>; })}
        {/* the train itself: two cars that each follow the line (round the bends too), windows lit, a headlight ahead */}
        {(() => { const len = l.pts.slice(1).reduce((acc, q, i) => acc + Math.hypot(q[0] - l.pts[i][0], q[1] - l.pts[i][1]), 0) || 1;
          const car = (c: number) => { const uc = Math.max(0, u - (c * 88) / len), [x0, y0] = along(l.pts, Math.max(0, uc - 30 / len)), [x1, y1] = along(l.pts, Math.min(1, uc + 30 / len));
            return { p: along(l.pts, Math.max(0, uc - 2 / len)), a: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI || 0 }; };
          return [1, 0].map((c) => { const { p: [cx, cy], a } = car(c);
            return <g key={c} transform={`translate(${cx - 42 * Math.cos((a * Math.PI) / 180)} ${cy - 42 * Math.sin((a * Math.PI) / 180)}) rotate(${a})`}>
              <rect x={-40} y={-21} width={80} height={42} rx={c ? 10 : 20} fill={p.ink} />
              <rect x={-40} y={8} width={80} height={6} fill={l.color} />
              {[-26, -6, 14].map((wx, wi) => <rect key={wi} x={wx} y={-12} width={14} height={13} rx={3} fill={p.paper} opacity={0.85} />)}
              {!c && <circle cx={36} cy={-2} r={5} fill="#fff6c8" />}</g>; }); })()}
      </Cam>
      <rect x={0} y={0} width={W} height={130} fill={p.ink} />
      <rect x={60} y={33} width={64} height={64} rx={32} fill={l.color} />
      <text x={150} y={84} fontFamily={INTER} fontWeight={600} fontSize={44} fill={p.paper}>NEXT</text>
      <text x={290} y={84} fontFamily={INTER} fontWeight={700} fontSize={56} fill={p.paper}>{next}</text>
    </Stage>
  );
};


/**
 * A dive through real imagery: `images` are views of the same place, each 4x closer than the one before and centred
 * on the same point (e.g. public-domain satellite tiles at 4 zoom levels), shown in greyscale under the HUD. The zoom
 * is continuous: each view grows 4x, then the next one takes over at the same scale. Without images it draws a
 * stand-in ground (noise, fields and roads) so the scene still previews.
 */
const ImageryDive: React.FC<SceneProps> = ({ palette, at = 0, images = [], values = [78.38, 17.44, 640], title = 'HYDERABAD', sub = 'INDIA', label = 'PASS 2' }) => {
  const t = useT(at), p = usePalette(ORBIT_VIEW, palette);
  const [lon, lat, alt0 = 640] = values;
  // the dive opens a touch in (x1.17, u0 = log4 1.17) so a real tile's no-data edge, up to 7% a side, never shows;
  // the altitude follows the scale actually shown
  const U0 = 0.113, levels = Math.max(2, images.length || 4), per = Math.min(1.6, 3.6 / (levels - 1)), u = clamp(U0 + (t - 0.3) / per, U0, levels - 1 - 1e-6);
  const k = Math.floor(u), s = Math.pow(4, u - k), alt = alt0 / Math.pow(4, u);
  const fadeNext = clamp((u - k - 0.72) / 0.28);
  const lock = ramp(t, 0.3 + (levels - 1) * per - 0.2, 0.35, back), tag = ramp(t, 0.3 + (levels - 1) * per + 0.2, 0.4);
  const view = (i: number, scale: number, op: number) => op <= 0 ? null : images[i]
    ? <AbsoluteFill key={i} style={{ opacity: op }}><Img src={images[i]} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`, filter: 'grayscale(1) contrast(1.15) brightness(0.9)' }} /></AbsoluteFill>
    : <AbsoluteFill key={i} style={{ opacity: op }}><svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ transform: `scale(${scale})` }}>
        <defs><filter id={`dive-n${i}`}><feTurbulence type="fractalNoise" baseFrequency={0.004 * (i + 1)} numOctaves={4} seed={i * 7 + 3} /><feColorMatrix type="saturate" values="0" /><feComponentTransfer><feFuncA type="linear" slope={0} intercept={1} /></feComponentTransfer></filter></defs>
        <rect width={W} height={H} filter={`url(#dive-n${i})`} />
        <g stroke="#000" strokeOpacity={0.35} strokeWidth={3 / (i + 1)} fill="none">
          {Array.from({ length: 9 }, (_, j) => <path key={j} d={`M ${-100 + rnd(j + i * 31) * 300} ${rnd(j * 3 + i) * H} L ${W + 100} ${rnd(j * 5 + i * 9) * H}`} />)}
          {Array.from({ length: 14 }, (_, j) => <rect key={`f${j}`} x={rnd(j * 7 + i * 13) * W} y={rnd(j * 11 + i * 17) * H} width={60 + rnd(j + 40) * 160} height={40 + rnd(j + 80) * 120} transform={`rotate(${(rnd(j + 5) - 0.5) * 30})`} />)}
        </g>
        <g fill="#fff" opacity={0.5}>{Array.from({ length: 30 * (i + 1) }, (_, j) => <rect key={`b${j}`} x={W / 2 + (rnd(j * 3 + i) - 0.5) * 900 / (i + 1)} y={H / 2 + (rnd(j * 5 + i * 2) - 0.5) * 520 / (i + 1)} width={10 + rnd(j) * 18} height={10 + rnd(j + 9) * 14} />)}</g>
      </svg></AbsoluteFill>;
  return (
    <AbsoluteFill style={{ background: '#111' }}>
      {view(k, s, 1)}
      {view(k + 1, s / 4, fadeNext)}
      <Stage bg="transparent">
        <rect width={W} height={H} fill={p.ground} opacity={0.18} />
        <g transform={`translate(${W / 2} ${H / 2})`} stroke={p.accent} strokeWidth={5} fill="none">
          <g transform={`scale(${lerp(2.2, 1, lock)})`} opacity={clamp(lock * 2)}>
            <path d="M -110 -70 V -110 H -70 M 70 -110 H 110 V -70 M 110 70 V 110 H 70 M -70 110 H -110 V 70" />
            <circle r={8} fill={p.accent} />
          </g>
          {lock < 0.05 && <g opacity={0.8}><line x1={-40} x2={40} /><line y1={-40} y2={40} /></g>}
        </g>
        <g opacity={tag} transform={`translate(${W / 2 + 140} ${H / 2 - 40})`} fontFamily={MONO} fontWeight={700}>
          {(() => { const ft = fitTitle(title, 60, 680, { family: GROT, weight: 700 }, 0.8), fs = fitTitle(sub, 40, 680, { family: MONO, weight: 700 }, 1), n = Math.max(...ft.lines.map((l) => l.length), ...fs.lines.map((l) => l.length));
            return <><rect x={0} y={-50} width={Math.min(740, n * 30 + 60)} height={80 + ft.lines.length * ft.size + fs.lines.length * 50} fill={p.ground} opacity={0.85} />
            {ft.lines.map((l, i) => <text key={`t${i}`} x={28} y={10 + i * ft.size} fontFamily={GROT} fontSize={ft.size} letterSpacing={solid(l, 2)} fill={p.ink}>{l}</text>)}
            {fs.lines.map((l, i) => <text key={`s${i}`} x={28} y={10 + ft.lines.length * ft.size + i * 50} fontSize={40} fill={p.dim}>{l}</text>)}</>; })()}
        </g>
        <HudFrame p={p} lines={[`SAT · ${label}`, `ALT ${alt >= 10 ? Math.round(alt) : alt.toFixed(1)} KM`, fmtLL(lat, 'N', 'S'), fmtLL(lon, 'E', 'W')]} alert={lock > 0.9 ? 'TARGET' : 'DESCENDING'} />
      </Stage>
      <Stage bg="transparent"><Grain id="dive-grain" seed={Math.floor(t * 15)} op={0.16} /><Vignette id="dive-vig" op={0.55} /></Stage>
    </AbsoluteFill>
  );
};

export const WHERE_LOOKS = [ORBIT_VIEW, MAP_STORY, METRO_MAP];
export const WHERE_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'orbit-view/zoom-to-site': ZoomToSite,
  'orbit-view/range-line': RangeLine,
  'orbit-view/time-rings': TimeRings,
  'orbit-view/colour-returns': ColourReturns,
  'orbit-view/imagery-dive': ImageryDive,
  'map-story/route-draw': RouteDraw,
  'map-story/region-fill': RegionFill,
  'metro-map/network-grow': NetworkGrow,
  'metro-map/line-journey': LineJourney,
};
void Grain; void Vignette; void easeOut; void rnd;
