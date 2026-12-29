// 3D Map signature scenes on real relief: a globe that falls into the Salish Sea (orbit-dive), a valley line that ignites
// along the Jacksboro Fault (line-ignites), a cut through the Strait of Georgia that shows the sea floor (cut-open) and
// city pillars that grow slab by slab on one scale (pillars). The ground is the elevation grid lit by one low sun,
// heights ×3; the sea is shaded by its real depth; only the data layer glows. Type is a 2D overlay placed through the
// same camera, beside what it names, never on it.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, FitLines, clamp, easeOut, fitTitle, inOut, lerp, ramp, useT, usePalette, type SceneProps } from './shared.tsx';
import { MAPS } from '../maps/index.ts';
import { project as projectMap } from '../maps/projection.ts';
import { MAP_STORY } from './where.tsx';
import { WORLD_LAND } from './data/world-land.ts';
import { JACKSBORO, SALISH } from './data/relief.ts';
import { Relief, traceValley, fieldOf, geo, ground, heightAt, lengths, pathOf, project, sunDir, upTo, viewOf, type Field, type View } from './relief.tsx';
import { TEXT, fit, solid } from './type.ts';

const INDIC = '"Noto Sans Telugu", "Noto Sans Devanagari"';
const COND = `"Space Grotesk", ${INDIC}, "Inter", sans-serif`;
/** Spec palette (style.md "The look"). The host's palette can replace the accent only. */
const C = { seaDeep: '#0d2130', seaShallow: '#215a5a', landLight: '#e6d0a4', landInk: '#2a2019', seaType: '#bddbe6', data: '#ffa43a', core: '#ffc56e', boundary: '#d8e6ee', compare: '#2fa2ae', accent: '#e5484d' };
const LAND = ['#4c5537', '#8f7f5c', '#e2cda4'];
const SEA = { shallow: C.seaShallow, deep: C.seaDeep };
const EX = 3;
const FOG = '#2a3640';

const salish = () => fieldOf(SALISH, 4);
const jacks = () => fieldOf(JACKSBORO, 1);

/** Glow filter for the data layer (the only thing that glows). */
const GlowDefs: React.FC<{ id: string }> = ({ id }) => (
  <defs><filter id={id} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
);
/** A glowing data line: wide soft amber, the line, a hot core. */
const DataLine: React.FC<{ d: string; id: string; w?: number; op?: number }> = ({ d, id, w = 8, op = 1 }) => (
  <g opacity={op} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={C.data} strokeWidth={w * 3} opacity={0.35} filter={`url(#${id})`} />
    <path d={d} stroke={C.data} strokeWidth={w} />
    <path d={d} stroke={C.core} strokeWidth={w * 0.4} />
  </g>
);
/** A label beside its point: a short leader to the free side, text never on the dot. */
const Beside: React.FC<{ x: number; y: number; text: string; side?: 'e' | 'w' | 'ne' | 'nw'; size?: number; color: string; dot?: string; op?: number; track?: number; weight?: number; sub?: string }> =
  ({ x, y, text, side = 'e', size = 44, color, dot, op = 1, track = 0.04, weight = 600, sub }) => {
    const dx = side.includes('w') ? -1 : 1, up = side.length === 2 ? -1 : 0, L = 38;
    const ex = x + dx * L, ey = y + up * L * 0.8, tx = ex + dx * 12;
    return (
      <g opacity={op}>
        {dot && <><circle cx={x} cy={y} r={11} fill={dot} /><circle cx={x} cy={y} r={11} fill="none" stroke={C.landInk} strokeWidth={3} /></>}
        <line x1={x + dx * 14} y1={y + up * 11} x2={ex} y2={ey} stroke={color} strokeWidth={6} strokeLinecap="round" />
        <text x={tx} y={ey + size * 0.35} textAnchor={dx < 0 ? 'end' : 'start'} fontFamily={COND} fontWeight={weight} fontSize={size} letterSpacing={solid(text, `${track}em`)} fill={color}>{text}</text>
        {sub && <text x={tx} y={ey + size * 0.35 + 46} textAnchor={dx < 0 ? 'end' : 'start'} fontFamily={TEXT} fontWeight={500} fontSize={40} fill={color} opacity={0.85}>{sub}</text>}
      </g>
    );
  };
/** A dark grade at the top of the frame where readings sit (a grade, not a panel). */
const Scrim: React.FC<{ h?: number; op?: number }> = ({ h = 520, op = 0.7 }) => <><defs><linearGradient id="ms-scrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1218" stopOpacity={op} /><stop offset="1" stopColor="#0b1218" stopOpacity={0} /></linearGradient></defs><rect width={W} height={h} fill="url(#ms-scrim)" /></>;
/** The source line, bottom right: set at the 40 px floor; a long one breaks at its separators and stacks upward from the corner. */
const Credit: React.FC<{ text: string; light?: boolean }> = ({ text, light = true }) => {
  const parts = text.split(' · '), lines: string[] = [];
  for (const p of parts) { const l = lines[lines.length - 1]; if (l !== undefined && (l + ' · ' + p).length <= 46) lines[lines.length - 1] = l + ' · ' + p; else lines.push(p); }
  return <>{lines.map((l, i) => <text key={i} x={W - 110} y={H - 72 - (lines.length - 1 - i) * 50} textAnchor="end" fontFamily={TEXT} fontSize={40} letterSpacing={solid(l, '0.04em')} fill={light ? '#e8eef2' : C.landInk} opacity={0.82}>{l}</text>)}</>;
};

// ---------------------------------------------------------------- orbit-dive

const RAD = Math.PI / 180;
const ortho = (lon0: number, lat0: number, r: number, cx: number, cy: number) => {
  const s0 = Math.sin(lat0 * RAD), c0 = Math.cos(lat0 * RAD);
  return (lon: number, lat: number): [number, number, boolean] => {
    const l = (lon - lon0) * RAD, p = lat * RAD, cp = Math.cos(p), cosc = s0 * Math.sin(p) + c0 * cp * Math.cos(l);
    return [cx + r * cp * Math.sin(l), cy - r * (c0 * Math.sin(p) - s0 * cp * Math.cos(l)), cosc > 0];
  };
};
const Globe: React.FC<{ lon0: number; lat0: number; r: number; cx: number; cy: number; t: number; place: [number, number]; ring: number }> = ({ lon0, lat0, r, cx, cy, place, ring }) => {
  const pr = ortho(lon0, lat0, r, cx, cy);
  const land = WORLD_LAND.map((rg) => { let d = ''; for (let i = 0; i < rg.length; i += 2) { let [x, y, v] = pr(rg[i], rg[i + 1]); if (!v) { const dx = x - cx, dy = y - cy, k = r / (Math.hypot(dx, dy) || 1); x = cx + dx * k; y = cy + dy * k; } d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; } return d + 'Z'; });
  const [px, py] = pr(place[0], place[1]);
  return (
    <g>
      <defs>
        <radialGradient id="od-sea" cx="42%" cy="40%" r="62%"><stop offset="0" stopColor="#1d4a57" /><stop offset="0.7" stopColor={C.seaDeep} /><stop offset="1" stopColor="#050b12" /></radialGradient>
        <radialGradient id="od-night" cx="78%" cy="70%" r="70%"><stop offset="0.35" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.78} /></radialGradient>
        <radialGradient id="od-air" cx="50%" cy="50%" r="50%"><stop offset="0.86" stopColor="#8fc6e6" stopOpacity={0} /><stop offset="0.93" stopColor="#8fc6e6" stopOpacity={0.35} /><stop offset="1" stopColor="#8fc6e6" stopOpacity={0} /></radialGradient>
        <clipPath id="od-clip"><circle cx={cx} cy={cy} r={r} /></clipPath>
      </defs>
      <circle cx={cx} cy={cy} r={r * 1.08} fill="url(#od-air)" />
      <circle cx={cx} cy={cy} r={r} fill="url(#od-sea)" />
      <g clipPath="url(#od-clip)">
        <g fill="#b9a27a" stroke="#e6d0a4" strokeWidth={1.2}>{land.map((d, i) => <path key={i} d={d} />)}</g>
        <circle cx={cx} cy={cy} r={r} fill="url(#od-night)" />
      </g>
      {ring > 0 && [0, 0.5].map((k) => { const u = (ring + k) % 1; return <circle key={k} cx={px} cy={py} r={14 + 70 * u} fill="none" stroke={C.core} strokeWidth={6} opacity={(1 - u) * 0.9} />; })}
      {ring > 0 && <circle cx={px} cy={py} r={9} fill={C.core} />}
    </g>
  );
};

const OrbitDive: React.FC<SceneProps> = ({ palette, at = 0, title = 'Strait of Georgia', label = 'SALISH SEA' }) => {
  const t = useT(at); usePalette(MAP_STORY, palette);
  const f = salish(), place: [number, number] = [-123.6, 49.15], [pxk, pzk] = geo(f, place[0], place[1]);
  // 0-1.3 s the globe turns, the ring pulses; 1.3-2.8 s push through the air (radius grows in log space); 2.4-2.9 s the
  // terrain fades in under the same framing; 2.6-4.2 s the dive levels from 85 to 45 degrees; 3.9 s the name lands.
  const push = ramp(t, 1.2, 1.2, inOut), R = 430 * Math.pow(14, push);
  const lon0 = lerp(-95, place[0], ramp(t, 0, 2.2, inOut)), lat0 = lerp(30, place[1] - 2, ramp(t, 0, 2.2, inOut));
  const cx = W / 2, cy = lerp(H / 2, H / 2 + R * 0.04, push);
  const fade = ramp(t, 1.75, 0.45, inOut);
  const dive = ramp(t, 1.8, 2.2, inOut), dist = 230 * Math.pow(140 / 230, dive);
  const cam = { target: [pxk + 8 * dive, 0, pzk - 6 * dive] as [number, number, number], dist, yaw: lerp(0, 18, dive) + 0.6 * t, pitch: lerp(86, 46, dive), fov: 34 };
  const view = viewOf(cam), sun = sunDir(235, 20);
  const nameOn = ramp(t, 3.7, 0.45);
  const P = (lon: number, lat: number) => { const [x, z] = geo(f, lon, lat); return ground(view, f, EX, x, z); };
  const [sx, sy] = P(place[0], place[1]);
  return (
    <AbsoluteFill style={{ background: '#03070c' }}>
      {fade > 0 && <AbsoluteFill style={{ opacity: fade }}><Relief field={f} view={view} exag={EX} sun={sun} fog={FOG} fogNear={dist * 1.2} fogFar={dist * 3.2} layers={[{ kind: 'surface', land: LAND, sea: SEA }]} /></AbsoluteFill>}
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <GlowDefs id="od-g" />
        {fade < 1 && <g opacity={1 - fade}><Globe lon0={lon0} lat0={lat0} r={R} cx={cx} cy={cy} t={t} place={place} ring={t > 0.2 ? ((t - 0.2) / 1.1) % 1 : 0} /></g>}
        {fade > 0.5 && <g opacity={nameOn}>
          <circle cx={sx} cy={sy} r={12} fill={C.core} filter="url(#od-g)" />
          {[0, 0.5].map((k) => { const u = ((t * 0.8 + k) % 1); return <circle key={k} cx={sx} cy={sy} r={16 + 50 * u} fill="none" stroke={C.core} strokeWidth={6} opacity={(1 - u) * 0.8} />; })}
          {/* a short name sits on one line beside the pin; a long one takes two lines growing up, not a shrunken single line */}
          {fit(title, 64, 700, 0.62) >= 46 ? <Beside x={sx} y={sy} side="ne" text={title.toUpperCase()} size={fit(title, 64, 700, 0.62)} color="#f3efe6" track={0.12} />
            : <><Beside x={sx} y={sy} side="ne" text="" size={56} color="#f3efe6" />
              <FitLines text={title.toUpperCase()} x={sx + 50} y={sy - 30 + 20} size={56} maxW={860} minK={0.75} family={COND} weight={600} fill="#f3efe6" /></>}
          <text x={sx + 52} y={sy - 30 + 74} fontFamily={COND} fontWeight={500} fontSize={44} letterSpacing={solid(label, '0.2em')} fill={C.seaType}>{label}</text>
        </g>}
        {fade > 0.5 && <>
          {(() => { const [x, y] = P(-123.12, 49.28); return <Beside x={x} y={y} side="e" text="Vancouver" size={44} color="#f3efe6" dot="#f3efe6" op={ramp(t, 3.3, 0.4) * 0.95} />; })()}
          {(() => { const [x, y] = P(-123.94, 49.17); return <Beside x={x} y={y} side="w" text="Nanaimo" size={44} color="#f3efe6" dot="#f3efe6" op={ramp(t, 3.5, 0.4) * 0.95} />; })()}
        </>}
        {fade > 0.5 && <Credit text={`RELIEF ${f.credit.toUpperCase()} · VERTICAL ×${EX}`} />}
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- line-ignites

const valley = (f: Field) => traceValley(f, [0.40, 0.17], [0.73, 0.77]);
const offsetLine = (pts: Array<[number, number]>, o: number) => pts.map((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], r = pts[Math.max(0, i - 1)], dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1; return [p[0] - (dz / l) * o, p[1] + (dx / l) * o] as [number, number]; });

const LineIgnites: React.FC<SceneProps> = ({ palette, at = 0, title = 'Fault valley', label = 'TRACED FROM ELEVATION', values }) => {
  const t = useT(at); usePalette(MAP_STORY, palette);
  const f = jacks(), route = valley(f), Ls = lengths(route), total = Ls[Ls.length - 1];
  const run = ramp(t, 0.5, 3.4, (u) => clamp(u)), headD = total * run, drawn = upTo(route, headD), head = drawn[drawn.length - 1];
  // the camera rides low beside the head, aimed just ahead of it, slowing as the head reaches the end
  const ahead = upTo(route, Math.min(total, headD + 2.5)), aim = ahead[ahead.length - 1];
  const settle = ramp(t, 3.6, 1.4, inOut);
  const mid = route[Math.floor(route.length * 0.62)];
  const tx = lerp(lerp(head[0], aim[0], 0.5), mid[0], settle), tz = lerp(lerp(head[1], aim[1], 0.5), mid[1], settle);
  const cam = { target: [tx, (heightAt(f, tx, tz) / 1000) * EX, tz] as [number, number, number], dist: lerp(11, 24, settle), yaw: lerp(-62, -78, ramp(t, 0, 5, inOut)), pitch: lerp(24, 38, settle), fov: 36 };
  const view = viewOf(cam), sun = sunDir(120, 18);
  const pp = (pts: Array<[number, number]>, lift = 0.02) => pts.map(([x, z]) => ground(view, f, EX, x, z, lift, false));
  const lineD = pathOf(pp(drawn)), [hx, hy] = ground(view, f, EX, head[0], head[1], 0.02, false);
  const edges = ramp(t, 3.9, 0.9);
  const km = values?.[0] ?? Math.round(total);
  const endOn = ramp(t, 4.0, 0.35), [ex, ey] = ground(view, f, EX, route[route.length - 1][0], route[route.length - 1][1], 0.02, false);
  const [sx, sy] = ground(view, f, EX, route[0][0], route[0][1], 0.02, false);
  return (
    <AbsoluteFill style={{ background: FOG }}>
      <Relief field={f} view={view} exag={EX} sun={sun} fog={FOG} fogNear={cam.dist * 1.1} fogFar={cam.dist * 4.5} layers={[{ kind: 'surface', land: LAND, sea: null }]} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <GlowDefs id="li-g" />
        {edges > 0 && [-0.45, 0.45].map((o) => <path key={o} d={pathOf(pp(upTo(offsetLine(route, o), total * edges)))} fill="none" stroke={C.boundary} strokeWidth={4} strokeDasharray="16 12" opacity={0.85} />)}
        <circle cx={sx} cy={sy} r={14} fill={C.core} opacity={ramp(t, 0, 0.5)} filter="url(#li-g)" />
        {run > 0 && <DataLine d={lineD} id="li-g" w={9} />}
        {edges > 0 && [0.15, 0.45, 0.75].map((k) => { const d = ((k + (t - 3.9) * 0.08) % 1) * total, p = upTo(route, d), q = p[p.length - 1], [x, y] = ground(view, f, EX, q[0], q[1], 0.03, false); return <circle key={k} cx={x} cy={y} r={6} fill="#ffffff" opacity={edges * 0.9} />; })}
        {run > 0 && run < 1 && <><circle cx={hx} cy={hy} r={22} fill={C.core} opacity={0.5} filter="url(#li-g)" /><circle cx={hx} cy={hy} r={10} fill="#fff6e0" /></>}
        {endOn > 0 && <g opacity={endOn}><circle cx={ex} cy={ey} r={16} fill="none" stroke={C.core} strokeWidth={7} /><circle cx={ex} cy={ey} r={7} fill={C.core} /></g>}
        <g opacity={ramp(t, 3.9, 0.4)}><Scrim /></g>
        <g opacity={ramp(t, 4.1, 0.4)} transform={`translate(${110} ${170})`}>
          <text fontFamily={COND} fontWeight={600} fontSize={44} letterSpacing={solid(title.toUpperCase(), '0.16em')} fill={C.core}>{title.toUpperCase()}</text>
          <text y={118} fontFamily={COND} fontWeight={600} fontSize={120} fill="#f6f1e7">{km}<tspan fontSize={48} dx={14}>km</tspan></text>
          <text y={178} fontFamily={TEXT} fontSize={40} fill="#e8eef2" opacity={0.85}>{label.toLowerCase().replace(/^./, (c) => c.toUpperCase())}</text>
        </g>
        {/* the subject is the valley itself: once the line has landed, a section across it at the line's midpoint draws
            in under the reading, from the same elevation, so the viewer sees why the line runs where it does */}
        {(() => { const on = ramp(t, 4.4, 0.6, inOut); if (on <= 0) return null;
          const i = Math.floor(route.length * 0.55), m = route[i], q = route[Math.min(route.length - 1, i + 3)], r = route[Math.max(0, i - 3)];
          const dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, half = 2.5, N = 64;
          const hs = Array.from({ length: N + 1 }, (_, k) => { const o = lerp(-half, half, k / N); return heightAt(f, m[0] + nx * o, m[1] + nz * o); });
          const lo = Math.min(...hs), hi = Math.max(...hs), mid = hs[N / 2], ridge = Math.min(Math.max(...hs.slice(0, N / 2)), Math.max(...hs.slice(N / 2)));
          const pw = 560, ph = 150, X = (k: number) => 30 + (k / N) * (pw - 60), Y = (h: number) => 70 + ph - ((h - lo) / Math.max(1, hi - lo)) * ph;
          const shown = Math.round(N * on), line = hs.slice(0, shown + 1).map((h, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(h).toFixed(1)}`).join(' ');
          // the same section marked on the ground: a short bar across the line where the panel cuts
          const cut = Array.from({ length: 9 }, (_, k) => { const o = lerp(-half, half, k / 8) * on; return ground(view, f, EX, m[0] + nx * o, m[1] + nz * o, 0.04, false); });
          return <g>
            <path d={pathOf(cut)} fill="none" stroke={C.core} strokeWidth={5} opacity={on} filter="url(#li-g)" />
          <g transform="translate(110 440)">
            <rect width={pw} height={ph + 150} fill="#0b1218" opacity={0.72 * on} rx={6} />
            <text x={30} y={50} fontFamily={COND} fontWeight={600} fontSize={40} letterSpacing="0.12em" fill={C.core} opacity={on}>ACROSS THE VALLEY</text>
            {shown > 0 && <path d={`${line} L ${X(shown)} ${70 + ph} L ${X(0)} ${70 + ph} Z`} fill={C.landLight} opacity={0.18 * on} />}
            {shown > 0 && <path d={line} fill="none" stroke={C.landLight} strokeWidth={4} opacity={on} />}
            {on > 0.5 && <g opacity={ramp(t, 4.8, 0.3)}><line x1={X(N / 2)} x2={X(N / 2)} y1={Y(ridge)} y2={Y(mid)} stroke={C.core} strokeWidth={3} strokeDasharray="8 6" /><circle cx={X(N / 2)} cy={Y(mid)} r={9} fill={C.core} filter="url(#li-g)" />
              <text x={30} y={ph + 126} fontFamily={TEXT} fontSize={40} fill="#e8eef2" opacity={0.9}>{`floor ${Math.round(ridge - mid)} m below the ridges`}</text></g>}
          </g></g>; })()}
        <Credit text={`ELEVATION ${f.credit.toUpperCase()} · VERTICAL ×${EX} · LINE TRACED, SCHEMATIC`} />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- cut-open

const CutOpen: React.FC<SceneProps> = ({ palette, at = 0, title = 'Strait of Georgia', label = 'DEEPEST ON THIS LINE' }) => {
  const t = useT(at); usePalette(MAP_STORY, palette);
  const f = salish(), lat = 49.22, [, cutZ] = geo(f, -123.6, lat), [x0] = geo(f, -124.0, lat), [x1] = geo(f, -123.2, lat);
  const DX = 20; // the wall shows depth below sea level ×12 (stated on screen); heights above it keep ×3 like the ground
  // 0-1 s the cut line draws; 1-2 s the near side sweeps away; 1.1-3.2 s the camera cranes down; 2-3 s the wall
  // settles with the water line; 3.4-4.1 s the sounding drops and the depth lands.
  const mark = ramp(t, 0.1, 0.8, inOut), sweep = ramp(t, 1.0, 1.0, inOut), crane = ramp(t, 1.1, 2.1, inOut);
  const cutX = lerp(-1, f.kmX + 1, sweep), mx = (x0 + x1) / 2;
  const drift = ramp(t, 3.2, 4.0, inOut);
  const cam = { target: [mx, lerp(0, -0.8, crane), cutZ - 6 * (1 - crane)] as [number, number, number], dist: lerp(120, 62, crane) - 4 * drift, yaw: lerp(-10, 0, crane) + 4 * drift, pitch: lerp(44, 12, crane), fov: 34 };
  const view = viewOf(cam), sun = sunDir(200, 22);
  const N = 260, prof = Array.from({ length: N + 1 }, (_, i) => { const x = lerp(0, f.kmX, i / N); return [x, heightAt(f, x, cutZ)] as [number, number]; });
  let deepest = prof[0]; for (const p of prof) if (p[0] > x0 && p[0] < x1 && p[1] < deepest[1]) deepest = p;
  const yOf = (m: number) => (m >= 0 ? (m / 1000) * EX : (m / 1000) * DX);
  const base = yOf(deepest[1]) - 0.8, depthM = Math.round(-deepest[1]);
  const shown = prof.filter(([x]) => x <= cutX);
  const P = (x: number, y: number) => project(view, [x, y, cutZ]);
  const top = shown.map(([x, m]) => P(x, yOf(Math.max(0, m)))), floor = shown.map(([x, m]) => P(x, yOf(m)));
  const poly = (ps: Array<[number, number, number]>) => ps.map(([a2, b2], i) => `${i ? 'L' : 'M'}${a2.toFixed(1)} ${b2.toFixed(1)}`).join(' ') + 'Z';
  const wallD = shown.length > 1 ? poly([...floor, P(shown[shown.length - 1][0], base), P(shown[0][0], base)]) : '';
  const water: string[] = []; let run: Array<[number, number]> = [];
  const flush = () => { if (run.length > 1) water.push(poly([...run.map(([x]) => P(x, 0)), ...run.slice().reverse().map(([x, m]) => P(x, yOf(m)))])); run = []; };
  for (const p of shown) { if (p[1] < 0) run.push(p); else flush(); } flush();
  const settle = ramp(t, 2.0, 1.0), sound = ramp(t, 3.4, 0.6, inOut), depthOn = ramp(t, 3.9, 0.35);
  const [dx, dyTop] = P(deepest[0], 0), [, dyBot] = P(deepest[0], yOf(deepest[1]));
  const markLine = pathOf(Array.from({ length: 41 }, (_, i) => { const x = lerp(x0, lerp(x0, x1, mark), i / 40); return ground(view, f, EX, x, cutZ, 0.05); }));
  const ticks = [200, 400].filter((m) => m <= depthM + 20);
  return (
    <AbsoluteFill style={{ background: '#0b131a' }}>
      <Relief field={f} view={view} exag={EX} sun={sun} fog={'#1a2630'} bg="#0b131a" fogNear={cam.dist * 1.0} fogFar={cam.dist * 3.2} layers={[{ kind: 'surface', land: LAND, sea: SEA, cutZ, cutX }]} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="co-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a7457" /><stop offset="0.5" stopColor="#5a4a38" /><stop offset="1" stopColor="#241d17" /></linearGradient>
          <linearGradient id="co-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c7070" stopOpacity={0.96} /><stop offset="1" stopColor={C.seaDeep} stopOpacity={0.98} /></linearGradient>
        </defs>
        {sweep < 1 && mark > 0 && <path d={markLine} fill="none" stroke={C.boundary} strokeWidth={6} strokeDasharray="18 12" opacity={1 - sweep} />}
        {wallD && <g>
          <path d={wallD} fill="url(#co-rock)" />
          {water.map((d, i) => <path key={i} d={d} fill="url(#co-water)" />)}
          <path d={pathOf(floor)} fill="none" stroke="#f0e3c6" strokeWidth={4} opacity={0.85} />
          <path d={pathOf(top)} fill="none" stroke={C.boundary} strokeWidth={6} opacity={0.9 * settle} />
        </g>}
        {settle > 0 && <g opacity={settle}>
          {ticks.map((m) => { const [ax, ay] = P(deepest[0], yOf(-m)); return <g key={m}><line x1={ax - 22} x2={ax + 22} y1={ay} y2={ay} stroke={C.boundary} strokeWidth={6} /><text x={ax - 36} y={ay + 14} textAnchor="end" fontFamily={COND} fontWeight={500} fontSize={40} fill={C.boundary}>{`−${m} m`}</text></g>; })}
        </g>}
        {/* a ferry on the strait gives the depth a scale: it slows to a stop above the trench as the sounding drops */}
        {settle > 0 && (() => { const fx = lerp(x0 + (x1 - x0) * 0.04, deepest[0] + (x1 - x0) * 0.1, ramp(t, 1.8, 2.6, inOut)), [px, py] = P(fx, 0), k = 1.5, bob = 2 * Math.sin(t * 2.4);
          return <g opacity={settle} transform={`translate(${px} ${py + bob}) scale(${k})`}>
            <path d="M -70 -2 L 66 -2 L 54 14 L -60 14 Z" fill="#e9e2d2" />
            <rect x={-40} y={-20} width={70} height={18} rx={2} fill="#e9e2d2" />
            <rect x={-26} y={-34} width={36} height={14} rx={2} fill="#e9e2d2" />
            <rect x={-2} y={-46} width={8} height={12} fill={C.core} />
            {[-32, -18, -4, 10].map((wx) => <rect key={wx} x={wx} y={-15} width={8} height={6} fill="#24323a" />)}
            <path d="M -66 16 q 34 6 70 0 t 60 0" fill="none" stroke="#cfe3e3" strokeWidth={2} opacity={0.6} />
          </g>; })()}
        {sound > 0 && <g>
          <line x1={dx} y1={dyTop} x2={dx} y2={lerp(dyTop, dyBot, sound)} stroke={C.core} strokeWidth={8} strokeDasharray="16 10" />
          <circle cx={dx} cy={lerp(dyTop, dyBot, sound)} r={11} fill={C.core} />
          {/* once the sounding has landed the ferry keeps pinging: rings open on the bed and fade, one every 1.2 s */}
          {t > 4.1 && [0, 1, 2].map((i) => { const ph = ((t - 4.1) / 1.2 + i / 3) % 1; return <ellipse key={i} cx={dx} cy={dyBot} rx={18 + 90 * ph} ry={6 + 24 * ph} fill="none" stroke={C.core} strokeWidth={4} opacity={0.8 * (1 - ph)} />; })}
        </g>}
        <g opacity={depthOn} transform={`translate(${Math.min(W - 640, dx + 70)} ${Math.max(200, dyTop - 260)})`}>
          <text fontFamily={COND} fontWeight={600} fontSize={44} letterSpacing={solid(label, '0.16em')} fill={C.core}>{label}</text>
          <text y={116} fontFamily={COND} fontWeight={600} fontSize={116} fill="#f6f1e7">{depthM}<tspan fontSize={48} dx={14}>m</tspan></text>
          <text y={172} fontFamily={TEXT} fontSize={40} fill={C.seaType}>{title}</text>
        </g>
        <Credit text={`RELIEF ${f.credit.toUpperCase()} · CUT ALONG ${lat.toFixed(2)}° N · HEIGHT ×${EX} · DEPTH ×${DX}`} />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- pillars

/** A lit box standing on the ground: front, side and top faces in screen space. */
const Pillar: React.FC<{ view: View; x: number; z: number; y0: number; h: number; s: number }> = ({ view, x, z, y0, h, s }) => {
  const c = (dx: number, dy: number, dz: number) => project(view, [x + dx, y0 + dy, z + dz]);
  const poly = (ps: Array<[number, number, number]>) => ps.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join(' ') + 'Z';
  const front = poly([c(-s, 0, s), c(s, 0, s), c(s, h, s), c(-s, h, s)]), side = poly([c(s, 0, s), c(s, 0, -s), c(s, h, -s), c(s, h, s)]), top = poly([c(-s, h, s), c(s, h, s), c(s, h, -s), c(-s, h, -s)]);
  return <g><path d={side} fill="#b8641a" /><path d={front} fill="url(#pl-front)" /><path d={top} fill={C.core} /></g>;
};

const Pillars: React.FC<SceneProps> = ({ palette, at = 0, items = ['Victoria', 'Nanaimo', 'Vancouver'], values = [91867, 99863, 662248], label = 'PEOPLE · 2021 CENSUS', title = 'Three cities, one scale' }) => {
  const t = useT(at); usePalette(MAP_STORY, palette);
  const f = salish();
  const where: Record<string, [number, number]> = { Victoria: [-123.37, 48.43], Nanaimo: [-123.94, 49.17], Vancouver: [-123.12, 49.28], Seattle: [-122.33, 47.61] };
  const unit = 100000, slabH = 4.6;
  // order: smallest first; one slab per beat, at most three a second
  const order = items.map((n, i) => ({ n, v: values[i] ?? 0, i })).sort((a, b) => a.v - b.v);
  let k = 0; const starts = order.map((o) => { const s = k; k += Math.ceil(o.v / unit); return s; });
  const beat = 0.34, grow0 = 1.0;
  const swing = ramp(t, 0, 1.0, inOut);
  const cam = { target: [geo(f, -123.5, 48.78)[0], 12, geo(f, -123.5, 48.78)[1]] as [number, number, number], dist: lerp(230, 185, swing) - 4 * ramp(t, 1, 4, (u) => clamp(u)), yaw: lerp(-25, 0, swing) + 6 * ramp(t, 1.0, 6.0, inOut), pitch: lerp(38, 15, swing), fov: 34 };
  const view = viewOf(cam), sun = sunDir(215, 20);
  const landed = grow0 + k * beat;
  return (
    <AbsoluteFill style={{ background: FOG }}>
      <Relief field={f} view={view} exag={EX} sun={sun} fog={FOG} fogNear={cam.dist * 0.9} fogFar={cam.dist * 2.6} layers={[{ kind: 'surface', land: LAND, sea: SEA, dim: 0.78 }]} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <defs><linearGradient id="pl-front" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#e07a1a" /><stop offset="1" stopColor={C.data} /></linearGradient><filter id="pl-g"><feGaussianBlur stdDeviation="10" /></filter></defs>
        {order.slice().sort((a, b) => geo(f, ...where[a.n] ?? [-123, 49])[1] - geo(f, ...where[b.n] ?? [-123, 49])[1]).map((o) => {
          const j = order.indexOf(o), [x, z] = geo(f, ...(where[o.n] ?? [-123.5, 49])), y0 = (Math.max(0, heightAt(f, x, z)) / 1000) * EX;
          const slabs = (t - grow0 - starts[j] * beat) / beat, full = o.v / unit, shown = clamp(slabs, 0, full);
          const whole = Math.floor(shown), part = shown - whole, settle = easeOut(clamp(part / 0.6));
          const hh = (whole + (whole < Math.floor(full) || shown >= full ? settle * (shown >= full ? full - whole : 1) : settle)) * slabH;
          const [bx, by] = project(view, [x, y0, z]), [tx, ty] = project(view, [x, y0 + Math.max(hh, 0.01), z]);
          const vOn = ramp(t, landed + 0.05, 0.35);
          // the number clears the box's whole top face, the name clears its front edge
          const topY = Math.min(...[-4.5, 4.5].flatMap((dx) => [-4.5, 4.5].map((dz) => project(view, [x + dx, y0 + Math.max(hh, 0.01), z + dz])[1]))), [, frontY] = project(view, [x, y0, z + 4.5]);
          return <g key={o.n}>
            <ellipse cx={bx} cy={by} rx={42} ry={12} fill={C.data} opacity={0.45} filter="url(#pl-g)" />
            {hh > 0 && <Pillar view={view} x={x} z={z} y0={y0} h={hh} s={4.5} />}
            {Array.from({ length: Math.min(whole, Math.floor(full)) }, (_, s) => { const [lx1, ly] = project(view, [x - 4.5, y0 + (s + 1) * slabH, z + 4.5]), [lx2] = project(view, [x + 4.5, y0 + (s + 1) * slabH, z + 4.5]); return <line key={s} x1={lx1} x2={lx2} y1={ly} y2={ly} stroke="#7a3d0c" strokeWidth={3} opacity={0.7} />; })}
            {/* a pillar tall enough to reach the title block takes its number beside its top instead of above it */}
            {(() => { const high = topY - 22 < 290; return <text x={high ? tx + 56 : tx} y={high ? Math.max(topY + 60, 300) : topY - 22} textAnchor={high ? 'start' : 'middle'} fontFamily={COND} fontWeight={600} fontSize={64} fill="#fff5e4" stroke="#14202a" strokeWidth={8} paintOrder="stroke" opacity={vOn}>{o.v.toLocaleString('en-US')}</text>; })()}
            <text x={bx} y={Math.max(by, frontY) + 56} textAnchor="middle" fontFamily={COND} fontWeight={600} fontSize={44} letterSpacing={solid(o.n, '0.06em')} fill="#f3efe6" stroke="#14202a" strokeWidth={8} paintOrder="stroke" opacity={ramp(t, 0.8 + j * 0.2, 0.4)}>{o.n}</text>
          </g>;
        })}
        <Scrim h={420} op={0.6} />
        <g opacity={ramp(t, 0.3, 0.5)} transform="translate(110 150)">
          <text fontFamily={COND} fontWeight={600} fontSize={56} letterSpacing={solid(title, '0.06em')} fill="#f6f1e7">{title}</text>
          <text y={62} fontFamily={COND} fontWeight={500} fontSize={40} letterSpacing={solid(`${label} · ONE SLAB = ${unit.toLocaleString('en-US')}`, '0.12em')} fill={C.core}>{`${label} · ONE SLAB = ${unit.toLocaleString('en-US')}`}</text>
        </g>
        <Credit text={`RELIEF ${f.credit.toUpperCase()} · VERTICAL ×${EX} · STATISTICS CANADA`} />
      </svg>
    </AbsoluteFill>
  );
};


// ---------------------------------------------------------------- the India board: route-draw and region-fill
// India from Natural Earth (public domain, India's own outline), laid as a lit board on the same dark sea and tilted
// toward the horizon like the relief scenes: no invented terrain, only the real boundaries, a pale shallow-water rim on
// the coast and a soft shadow under the land. The data layer (the route, the filled states) is the only thing that
// glows; type is a 2D overlay placed through the board's camera, beside what it names.
const CITIES: Record<string, [number, number]> = { Delhi: [77.21, 28.61], Mumbai: [72.88, 19.08], Hyderabad: [78.48, 17.39], Bengaluru: [77.59, 12.97], Chennai: [80.27, 13.08], Kolkata: [88.36, 22.57], Pune: [73.86, 18.52] };
const PERS = 1600;
type Board = { cx: number; cy: number; z: number; tilt: number };
/** Where a point of the board (screen units before the tilt) lands on screen, matching the CSS transform below. */
const onBoard = (b: Board, x: number, y: number): [number, number] => {
  const dx = (x - b.cx) * b.z, dy = (y - b.cy) * b.z, a = b.tilt * RAD, f = PERS / (PERS - dy * Math.sin(a));
  return [W / 2 + dx * f, H / 2 + dy * Math.cos(a) * f];
};
const IndiaBoard: React.FC<{ b: Board; ox: number; oy: number; s: number; children?: React.ReactNode; fill?: (id: string) => string | null }> = ({ b, ox, oy, s, children, fill }) => {
  const map = MAPS.india;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 70%, ${C.seaShallow} 0%, ${C.seaDeep} 62%, #081620 100%)`, perspective: `${PERS}px`, perspectiveOrigin: '50% 50%' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: `${W / 2}px ${H / 2}px`, transform: `rotateX(${b.tilt}deg) scale(${b.z}) translate(${W / 2 - b.cx}px, ${H / 2 - b.cy}px)` }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <defs>
            <linearGradient id="ib-land" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor={LAND[2]} /><stop offset="1" stopColor="#cdb487" /></linearGradient>
            <filter id="ib-shadow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="14" /></filter>
            <GlowDefs id="ib-glow" />
          </defs>
          <g transform={`translate(${ox} ${oy}) scale(${s})`}>
            {map.context.map((c) => <path key={c.id} d={c.d} fill={LAND[0]} opacity={0.55} stroke={C.seaType} strokeOpacity={0.25} strokeWidth={1.5 / s} />)}
            {map.outline && <path d={map.outline} fill="#000" opacity={0.45} transform={`translate(${6 / s * 1.5} ${14 / s * 1.5})`} filter="url(#ib-shadow)" />}
            {map.outline && <path d={map.outline} fill="none" stroke={C.seaType} strokeOpacity={0.3} strokeWidth={16 / s} strokeLinejoin="round" />}
            {map.regions.map((r) => { const f = fill?.(r.id); return <path key={r.id} d={r.d} fill={f ?? 'url(#ib-land)'} stroke={C.landInk} strokeOpacity={f ? 0.8 : 0.3} strokeWidth={(f ? 2.2 : 1.3) / s} strokeLinejoin="round" />; })}
            {map.outline && <path d={map.outline} fill="none" stroke={C.landInk} strokeWidth={3 / s} strokeLinejoin="round" />}
          </g>
          {children}
        </svg>
      </div>
      <AbsoluteFill style={{ background: `linear-gradient(to bottom, ${FOG} 0%, rgba(42,54,64,0) 26%)` }} />
    </AbsoluteFill>
  );
};
const BOARD_CREDIT = "BOUNDARIES NATURAL EARTH · INDIA'S OUTLINE";

const RouteDraw: React.FC<SceneProps> = ({ palette, at = 0, items = ['Delhi', 'Hyderabad', 'Bengaluru', 'Chennai'], title = 'The route' }) => {
  const t = useT(at); usePalette(MAP_STORY, palette);
  const map = MAPS.india, [, , vw, vh] = map.viewBox;
  const s = (H * 0.92) / vh, ox = W * 0.66 - (vw * s) / 2, oy = H * 0.05;
  const pts = items.map((c) => { const ll = CITIES[c] ?? [78, 20]; const [x, y] = projectMap(map, ll[0], ll[1]); return [ox + x * s, oy + y * s] as [number, number]; });
  const legs = Math.max(1, pts.length - 1), per = 1.2, u = clamp((t - 0.6) / (legs * per));
  const k = Math.min(legs - 1, Math.floor(u * legs)), f = u * legs - k;
  const head: [number, number] = pts.length < 2 ? pts[0] : u >= 1 ? pts[legs] : [lerp(pts[k][0], pts[k + 1][0], inOut(f)), lerp(pts[k][1], pts[k + 1][1], inOut(f))];
  let d = `M ${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i <= Math.min(legs, k + (u >= 1 ? 1 : 0)); i++) d += ` L ${pts[i][0]} ${pts[i][1]}`; d += ` L ${head[0]} ${head[1]}`;
  // the board settles from a steeper, closer view and the camera leans after the head of the route
  const settle = ramp(t, 0, 2.2, inOut);
  const b: Board = { cx: lerp(W * 0.6, head[0], 0.3), cy: lerp(H / 2, head[1], 0.35) + 40, z: lerp(1.32, 1.18, settle) + 0.04 * ramp(t, 2, 4), tilt: lerp(36, 26, settle) };
  return (
    <AbsoluteFill>
      <IndiaBoard b={b} ox={ox} oy={oy} s={s}>
        <DataLine d={d} id="ib-glow" w={9} op={ramp(t, 0.5, 0.3)} />
        {pts.map(([x, y], i) => { const on = i === 0 ? ramp(t, 0.2, 0.3) : ramp(t, 0.6 + i * per - 0.05, 0.3);
          return <g key={i} opacity={on}><circle cx={x} cy={y} r={13} fill={C.core} stroke={C.landInk} strokeWidth={4} /><circle cx={x} cy={y} r={26 * on} fill="none" stroke={C.landInk} strokeWidth={3} /></g>; })}
        <circle cx={head[0]} cy={head[1]} r={16} fill={C.core} opacity={ramp(t, 0.5, 0.3)} />
        {/* the finished route stays live: a bright pulse runs it end to end, and each stop's ring breathes as it passes */}
        {u >= 1 && pts.length > 1 && (() => { const L = pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0) || 1, ph = ((t - 0.6 - legs * per) * 0.45) % 1;
          let rem = ph * L, j = 0; while (j < legs - 1 && rem > Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1])) { rem -= Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]); j++; }
          const sl = Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]) || 1, q = Math.min(1, rem / sl), px = lerp(pts[j][0], pts[j + 1][0], q), py = lerp(pts[j][1], pts[j + 1][1], q);
          return <g filter="url(#ib-glow)"><circle cx={px} cy={py} r={12} fill={C.core} />{pts.map(([x, y], i) => { const near = Math.max(0, 1 - Math.hypot(px - x, py - y) / 120); return <circle key={i} cx={x} cy={y} r={26 + 16 * near} fill="none" stroke={C.data} strokeWidth={4} opacity={near} />; })}</g>; })()}
      </IndiaBoard>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {pts.map(([x, y], i) => { const on = i === 0 ? ramp(t, 0.2, 0.3) : ramp(t, 0.6 + i * per - 0.05, 0.3), [sx, sy] = onBoard(b, x, y);
          const left = pts.some(([qx, qy], j) => j !== i && qx > x && qx - x < 300 && Math.abs(qy - y) < 70);
          // a light name with a dark halo reads on the land and on the sea alike
          return <text key={i} x={left ? sx - 40 : sx + 40} y={sy + 17} textAnchor={left ? 'end' : 'start'} fontFamily={COND} fontWeight={700} fontSize={50} letterSpacing={solid(items[i], '0.04em')} fill="#fff5e4" stroke="#14202a" strokeWidth={9} strokeLinejoin="round" paintOrder="stroke" opacity={on}>{items[i]}</text>; })}
        <Scrim h={360} op={0.55} />
        {(() => { const ft = fitTitle(title, 64, 600, { family: COND, weight: 600 }, 0.7);
          return <g opacity={ramp(t, 0.2, 0.5)} transform="translate(110 150)">
            {ft.lines.map((l, i) => <text key={i} y={i * ft.size * 1.1} fontFamily={COND} fontWeight={600} fontSize={ft.size} letterSpacing={solid(l, '0.06em')} fill="#f6f1e7">{l}</text>)}
            <text y={(ft.lines.length - 1) * ft.size * 1.1 + 62} fontFamily={COND} fontWeight={500} fontSize={40} letterSpacing="0.12em" fill={C.core}>{`ROUTE · ${pts.length} STOPS`}</text>
          </g>; })()}
        <Credit text={BOARD_CREDIT} />
      </svg>
    </AbsoluteFill>
  );
};

const RegionFill: React.FC<SceneProps> = ({ palette, at = 0, items = ['IN-TG', 'IN-AP', 'IN-KA', 'IN-TN', 'IN-KL'], values = [5, 4, 9, 8, 3], title = 'Southern states', label = 'per state' }) => {
  const t = useT(at); usePalette(MAP_STORY, palette);
  const map = MAPS.india, [, , vw, vh] = map.viewBox;
  const s = (H * 0.92) / vh, ox = W * 0.66 - (vw * s) / 2, oy = H * 0.04;
  const max = Math.max(...values, 1);
  const boxes = items.map((id) => map.regions.find((r) => r.id === id)).filter((r): r is NonNullable<typeof r> => !!r);
  const mx = boxes.reduce((a, r) => a + r.bbox[0] + r.bbox[2] / 2, 0) / Math.max(1, boxes.length), my = boxes.reduce((a, r) => a + r.bbox[1] + r.bbox[3] / 2, 0) / Math.max(1, boxes.length);
  // the camera pushes toward the named states and the board tips toward the horizon as it does
  const push = ramp(t, 0.2, 1.6, inOut);
  const b: Board = { cx: lerp(W * 0.58, ox + mx * s - 120, push), cy: lerp(H / 2, oy + my * s + 60, push), z: lerp(1.0, 1.6, push) + 0.03 * ramp(t, 2, 4), tilt: lerp(18, 32, push) };
  const share = (i: number) => (values[i] ?? 0) / max, on = (i: number) => ramp(t, 1.2 + i * 0.45, 0.4);
  const mix = (v: number) => `color-mix(in srgb, ${C.data} ${Math.round(30 + 70 * v)}%, ${LAND[2]})`;
  // after the last state fills, a highlight walks the list in order (state edge and bar together), 0.8 s each
  const filled = 1.2 + boxes.length * 0.45 + 0.3, focus = (i: number) => { if (t < filled || !boxes.length) return 0; const ph = ((t - filled) / 0.8) % boxes.length; return Math.max(0, 1 - Math.abs(ph - i - 0.5) * 1.6); };
  return (
    <AbsoluteFill>
      <IndiaBoard b={b} ox={ox} oy={oy} s={s} fill={(id) => { const i = items.indexOf(id); return i < 0 || on(i) <= 0 ? null : mix(share(i) * on(i)); }}>
        <g transform={`translate(${ox} ${oy}) scale(${s})`} filter="url(#ib-glow)">
          {boxes.map((r, i) => <path key={r.id} d={r.d} fill="none" stroke={C.data} strokeWidth={(3 + 4 * focus(i)) / s} opacity={on(i) * (0.4 + 0.6 * Math.max(share(i), focus(i)))} />)}
        </g>
      </IndiaBoard>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {boxes.map((r, i) => { const [sx, sy] = onBoard(b, ox + r.label[0] * s, oy + r.label[1] * s);
          return <text key={r.id} x={sx} y={sy + 18} textAnchor="middle" fontFamily={COND} fontWeight={700} fontSize={54} fill={C.landInk} stroke="#f6ead2" strokeWidth={6} paintOrder="stroke" opacity={ramp(t, 1.4 + i * 0.45, 0.3)}>{values[i]}</text>; })}
        <defs><linearGradient id="rf-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0b1218" stopOpacity={0.75} /><stop offset="1" stopColor="#0b1218" stopOpacity={0} /></linearGradient></defs>
        <rect width={820} height={H} fill="url(#rf-side)" />
        {(() => { const ft = fitTitle(title, 64, 640, { family: COND, weight: 600 }, 0.7), y0 = 150 + (ft.lines.length - 1) * ft.size * 1.1;
          return <g transform="translate(110 150)">
            {ft.lines.map((l, i) => <text key={i} y={i * ft.size * 1.1} fontFamily={COND} fontWeight={600} fontSize={ft.size} letterSpacing={solid(l, '0.06em')} fill="#f6f1e7" opacity={ramp(t, 0.2, 0.5)}>{l}</text>)}
            <text y={y0 - 150 + 62} fontFamily={COND} fontWeight={500} fontSize={40} letterSpacing={solid(label, '0.12em')} fill={C.core} opacity={ramp(t, 0.4, 0.5)}>{label.toUpperCase()}</text>
            {boxes.map((r, i) => { const y = y0 - 150 + 170 + i * 118, nm = Math.max(40, fit(r.name.en, 44, 560));
              return <g key={r.id} opacity={on(i)}>
                <text x={0} y={y - 14} fontFamily={COND} fontWeight={600} fontSize={nm} fill="#f3efe6">{r.name.en}</text>
                <path d={`M 0 ${y} h ${380 * share(i) * on(i)} v 44 h ${-380 * share(i) * on(i)} Z`} fill={C.data} />
                {focus(i) > 0 && <path d={`M -6 ${y - 6} h ${380 * share(i) + 12} v 56 h ${-380 * share(i) - 12} Z`} fill="none" stroke={C.core} strokeWidth={4} opacity={focus(i)} />}
                <text x={380 * share(i) * on(i) + 18} y={y + 38} fontFamily={COND} fontWeight={700} fontSize={46} fill={C.core}>{values[i]}</text></g>; })}
          </g>; })()}
        <Credit text={BOARD_CREDIT} />
      </svg>
    </AbsoluteFill>
  );
};

export const MAP_STORY_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'map-story/route-draw': RouteDraw,
  'map-story/region-fill': RegionFill,
  'map-story/orbit-dive': OrbitDive,
  'map-story/line-ignites': LineIgnites,
  'map-story/cut-open': CutOpen,
  'map-story/pillars': Pillars,
};
