// Holo Spec ("Hologram Specs"): a dense wireframe object turns on a glowing pad in a dark room. A scan plane grows it
// up from the pad; oversized target boxes snap onto parts; values roll in and turn warm the moment they become true,
// then dock on a side rail. Three depth layers: dot grid behind, the object, HUD furniture in front.
//   HUD scan     the object builds from the pad, two parts get locked, the shell lifts off the battery
//   Spec panels  the object turns; each part is locked in turn and its value rolls onto the rail; a loupe enlarges one
import React from 'react';
import { FitLines, W, H, Stage, clamp, inOut, lerp, ramp, rnd, useT, usePalette, type Look, type Palette, type SceneProps } from './shared.tsx';

const GROT = '"Space Grotesk", "Noto Sans Telugu", "Noto Sans Devanagari", "Inter", sans-serif', INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace';

export const HOLO_SPEC: Look = { id: 'holo-spec', title: 'Hologram Specs', fonts: { display: GROT, text: INTER, mono: MONO },
  // ground = stage, ground2 = text plate, ink = the cold hue, dim = hue at low level, paper = text, accent = values only
  palette: { ground: '#05090c', ground2: '#0b1418', ink: '#5ff2d0', paper: '#e6f4f0', accent: '#ff9a3c', dim: '#1f6b5c' }, feel: { ease: 'out', maxSpeed: 0.4 } };
const HOT = '#e8fff8';

// ------------------------------------------------------------------ a wireframe model (a quad drone), y up
type V3 = [number, number, number];
type Seg = [V3, V3, string];
const ring = (c: V3, r: number, n: number, part: string, axis: 'y' | 'x' | 'z' = 'y'): Seg[] => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
  const pt = (u: number): V3 => axis === 'y' ? [c[0] + Math.cos(u) * r, c[1], c[2] + Math.sin(u) * r] : axis === 'x' ? [c[0], c[1] + Math.cos(u) * r, c[2] + Math.sin(u) * r] : [c[0] + Math.cos(u) * r, c[1] + Math.sin(u) * r, c[2]];
  return [pt(a), pt(b), part];
});
const box = (c: V3, s: V3, part: string, div = 1): Seg[] => {
  const [x, y, z] = c, [a, b, d] = s, out: Seg[] = [];
  const P = (i: number, j: number, k: number): V3 => [x + i * a, y + j * b, z + k * d];
  for (const j of [-1, 1]) for (const k of [-1, 1]) out.push([P(-1, j, k), P(1, j, k), part]);
  for (const i of [-1, 1]) for (const k of [-1, 1]) out.push([P(i, -1, k), P(i, 1, k), part]);
  for (const i of [-1, 1]) for (const j of [-1, 1]) out.push([P(i, j, -1), P(i, j, 1), part]);
  for (let q = 1; q < div; q++) { const f = -1 + (2 * q) / div; // panel lines on top and sides
    out.push([P(f, 1, -1), P(f, 1, 1), part], [P(-1, 1, f), P(1, 1, f), part], [P(f, -1, -1), P(f, 1, -1), part], [P(f, -1, 1), P(f, 1, 1), part]); }
  return out;
};
const cyl = (c: V3, r: number, h: number, n: number, part: string): Seg[] => [
  ...ring(c, r, n, part), ...ring([c[0], c[1] + h, c[2]], r, n, part),
  ...Array.from({ length: n / 2 }, (_, i): Seg => { const a = (i / (n / 2)) * Math.PI * 2; return [[c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r], [c[0] + Math.cos(a) * r, c[1] + h, c[2] + Math.sin(a) * r], part]; })];

const ARMS: V3[] = [[1.15, 0, 1.15], [-1.15, 0, 1.15], [1.15, 0, -1.15], [-1.15, 0, -1.15]];
const BODY_Y = 0.55;
/** The drone, with the shell lifted by `lift` and the propellers turned by `spin`. */
type Build = { arm?: number; bat?: number; guard?: number };
const drone = (lift: number, spin: number, b: Build = {}): Seg[] => {
  const segs: Seg[] = [], ka = b.arm ?? 1, kb = b.bat ?? 1, kg = b.guard ?? 1;
  segs.push(...box([0, BODY_Y + lift, 0], [0.42, 0.14, 0.62], 'shell', 6));
  segs.push(...box([0, BODY_Y - 0.02, 0], [0.3 * kb, 0.09, 0.46 * kb], 'battery', 3));
  segs.push(...box([0, BODY_Y - 0.17, 0], [0.38, 0.03, 0.56], 'frame', 2));
  ARMS.forEach(([ax0, , az0], i) => {
    const ax = ax0 * ka, az = az0 * ka, m: V3 = [ax, BODY_Y, az], dx = ax * 0.3, dz = az * 0.45;
    for (const o of [-0.035, 0.035]) segs.push([[dx + o, BODY_Y - 0.12, dz - o], [ax + o, BODY_Y - 0.12, az - o], 'arm'], [[dx + o, BODY_Y - 0.06, dz - o], [ax + o, BODY_Y - 0.06, az - o], 'arm']);
    segs.push(...cyl([m[0], BODY_Y - 0.14, m[2]], 0.11, 0.16, 12, `motor${i}`));
    const gr = 0.55 * kg;
    segs.push(...ring([m[0], BODY_Y + 0.05, m[2]], gr, 32, `guard${i}`), ...ring([m[0], BODY_Y - 0.02, m[2]], gr, 32, `guard${i}`), ...ring([m[0], BODY_Y + 0.015, m[2]], gr - 0.05, 32, `guard${i}`), ...ring([m[0], BODY_Y - 0.12, m[2]], 0.16, 16, `guard${i}`));
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.4; segs.push([[m[0] + Math.cos(a) * 0.12, BODY_Y - 0.12, m[2] + Math.sin(a) * 0.12], [m[0] + Math.cos(a) * gr, BODY_Y - 0.02, m[2] + Math.sin(a) * gr], `guard${i}`]); }
    const s = spin * (i % 2 ? -1 : 1) + i;
    const pr0 = gr - 0.05;
    for (const k of [0, Math.PI]) { const a = s + k; segs.push([[m[0], BODY_Y + 0.03, m[2]], [m[0] + Math.cos(a) * pr0, BODY_Y + 0.03, m[2] + Math.sin(a) * pr0], `prop${i}`], [[m[0] + Math.cos(a) * pr0, BODY_Y + 0.03, m[2] + Math.sin(a) * pr0], [m[0] + Math.cos(a + 0.18) * (pr0 - 0.08), BODY_Y + 0.03, m[2] + Math.sin(a + 0.18) * (pr0 - 0.08)], `prop${i}`]); }
  });
  // landing skids: two rails on struts under the frame
  for (const sx of [-0.34, 0.34]) {
    segs.push([[sx, 0.04, -0.55], [sx, 0.04, 0.55], 'legs'], [[sx, 0.04, 0.55], [sx * 0.9, 0.1, 0.66], 'legs'], [[sx, 0.04, -0.55], [sx * 0.9, 0.1, -0.66], 'legs']);
    for (const z of [-0.32, 0.32]) segs.push([[sx, 0.04, z], [sx * 0.7, BODY_Y - 0.2, z * 0.8], 'legs']);
  }
  // camera gimbal under the nose: a wire sphere and its lens
  const g: V3 = [0, BODY_Y - 0.32, 0.55];
  segs.push(...ring(g, 0.13, 16, 'camera'), ...ring(g, 0.13, 16, 'camera', 'x'), ...ring(g, 0.13, 16, 'camera', 'z'), ...ring([g[0], g[1], g[2] + 0.12], 0.06, 12, 'camera', 'z'));
  segs.push([[0, BODY_Y - 0.17, 0.5], [0, g[1] + 0.13, 0.55], 'camera']);
  return segs;
};

type Quad = [V3, V3, V3, V3, string];
/** The six faces of a box, for the translucent "solid" pass. */
const boxFaces = (c: V3, s: V3, part: string): Quad[] => {
  const [x, y, z] = c, [a, b, d] = s, P = (i: number, j: number, k: number): V3 => [x + i * a, y + j * b, z + k * d];
  return [[P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1), part], [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), part],
    [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), part], [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1), part],
    [P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1), part], [P(-1, -1, -1), P(-1, 1, -1), P(-1, 1, 1), P(-1, -1, 1), part]];
};
const droneFaces = (lift: number): Quad[] => [
  ...boxFaces([0, BODY_Y + lift, 0], [0.42, 0.14, 0.62], 'shell'), ...boxFaces([0, BODY_Y - 0.02, 0], [0.3, 0.09, 0.46], 'battery'),
  ...boxFaces([0, BODY_Y - 0.17, 0], [0.38, 0.03, 0.56], 'frame'),
  ...ARMS.flatMap(([ax, , az]): Quad[] => { const n = Math.hypot(ax, az), ux = ax / n, uz = az / n, w = 0.05;
    return [[[ax * 0.3 - uz * w, BODY_Y - 0.06, az * 0.45 + ux * w], [ax - uz * w, BODY_Y - 0.06, az + ux * w], [ax + uz * w, BODY_Y - 0.06, az - ux * w], [ax * 0.3 + uz * w, BODY_Y - 0.06, az * 0.45 - ux * w], 'arm']]; })];
/** Translucent faces, far to near: the hologram reads as a volume, not only lines. `solid` (0-1) fills it in. */
const Faces: React.FC<{ quads: Quad[]; pr: Proj; p: Palette; solid?: number; hot?: string[]; dimmed?: string[] }> = ({ quads, pr, p, solid = 0, hot = [], dimmed = [] }) => {
  const q = quads.map((f) => { const pts = f.slice(0, 4).map((v) => pr(v as V3)); return { part: f[4], pts, z: pts.reduce((s, v) => s + v[2], 0) / 4 }; }).sort((a, b) => b.z - a.z);
  return <g>{q.map((f, i) => { const isHot = hot.includes(f.part), o = dimmed.includes(f.part) ? 0.02 : (isHot ? 0.22 : 0.07) + solid * 0.16;
    return <path key={i} d={`M${f.pts.map((v) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`).join('L')}Z`} fill={isHot ? HOT : p.ink} opacity={o} stroke="none" />; })}</g>;
};
/** Scan lines and a slow interference band over the projection. */
const Interference: React.FC<{ t: number; p: Palette; y0?: number; y1?: number }> = ({ t, p, y0 = 220, y1 = 1000 }) => {
  const band = y0 + ((t * 260) % (y1 - y0 + 200)) - 100;
  return <g pointerEvents="none">
    {Array.from({ length: Math.floor((y1 - y0) / 6) }, (_, i) => <line key={i} x1={0} x2={W} y1={y0 + i * 6} y2={y0 + i * 6} stroke={p.ground} strokeWidth={1.5} opacity={0.22} />)}
    <rect x={0} y={band} width={W} height={40} fill={p.ink} opacity={0.045} />
  </g>;
};

/** Camera: yaw (turn), pitch (look down), distance; returns a projector to screen. */
const projector = (yaw: number, pitch: number, cx: number, cy: number, scale: number, dist = 10) => (v: V3): [number, number, number] => {
  const x1 = v[0] * Math.cos(yaw) - v[2] * Math.sin(yaw), z1 = v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw);
  const y1 = (v[1] - 0.4) * Math.cos(pitch) - z1 * Math.sin(pitch), z2 = (v[1] - 0.4) * Math.sin(pitch) + z1 * Math.cos(pitch);
  const f = dist / (dist + z2);
  return [cx + x1 * scale * f, cy - y1 * scale * f, z2];
};

type Proj = ReturnType<typeof projector>;
/** Draws the model: depth-faded lines in three brightness buckets plus a soft glow; parts in `hot` near-white. */
const Wire: React.FC<{ segs: Seg[]; pr: Proj; p: Palette; id: string; scan?: number; hot?: string[]; dimmed?: string[]; glow?: boolean; flicker?: number }> = ({ segs, pr, p, id, scan = 99, hot = [], dimmed = [] , glow = true, flicker = 1 }) => {
  const buckets: string[] = ['', '', ''], hots: string[] = [];
  for (const [a, b, part] of segs) {
    if (Math.min(a[1], b[1]) > scan) continue;
    const [x1, y1, z1] = pr(a), [x2, y2, z2] = pr(b), d = `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    if (hot.includes(part)) { hots.push(d); continue; }
    const z = (z1 + z2) / 2, k = dimmed.includes(part) ? 0 : z > 0.6 ? 0 : z > -0.6 ? 1 : 2;
    buckets[k] += d;
  }
  const all = buckets.join('');
  return (
    <g fill="none" strokeLinecap="round" opacity={flicker}>
      {glow && <path d={all} stroke={p.ink} strokeWidth={10} opacity={0.2} filter={`url(#${id}-blur)`} />}
      <path d={buckets[0]} stroke={p.dim} strokeWidth={2.2} opacity={0.95} />
      <path d={buckets[1]} stroke={p.ink} strokeWidth={2.4} opacity={0.8} />
      <path d={buckets[2]} stroke={p.ink} strokeWidth={3.2} />
      {hots.length > 0 && <><path d={hots.join('')} stroke={HOT} strokeWidth={8} opacity={0.35} filter={`url(#${id}-blur)`} /><path d={hots.join('')} stroke={HOT} strokeWidth={2.6} /></>}
    </g>
  );
};
/** Screen box around a part. */
const bboxOf = (segs: Seg[], pr: Proj, part: string) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [a, b, q] of segs) if (q === part) for (const v of [a, b]) { const [x, y] = pr(v); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
};

// ------------------------------------------------------------------ HUD pieces
const Defs: React.FC<{ id: string }> = ({ id }) => (
  <defs>
    <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={6} /></filter>
    <radialGradient id={`${id}-pad`} cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#5ff2d0" stopOpacity={0.28} /><stop offset="60%" stopColor="#5ff2d0" stopOpacity={0.06} /><stop offset="100%" stopColor="#5ff2d0" stopOpacity={0} /></radialGradient>
    <linearGradient id={`${id}-beam`} x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stopColor="#5ff2d0" stopOpacity={0.11} /><stop offset="55%" stopColor="#5ff2d0" stopOpacity={0.04} /><stop offset="100%" stopColor="#5ff2d0" stopOpacity={0} /></linearGradient>
    <radialGradient id={`${id}-room`} cx="45%" cy="55%" r="70%"><stop offset="0%" stopColor="#0c1c1f" /><stop offset="100%" stopColor="#030607" /></radialGradient>
  </defs>
);
const Dots: React.FC<{ p: Palette; t: number }> = ({ p, t }) => (
  <g opacity={0.35}>{Array.from({ length: 22 * 13 }, (_, i) => { const x = (i % 22) * 92 + ((t * 6) % 92) - 40, y = Math.floor(i / 22) * 92 + 20; return <circle key={i} cx={x} cy={y} r={1.6} fill={p.dim} />; })}</g>
);
const Pad: React.FC<{ cx: number; cy: number; p: Palette; id: string; t: number }> = ({ cx, cy, p, id, t }) => (
  <g>
    {/* the projection table: a floor grid running off to the bottom of frame, fading away from the pad */}
    <g stroke={p.ink} strokeWidth={1.4}>
      {Array.from({ length: 25 }, (_, i) => { const u = (i - 12) / 12; return <line key={`r${i}`} x1={cx + u * 520} y1={cy} x2={cx + u * 2600} y2={H + 120} opacity={0.3 * (1 - Math.abs(u) * 0.7)} />; })}
      {Array.from({ length: 9 }, (_, i) => { const k = (i + ((t * 0.35) % 1)) / 9, y = cy + (H + 120 - cy) * k * k, half = 520 + 2080 * k * k; return <line key={`h${i}`} x1={cx - half} x2={cx + half} y1={y} y2={y} opacity={0.3 * Math.min(1, k * 3)} />; })}
    </g>
    {/* light rising off the pad, with dust in it */}
    <path d={`M ${cx - 540} ${cy} L ${cx - 700} ${cy - 760} L ${cx + 700} ${cy - 760} L ${cx + 540} ${cy} Z`} fill={`url(#${id}-beam)`} />
    {Array.from({ length: 46 }, (_, i) => { const life = (t * (0.08 + rnd(i * 3) * 0.08) + rnd(i * 3 + 1)) % 1, x = cx + (rnd(i * 3 + 2) - 0.5) * 1080 * (1 + life * 0.3), y = cy - 10 - life * 700;
      return <circle key={`d${i}`} cx={x} cy={y} r={1.2 + rnd(i * 7) * 1.8} fill={HOT} opacity={0.55 * Math.sin(life * Math.PI) * (0.5 + 0.5 * Math.sin(t * 5 + i))} />; })}
    <ellipse cx={cx} cy={cy} rx={560} ry={120} fill={`url(#${id}-pad)`} />
    {Array.from({ length: 5 }, (_, i) => <ellipse key={i} cx={cx} cy={cy} rx={170 + i * 95} ry={36 + i * 20} fill="none" stroke={p.ink} strokeWidth={1.4} opacity={0.5 - i * 0.08} strokeDasharray={i % 2 ? '4 10' : undefined} />)}
    {Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2 + t * 0.2; return <line key={i} x1={cx + Math.cos(a) * 545} y1={cy + Math.sin(a) * 116} x2={cx + Math.cos(a) * 565} y2={cy + Math.sin(a) * 121} stroke={p.ink} strokeWidth={1.4} opacity={0.4} />; })}
  </g>
);
/** HUD furniture: corner brackets, status lines, a ruler; drifts a little faster than the object. */
const Furniture: React.FC<{ p: Palette; t: number; left: string; right: string }> = ({ p, t, left, right }) => {
  const dx = Math.sin(t * 0.5) * 6;
  return (
    <g transform={`translate(${dx} 0)`} fontFamily={MONO} fontSize={18} fill={p.ink}>
      {[[40, 40, 1, 1], [W - 40, 40, -1, 1], [40, H - 40, 1, -1], [W - 40, H - 40, -1, -1]].map(([x, y, sx, sy], i) => <path key={i} d={`M ${x} ${y + sy * 40} V ${y} H ${x + sx * 40}`} fill="none" stroke={p.ink} strokeWidth={2} opacity={0.7} />)}
      <text x={96} y={62} opacity={0.7}>{left}</text>
      <text x={W - 96} y={62} textAnchor="end" opacity={0.7}>{right}</text>
      <g opacity={0.5}>{Array.from({ length: 41 }, (_, i) => <line key={i} x1={660 + i * 15} x2={660 + i * 15} y1={H - 54} y2={H - (i % 5 ? 62 : 74)} stroke={p.ink} strokeWidth={1.2} />)}</g>
      <text x={96} y={H - 50} opacity={0.6}>{`T+${t.toFixed(2)}  ·  ${(23 + 1.2 * Math.sin(t)).toFixed(1)}°`}</text>
    </g>
  );
};
/** Characters scramble and lock right to left; the value turns warm once locked. */
const rolled = (s: string, t: number, at: number, frame: number) => s.split('').map((c, i) => {
  const lockAt = at + (s.length - 1 - i) * 0.05; if (t >= lockAt || c === ' ' || c === '.') return c;
  if (t < at - 0.25) return ' '; return '0123456789'[Math.floor(rnd(frame * 7 + i) * 10)];
}).join('');
/** A text plate with border and corner ticks: name, value (rolling), unit line. */
const Card: React.FC<{ x: number; y: number; w?: number; name: string; value: string; on: number; t: number; at: number; frame: number; p: Palette; plain?: boolean }> = ({ x, y, w = 420, name, value, on, t, at, frame, p, plain = false }) => {
  if (on <= 0) return null;
  const locked = t >= at + value.length * 0.05, h = 150;
  return (
    <g opacity={clamp(on * 2)} transform={`translate(${x + (1 - clamp(on)) * 30} ${y})`}>
      <rect width={w} height={h} fill={p.ground2} opacity={0.9} stroke={p.dim} strokeWidth={1.5} />
      {[[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].map(([cx, cy, sx, sy], i) => <path key={i} d={`M ${cx} ${cy + sy * 14} V ${cy} H ${cx + sx * 14}`} fill="none" stroke={p.ink} strokeWidth={2.5} />)}
      <text x={22} y={52} fontFamily={MONO} fontSize={40} fill={p.ink} letterSpacing={1}>{name.toUpperCase()}</text>
      <text x={22} y={126} fontFamily={MONO} fontWeight={700} fontSize={54} fill={locked && !plain ? p.accent : p.paper}>{plain ? value : rolled(value, t, at, frame)}</text>
    </g>
  );
};
/** Target lock: an oversized box turned 45° snaps to fit, flashes on the beat. */
const Lock: React.FC<{ b: { x0: number; y0: number; x1: number; y1: number; cx: number; cy: number }; t: number; at: number; p: Palette }> = ({ b, t, at, p }) => {
  if (t < at) return null;
  const u = clamp((t - at) / 0.28), e = 1 - Math.pow(1 - u, 3), pad = 18, w = (b.x1 - b.x0 + pad * 2) * lerp(2.2, 1, e), h = (b.y1 - b.y0 + pad * 2) * lerp(2.2, 1, e);
  const flash = t - at > 0.28 && t - at < 0.42, c = 18;
  return (
    <g transform={`translate(${b.cx} ${b.cy}) rotate(${lerp(45, 0, e)})`} opacity={lerp(0.3, 1, e)}>
      {flash && <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={HOT} opacity={0.12} />}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => <path key={i} d={`M ${sx * w / 2} ${sy * (h / 2 - c)} V ${sy * h / 2} H ${sx * (w / 2 - c)}`} fill="none" stroke={flash ? HOT : p.ink} strokeWidth={3} />)}
    </g>
  );
};
const Leader: React.FC<{ x: number; y: number; tx: number; ty: number; on: number; p: Palette }> = ({ x, y, tx, ty, on, p }) => {
  if (on <= 0) return null; const k = clamp(on), mx = tx - (ty > y ? -1 : 1) * 0 - 60, midx = lerp(x, mx, k), midy = lerp(y, ty, k);
  const d = `M ${x} ${y} L ${midx} ${midy} ${k >= 1 ? `H ${tx}` : ''}`;
  return <g fill="none"><path d={d} stroke={p.ground} strokeWidth={8} opacity={0.85} /><circle cx={x} cy={y} r={10} stroke={p.ink} strokeWidth={2.5} /><circle cx={x} cy={y} r={3.5} fill={p.ink} /><path d={d} stroke={p.ink} strokeWidth={2.2} /></g>;
};

// ------------------------------------------------------------------ HUD scan
const HudScan: React.FC<SceneProps> = ({ palette, at = 0, title = 'AERO 4', sub = 'Survey drone', items = ['Camera|4K 60', 'Flight time|34 min', 'Battery|5,000 mAh'] }) => {
  const t = useT(at), p = usePalette(HOLO_SPEC, palette), id = 'hs', frame = Math.round(t * 30);
  const cx = 780, cy = 660, scan = lerp(-0.1, 1.1, ramp(t, 0.1, 1.3, inOut));
  const lift = 0.45 * ramp(t, 3.3, 0.8, inOut);
  const yaw = 0.7 + t * 0.16, pitch = lerp(0.62, 0.42, ramp(t, 0, 4.8, inOut));
  const segs = drone(lift, t * 9), pr = projector(yaw, pitch, cx, cy, lerp(300, 330, ramp(t, 0, 4.8, inOut)));
  const cam = bboxOf(segs, pr, 'camera'), mot = bboxOf(segs, pr, 'motor0'), bat = bboxOf(segs, pr, 'battery');
  const parsed = items.map((s) => s.split('|'));
  const locks = [1.6, 2.4, 3.3], cardX = 1400, cardY = [250, 430, 610];
  const targets = [cam, mot, bat];
  return (
    <Stage bg={p.ground}>
      <Defs id={id} />
      <rect width={W} height={H} fill={`url(#${id}-room)`} />
      <Dots p={p} t={t} />
      <Pad cx={cx} cy={pr([0, 0, 0])[1] + 10} p={p} id={id} t={t} />
      {scan > 1 && <Faces quads={droneFaces(lift)} pr={pr} p={p} solid={ramp(t, 1.2, 0.4) * (1 - ramp(t, 1.7, 0.6)) + 0.4 * ramp(t, 3.3, 0.5)} hot={t > 3.3 ? ['battery'] : []} dimmed={lift > 0.05 ? ['shell'] : []} />}
      <Wire segs={segs} pr={pr} p={p} id={id} scan={scan} flicker={0.92 + 0.08 * Math.sin(t * 37) * Math.sin(t * 11)} hot={t > 3.3 ? ['battery'] : t > locks[0] && t < locks[0] + 0.5 ? ['camera'] : []} dimmed={lift > 0.05 ? ['shell'] : []} />
      <Interference t={t} p={p} />
      {scan < 1.09 && (() => { const d = Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2, [x, y] = pr([Math.cos(a) * 1.9, scan, Math.sin(a) * 1.9]); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join('');
          return <g fill="none"><path d={d} stroke={HOT} strokeWidth={2} opacity={0.6} /><path d={d} stroke={p.ink} strokeWidth={10} opacity={0.15} filter={`url(#${id}-blur)`} /></g>; })()}
      {targets.map((b, i) => <Lock key={i} b={b} t={t} at={locks[i]} p={p} />)}
      {targets.map((b, i) => <Leader key={`l${i}`} x={b.cx} y={b.cy} tx={cardX} ty={cardY[i] + 75} on={ramp(t, locks[i] + 0.2, 0.45, (u) => u)} p={p} />)}
      {parsed.map(([n, v], i) => <Card key={i} x={cardX} y={cardY[i]} name={n} value={v ?? ''} on={ramp(t, locks[i] + 0.55, 0.3)} t={t} at={locks[i] + 0.6} frame={frame} p={p} />)}
      <g opacity={ramp(t, 0.2, 0.6)}>
        <FitLines text={title} x={110} y={190} size={110} maxW={1240} family={GROT} weight={500} spacing={26} minK={0.6} fill={p.paper} />
        <FitLines text={sub.toUpperCase()} x={116} y={252} size={40} maxW={1240} family={MONO} spacing={3} minK={0.75} up={false} fill={p.ink} />
      </g>
      <Furniture p={p} t={t} left="HOLO 01  ·  SPEC SCAN" right={`TARGET ${Math.min(3, locks.filter((l) => t > l).length)}/3`} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Spec panels
const SpecPanels: React.FC<SceneProps> = ({ palette, at = 0, title = 'AERO 4', items = ['Top speed|68 km/h', 'Range|12 km', 'Weight|895 g', 'Rotor|22 cm'] }) => {
  const t = useT(at), p = usePalette(HOLO_SPEC, palette), id = 'sp', frame = Math.round(t * 30);
  const cx = 700, cy = 610, yaw = -0.4 + t * 0.32, pitch = 0.5;
  const segs = drone(0, t * 9), pr = projector(yaw, pitch, cx, cy, lerp(250, 268, ramp(t, 0, 5, inOut)));
  const parts = ['motor1', 'guard2', 'battery', 'prop3'], parsed = items.map((s) => s.split('|'));
  const when = (i: number) => 0.5 + i * 0.85, railX = 1440;
  const cur = Math.max(0, Math.min(parts.length - 1, Math.floor((t - 0.5) / 0.85)));
  const b = bboxOf(segs, pr, parts[cur]);
  // loupe: the same model, closer, around one motor
  const loupeOn = ramp(t, 2.4, 0.5), lx = 1230, ly = 830, lr = 140;
  const prAt = projector(-0.4 + 2.4 * 0.32, pitch, cx, cy, 260), mi = ARMS.map((v, i) => [prAt([v[0], BODY_Y, v[2]])[0], i]).sort((u, v) => v[0] - u[0])[0][1], m = ARMS[mi], lpr = projector(yaw, pitch, lx, ly, 900), mc = lpr([m[0], BODY_Y, m[2]]);
  const mc0 = pr([m[0], BODY_Y, m[2]]);
  const lprC = projector(yaw, pitch, lx + (lx - mc[0]), ly + (ly - mc[1]), 900);
  return (
    <Stage bg={p.ground}>
      <Defs id={id} />
      <rect width={W} height={H} fill={`url(#${id}-room)`} />
      <Dots p={p} t={t} />
      <Pad cx={cx} cy={pr([0, 0, 0])[1] + 10} p={p} id={id} t={t} />
      <Faces quads={droneFaces(0)} pr={pr} p={p} hot={t > 0.5 ? [parts[cur]] : []} />
      <Wire segs={segs} pr={pr} p={p} id={id} flicker={0.92 + 0.08 * Math.sin(t * 37) * Math.sin(t * 11)} hot={t > 0.5 ? [parts[cur]] : []} />
      <Interference t={t} p={p} />
      <Lock b={b} t={t} at={when(cur)} p={p} />
      <Leader x={b.cx} y={b.cy} tx={railX} ty={230 + cur * 190 + 66} on={ramp(t, when(cur) + 0.2, 0.4, (u) => u) * (1 - ramp(t, when(cur) + 0.75, 0.1))} p={p} />
      {parsed.map(([n, v], i) => <Card key={i} x={railX} y={230 + i * 190} name={n} value={v ?? ''} on={ramp(t, when(i) + 0.5, 0.3)} t={t} at={when(i) + 0.55} frame={frame} p={p} />)}
      {loupeOn > 0 && <path d={`M ${mc0[0]} ${mc0[1]} L ${lx - lr * 0.7} ${ly - lr * 0.7}`} stroke={p.ink} strokeWidth={2} strokeDasharray="6 6" opacity={loupeOn * 0.8} fill="none" />}
      {loupeOn > 0 && <g opacity={loupeOn}>
        <defs><clipPath id={`${id}-loupe`}><circle cx={lx} cy={ly} r={lr * loupeOn} /></clipPath></defs>
        <circle cx={lx} cy={ly} r={lr * loupeOn} fill={p.ground} opacity={0.92} />
        <g clipPath={`url(#${id}-loupe)`}><Wire segs={segs.filter((s) => s[2].endsWith(String(mi)) || s[2] === 'arm')} pr={lprC} p={p} id={id} glow={false} /></g>
        <circle cx={lx} cy={ly} r={lr * loupeOn} fill="none" stroke={p.ink} strokeWidth={2.5} />
        <text x={lx} y={ly - lr - 16} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.ink} letterSpacing={2}>ZOOM ×3</text>
      </g>}
      <FitLines text={title} x={110} y={150} size={80} maxW={1240} family={GROT} weight={500} spacing={18} minK={0.6} fill={p.paper} opacity={ramp(t, 0.1, 0.5)} />
      <Furniture p={p} t={t} left="HOLO 02  ·  SPEC RAIL" right={`${Math.min(parts.length, Math.max(0, Math.floor((t - 0.5) / 0.85) + 1))}/${parts.length} LOCKED`} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Version swap (signature)
/** Old and new versions of one product: the old model is scan-erased top to bottom, the new one scans in on the same
 *  pad, then each number rolls from its old value to the new one and turns warm on the word. Parts that changed glow. */
const VersionSwap: React.FC<SceneProps> = ({ palette, at = 0, title = 'AERO 3|AERO 4', sub = 'What changed', items = ['Flight time|22 min|34 min', 'Weight|1,050 g|895 g', 'Rotor|20 cm|22 cm'] }) => {
  const t = useT(at), p = usePalette(HOLO_SPEC, palette), id = 'vs', frame = Math.round(t * 30);
  const [oldName, newName] = title.includes('|') ? title.split('|') : [title, title];
  const cx = 690, cy = 650, yaw = 0.55 + t * 0.12, pitch = 0.5;
  const erase = ramp(t, 0.6, 0.7, inOut), grow = ramp(t, 1.4, 1.1, inOut);
  const swapped = t >= 1.35;
  const build: Build = swapped ? {} : { arm: 0.9, bat: 0.78, guard: 0.9 };
  const segs = drone(0, t * 9, build), pr = projector(yaw, pitch, cx, cy, lerp(262, 276, ramp(t, 0, 5, inOut)));
  // erase: hide everything above a falling level (top to bottom); grow: show up to a rising level
  const level = swapped ? lerp(-0.1, 1.1, grow) : lerp(1.1, -0.1, erase);
  const shown = segs.filter(([a, b]) => swapped ? Math.min(a[1], b[1]) <= level : Math.max(a[1], b[1]) <= level);
  const ring = (y: number) => Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2, [x, yy] = pr([Math.cos(a) * 1.9, y, Math.sin(a) * 1.9]); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${yy.toFixed(1)}`; }).join('');
  const scanning = (t > 0.6 && t < 1.3) || (t > 1.4 && t < 2.5);
  const changed = ['battery', 'guard0', 'guard1', 'guard2', 'guard3'];
  const parsed = items.map((s) => s.split('|')), rollAt = (i: number) => 2.7 + i * 0.6, cardX = 1400;
  const nameNow = t < 2.15 ? oldName : rolled(newName, t, 2.4, frame);
  return (
    <Stage bg={p.ground}>
      <Defs id={id} />
      <rect width={W} height={H} fill={`url(#${id}-room)`} />
      <Dots p={p} t={t} />
      <Pad cx={cx} cy={pr([0, 0, 0])[1] + 10} p={p} id={id} t={t} />
      {(!swapped ? erase < 0.05 : grow > 0.98) && <Faces quads={droneFaces(0)} pr={pr} p={p} hot={swapped && t > 2.5 && t < 3.4 ? ['battery'] : []} />}
      <Wire segs={shown} pr={pr} p={p} id={id} flicker={0.92 + 0.08 * Math.sin(t * 37) * Math.sin(t * 11)} hot={swapped && t > 2.5 && t < 3.4 ? changed : []} dimmed={!swapped ? [] : []} />
      {scanning && <g fill="none"><path d={ring(level)} stroke={HOT} strokeWidth={2} opacity={0.7} /><path d={ring(level)} stroke={p.ink} strokeWidth={10} opacity={0.15} filter={`url(#${id}-blur)`} /></g>}
      <Interference t={t} p={p} />
      {parsed.map(([n, a, b], i) => { const at0 = rollAt(i), done = t >= at0 + (b ?? '').length * 0.05;
        return <g key={i}>
          <Card x={cardX} y={250 + i * 190} w={440} name={n} value={t < at0 - 0.25 ? (a ?? '') : (b ?? '')} plain={t < at0 - 0.25} on={ramp(t, 0.2 + i * 0.12, 0.3)} t={t} at={at0} frame={frame} p={p} />
          {t >= at0 - 0.25 && <text x={cardX + 420} y={250 + i * 190 + 42} textAnchor="end" fontFamily={MONO} fontSize={40} fill={p.paper} opacity={done ? 0.6 : 0.3} textDecoration="line-through">{a}</text>}
        </g>; })}
      <g opacity={ramp(t, 0.1, 0.5)}>
        <FitLines text={nameNow} x={110} y={190} size={110} maxW={1240} family={GROT} weight={500} spacing={26} minK={0.6} fill={p.paper} />
        <FitLines text={sub.toUpperCase()} x={116} y={252} size={40} maxW={1240} family={MONO} spacing={3} minK={0.75} up={false} fill={p.ink} />
      </g>
      <Furniture p={p} t={t} left="HOLO 03  ·  VERSION SWAP" right={swapped ? 'V4 LOADED' : 'V3'} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Target lock (signature)
/** A list of parts, counted: each part gets an oversized box that snaps to fit, flashes on the beat, and pulls a
 *  leader out to its card. Locked parts stay boxed (dimmer) so the count builds up on the object itself. */
const TargetLock: React.FC<SceneProps> = ({ palette, at = 0, title = 'AERO 4', sub = 'What it carries', items = ['Camera|4K 60', 'Motors|4 × 2,300 kV', 'Battery|5,000 mAh', 'Skids|Carbon'] }) => {
  const t = useT(at), p = usePalette(HOLO_SPEC, palette), id = 'tl', frame = Math.round(t * 30);
  const cx = 700, cy = 640, yaw = 0.9 + t * 0.1, pitch = 0.48;
  const segs = drone(0, t * 9), pr = projector(yaw, pitch, cx, cy, lerp(270, 290, ramp(t, 0, 5, inOut)));
  const parts = ['camera', 'motor0', 'battery', 'legs'], parsed = items.map((s) => s.split('|'));
  const when = (i: number) => 0.5 + i * 0.8, railX = 1400, railY = (i: number) => 220 + i * 170;
  const locked = parts.filter((_, i) => t >= when(i)).length;
  const cur = Math.max(0, locked - 1);
  return (
    <Stage bg={p.ground}>
      <Defs id={id} />
      <rect width={W} height={H} fill={`url(#${id}-room)`} />
      <Dots p={p} t={t} />
      <Pad cx={cx} cy={pr([0, 0, 0])[1] + 10} p={p} id={id} t={t} />
      <Faces quads={droneFaces(0)} pr={pr} p={p} hot={locked ? [parts[cur]] : []} />
      <Wire segs={segs} pr={pr} p={p} id={id} flicker={0.92 + 0.08 * Math.sin(t * 37) * Math.sin(t * 11)} hot={locked ? [parts[cur]] : []} />
      <Interference t={t} p={p} />
      {parts.map((part, i) => { const b = bboxOf(segs, pr, part), on = t >= when(i);
        return on && <g key={i} opacity={i === cur ? 1 : 0.45}>
          <Lock b={b} t={t} at={when(i)} p={p} />
          <Leader x={b.cx} y={b.cy} tx={railX} ty={railY(i) + 66} on={ramp(t, when(i) + 0.15, 0.45, (u) => u)} p={p} />
          <text x={b.x0 - 14} y={b.y0 - 14} fontFamily={MONO} fontSize={26} fill={p.ink} textAnchor="end" opacity={0.85}>{String(i + 1).padStart(2, '0')}</text>
        </g>; })}
      {parsed.map(([n, v], i) => <Card key={i} x={railX} y={railY(i)} w={440} name={n} value={v ?? ''} on={ramp(t, when(i) + 0.5, 0.3)} t={t} at={when(i) + 0.55} frame={frame} p={p} />)}
      <g opacity={ramp(t, 0.1, 0.5)}>
        <FitLines text={title} x={110} y={170} size={96} maxW={1240} family={GROT} weight={500} spacing={22} minK={0.6} fill={p.paper} />
        <FitLines text={sub.toUpperCase()} x={116} y={230} size={40} maxW={1240} family={MONO} spacing={3} minK={0.75} up={false} fill={p.ink} />
      </g>
      <g transform={`translate(110 ${H - 150})`}>
        <text fontFamily={MONO} fontWeight={700} fontSize={84} fill={locked === parts.length ? p.accent : p.paper}>{`${locked}/${parts.length}`}</text>
        <text x={6} y={56} fontFamily={MONO} fontSize={40} letterSpacing={3} fill={p.ink}>PARTS LOCKED</text>
      </g>
      <Furniture p={p} t={t} left="HOLO 04  ·  TARGET LOCK" right={`TRACK ${parts[cur].replace(/\d/, '').toUpperCase()}`} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Rolling value (signature)
/** The one number that pays off: it scrambles big in the middle, locks right to left, turns warm on the word, then
 *  docks to the side rail beside a small model of the thing it belongs to. */
const RollingValue: React.FC<SceneProps> = ({ palette, at = 0, title = 'Top speed', sub = 'AERO 4 · level flight', values = [68], items = ['km/h'] }) => {
  const t = useT(at), p = usePalette(HOLO_SPEC, palette), id = 'rv', frame = Math.round(t * 30);
  const value = String(values[0] ?? 68), unit = items[0] ?? '';
  const lockAt = 1.0, done = lockAt + value.length * 0.05, dock = ramp(t, 3.0, 0.3, inOut);
  const yaw = 0.4 + t * 0.25;
  const segs = drone(0, t * 12), pr = projector(yaw, 0.45, lerp(1480, 780, dock), lerp(860, 640, dock), lerp(130, 280, dock));
  const big = lerp(300, 110, dock), vx = lerp(W / 2 - 300, 1424, dock), vy = lerp(640, 452, dock);
  const warm = t >= done;
  return (
    <Stage bg={p.ground}>
      <Defs id={id} />
      <rect width={W} height={H} fill={`url(#${id}-room)`} />
      <Dots p={p} t={t} />
      <g opacity={lerp(0.45, 1, dock)}>
        <Pad cx={pr([0, 0, 0])[0]} cy={pr([0, 0, 0])[1] + 10} p={p} id={id} t={t} />
        <Faces quads={droneFaces(0)} pr={pr} p={p} />
        <Wire segs={segs} pr={pr} p={p} id={id} flicker={0.92 + 0.08 * Math.sin(t * 37) * Math.sin(t * 11)} />
      </g>
      <Interference t={t} p={p} />
      {dock > 0 && <g opacity={dock}>
        <rect x={1390} y={300} width={470} height={200} fill={p.ground2} opacity={0.9} stroke={p.dim} strokeWidth={1.5} />
        <FitLines text={title.toUpperCase()} x={1414} y={358} size={40} maxW={420} family={MONO} spacing={2} minK={0.8} up={false} fill={p.ink} />
      </g>}
      {warm && t < done + 0.18 && <rect x={vx - 40} y={vy - big} width={big * value.length * 0.62 + 80} height={big * 1.15} fill={HOT} opacity={0.12} />}
      <g transform={`translate(${vx} ${vy})`}>
        <text fontFamily={MONO} fontWeight={700} fontSize={big} fill={warm ? p.accent : p.paper}>{rolled(value, t, lockAt, frame)}</text>
        <text x={value.length * big * 0.6 + big * 0.12} y={0} fontFamily={MONO} fontSize={big * 0.4} fill={p.ink} opacity={ramp(t, done, 0.2)}>{unit}</text>
      </g>
      <g opacity={ramp(t, 0.1, 0.4) * (1 - dock)}>
        <FitLines text={title.toUpperCase()} x={W / 2} y={330} size={44} maxW={W - 360} family={MONO} spacing={8} minK={0.8} textAnchor="middle" fill={p.ink} />
      </g>
      <g opacity={ramp(t, 0.1, 0.5)}>
        <FitLines text={sub.toUpperCase()} x={110} y={H - 120} size={40} maxW={W - 260} family={MONO} spacing={3} minK={0.75} fill={p.ink} />
      </g>
      <Furniture p={p} t={t} left="HOLO 05  ·  READOUT" right={warm ? 'LOCKED' : 'READING'} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Local explode (signature)
/** Why a number is true: lock on the part, slide its shell along the assembly axis while the contents glow hot and
 *  the camera pushes in about 10%, hold while the line is spoken, then close the shell again. */
const LocalExplode: React.FC<SceneProps> = ({ palette, at = 0, title = 'Why 34 minutes', sub = 'Battery', items = ['4 cells|5,000 mAh', 'Pack|310 g'] }) => {
  const t = useT(at), p = usePalette(HOLO_SPEC, palette), id = 'le', frame = Math.round(t * 30);
  const open = ramp(t, 1.0, 0.8, inOut) * (1 - ramp(t, 3.9, 0.4, inOut));
  const push = ramp(t, 1.0, 1.2, inOut) * (1 - ramp(t, 3.9, 0.6, inOut));
  const cx = 760, cy = 760, yaw = 0.62 + t * 0.06, pitch = lerp(0.44, 0.5, push);
  const segs = drone(0.45 * open, t * 9), pr = projector(yaw, pitch, cx, cy, lerp(280, 308, push));
  // the cells inside the pack: four small boxes, shown while open
  const cells: Seg[] = [-0.225, -0.075, 0.075, 0.225].flatMap((z) => box([0, BODY_Y - 0.02, z * 1.9], [0.26, 0.075, 0.07], 'cells', 2));
  const bat = bboxOf(segs, pr, 'battery'), hot = open > 0.3 ? ['battery', 'cells'] : [];
  const parsed = items.map((s) => s.split('|')), cardX = 1400;
  return (
    <Stage bg={p.ground}>
      <Defs id={id} />
      <rect width={W} height={H} fill={`url(#${id}-room)`} />
      <Dots p={p} t={t} />
      <Pad cx={cx} cy={pr([0, 0, 0])[1] + 10} p={p} id={id} t={t} />
      <Faces quads={droneFaces(0.45 * open)} pr={pr} p={p} solid={0.3 * open} hot={hot} dimmed={open > 0.05 ? ['shell'] : []} />
      <Wire segs={open > 0.2 ? [...segs, ...cells] : segs} pr={pr} p={p} id={id} flicker={0.92 + 0.08 * Math.sin(t * 37) * Math.sin(t * 11)} hot={hot} dimmed={open > 0.05 ? ['shell'] : []} />
      {open > 0.05 && (() => { const a = pr([0.5, BODY_Y + 0.2, -0.7]), b = pr([0.5, BODY_Y + 0.2 + 0.45 * open, -0.7]);
        return <g opacity={open}><path d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} stroke={p.ink} strokeWidth={2} strokeDasharray="6 6" /><path d={`M ${b[0] - 9} ${b[1] + 12} L ${b[0]} ${b[1]} L ${b[0] + 9} ${b[1] + 12}`} fill="none" stroke={p.ink} strokeWidth={2} /></g>; })()}
      <Interference t={t} p={p} />
      <Lock b={bat} t={t} at={0.5} p={p} />
      {parsed.map(([n, v], i) => <g key={i}>
        <Leader x={bat.cx} y={bat.cy} tx={cardX} ty={330 + i * 190 + 66} on={ramp(t, 1.8 + i * 0.4, 0.45, (u) => u) * (1 - ramp(t, 3.9, 0.2))} p={p} />
        <Card x={cardX} y={330 + i * 190} w={440} name={n} value={v ?? ''} on={ramp(t, 2.1 + i * 0.4, 0.3) * (1 - ramp(t, 4.0, 0.3))} t={t} at={2.15 + i * 0.4} frame={frame} p={p} />
      </g>)}
      <g opacity={ramp(t, 0.1, 0.5)}>
        <FitLines text={title} x={110} y={170} size={84} maxW={1240} family={GROT} weight={500} spacing={12} minK={0.6} fill={p.paper} />
        <FitLines text={sub.toUpperCase()} x={116} y={230} size={40} maxW={1240} family={MONO} spacing={3} minK={0.75} up={false} fill={p.ink} />
      </g>
      <Furniture p={p} t={t} left="HOLO 06  ·  LOCAL EXPLODE" right={open > 0.5 ? 'SHELL OPEN' : 'SHELL CLOSED'} />
    </Stage>
  );
};

export const HOLO_LOOKS = [HOLO_SPEC];
export const HOLO_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'holo-spec/hud-scan': HudScan,
  'holo-spec/spec-panels': SpecPanels,
  'holo-spec/version-swap': VersionSwap,
  'holo-spec/target-lock': TargetLock,
  'holo-spec/rolling-value': RollingValue,
  'holo-spec/local-explode': LocalExplode,
};
