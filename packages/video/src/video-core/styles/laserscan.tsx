// 3D Scan signature scenes on a real elevation survey (the USGS 3″ grid around the Jacksboro Fault, Tennessee): every
// point is one measured sample, drawn where it was measured. A scan line turns a shaded-relief sheet into points
// (photo-to-points), a cutting plane steps down by height until only the fault valley is left (canopy-peel), a front
// condenses the points into lit stone where the summits are found (condense), and a plane across the valley draws its
// real profile with a dimensioned chart beside it (section-cut). Dark, quiet and exact: one cool front light, one red
// for the find and its measurement.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, FitLines, clamp, fitTitle, inOut, lerp, ramp, useT, usePalette, type SceneProps } from './shared.tsx';
import { LASER_SCAN } from './inside.tsx';
import { JACKSBORO } from './data/relief.ts';
import { Relief, fieldOf, ground, heightAt, pathOf, project, sunDir, traceValley, upTo, lengths, viewOf, type Field, type Layer } from './relief.tsx';
import { TEXT } from './type.ts';

const INDIC = '"Noto Sans Telugu", "Noto Sans Devanagari"';
const COND = `"Space Grotesk", ${INDIC}, "Inter", sans-serif`;
const MONO = `"Space Mono", ${INDIC}, monospace`;
const C = { void: '#05080a', low: '#2b5a4a', mid: '#6fb08e', high: '#dcefd6', ground: '#c6b28c', front: '#d6fff1', surface: '#bcb4a6', accent: '#e5484d', ink: '#e6efe9', dim: '#8aa39a' };
const RAMP = [C.low, C.mid, C.high];
const EX = 2;
const field = () => fieldOf(JACKSBORO, 1);
const valleyOf = (f: Field) => traceValley(f, [0.40, 0.17], [0.73, 0.77]);

/** The corner instrument block: place, dataset and point count, exaggeration; at most three lines, never moves. */
const Instruments: React.FC<{ f: Field; lines?: string[]; op?: number }> = ({ f, lines, op = 1 }) => {
  const n = (f.w * f.h).toLocaleString('en-US');
  const L = lines ?? [`JACKSBORO FAULT, TN  36.59°N 84.25°W`, `USGS 3″ ELEVATION · ${n} PTS`, `HEIGHT ×${EX}`];
  return <g opacity={op} fontFamily={MONO} fontSize={40} fill={C.ink}>{L.slice(0, 3).map((l, i) => <text key={i} x={110} y={128 + i * 54} opacity={i === 2 ? 0.7 : 0.92}>{l}</text>)}</g>;
};
const Credit: React.FC = () => <text x={W - 110} y={H - 60} textAnchor="end" fontFamily={MONO} fontSize={40} fill={C.dim} stroke={C.void} strokeWidth={10} paintOrder="stroke" opacity={0.9}>USGS ELEVATION · PUBLIC DOMAIN</text>;
const Defs: React.FC = () => (
  <defs>
    <filter id="ls-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
  </defs>
);
/** A reading in the right third: label above, the figure large. */
/** A reading: label, big value with its unit, and a sub-line, each fitted to `w`. A unit too long to sit beside the
 *  value takes its own line under it (`readingRows` says how many rows the reading needs, for its plate). */
const unitWraps = (value: string, unit = '', w = 560) => fitTitle(value, 116, w, { family: COND, weight: 600 }).lines.length > 1 || (value.length * 0.5 * 116 + 12 + unit.length * 0.52 * 52) > w;
const readingRows = (value: string, unit?: string, sub?: string, w = 560) => (unit && unitWraps(value, unit, w) ? 1 : 0) + (sub ? 1 : 0);
const Reading: React.FC<{ x: number; y: number; label: string; value: string; unit?: string; op: number; sub?: string; w?: number }> = ({ x, y, label, value, unit, op, sub, w = 560 }) => {
  const own = !!unit && unitWraps(value, unit, w);
  return <g opacity={op} transform={`translate(${x} ${y}) scale(${lerp(0.92, 1, op)})`}>
    <FitLines text={label} x={0} y={0} size={44} maxW={w} family={COND} weight={600} spacing={5.3} fill={C.accent} />
    <text y={118} fontFamily={COND} fontWeight={600} fontSize={116} fill={C.ink}>{value}{unit && !own && <tspan fontSize={52} dx={12}>{unit}</tspan>}</text>
    {own && <FitLines text={unit!} x={0} y={180} size={52} maxW={w} family={COND} weight={600} fill={C.ink} />}
    {sub && <FitLines text={sub} x={0} y={own ? 236 : 174} size={40} maxW={w} family={TEXT} minK={1} up={false} fill={C.dim} />}
  </g>;
};

// ---------------------------------------------------------------- photo-to-points

const PhotoToPoints: React.FC<SceneProps> = ({ palette, at = 0, label = 'SHADED RELIEF → POINTS' }) => {
  const t = useT(at); usePalette(LASER_SCAN, palette);
  const f = field(), cx = f.kmX * 0.55, cz = f.kmZ * 0.5;
  // 0-1.2 s the relief sheet straight down with a slow push; 1.2-3.2 s a scan line crosses it, leaving points behind;
  // 2.9-4.4 s the camera cranes down to a low oblique so the points stand up; hold.
  const scan = ramp(t, 1.2, 2.0, (u) => clamp(u)), crane = ramp(t, 2.9, 1.5, inOut);
  const frontX = lerp(-0.5, f.kmX + 0.5, scan);
  const cam = { target: [cx, 0.5, cz] as [number, number, number], dist: lerp(lerp(29, 26.5, ramp(t, 0, 2.9, inOut)), 22, crane), yaw: lerp(lerp(4, 0, ramp(t, 0, 2.9, inOut)), -28, crane) - 6 * ramp(t, 4.4, 1.2, inOut), pitch: lerp(89.6, 32, crane), fov: 34 };
  const view = viewOf(cam), sun = sunDir(315, 35);
  const layers: Layer[] = [
    { kind: 'surface', grey: 1, axis: [-1, 0], front: -frontX, land: ['#6d6d6d', '#a7a7a7', '#e2e2e2'] },
    { kind: 'points', ramp: RAMP, axis: [1, 0], front: frontX, band: 0.9, ahead: 0, size: 120, frontColor: C.front },
  ];
  const fl = (z: number) => project(view, [frontX, (heightAt(f, frontX, z) / 1000) * EX + 0.05, z]);
  const seam = pathOf(Array.from({ length: 40 }, (_, i) => fl((i / 39) * f.kmZ)));
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <Relief field={f} view={view} exag={EX} sun={sun} fog={C.void} fogNear={cam.dist * 1.6} fogFar={cam.dist * 4} layers={layers} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Defs />
        {scan > 0 && scan < 1 && <path d={seam} fill="none" stroke={C.front} strokeWidth={6} filter="url(#ls-glow)" />}
        <Instruments f={f} />
        <g opacity={ramp(t, 3.9, 0.4)}><Reading x={W - 760} y={H - 330} label="FIRST SIGHT OF HEIGHT" value={`${Math.round(f.max - f.min)}`} unit="m" sub="lowest to highest sample" op={1} /></g>
        <text x={110} y={H - 110} fontFamily={MONO} fontSize={40} fill={C.front} opacity={1 - ramp(t, 3.0, 0.5)}>{label}</text>
        <Credit />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- canopy-peel (height peel)

const CanopyPeel: React.FC<SceneProps> = ({ palette, at = 0, title = 'Fault valley', label = 'TRACED' }) => {
  const t = useT(at); usePalette(LASER_SCAN, palette);
  const f = field(), route = valleyOf(f), Ls = lengths(route), total = Ls[Ls.length - 1];
  // 1-4 s a plane steps down by height in six beats (0.5 s each), the samples above it lifting away; the plane stops
  // just above the valley floor; 4.1-5 s the valley it leaves lights up along its length and its name lands.
  const top = f.max, stop = 560, step = clamp(Math.floor((t - 1) / 0.5) + 1, 0, 6), sub = clamp(((t - 1) % 0.5) / 0.18);
  const plane = t < 1 ? top + 20 : lerp(top - ((top - stop) * (step - 1)) / 6, top - ((top - stop) * step) / 6, inOut(sub));
  const cam = { target: [f.kmX * 0.56, 0.5, f.kmZ * 0.5] as [number, number, number], dist: 27 - 2.5 * ramp(t, 0, 5, inOut), yaw: lerp(-42, -24, ramp(t, 0, 5, inOut)), pitch: lerp(39, 34, ramp(t, 0, 5, inOut)), fov: 34 };
  const view = viewOf(cam), sun = sunDir(315, 35);
  const lit = ramp(t, 4.1, 0.8, (u) => clamp(u)), part = upTo(route, total * lit);
  const ruler = (m: number) => lerp(H - 170, 250, (m - f.min) / (top - f.min));
  const mid = route[Math.floor(route.length * 0.55)], [nx, ny] = ground(view, f, EX, mid[0], mid[1], 0.05, false);
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <Relief field={f} view={view} exag={EX} sun={sun} fog={C.void} fogNear={cam.dist * 1.2} fogFar={cam.dist * 3.4} layers={[{ kind: 'points', ramp: RAMP, peel: plane, size: 62, frontColor: C.front }]} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Defs />
        <g>
          <line x1={W - 150} x2={W - 150} y1={250} y2={H - 170} stroke={C.dim} strokeWidth={6} />
          {[400, 600, 800, 1000].filter((m) => Math.abs(ruler(m) - ruler(Math.min(plane, top))) > 60).map((m) => <g key={m}><line x1={W - 170} x2={W - 150} y1={ruler(m)} y2={ruler(m)} stroke={C.dim} strokeWidth={6} /><text x={W - 184} y={ruler(m) + 14} textAnchor="end" fontFamily={MONO} fontSize={40} fill={C.dim}>{m}</text></g>)}
          {/* a filled bar, not a line: a flat line under the glow filter has no box and drew nothing */}
          <rect x={W - 210} width={90} y={ruler(Math.min(plane, top)) - 4} height={8} rx={4} fill={C.front} filter="url(#ls-glow)" />
          <text x={W - 110} y={ruler(Math.min(plane, top)) - 22} textAnchor="end" fontFamily={MONO} fontSize={40} fill={C.front}>{`${Math.round(Math.min(plane, top))} m`}</text>
        </g>
        {lit > 0 && <path d={pathOf(part.map(([x, z]) => ground(view, f, EX, x, z, 0.04, false)))} fill="none" stroke={C.accent} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />}
        <g opacity={ramp(t, 4.5, 0.35)}>
          <line x1={nx + 14} y1={ny - 8} x2={nx + 90} y2={ny - 70} stroke={C.accent} strokeWidth={8} />
          {/* the callout fits the space right of its leader; a long name takes two lines, the note goes under it */}
          {(() => { const room = W - (nx + 104) - 70, ft = fitTitle(title, 52, room, { family: COND, weight: 600 }, 0.8), note = `(${label.toLowerCase()})`, fn = fitTitle(note, 44, room, { family: COND, weight: 600 }, 0.8), one = ft.lines.length === 1 && fn.lines.length === 1 && [...title].length + [...note].length < 26;
            return one ? <text x={nx + 104} y={ny - 70} fontFamily={COND} fontWeight={600} fontSize={52} fill={C.ink}>{title}<tspan fontSize={44} fill={C.accent} dx={14}>{note}</tspan></text>
              : <g>{ft.lines.map((l, i) => <text key={`t${i}`} x={nx + 104} y={ny - 70 - (ft.lines.length - 1 - i) * ft.size * 1.05} fontFamily={COND} fontWeight={600} fontSize={ft.size} fill={C.ink}>{l}</text>)}
                  {fn.lines.map((l, i) => <text key={`n${i}`} x={nx + 104} y={ny - 70 + (i + 1) * fn.size * 1.1} fontFamily={COND} fontWeight={600} fontSize={fn.size} fill={C.accent}>{l}</text>)}</g>; })()}
        </g>
        <Instruments f={f} />
        <Credit />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- condense

/** The highest samples, at least `sep` km apart: the found summits. */
const summits = (f: Field, n: number, sep: number) => {
  const idx = Array.from(f.z.keys()).sort((a, b) => f.z[b] - f.z[a]), out: Array<{ x: number; z: number; m: number }> = [];
  const dx = f.kmX / (f.w - 1), dz = f.kmZ / (f.h - 1);
  for (const k of idx) { const x = (k % f.w) * dx, z = Math.floor(k / f.w) * dz; if (x < 2 || z < 2 || x > f.kmX - 2 || z > f.kmZ - 2) continue; if (out.every((s) => Math.hypot(s.x - x, s.z - z) > sep)) out.push({ x, z, m: f.z[k] }); if (out.length >= n) break; }
  return out;
};

const Condense: React.FC<SceneProps> = ({ palette, at = 0, title = 'Summits', label = 'FOUND ON THE SURFACE' }) => {
  const t = useT(at); usePalette(LASER_SCAN, palette);
  const f = field(), found = summits(f, 3, 6);
  // 0-0.8 s low oblique on the cloud; 0.8-3.4 s a front sweeps north to south, the points behind it condensing into
  // lit stone; 3.6-4.6 s the summits light up in order, a tick each; hold.
  const sweep = ramp(t, 0.8, 2.6, inOut), fz = lerp(-0.5, f.kmZ + 0.5, sweep);
  const cam = { target: [f.kmX * 0.5, 0.6, f.kmZ * 0.55] as [number, number, number], dist: 36 - 3 * ramp(t, 0, 5, (u) => clamp(u)), yaw: 20, pitch: 33, fov: 34 };
  const view = viewOf(cam), sun = sunDir(300, 22);
  const layers: Layer[] = [
    { kind: 'surface', stone: C.surface, contour: 50, axis: [0, 1], front: fz, band: 0.8, frontColor: C.front },
    { kind: 'points', ramp: RAMP, axis: [0, -1], front: -fz, band: 0.01, ahead: 1, size: 58, frontColor: C.front },
  ];
  const seam = pathOf(Array.from({ length: 50 }, (_, i) => { const x = (i / 49) * f.kmX; return project(view, [x, (heightAt(f, x, fz) / 1000) * EX + 0.04, fz]); }));
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <Relief field={f} view={view} exag={EX} sun={sun} fog={C.void} fogNear={cam.dist * 1.1} fogFar={cam.dist * 3.2} layers={layers} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Defs />
        {sweep > 0 && sweep < 1 && <path d={seam} fill="none" stroke={C.front} strokeWidth={6} filter="url(#ls-glow)" />}
        {found.map((s, i) => { const on = ramp(t, 3.6 + i * 0.35, 0.3), [x, y] = project(view, [s.x, (s.m / 1000) * EX + 0.05, s.z]), left = x > W * 0.62;
          return <g key={i} opacity={on}>
            <circle cx={x} cy={y} r={lerp(40, 22, on)} fill="none" stroke={C.accent} strokeWidth={8} />
            <line x1={x + (left ? -22 : 22)} y1={y - 16} x2={x + (left ? -90 : 90)} y2={y - 80} stroke={C.accent} strokeWidth={8} />
            <text x={x + (left ? -102 : 102)} y={y - 82} textAnchor={left ? 'end' : 'start'} fontFamily={COND} fontWeight={600} fontSize={48} fill={C.ink}>{`${Math.round(s.m).toLocaleString('en-US')} m`}</text>
          </g>; })}
        <g opacity={ramp(t, 3.4, 0.4)}><rect x={W - 720} y={96} width={620} height={230 + 62 * readingRows(`${found.length}`, title.toLowerCase())} rx={10} fill={C.void} opacity={0.8} /><Reading x={W - 690} y={150} label={label} value={`${found.length}`} unit={title.toLowerCase()} op={1} /></g>
        <Instruments f={f} />
        <Credit />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- section-cut

const SectionCut: React.FC<SceneProps> = ({ palette, at = 0, title = 'Across the fault valley', label = 'RIDGE TO VALLEY FLOOR' }) => {
  const t = useT(at); usePalette(LASER_SCAN, palette);
  const f = field(), route = valleyOf(f), c = route[Math.floor(route.length * 0.45)], n0 = route[Math.floor(route.length * 0.45) + 2];
  const ax = n0[0] - c[0], az = n0[1] - c[1], al = Math.hypot(ax, az), px = -az / al, pz = ax / al, half = 4.5;
  const A: [number, number] = [c[0] - px * half, c[1] - pz * half], B: [number, number] = [c[0] + px * half, c[1] + pz * half];
  // 0-1 s push to the valley; 1-2.5 s a plane crosses it and the profile glows red; 2.5-4 s the chart grows beside it;
  // 4 s the reading lands; hold, then the camera eases back.
  const push = ramp(t, 0, 1.2, inOut), cross = ramp(t, 1.0, 1.4, inOut), chart = ramp(t, 2.5, 1.3, inOut), back = ramp(t, 4.4, 1.2, inOut);
  const cam = { target: [c[0], (heightAt(f, c[0], c[1]) / 1000) * EX + 0.4, c[1]] as [number, number, number], dist: lerp(30, 17, push) + 4 * back, yaw: (Math.atan2(ax, -az) * 180) / Math.PI - 75, pitch: 30, fov: 34 };
  const view = viewOf(cam), sun = sunDir(300, 25);
  const N = 120, prof = Array.from({ length: N + 1 }, (_, i) => { const u = i / N, x = lerp(A[0], B[0], u), z = lerp(A[1], B[1], u); return { u, x, z, m: heightAt(f, x, z) }; });
  const lo = prof.reduce((a, b) => (b.m < a.m ? b : a)), hi = prof.reduce((a, b) => (b.m > a.m ? b : a)), relief = Math.round(hi.m - lo.m);
  const shownN = Math.round(N * cross), cutPts = prof.slice(0, shownN + 1).map((p) => project(view, [p.x, (p.m / 1000) * EX + 0.03, p.z]));
  // the chart: one scale in both axes is not readable for 9 km × 500 m, so it is drawn ×4 vertically and says so
  const cx0 = W - 820, cy0 = 640, cw = 690, kmPx = cw / (half * 2), vx = 4, mPx = (kmPx / 1000) * vx;
  const base = Math.min(...prof.map((p) => p.m));
  const chartPts = prof.slice(0, Math.round(N * chart) + 1).map((p) => [cx0 + p.u * cw, cy0 - (p.m - base) * mPx] as [number, number]);
  const hiY = cy0 - (hi.m - base) * mPx, loY = cy0 - (lo.m - base) * mPx, dimX = cx0 + cw + 40;
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <Relief field={f} view={view} exag={EX} sun={sun} fog={C.void} fogNear={cam.dist * 1.1} fogFar={cam.dist * 3} layers={[{ kind: 'points', ramp: RAMP, size: 64, dim: lerp(1, 0.7, cross), frontColor: C.front }]} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Defs />
        {cross > 0 && <path d={pathOf(cutPts)} fill="none" stroke={C.accent} strokeWidth={9} strokeLinejoin="round" filter="url(#ls-glow)" />}
        {cross > 0 && cross < 1 && (() => { const p = prof[shownN], [x, y] = project(view, [p.x, (p.m / 1000) * EX + 0.03, p.z]), [, yt] = project(view, [p.x, (p.m / 1000) * EX + 1.4, p.z]); return <rect x={x - 3} width={6} y={Math.min(y, yt)} height={Math.abs(y - yt)} fill={C.front} filter="url(#ls-glow)" />; })()}
        {chart > 0 && <g>
          <rect x={cx0 - 40} y={cy0 - 460} width={cw + 200} height={560} fill={C.void} opacity={0.72} />
          <line x1={cx0} x2={cx0 + cw} y1={cy0 + 30} y2={cy0 + 30} stroke={C.dim} strokeWidth={6} />
          <text x={cx0} y={cy0 + 84} fontFamily={MONO} fontSize={40} fill={C.dim}>{`0`}</text>
          <text x={cx0 + cw} y={cy0 + 84} textAnchor="end" fontFamily={MONO} fontSize={40} fill={C.dim}>{`${half * 2} km`}</text>
          <path d={chartPts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')} fill="none" stroke={C.accent} strokeWidth={8} strokeLinejoin="round" />
          <g opacity={ramp(t, 3.6, 0.4)}>
            <line x1={dimX} x2={dimX} y1={hiY} y2={loY} stroke={C.accent} strokeWidth={8} />
            <line x1={dimX - 20} x2={dimX + 20} y1={hiY} y2={hiY} stroke={C.accent} strokeWidth={8} /><line x1={dimX - 20} x2={dimX + 20} y1={loY} y2={loY} stroke={C.accent} strokeWidth={8} />
          </g>
          <text x={cx0} y={cy0 - 400} fontFamily={MONO} fontSize={40} fill={C.dim}>{`PROFILE · VERTICAL ×${vx}`}</text>
        </g>}
        <g opacity={ramp(t, 4.0, 0.3)}><Reading x={cx0} y={cy0 - 330} label={label} value={`${relief}`} unit="m" sub={title} op={1} /></g>
        <Instruments f={f} />
        <Credit />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- point-sweep

/** A survey sweep on the real grid: a scan front crosses the valley west to east, every sample it passes standing up as
 *  a point coloured by its measured height, while the camera drifts round; the title and progress sit low left, a
 *  height key in real metres low right. */
const PointSweep: React.FC<SceneProps> = ({ palette, at = 0, title = 'SITE SURVEY', label = 'POINTS SWEPT' }) => {
  const t = useT(at); usePalette(LASER_SCAN, palette);
  const f = field(), drift = ramp(t, 0, 6, inOut);
  const sweep = ramp(t, 0.3, 3.2, inOut), frontX = lerp(-0.5, f.kmX + 0.5, sweep);
  const cam = { target: [f.kmX * 0.52, 0.5, f.kmZ * 0.5] as [number, number, number], dist: lerp(33, 27.5, drift), yaw: lerp(-38, -18, drift), pitch: lerp(36, 31, drift), fov: 34 };
  const view = viewOf(cam), sun = sunDir(315, 35);
  const layers: Layer[] = [{ kind: 'points', ramp: RAMP, axis: [1, 0], front: frontX, band: 0.9, ahead: 0, size: 64, frontColor: C.front }];
  const seam = pathOf(Array.from({ length: 40 }, (_, i) => { const z = (i / 39) * f.kmZ; return project(view, [frontX, (heightAt(f, frontX, z) / 1000) * EX + 0.05, z]); }));
  const ft = fitTitle(title, 64, 900, { family: COND, weight: 600 }, 0.7), n = Math.round(f.w * f.h * sweep).toLocaleString('en-US');
  const key = [f.min, (f.min + f.max) / 2, f.max];
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <Relief field={f} view={view} exag={EX} sun={sun} fog={C.void} fogNear={cam.dist * 1.2} fogFar={cam.dist * 3.4} layers={layers} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Defs />
        {sweep > 0 && sweep < 1 && <path d={seam} fill="none" stroke={C.front} strokeWidth={6} filter="url(#ls-glow)" />}
        <g opacity={ramp(t, 0.2, 0.4)}>
          {ft.lines.map((l, i) => <text key={i} x={110} y={H - 210 - (ft.lines.length - 1 - i) * ft.size * 1.05} fontFamily={COND} fontWeight={600} fontSize={ft.size} fill={C.ink} stroke={C.void} strokeWidth={10} paintOrder="stroke">{l}</text>)}
          <FitLines text={`${label} · ${n}`} x={110} y={H - 140} size={40} maxW={900} family={MONO} up={false} fill={C.front} />
        </g>
        <g transform={`translate(${W - 330} ${H - 380})`} opacity={ramp(t, 1.0, 0.4)} fontFamily={MONO} fontSize={40} fill={C.ink}>
          {key.slice().reverse().map((m, i) => <g key={i}><rect x={0} y={i * 62} width={40} height={44} rx={4} fill={RAMP[2 - i]} /><text x={60} y={i * 62 + 36}>{`${Math.round(m).toLocaleString('en-US')} m`}</text></g>)}
        </g>
        <Instruments f={f} />
        <Credit />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- scan-measure

/** A measure on the real cloud: a quick scan front stands the survey up, then the two highest summits are marked and a
 *  dimension line is drawn between their tops in 3D while the camera turns slowly round them. The reading is the
 *  real straight-line distance unless the scene is given its own figure (`values[0]`, in metres). */
const ScanMeasure: React.FC<SceneProps> = ({ palette, at = 0, values, title = 'Summit to summit' }) => {
  const t = useT(at); usePalette(LASER_SCAN, palette);
  const f = field(), [a, b] = summits(f, 2, 6);
  const top = (s: { x: number; z: number; m: number }, lift = 0.05): [number, number, number] => [s.x, (s.m / 1000) * EX + lift, s.z];
  const real = Math.hypot((a.x - b.x) * 1000, (a.z - b.z) * 1000, a.m - b.m), given = values?.[0];
  const shown = given !== undefined ? `${given}` : Math.round(real).toLocaleString('en-US');
  const mid = [(a.x + b.x) / 2, (a.z + b.z) / 2], turn = ramp(t, 0, 6, inOut);
  // the camera looks across the line A to B, so the measure lies along the frame instead of into it
  const across = (Math.atan2(b.x - a.x, -(b.z - a.z)) * 180) / Math.PI - 90;
  const sweep = ramp(t, 0, 1.3, inOut), frontX = lerp(-0.5, f.kmX + 0.5, sweep);
  const cam = { target: [mid[0], ((a.m + b.m) / 2000) * EX * 0.8, mid[1]] as [number, number, number], dist: lerp(30, 24, ramp(t, 0, 2.4, inOut)), yaw: across + lerp(-14, 10, turn), pitch: lerp(34, 29, turn), fov: 34 };
  const view = viewOf(cam), sun = sunDir(315, 35);
  const layers: Layer[] = [{ kind: 'points', ramp: RAMP, axis: [1, 0], front: frontX, band: 0.9, ahead: 0, size: 64, dim: lerp(1, 0.75, ramp(t, 1.6, 0.6)), frontColor: C.front }];
  const seam = pathOf(Array.from({ length: 40 }, (_, i) => { const z = (i / 39) * f.kmZ; return project(view, [frontX, (heightAt(f, frontX, z) / 1000) * EX + 0.05, z]); }));
  // the dimension line: lifted above both tops, drawn from A to B between 1.4 and 2.6 s, with drop lines to each top
  const lift = 0.9, u = ramp(t, 1.4, 1.2, inOut);
  const pa = project(view, top(a, lift)), pb = project(view, top(b, lift)), ta = project(view, top(a)), tb = project(view, top(b));
  const end: [number, number] = [lerp(pa[0], pb[0], u), lerp(pa[1], pb[1], u)];
  const mark = (p: [number, number, number], on: number, k: number) => on > 0 && <g opacity={on}>
    <circle cx={p[0]} cy={p[1]} r={lerp(46, 20, on) + 6 * Math.max(0, Math.sin((t - 3) * 3 + k)) * ramp(t, 3, 0.3)} fill="none" stroke={C.accent} strokeWidth={7} />
    <circle cx={p[0]} cy={p[1]} r={6} fill={C.accent} />
  </g>;
  // the caller's words go in the sub-line, where they wrap whole; the label stays a short instrument word
  const label = given === undefined ? 'MEASURED TOP TO TOP' : 'MEASURED', subN = fitTitle(title, 40, 560, { family: TEXT }, 1).lines.length;
  const rows = readingRows(shown, 'm', title) + (subN - 1);
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <Relief field={f} view={view} exag={EX} sun={sun} fog={C.void} fogNear={cam.dist * 1.2} fogFar={cam.dist * 3.4} layers={layers} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Defs />
        {sweep > 0 && sweep < 1 && <path d={seam} fill="none" stroke={C.front} strokeWidth={6} filter="url(#ls-glow)" />}
        {mark(ta, ramp(t, 1.0, 0.3), 0)}
        {mark(tb, ramp(t, 2.4, 0.3), 1.5)}
        {u > 0 && <g stroke={C.front} strokeWidth={4}>
          <line x1={ta[0]} y1={ta[1] - 26} x2={pa[0]} y2={pa[1]} strokeDasharray="10 10" opacity={0.8} />
          {u >= 1 && <line x1={tb[0]} y1={tb[1] - 26} x2={pb[0]} y2={pb[1]} strokeDasharray="10 10" opacity={0.8} />}
          <line x1={pa[0]} y1={pa[1]} x2={end[0]} y2={end[1]} stroke={C.accent} strokeWidth={8} filter="url(#ls-glow)" />
          {[pa, ...(u >= 1 ? [pb] : [])].map((p, i) => { const ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]) + Math.PI / 2; return <line key={i} x1={p[0] - Math.cos(ang) * 22} y1={p[1] - Math.sin(ang) * 22} x2={p[0] + Math.cos(ang) * 22} y2={p[1] + Math.sin(ang) * 22} stroke={C.accent} strokeWidth={8} />; })}
        </g>}
        <g opacity={ramp(t, 2.7, 0.4)}><rect x={W - 720} y={H - 440 - 62 * rows} width={620} height={250 + 62 * rows} rx={10} fill={C.void} opacity={0.8} />
          <Reading x={W - 690} y={H - 380 - 62 * rows} label={label} value={shown} unit="m" sub={title} op={1} /></g>
        <Instruments f={f} />
        <Credit />
      </svg>
    </AbsoluteFill>
  );
};

export const LASER_SCAN_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'laser-scan/photo-to-points': PhotoToPoints,
  'laser-scan/canopy-peel': CanopyPeel,
  'laser-scan/condense': Condense,
  'laser-scan/section-cut': SectionCut,
  'laser-scan/point-sweep': PointSweep,
  'laser-scan/scan-measure': ScanMeasure,
};
