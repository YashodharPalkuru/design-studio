// Silhouette Beat signature scenes: solid near-black figures with real poses against a blazing sky whose colour is the
// clock, a huge sun, and still water that doubles everything (wobbling reflections, a glitter column, ripples with a
// bright crest, droplets as bright beads). Poses snap in over about four frames with a small overshoot and hold until
// the next beat. Type is cream, left-aligned on the dark water, one word per beat with a ripple under it.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, back, clamp, easeOut, inOut, lerp, ramp, rnd, useT, usePalette, type Palette, type SceneProps } from './shared.tsx';
import { SILHOUETTE_BEAT } from './titles.tsx';
import { SANS, blob, fit, glyphs, mix, ramp3, solid } from './type.ts';

// ---------------------------------------------------------------- sky and water

/** Sky keys from top to horizon at phase 0 (gold), 0.5 (crimson), 1 (violet dusk). */
const SKY = [
  ['#a82a64', '#ee5a48', '#ffa040', '#ffe39a'],
  ['#5e1450', '#d61f62', '#fc4d2b', '#ffb067'],
  ['#1a083d', '#380a52', '#a3194f', '#fc6a3a'],
];
const skyAt = (ph: number) => [0, 1, 2, 3].map((i) => ramp3(SKY.map((k) => k[i]), ph));

type Sun = { x: number; y: number; r: number };
type Fig = { base: number; node: React.ReactNode };

/** The whole world under one camera: sky, sun, clouds, water with glitter, reflections, figures with a sun-side rim, and
 *  water light (ripples, droplets) drawn by `light`. `T` is water time: hold it to freeze the water. */
const World: React.FC<{ id: string; p: Palette; ph: number; sun: Sun; hz: number; T: number; figs: Fig[]; light?: React.ReactNode; rays?: number; cam?: { x: number; y: number; z: number } }> =
  ({ id, p, ph, sun, hz, T, figs, light, rays = 1, cam = { x: W / 2, y: H / 2, z: 1 } }) => {
    const sky = skyAt(ph), wTop = mix(sky[3], sky[2], 0.35), wMid = mix(sky[2], '#2a0a2a', 0.45), wBot = mix(sky[1], '#0c0410', 0.72);
    const rimDx = (cam.x - sun.x) > 0 ? 3 : -3;
    // shimmer rows: closer together near the horizon
    const rows = Array.from({ length: 70 }, (_, k) => { const v = Math.pow((k + 0.5) / 70, 1.7); return { y: hz + 4 + v * (H * 1.4 - hz), v, k }; });
    return (
      <AbsoluteFill style={{ background: sky[0], overflow: 'hidden' }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id={`${id}-sky`} gradientUnits="userSpaceOnUse" x1="0" y1={hz - 720} x2="0" y2={hz}>
              <stop offset="0" stopColor={sky[0]} /><stop offset="0.35" stopColor={sky[1]} /><stop offset="0.72" stopColor={sky[2]} /><stop offset="1" stopColor={sky[3]} />
            </linearGradient>
            <linearGradient id={`${id}-streak`} gradientUnits="userSpaceOnUse" x1="0" y1={hz} x2="0" y2={hz + 700}><stop offset="0" stopColor="#fff1cf" stopOpacity={0.75} /><stop offset="0.45" stopColor="#ffc46b" stopOpacity={0.35} /><stop offset="1" stopColor="#ffc46b" stopOpacity={0} /></linearGradient>
            <filter id={`${id}-sblur`} x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="14 4" /></filter>
            <linearGradient id={`${id}-water`} gradientUnits="userSpaceOnUse" x1="0" y1={hz} x2="0" y2={hz + 520}>
              <stop offset="0" stopColor={wTop} /><stop offset="0.25" stopColor={wMid} /><stop offset="1" stopColor={wBot} />
            </linearGradient>
            <radialGradient id={`${id}-glow`}><stop offset="0" stopColor={p.paper} stopOpacity={0.95} /><stop offset="0.3" stopColor="#ffd890" stopOpacity={0.55} /><stop offset="1" stopColor={sky[2]} stopOpacity={0} /></radialGradient>
            <radialGradient id={`${id}-ray`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform={`translate(${sun.x} ${sun.y}) scale(1500)`}><stop offset="0.15" stopColor={p.paper} stopOpacity={0.5} /><stop offset="1" stopColor={p.paper} stopOpacity={0} /></radialGradient>
            <filter id={`${id}-soft`} x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="4 2.5" /></filter>
            <clipPath id={`${id}-above`}><rect x={-4000} y={-4000} width={12000} height={4000 + hz} /></clipPath>
            <filter id={`${id}-wob`} x="-20%" y="-5%" width="140%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.09" numOctaves={2} seed={Math.floor(T * 6) % 50} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={26} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <filter id={`${id}-rim`} x="-10%" y="-10%" width="120%" height="120%">
              <feOffset in="SourceAlpha" dx={-rimDx} dy={2} result="o" />
              <feComposite in="SourceAlpha" in2="o" operator="out" result="edge" />
              <feFlood floodColor={p.paper} /><feComposite in2="edge" operator="in" result="rim" />
              <feGaussianBlur in="rim" stdDeviation={1.2} result="rimb" />
              <feGaussianBlur in="SourceAlpha" stdDeviation={6} result="halo0" />
              <feFlood floodColor="#ffd59a" floodOpacity={0.22} /><feComposite in2="halo0" operator="in" result="halo" />
              <feMerge><feMergeNode in="halo" /><feMergeNode in="SourceGraphic" /><feMergeNode in="rimb" /></feMerge>
            </filter>
          </defs>
          <g transform={`translate(${W / 2} ${H / 2}) scale(${cam.z}) translate(${-cam.x} ${-cam.y})`}>
            <rect x={-3000} y={-3000} width={9000} height={3000 + hz} fill={`url(#${id}-sky)`} />
            {/* rays from the sun */}
            {rays > 0 && <g opacity={0.2 * rays}>{Array.from({ length: 11 }, (_, i) => { const a = -Math.PI + (i + 0.5) * (Math.PI / 11) + Math.sin(T * 0.2 + i) * 0.01, w = 0.035 + 0.03 * rnd(i + 4);
              return <polygon key={i} points={`${sun.x},${sun.y} ${sun.x + Math.cos(a - w) * 3000},${sun.y + Math.sin(a - w) * 3000} ${sun.x + Math.cos(a + w) * 3000},${sun.y + Math.sin(a + w) * 3000}`} fill={`url(#${id}-ray)`} />; })}</g>}
            {/* sun, glow and flare band */}
            <g clipPath={`url(#${id}-above)`}>
              <circle cx={sun.x} cy={sun.y} r={sun.r * 3.2} fill={`url(#${id}-glow)`} opacity={0.85} />
              <circle cx={sun.x} cy={sun.y} r={sun.r} fill={p.paper} />
              <circle cx={sun.x} cy={sun.y} r={sun.r * 1.04} fill="none" stroke="#ffe9b8" strokeWidth={sun.r * 0.06} opacity={0.6} />
            </g>
            <ellipse cx={sun.x} cy={hz - 4} rx={sun.r * 5} ry={10} fill={p.paper} opacity={0.5} />
            <rect x={-3000} y={hz - 3} width={9000} height={6} fill={p.paper} opacity={0.55} />
            {/* cloud streaks, lit on the side toward the sun */}
            {Array.from({ length: 9 }, (_, i) => { const cy = 90 + i * (hz - 260) / 9 + rnd(i) * 40, cx = ((rnd(i + 9) * 2600 + T * (6 + i * 2)) % 2900) - 500, len = 380 + rnd(i + 2) * 700, th = 10 + rnd(i + 5) * 22;
              return <g key={i} opacity={0.75} filter={`url(#${id}-soft)`}>
                <path d={blob([[cx, cy], [cx + len * 0.45, cy - th], [cx + len, cy + 2], [cx + len * 0.5, cy + th * 0.6]])} fill={mix(sky[1], '#3a0a3a', 0.35)} opacity={0.55} />
                <path d={blob([[cx + len * 0.1, cy + th * 0.35], [cx + len * 0.5, cy + th * 0.15], [cx + len * 0.9, cy + th * 0.4], [cx + len * 0.5, cy + th * 0.75]])} fill={mix(sky[3], p.paper, 0.4)} opacity={0.45} />
              </g>; })}
            {/* water */}
            <rect x={-3000} y={hz} width={9000} height={3000} fill={`url(#${id}-water)`} />
            <ellipse cx={sun.x} cy={hz + 60} rx={sun.r * 1.4} ry={160} fill={`url(#${id}-glow)`} opacity={0.55} />
            {/* the long sun streak: a soft column down the water under the sun, widening toward us */}
            <polygon points={`${sun.x - sun.r * 0.22},${hz} ${sun.x + sun.r * 0.22},${hz} ${sun.x + sun.r * 0.7},${hz + 700} ${sun.x - sun.r * 0.7},${hz + 700}`} fill={`url(#${id}-streak)`} filter={`url(#${id}-sblur)`} opacity={0.8 + 0.1 * Math.sin(T * 1.7)} />
            {rows.map(({ y, v, k }) => Array.from({ length: 16 }, (_, j) => {
              const seed = k * 31 + j, len = (30 + 240 * rnd(seed)) * (0.35 + v * 2.2), th = 1.5 + v * 9;
              const x0 = -900 + ((rnd(seed + 7) * 3700 + Math.sin(T * 0.9 + seed) * 18 * (0.3 + v)) % 3700);
              const spread = 70 + v * 900, d = Math.abs(x0 + len / 2 - sun.x), inCol = d < spread;
              const c = inCol ? (rnd(seed + 3) > 0.35 ? p.paper : '#ffc46b') : mix(sky[3], sky[2], rnd(seed + 1));
              const op = inCol ? (0.95 - (d / spread) * 0.65) * (0.55 + 0.45 * Math.sin(T * 2.3 + seed * 1.7)) : 0.18 + 0.18 * rnd(seed + 2);
              return <rect key={`${k}-${j}`} x={x0} y={y} width={len} height={th} rx={th / 2} fill={c} opacity={clamp(op)} />;
            }))}
            {/* reflections: the same shapes flipped at their own waterline, wobbled and darkened */}
            <g filter={`url(#${id}-wob)`} opacity={0.82}>
              {figs.map((f, i) => <g key={i} transform={`translate(0 ${2 * f.base}) scale(1 -1)`}>{f.node}</g>)}
            </g>
            {/* figures */}
            <g filter={`url(#${id}-rim)`}>{figs.map((f, i) => <g key={i}>{f.node}</g>)}</g>
            {light}
          </g>
        </svg>
      </AbsoluteFill>
    );
  };

/** A ripple ring on the water with a bright crest, `age` seconds old. */
const Ripple: React.FC<{ x: number; y: number; age: number; s?: number; c: string }> = ({ x, y, age, s = 1, c }) => age < 0 || age > 1.6 ? null : (
  <g opacity={clamp(1 - age / 1.6)}>
    <ellipse cx={x} cy={y} rx={(20 + age * 160) * s} ry={(4 + age * 26) * s} fill="none" stroke={c} strokeWidth={5 * s} opacity={0.85} />
    <ellipse cx={x} cy={y + 4 * s} rx={(10 + age * 110) * s} ry={(2 + age * 16) * s} fill="none" stroke={c} strokeWidth={3 * s} opacity={0.5} />
  </g>
);

/** Back-lit droplets thrown from (x, y): bright beads on a ballistic arc; `age` frozen = droplets hang. */
const Drops: React.FC<{ x: number; y: number; age: number; n?: number; s?: number; seed?: number; c: string; dir?: number }> = ({ x, y, age, n = 22, s = 1, seed = 1, c, dir = 1 }) => age < 0 || age > 1.4 ? null : (
  <g>{Array.from({ length: n }, (_, i) => { const vx = (rnd(seed + i) - 0.3) * 520 * dir * s, vy = -(260 + rnd(seed + i * 3) * 520) * s, g = 1400 * s;
    const px = x + vx * age, py = y + vy * age + 0.5 * g * age * age; if (py > y + 6) return null;
    const r = (3 + rnd(seed + i * 7) * 6) * s; return <circle key={i} cx={px} cy={py} r={r} fill={c} opacity={0.95} />; })}</g>
);

// ---------------------------------------------------------------- figures

/** A pose: absolute segment angles in degrees (0 = straight down, 90 = forward, 180 = up), near limb first. */
export type Pose = { lean: number; head: number; ua: [number, number]; fa: [number, number]; th: [number, number]; sh: [number, number] };
const P = (lean: number, head: number, ua: [number, number], fa: [number, number], th: [number, number], sh: [number, number]): Pose => ({ lean, head, ua, fa, th, sh });
export const POSES: Record<string, Pose> = {
  stand: P(0, 0, [8, -8], [4, -4], [2, -2], [0, 0]),
  armsUp: P(-2, -6, [160, 200], [172, 188], [6, -6], [0, 0]),
  clap: P(4, 4, [130, 120], [200, 190], [4, -4], [0, 0]),
  reach: P(8, 12, [150, -30], [160, -20], [8, -14], [0, -6]),
  lunge: P(14, 8, [100, -70], [95, -75], [60, -22], [0, -10]),
  armsOut: P(0, 0, [92, -92], [96, -96], [10, -10], [2, -2]),
  kick: P(-12, -4, [60, -120], [40, -140], [100, -4], [95, 0]),
  bow: P(48, 60, [30, 20], [10, 5], [4, -6], [0, 0]),
  crouch: P(30, 30, [40, 20], [80, 70], [80, 40], [-20, -30]),
  leap: P(18, 14, [140, -150], [155, -160], [100, -70], [92, -10]),
  pointUp: P(-4, -14, [168, 30], [176, 10], [4, -6], [0, 0]),
  runA: P(16, 12, [-50, 60], [40, 140], [60, -30], [-20, -70]),
  runB: P(16, 12, [60, -50], [140, 40], [-30, 60], [-70, -20]),
  walkA: P(4, 4, [-22, 24], [-8, 50], [24, -18], [8, -30]),
  walkB: P(4, 4, [24, -22], [50, -8], [-18, 24], [-30, 8]),
};
const mixPose = (a: Pose, b: Pose, u: number): Pose => {
  const L = (x: number, y: number) => x + (y - x) * u, L2 = (x: [number, number], y: [number, number]): [number, number] => [L(x[0], y[0]), L(x[1], y[1])];
  return { lean: L(a.lean, b.lean), head: L(a.head, b.head), ua: L2(a.ua, b.ua), fa: L2(a.fa, b.fa), th: L2(a.th, b.th), sh: L2(a.sh, b.sh) };
};
/** The pose at time t on a beat grid: snaps to the next key in about four frames with a small overshoot, then holds. */
const onBeat = (keys: string[], t: number, beat: number, delay = 0) => {
  const x = Math.max(0, t - delay), i = Math.floor(x / beat), u = (x - i * beat) / 0.14;
  const a = POSES[keys[Math.max(0, i - 1) % keys.length]], b = POSES[keys[i % keys.length]];
  const k = i === 0 ? b : mixPose(a, b, back(u));
  return alive(k, i === 0 ? -1 : x - i * beat, x, delay * 7);
};
/** Follow-through: after a hit at age 0 the body settles (head lags, arms swing past and back); in a hold it breathes. */
const alive = (k: Pose, age: number, t: number, seed = 0): Pose => {
  const settle = age < 0 ? 0 : Math.exp(-age * 6) * Math.sin(age * 20), br = Math.sin(t * 3.1 + seed);
  return { ...k, lean: k.lean + 3.5 * settle + 1.2 * br, head: k.head - 9 * settle + 2 * br,
    ua: [k.ua[0] + 7 * settle, k.ua[1] - 7 * settle], fa: [k.fa[0] + 12 * settle, k.fa[1] - 12 * settle] };
};

const dir = (deg: number) => { const r = (deg * Math.PI) / 180; return [Math.sin(r), Math.cos(r)]; };
/** A tapered limb from a to b: two circles and a hull whose sides swell like a muscle (`belly`, a share of the width
 *  at `at` along the limb, more on the `lean` side: +1 the left of a->b, -1 the right), so a calf or a forearm reads
 *  as drawn, not as a ruler-straight stick. */
const Limb: React.FC<{ a: number[]; b: number[]; wa: number; wb: number; belly?: number; at?: number; lean?: number }> = ({ a, b, wa, wb, belly = 0.16, at = 0.38, lean = 0 }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const m = [a[0] + dx * at, a[1] + dy * at], wm = wa + (wb - wa) * at, s1 = wm / 2 + belly * wa * (1 + lean * 0.6), s2 = wm / 2 + belly * wa * (1 - lean * 0.6);
  // a quadratic through the swell point: its control sits twice as far out as the curve's own peak
  const c1 = [m[0] + nx * (2 * s1 - (wa + wb) / 4), m[1] + ny * (2 * s1 - (wa + wb) / 4)], c2 = [m[0] - nx * (2 * s2 - (wa + wb) / 4), m[1] - ny * (2 * s2 - (wa + wb) / 4)];
  return <><path d={`M ${a[0] + nx * wa / 2} ${a[1] + ny * wa / 2} Q ${c1[0]} ${c1[1]} ${b[0] + nx * wb / 2} ${b[1] + ny * wb / 2} L ${b[0] - nx * wb / 2} ${b[1] - ny * wb / 2} Q ${c2[0]} ${c2[1]} ${a[0] - nx * wa / 2} ${a[1] - ny * wa / 2} Z`} /><circle cx={a[0]} cy={a[1]} r={wa / 2} /><circle cx={b[0]} cy={b[1]} r={wb / 2} /></>;
};

/** A drawn hand: the palm, the fingers together narrowing to the tip, and a thumb set off at an angle, so a raised
 *  or pointing arm ends in a hand rather than a rounded stick end. */
const Hand: React.FC<{ a: number[]; b: number[]; u: number; wa: number; wb: number }> = ({ a, b, u, wa, wb }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], palm = [a[0] + dx * 0.7, a[1] + dy * 0.7];
  const r = 0.7, tx = Math.cos(r) * dx - Math.sin(r) * dy, ty = Math.sin(r) * dx + Math.cos(r) * dy, th = [a[0] + tx * 0.62, a[1] + ty * 0.62];
  return <><Limb a={a} b={palm} wa={wa} wb={wb} belly={0.1} /><Limb a={palm} b={b} wa={wb * 0.9} wb={0.06 * u} belly={0} /><Limb a={[a[0] + dx * 0.15, a[1] + dy * 0.15]} b={th} wa={wb * 0.55} wb={0.05 * u} belly={0} /></>;
};

export type Gear = { hat?: 'brim' | 'cap' | 'turban' | 'bun' | 'pony' | 'pot' | 'crown'; skirt?: boolean; staff?: boolean; bag?: boolean; /** a draped garment to mid-shin with a sash end */ dhoti?: boolean; /** a long bow held in the near hand */ bow?: boolean };
/** `cast: 'epic'` dresses a scene's people for myth and legend: crowns or turbans, dhotis, a bow or a staff. */
export const epicGear = (g: Gear | undefined, i: number): Gear => ({ hat: i % 3 === 1 ? 'turban' : 'crown', dhoti: true, bow: i % 3 === 0, staff: i % 3 === 2 });
/** One person in profile facing right (flip = facing left), feet on `y` unless lifted; h = standing height in px. */
export const Person: React.FC<{ x: number; y: number; h: number; pose: Pose; flip?: boolean; lift?: number; gear?: Gear; fill: string; /** 0 profile .. 1 facing us */ front?: number }> = ({ x, y, h, pose, flip, lift = 0, gear = {}, fill, front = 0 }) => {
  const u = h / 8, thigh = 2.05 * u, shin = 2.0 * u, ua = 1.5 * u, fa = 1.35 * u, T = 2.75 * u, hr = 0.5 * u;
  // legs from pelvis at origin; feet set the height
  const legs = [0, 1].map((k) => { const k1 = dir(pose.th[k]), k2 = dir(pose.sh[k]); const knee = [k1[0] * thigh, k1[1] * thigh]; const ank = [knee[0] + k2[0] * shin, knee[1] + k2[1] * shin]; return { knee, ank }; });
  const low = Math.max(...legs.map((l) => l.ank[1])) + 0.22 * u;
  const pel = [0, -low - lift], hipW = 0.42 * u * front;
  const lg = legs.map((l, k) => ({ hip: [pel[0] + (k ? -hipW : hipW), pel[1]], knee: [pel[0] + l.knee[0] + (k ? -hipW : hipW), pel[1] + l.knee[1]], ank: [pel[0] + l.ank[0] + (k ? -hipW : hipW), pel[1] + l.ank[1]] }));
  const foot = (a: number[], k: number) => <path key={k} d={`M ${a[0] - 0.14 * u} ${a[1] - 0.14 * u} L ${a[0] + 0.8 * u} ${a[1] + 0.14 * u} L ${a[0] + 0.72 * u} ${a[1] + 0.26 * u} L ${a[0] - 0.2 * u} ${a[1] + 0.22 * u} Z`} />;
  const sp = dir(180 - pose.lean), neck = [pel[0] + sp[0] * T, pel[1] + sp[1] * T];
  const shC = [pel[0] + sp[0] * T * 0.86, pel[1] + sp[1] * T * 0.86], shW = 0.95 * u * front;
  const hd = dir(180 - pose.lean - pose.head * 0.5), head = [neck[0] + hd[0] * hr * 1.3, neck[1] + hd[1] * hr * 1.3];
  const arms = [0, 1].map((k) => { const s0 = [shC[0] + (k ? -shW : shW), shC[1]]; const a1 = dir(pose.ua[k]), a2 = dir(pose.fa[k]); const el = [s0[0] + a1[0] * ua, s0[1] + a1[1] * ua]; const hand = [el[0] + a2[0] * fa, el[1] + a2[1] * fa]; const tip = [hand[0] + a2[0] * 0.5 * u, hand[1] + a2[1] * 0.5 * u]; return { s0, el, hand, tip }; });
  // torso in its own frame (x forward, y up the spine), rotated by lean
  const rot = (px: number, py: number) => { const c = Math.cos((pose.lean * Math.PI) / 180), s = Math.sin((pose.lean * Math.PI) / 180); return [pel[0] + px * c + py * s, pel[1] + px * s - py * c] as [number, number]; };
  const F = (a: number, b: number) => a + (b - a) * front;
  const torso = blob([rot(F(0.36, 0.4) * u, T * 0.98), rot(F(0.62, 1.12) * u, T * F(0.74, 0.86)), rot(F(0.4, 0.62) * u, T * 0.42), rot(F(0.52, 0.72) * u, T * 0.08), rot(F(0.1, 0.3) * u, -0.32 * u), rot(F(-0.5, -0.3) * u, -0.32 * u), rot(F(-0.5, -0.72) * u, T * 0.08), rot(F(-0.44, -0.62) * u, T * 0.42), rot(F(-0.56, -1.12) * u, T * F(0.8, 0.86)), rot(F(-0.18, -0.4) * u, T * 1.0)]);
  const hb = (deg: number, r: number): [number, number] => { const d = dir(180 - pose.lean - pose.head - deg); return [head[0] + d[0] * r, head[1] + d[1] * r]; };
  const pf = 1 - front, nose = hb(88, hr * (1 + 0.22 * pf)), chin = hb(140, hr * (1 + 0.08 * pf)), brow = hb(62, hr * (1 + 0.06 * pf));
  const hat = gear.hat;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} fill={fill} stroke="none">
      {/* far limbs */}
      <Limb a={lg[1].hip} b={lg[1].knee} belly={0.08} lean={-0.6} wa={0.66 * u} wb={0.44 * u} /><Limb a={lg[1].knee} b={lg[1].ank} belly={0.2} at={0.3} lean={1} wa={0.44 * u} wb={0.24 * u} />{foot(lg[1].ank, 1)}
      <Limb a={arms[1].s0} b={arms[1].el} wa={0.4 * u} wb={0.3 * u} /><Limb a={arms[1].el} b={arms[1].hand} wa={0.3 * u} wb={0.2 * u} /><Hand a={arms[1].hand} b={arms[1].tip} u={u} wa={0.24 * u} wb={0.17 * u} />
      {/* body */}
      <path d={torso} />
      <Limb a={neck} b={head} belly={0} wa={0.36 * u} wb={0.36 * u} />
      <circle cx={head[0]} cy={head[1]} r={hr} />
      <path d={blob([brow, nose, hb(108, hr * 0.98), chin, hb(175, hr * 0.85), [head[0], head[1]]])} />
      {hat === 'brim' && <><ellipse cx={head[0]} cy={head[1] - hr * 0.55} rx={hr * 2.2} ry={hr * 0.28} /><path d={blob([[head[0] - hr * 0.85, head[1] - hr * 0.5], [head[0], head[1] - hr * 1.55], [head[0] + hr * 0.85, head[1] - hr * 0.5]])} /></>}
      {hat === 'cap' && <><path d={blob([[head[0] - hr, head[1] - hr * 0.1], [head[0], head[1] - hr * 1.25], [head[0] + hr, head[1] - hr * 0.1]])} /><ellipse cx={head[0] + hr * 1.1} cy={head[1] - hr * 0.25} rx={hr * 0.8} ry={hr * 0.16} /></>}
      {hat === 'crown' && <><path d={blob([[head[0] - hr * 0.95, head[1] - hr * 0.35], [head[0] - hr * 0.7, head[1] - hr * 1.7], [head[0] - hr * 0.15, head[1] - hr * 2.35], [head[0] + hr * 0.15, head[1] - hr * 2.35], [head[0] + hr * 0.7, head[1] - hr * 1.7], [head[0] + hr * 0.95, head[1] - hr * 0.35]])} /><ellipse cx={head[0] - hr * 0.55} cy={head[1] - hr * 2.6} rx={hr * 0.28} ry={hr * 0.75} transform={`rotate(-28 ${head[0] - hr * 0.55} ${head[1] - hr * 2.6})`} /></>}
      {hat === 'turban' && <ellipse cx={head[0] - hr * 0.1} cy={head[1] - hr * 0.55} rx={hr * 1.25} ry={hr * 0.85} />}
      {hat === 'bun' && <circle cx={head[0] - hr * 0.85} cy={head[1] - hr * 0.35} r={hr * 0.5} />}
      {hat === 'pony' && <path d={`M ${head[0] - hr * 0.7} ${head[1] - hr * 0.6} q ${-hr * 1.6} ${hr * 0.2} ${-hr * 1.3} ${hr * 2.2} q ${hr * 0.5} ${-hr * 1.2} ${hr * 0.9} ${-hr * 1.4} Z`} />}
      {hat === 'pot' && <><ellipse cx={head[0]} cy={head[1] - hr * 1.05} rx={hr * 0.9} ry={hr * 0.18} /><path d={blob([[head[0] - hr * 0.6, head[1] - hr * 1.0], [head[0] - hr * 1.15, head[1] - hr * 1.75], [head[0] - hr * 0.45, head[1] - hr * 2.45], [head[0] + hr * 0.45, head[1] - hr * 2.45], [head[0] + hr * 1.15, head[1] - hr * 1.75], [head[0] + hr * 0.6, head[1] - hr * 1.0]])} /><rect x={head[0] - hr * 0.35} y={head[1] - hr * 2.75} width={hr * 0.7} height={hr * 0.4} /></>}
      {/* near limbs */}
      <Limb a={lg[0].hip} b={lg[0].knee} belly={0.08} lean={-0.6} wa={0.7 * u} wb={0.46 * u} /><Limb a={lg[0].knee} b={lg[0].ank} belly={0.2} at={0.3} lean={1} wa={0.46 * u} wb={0.25 * u} />{foot(lg[0].ank, 0)}
      {gear.skirt && <path d={blob([rot(0.5 * u, T * 0.32), rot(0.7 * u, -0.2 * u), [lg[0].knee[0] + 0.5 * u, lg[0].knee[1] + 1.1 * u], [(lg[0].knee[0] + lg[1].knee[0]) / 2, Math.max(lg[0].knee[1], lg[1].knee[1]) + 1.5 * u], [lg[1].knee[0] - 0.5 * u, lg[1].knee[1] + 1.1 * u], rot(-0.7 * u, -0.2 * u), rot(-0.5 * u, T * 0.32)])} />}
      <Limb a={arms[0].s0} b={arms[0].el} wa={0.42 * u} wb={0.32 * u} /><Limb a={arms[0].el} b={arms[0].hand} wa={0.32 * u} wb={0.21 * u} /><Hand a={arms[0].hand} b={arms[0].tip} u={u} wa={0.25 * u} wb={0.18 * u} />
      {gear.dhoti && <path d={blob([rot(0.55 * u, T * 0.3), rot(0.75 * u, -0.2 * u), [lg[0].knee[0] + 0.45 * u, lg[0].knee[1] + 1.4 * u], [(lg[0].knee[0] + lg[1].knee[0]) / 2, Math.max(lg[0].knee[1], lg[1].knee[1]) + 1.2 * u], [lg[1].knee[0] - 0.45 * u, lg[1].knee[1] + 1.4 * u], rot(-0.75 * u, -0.2 * u), rot(-0.9 * u, -0.9 * u), rot(-0.55 * u, T * 0.3)])} />}
      {gear.bow && <g fill="none" stroke={fill} strokeLinecap="round"><path d={`M ${arms[0].hand[0]} ${arms[0].hand[1] - 2.2 * u} Q ${arms[0].hand[0] + 1.1 * u} ${arms[0].hand[1]} ${arms[0].hand[0]} ${arms[0].hand[1] + 2.2 * u}`} strokeWidth={0.16 * u} /><path d={`M ${arms[0].hand[0]} ${arms[0].hand[1] - 2.2 * u} L ${arms[0].hand[0]} ${arms[0].hand[1] + 2.2 * u}`} strokeWidth={0.04 * u} /></g>}
      {gear.staff && <Limb belly={0} a={[arms[0].hand[0] + 0.3 * u, arms[0].hand[1] - 1.6 * u]} b={[arms[0].hand[0] + 0.9 * u, -0.05 * u]} wa={0.14 * u} wb={0.12 * u} />}
      {gear.bag && <path d={blob([rot(-0.4 * u, T * 0.85), rot(-1.3 * u, T * 0.7), rot(-1.35 * u, T * 0.25), rot(-0.45 * u, T * 0.25)])} />}
    </g>
  );
};

/** A bullock walking in profile, facing right: hump, horns, swinging legs. h = shoulder height. */
const Bullock: React.FC<{ x: number; y: number; h: number; phase: number; fill: string }> = ({ x, y, h, phase, fill }) => {
  const s = h / 100, leg = (bx: number, ph: number) => { const a = Math.sin(ph) * 18; const k = dir(a), f = dir(a - Math.max(0, Math.sin(ph + 1)) * 30); const kn = [bx + k[0] * 34 * s, -58 * s + k[1] * 34 * s]; return <Limb a={[bx, -62 * s]} b={kn} wa={14 * s} wb={9 * s} key={bx} />; };
  const shin = (bx: number, ph: number) => { const a = Math.sin(ph) * 18; const k = dir(a), kn = [bx + k[0] * 34 * s, -58 * s + k[1] * 34 * s]; const f = dir(a * 0.4); return <Limb key={`s${bx}`} a={kn} b={[kn[0] + f[0] * 30 * s, -4 * s]} wa={9 * s} wb={7 * s} />; };
  return (
    <g transform={`translate(${x} ${y})`} fill={fill}>
      {leg(-62 * s, phase + Math.PI)}{shin(-62 * s, phase + Math.PI)}{leg(36 * s, phase)}{shin(36 * s, phase)}
      <path d={blob([[-80 * s, -60 * s], [-86 * s, -96 * s], [-40 * s, -104 * s], [10 * s, -104 * s], [30 * s, -126 * s], [50 * s, -108 * s], [64 * s, -86 * s], [56 * s, -52 * s], [0, -48 * s], [-60 * s, -50 * s]])} />
      <path d={blob([[54 * s, -100 * s], [84 * s, -98 * s], [104 * s, -72 * s], [98 * s, -60 * s], [80 * s, -66 * s], [56 * s, -76 * s]])} />
      <path d={`M ${72 * s} ${-100 * s} q ${-6 * s} ${-26 * s} ${-22 * s} ${-30 * s} q ${12 * s} ${10 * s} ${12 * s} ${30 * s} Z`} />
      <path d={`M ${84 * s} ${-98 * s} q ${8 * s} ${-26 * s} ${-2 * s} ${-36 * s} q ${4 * s} ${16 * s} ${-6 * s} ${34 * s} Z`} />
      <path d={`M ${-84 * s} ${-90 * s} q ${-14 * s} ${20 * s} ${-10 * s} ${60 * s}`} stroke={fill} strokeWidth={5 * s} fill="none" strokeLinecap="round" />
      <path d={`M ${60 * s} ${-64 * s} q ${-10 * s} ${22 * s} ${-28 * s} ${16 * s}`} />
      {leg(-44 * s, phase)}{shin(-44 * s, phase)}{leg(52 * s, phase + Math.PI)}{shin(52 * s, phase + Math.PI)}
    </g>
  );
};

/** A bird in side view, wings at `flap` (-1 down .. 1 up). */
const Bird: React.FC<{ x: number; y: number; s: number; flap: number; fill: string }> = ({ x, y, s, flap, fill }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <path d="M -30 0 Q -10 -6 18 -2 Q 30 -4 36 -1 Q 30 2 18 3 Q -10 6 -30 0 Z" />
    <path d={`M -6 -2 Q 0 ${-30 * flap} ${-14} ${-46 * flap} Q 4 ${-24 * flap} 10 -1 Z`} />
  </g>
);

// ---------------------------------------------------------------- lettering

/** Words land one per beat at lower left on the dark water, each with a small ripple; a second line below. */
const BeatWords: React.FC<{ words: string[]; t: number; at: number; beat: number; sub?: string; subAt?: number; p: Palette; x?: number; y?: number; size?: number }> = ({ words, t, at, beat, sub, subAt, p, x = 110, y = 930, size = 120 }) => {
  const line = words.join(' '), s = fit(line, size, 1250, 0.52);
  let cx = x;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
      {words.map((w, i) => { const on = at + i * beat, wx = cx; cx += (glyphs(w) + 0.6) * s * 0.5; return <Ripple key={i} x={wx + glyphs(w) * s * 0.25} y={y + 22} age={(t - on) * 0.9} s={0.9} c={p.paper} />; })}
      <text x={x} y={y} fontFamily={SANS} fontWeight={700} fontSize={s} fill={p.paper} transform={`translate(${x} ${y}) scale(0.86 1) translate(${-x} ${-y})`}>
        {words.map((w, i) => { const on = at + i * beat, u = (t - on) / 0.14; return <tspan key={i} opacity={t < on ? 0 : 1} style={{ fontSize: s * (t < on ? 1 : 0.92 + 0.08 * back(u)) }}>{(i ? ' ' : '') + w}</tspan>; })}
      </text>
      {sub && subAt !== undefined && t > subAt && <text x={x + 4} y={y + 74} fontFamily={SANS} fontWeight={500} fontSize={48} letterSpacing={solid(sub, 3)} fill={p.paper} opacity={0.9}
        style={{ clipPath: `inset(0 ${100 - clamp((t - subAt) / 0.4) * 100}% 0 0)` }}>{sub}</text>}
    </svg>
  );
};

// ---------------------------------------------------------------- scenes

/** A row of dancers changes pose together on every beat; one is late, and the camera finds it. */
const BeatInUnison: React.FC<SceneProps> = ({ palette, at = 0, items = ['ONE', 'TEAM,', 'ONE', 'BEAT'], sub = 'and one who is learning it', values = [0.5] }) => {
  const t = useT(at), p = usePalette(SILHOUETTE_BEAT, palette), beat = values[0] ?? 0.5;
  const hz = 700, sun = { x: 960, y: 640, r: 300 }, base = hz + 70;
  const keys = ['stand', 'armsUp', 'clap', 'lunge', 'armsOut', 'pointUp', 'kick', 'reach', 'armsUp', 'clap'];
  const late = 3, xs = [330, 640, 960, 1280, 1590];
  const push = inOut((t - 3.1) / 1.2), cam = { x: lerp(W / 2, xs[late], push), y: lerp(H / 2, base - 150, push), z: lerp(1, 1.3, push) };
  const figs = xs.map((x, i) => ({ base, node: <Person x={x} y={base} h={420} fill={p.ink} front={0.85} flip={i > 2} pose={onBeat(keys, t, beat, i === late ? beat * 0.5 : 0)} gear={{ hat: (['pony', 'cap', 'bun', 'brim', 'pony'] as const)[i], skirt: i === 2 || i === 4 }} /> }));
  const landed = Math.floor(Math.max(0, t) / beat);
  return (
    <AbsoluteFill>
      <World id="sbu" p={p} ph={0.38 + 0.25 * (t / 5)} sun={sun} hz={hz} T={t} figs={figs} cam={cam}
        light={<>{xs.map((x, i) => Array.from({ length: landed + 1 }, (_, b) => <Ripple key={`${i}-${b}`} x={x} y={base + 4} age={t - b * beat - (i === late ? beat * 0.5 : 0)} c={p.paper} />))}</>} />
      <BeatWords words={items} t={t} at={0.25} beat={beat} sub={sub} subAt={3.3} p={p} />
    </AbsoluteFill>
  );
};

/** The same action passes down a line, one figure per beat, under a side-on pan; each lands with a splash. */
const Cascade: React.FC<SceneProps> = ({ palette, at = 0, items = ['ONE', 'AFTER', 'ANOTHER'], values = [0.36] }) => {
  const t = useT(at), p = usePalette(SILHOUETTE_BEAT, palette), beat = values[0] ?? 0.36;
  const hz = 640, sun = { x: 1180, y: 600, r: 250 }, base = hz + 120, n = 9, gap = 300;
  const camX = lerp(760, 760 + gap * (n - 4.2), inOut((t - 0.2) / 4.4));
  const figs = Array.from({ length: n }, (_, i) => {
    const on = 0.3 + i * beat, u = (t - on) / 0.5, x = 260 + i * gap;
    const jump = u > 0 && u < 1 ? Math.sin(u * Math.PI) * 150 : 0;
    const pose = u < -0.15 ? POSES.stand : u < 0 ? mixPose(POSES.stand, POSES.crouch, back((u + 0.15) / 0.15)) : u < 1 ? mixPose(POSES.crouch, POSES.leap, back(u / 0.25)) : mixPose(POSES.leap, POSES.armsUp, back((u - 1) / 0.3));
    return { base, node: <Person x={x} y={base} h={380} fill={p.ink} pose={alive(pose, u - 1, t, i * 1.7)} lift={jump} front={0.35} gear={{ hat: (['cap', 'pony', 'brim', 'bun', 'turban', 'pony', 'cap', 'bun', 'brim'] as const)[i], skirt: i % 3 === 1 }} /> };
  });
  return (
    <AbsoluteFill>
      <World id="sca" p={p} ph={0.5 + 0.3 * (t / 5)} sun={{ ...sun, x: sun.x + (camX - 760) * 0.85 }} hz={hz} T={t} figs={figs} cam={{ x: camX, y: H / 2, z: 1 }}
        light={<>{Array.from({ length: n }, (_, i) => { const land = 0.3 + i * beat + 0.5; return <g key={i}><Ripple x={260 + i * gap} y={base + 4} age={t - land} s={1.2} c={p.paper} /><Drops x={260 + i * gap} y={base} age={t - land} seed={i * 13} c={p.paper} s={0.8} /></g>; })}</>} />
      <BeatWords words={items} t={t} at={0.6} beat={beat * 2} p={p} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <text x={1810} y={1010} textAnchor="end" fontFamily={SANS} fontWeight={700} fontSize={64} fill={p.paper} opacity={0.92}>{Math.min(n, Math.max(0, Math.floor((t - 0.8) / beat) + 1))} / {n}</text>
      </svg>
    </AbsoluteFill>
  );
};

/** Everything stops on the hit, droplets hanging in the air, while the sky keeps sinking and the camera drifts round. */
const SkyFreeze: React.FC<SceneProps> = ({ palette, at = 0, title = 'RECORD', sub = '8.95 m, the longest jump', values = [2.0], cast }) => {
  const tt = useT(at), p = usePalette(SILHOUETTE_BEAT, palette), hit = values[0] ?? 2.0;
  const t = Math.min(tt, hit), frozen = tt >= hit;
  const hz = 660, base = hz + 150, sun = { x: 1080, y: 650 + tt * 22, r: 340 };
  const take = hit - 0.55, run = t < take;
  const stride = 0.17, x = 300 + t * 290 + (run ? 0 : (t - take) * 120);
  const pose = run ? (Math.floor(t / stride) % 2 ? POSES.runA : POSES.runB) : mixPose(POSES.runA, POSES.leap, back((t - take) / 0.3));
  const lift = run ? Math.abs(Math.sin((t / stride) * Math.PI)) * 24 : Math.sin(clamp((t - take) / 1.1) * Math.PI) * 210;
  const cam = frozen ? { x: lerp(x + 40, x + 120, inOut((tt - hit) / 3)), y: lerp(H / 2, base - 420, inOut((tt - hit) / 2.4)), z: lerp(1, 1.18, inOut((tt - hit) / 3)) } : { x: Math.max(W / 2, x + 200), y: H / 2, z: 1 };
  const steps = Array.from({ length: Math.floor(take / stride) }, (_, i) => (i + 1) * stride).filter((s) => s <= t);
  return (
    <AbsoluteFill>
      <World id="sfz" p={p} ph={0.35 + 0.6 * clamp(tt / 5)} sun={sun} hz={hz} T={t} cam={cam}
        figs={[{ base, node: <Person x={x} y={base} h={470} fill={p.ink} pose={pose} lift={lift} gear={cast === 'epic' ? epicGear(undefined, 0) : { hat: 'pony' }} /> }]}
        light={<>{steps.map((s, i) => <g key={i}><Ripple x={300 + s * 290 + 40} y={base + 6} age={t - s} s={0.9} c={p.paper} /><Drops x={300 + s * 290 + 40} y={base} age={t - s} n={8} seed={i * 7} s={0.55} c={p.paper} /></g>)}
          <Drops x={300 + take * 290 + 60} y={base} age={t - take} n={34} seed={99} s={1.1} c={p.paper} /></>} />
      {frozen && <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <text x={110} y={930} fontFamily={SANS} fontWeight={700} fontSize={fit(title, 150, 1100, 0.5)} fill={p.paper} transform={`translate(110 930) scale(0.86 ${0.9 + 0.1 * back((tt - hit) / 0.14)}) translate(-110 -930)`}>{title}</text>
        <text x={114} y={1004} fontFamily={SANS} fontWeight={500} fontSize={48} letterSpacing={solid(sub, 3)} fill={p.paper} style={{ clipPath: `inset(0 ${100 - clamp((tt - hit - 0.6) / 0.5) * 100}% 0 0)` }}>{sub}</text>
      </svg>}
    </AbsoluteFill>
  );
};

/** A line of figures crosses the sun's disc, doubled in the water below, while the sun sinks. */
const LineAcrossSun: React.FC<SceneProps> = ({ palette, at = 0, title = 'THE WALK HOME', sub = 'every evening, the same road', values = [0.5], cast: castKind }) => {
  const t = useT(at), p = usePalette(SILHOUETTE_BEAT, palette), beat = values[0] ?? 0.5;
  const hz = 690, base = hz + 40, sun = { x: 1000, y: 640 + t * 14, r: 420 };
  const speed = 118, step = (i: number) => ((t / beat) + i * 0.5) * Math.PI;
  const cast: Array<{ dx: number; kind: 'p' | 'b'; gear?: Gear; h?: number }> = [
    { dx: 0, kind: 'p', gear: { hat: 'pot', skirt: true } }, { dx: -230, kind: 'p', gear: { hat: 'turban', staff: true } }, { dx: -470, kind: 'b' },
    { dx: -760, kind: 'p', gear: { hat: 'bun', skirt: true }, h: 330 }, { dx: -950, kind: 'p', gear: { hat: 'cap', bag: true } }, { dx: -1200, kind: 'p', gear: { hat: 'brim' } },
  ];
  const lead = 660 + t * speed;
  const figs = cast.map((c, i) => {
    const x = lead + c.dx, ph = step(i);
    return { base, node: c.kind === 'b' ? <Bullock x={x} y={base} h={175} phase={ph} fill={p.ink} />
      : <Person x={x} y={base} h={c.h ?? 380} fill={p.ink} pose={mixPose(POSES.walkA, POSES.walkB, (Math.sin(ph) + 1) / 2)} gear={castKind === 'epic' ? epicGear(c.gear, i) : c.gear} lift={Math.abs(Math.cos(ph)) * 6} /> };
  });
  return (
    <AbsoluteFill>
      <World id="las" p={p} ph={0.6 + 0.3 * (t / 5)} sun={sun} hz={hz} T={t} figs={figs} cam={{ x: W / 2 + t * 20, y: H / 2, z: 1.02 }}
        light={<>{Array.from({ length: 7 }, (_, i) => { const fl = Math.sin(t * 9 + i * 1.3); return <Bird key={i} x={1500 - t * 150 - i * 90 + (i % 2) * 30} y={210 + (i % 3) * 36 + i * 10} s={1.1} flap={fl} fill={p.ink} />; })}</>} />
      <BeatWords words={title.split(' ')} t={t} at={1.2} beat={beat} sub={sub} subAt={2.8} p={p} />
    </AbsoluteFill>
  );
};

/** Walking on the beat: three figures cross the shallows at sunset, each step snapping in on the beat with a ripple
 *  where the foot lands, while the title arrives one word per step on the dark water. */
const SilhouetteWalk: React.FC<SceneProps> = ({ palette, at = 0, title = 'EVERY STEP IS A SIGNAL', values = [0.5] }) => {
  const t = useT(at), p = usePalette(SILHOUETTE_BEAT, palette), beat = values[0] ?? 0.5;
  const hz = 690, base = hz + 70, sun = { x: 1180, y: 620 + t * 12, r: 330 }, stride = 74;
  // a step lands on each beat: the body travels in the first third of the beat and the legs snap to the next pose
  const k = Math.floor(Math.max(0, t) / beat), u = (Math.max(0, t) - k * beat) / beat, prog = k + easeOut(clamp(u / 0.34));
  const crew: Array<{ dx: number; h: number; gear: Gear }> = [{ dx: 0, h: 450, gear: { hat: 'pony' } }, { dx: -300, h: 410, gear: { hat: 'cap', bag: true } }, { dx: -560, h: 300, gear: { hat: 'bun', skirt: true } }];
  const lead = 820 + prog * stride, cam = { x: W / 2 + prog * stride * 0.45, y: H / 2, z: lerp(1, 1.05, inOut(t / 5)) };
  const words = title.split(' ').filter(Boolean);
  const figs = crew.map((c, i) => {
    const a = (k + i) % 2 ? POSES.walkA : POSES.walkB, b = (k + i) % 2 ? POSES.walkB : POSES.walkA;
    return { base, node: <Person x={lead + c.dx} y={base} h={c.h} fill={p.ink} pose={alive(mixPose(b, a, back(clamp(u / 0.16))), u * beat, t, i)} gear={c.gear} lift={Math.sin(clamp(u / 0.34) * Math.PI) * 8} /> };
  });
  return (
    <AbsoluteFill>
      <World id="swk" p={p} ph={0.3 + 0.35 * clamp(t / 5)} sun={sun} hz={hz} T={t} figs={figs} cam={cam}
        light={<>{crew.map((c, i) => Array.from({ length: k + 1 }, (_, j) => <Ripple key={`${i}-${j}`} x={820 + (j + 1) * stride + c.dx + 18} y={base + 4} age={t - j * beat - beat * 0.3} s={0.7} c={p.paper} />))}</>} />
      {/* one word per step, but a long title quickens so its last word lands by 3 s, with the scene still to hold */}
      <BeatWords words={words} t={t} at={0.3} beat={Math.min(beat, 2.7 / Math.max(1, words.length))} p={p} />
    </AbsoluteFill>
  );
};

/** A satellite as a silhouette: a body, two panel wings and a dish, drawn about its centre at scale `s`. */
const Satellite: React.FC<{ x: number; y: number; s: number; rot: number; fill: string }> = ({ x, y, s, rot, fill }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} fill={fill}>
    <rect x={-26} y={-30} width={52} height={60} rx={6} />
    {[-1, 1].map((d) => <g key={d}><rect x={d > 0 ? 26 : -40} y={-4} width={14} height={8} /><rect x={d > 0 ? 40 : -150} y={-24} width={110} height={48} rx={3} /></g>)}
    <path d="M -18 -30 L 0 -58 L 18 -30 Z" /><circle cx={0} cy={-62} r={7} />
  </g>
);

/** Counting to a number, one on each beat: the things counted appear one by one across the evening sky, each with a
 *  glint, while a figure on the water points them out; the count lands as a large cream numeral on the dark water. */
const SilhouetteCount: React.FC<SceneProps> = ({ palette, at = 0, values = [4, 0.45], title = 'SATELLITES NEEDED' }) => {
  const t = useT(at), p = usePalette(SILHOUETTE_BEAT, palette);
  const n = Math.max(1, Math.round(values[0] ?? 4)), beat = values[1] ?? 0.45, first = 0.5;
  const shown = clamp(Math.floor((t - first) / beat) + 1, 0, n), done = first + (n - 1) * beat;
  const hz = 700, base = hz + 80, sun = { x: 980, y: 640 + t * 10, r: 300 };
  // the counted things sit on a shallow arc across the sky, spaced to fit however many there are, and drift west slowly
  // (left of the figure's reach, and low enough that the middle ones cross the sun's disc and read hardest)
  const span = Math.min(1080, 320 * (n - 1)), sz = n === 1 ? 0.95 : Math.min(0.95, span / (n - 1) / 360), right = 1290;
  const at_ = (i: number) => { const u = n === 1 ? 0.5 : i / (n - 1); return [(n === 1 ? 980 : right - span + u * span) - t * 6, 430 - Math.sin(u * Math.PI) * 130 + (i % 2) * 24]; };
  const fx = 1560, pointed = shown > 0 ? at_(shown - 1) : at_(0);
  // the figure lifts its arm to the newest one on each beat and settles back between, then holds both arms up at the total
  const since = shown > 0 ? t - (first + (shown - 1) * beat) : 0;
  const pose = t >= done + 0.3 ? mixPose(POSES.pointUp, POSES.armsUp, back((t - done - 0.3) / 0.25)) : shown > 0 ? mixPose(POSES.stand, POSES.pointUp, back(since / 0.16)) : POSES.stand;
  const cam = { x: W / 2 + lerp(0, 40, inOut(t / 4)), y: H / 2 - lerp(0, 20, inOut(t / 4)), z: lerp(1, 1.06, inOut(t / 4)) };
  const sz2 = fit(String(n), 260, 600, 0.6), ts = fit(title, 64, 1150, 0.55);
  return (
    <AbsoluteFill>
      <World id="scn" p={p} ph={0.45 + 0.3 * clamp(t / 5)} sun={sun} hz={hz} T={t} cam={cam}
        figs={[{ base, node: <Person x={fx} y={base} h={430} fill={p.ink} pose={pose} flip front={0.4} gear={{ hat: 'cap' }} lift={0} /> }]}
        light={<>
          {Array.from({ length: n }, (_, i) => {
            const on = first + i * beat, u = (t - on) / 0.18; if (t < on) return null;
            const [x, y] = at_(i), sc = sz * (0.6 + 0.4 * back(clamp(u)));
            return <g key={i}>
              <Satellite x={x} y={y} s={sc} rot={-14 + (i % 3) * 9 + Math.sin(t * 0.6 + i) * 2} fill={p.ink} />
              {/* a glint when it arrives: a four-point star of sunlight on its panel */}
              {u < 2.2 && <g opacity={clamp(1 - u / 2.2)} transform={`translate(${x + 60 * sz} ${y - 12 * sz})`}><path d={`M 0 ${-46 * sz} L ${6 * sz} 0 L 0 ${46 * sz} L ${-6 * sz} 0 Z M ${-46 * sz} 0 L 0 ${6 * sz} L ${46 * sz} 0 L 0 ${-6 * sz} Z`} fill={p.paper} /></g>}
            </g>;
          })}
          {Array.from({ length: shown }, (_, i) => <Ripple key={i} x={fx} y={base + 4} age={t - first - i * beat} s={0.8} c={p.paper} />)}
          {shown > 0 && t < done + 0.6 && <line x1={fx - 60} y1={base - 400} x2={pointed[0]} y2={pointed[1]} stroke={p.paper} strokeWidth={2} strokeDasharray="4 14" opacity={0.35 * clamp(1 - since / 0.4)} />}
        </>} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {shown > 0 && <text x={110} y={1000} fontFamily={SANS} fontWeight={700} fontSize={sz2} fill={p.paper} transform={`translate(110 1000) scale(0.86 ${0.9 + 0.1 * back(clamp(since / 0.14))}) translate(-110 -1000)`}>{shown}</text>}
        <text x={116} y={1000 - sz2 * 0.78} fontFamily={SANS} fontWeight={700} fontSize={ts} letterSpacing={solid(title, 4)} fill={p.paper} opacity={ramp(t, 0.1, 0.3) * 0.92}>{title}</text>
      </svg>
    </AbsoluteFill>
  );
};

export const SILHOUETTE_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'silhouette-beat/silhouette-count': SilhouetteCount,
  'silhouette-beat/silhouette-walk': SilhouetteWalk,
  'silhouette-beat/beat-in-unison': BeatInUnison,
  'silhouette-beat/cascade': Cascade,
  'silhouette-beat/sky-freeze': SkyFreeze,
  'silhouette-beat/line-across-sun': LineAcrossSun,
};
