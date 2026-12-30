// Tiny World (lowpoly-world) in real 3D: a small Telugu village on hexagon tile columns floating in a faceted sea,
// seen through an orthographic lens (three.js via @remotion/three). Flat-shaded facets, a low sun with soft shadows,
// fog that melts the sea into a sky gradient, no outlines and no black. Light tells the time: every facet recolours
// as the sun moves and at night only the windows and lamps keep their warmth. Things arrive with a spring: tiles rise
// from the sea with a splash ring, houses drop and squash, trees pop. Every motion is a function of the frame.
import React, { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { type SceneProps, W, H, clamp, fitTitle, inOut, lerp, ramp, rnd, useT } from './shared.tsx';
import { LOWPOLY_WORLD } from './worlds.tsx';

const SANS = '"Space Grotesk", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', TEXT = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
const PAL = { sand: '#ecd8a8', grass: '#9cc48a', grass2: '#86b874', paddy: '#b7d36a', paddyWater: '#8fd0c4', rock: '#b0aaa4', hill: '#7fae6e', path: '#e3c79a',
  roof: '#e2806a', roof2: '#d9694f', wall: '#f6eee2', wall2: '#f3d9c4', wall3: '#cfe1e6', stone: '#efd9b0', stone2: '#d9b98a', gold: '#f2c14e',
  leaf: '#6fa35a', leaf2: '#4f8a4a', trunk: '#9a7356', sea: '#3f9bb0', shallow: '#86d2c8', window: '#ffcc70' };

// ---------------------------------------------------------------- time of day

type Tod = { top: string; low: string; sun: string; sunI: number; elev: number; az: number; amb: number; sea: string; night: number };
export const TOD: Record<'dawn' | 'noon' | 'dusk' | 'night', Tod> = {
  dawn: { top: '#a9bde0', low: '#f8d3b4', sun: '#ffcf9e', sunI: 2.6, elev: 16, az: -70, amb: 0.6, sea: '#4f97b8', night: 0 },
  noon: { top: '#8fbbe6', low: '#e4efe8', sun: '#fff3e0', sunI: 2.7, elev: 40, az: -40, amb: 0.7, sea: '#3f9bb0', night: 0 },
  dusk: { top: '#7f86c4', low: '#f6b08a', sun: '#ffb27a', sunI: 2.8, elev: 15, az: 60, amb: 0.62, sea: '#5a86b8', night: 0 },
  night: { top: '#131c36', low: '#2e3a62', sun: '#9fb2e6', sunI: 0.35, elev: 50, az: 30, amb: 0.22, sea: '#2c4466', night: 1 },
};
const mixTod = (a: Tod, b: Tod, u: number): Tod => {
  const c = (x: string, y: string) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), u).getHexString();
  return { top: c(a.top, b.top), low: c(a.low, b.low), sun: c(a.sun, b.sun), sunI: lerp(a.sunI, b.sunI, u), elev: lerp(a.elev, b.elev, u), az: lerp(a.az, b.az, u), amb: lerp(a.amb, b.amb, u), sea: c(a.sea, b.sea), night: lerp(a.night, b.night, u) };
};
/** Blend through a list of [time, Tod] keys. */
export const todAt = (keys: [number, Tod][], t: number): Tod => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return mixTod(keys[i - 1][1], keys[i][1], inOut((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys[keys.length - 1][1];
};

// ---------------------------------------------------------------- arrivals

/** Rise from below with a damped overshoot; 0 before `at`, settles at 1 about 0.5 s later. */
const springIn = (t: number, at: number, k = 7, w = 16) => { const s = t - at; if (s <= 0) return 0; return 1 - Math.exp(-k * s) * Math.cos(w * s); };
const shade = (hex: string, k: number) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

// ---------------------------------------------------------------- the world

const SQ3 = Math.sqrt(3);
type Tile = { q: number; r: number; x: number; z: number; h: number; col: string; side: string; ring: number; under?: boolean };
export type Prop = { kind: 'house' | 'temple' | 'tank' | 'palm' | 'neem' | 'well' | 'person' | 'lamp' | 'paddy'; q: number; r: number; i: number; rot?: number; col?: string; roof?: string };

/** The village: an island of hexagon columns, sand at the rim, paddy to one side, a hill at the back, a lane through the middle. */
const buildTiles = (): Tile[] => {
  const out: Tile[] = [], N = 7;
  for (let q = -N; q <= N; q++) for (let r = -N; r <= N; r++) {
    const s = -q - r, d = (Math.abs(q) + Math.abs(r) + Math.abs(s)) / 2;
    if (d > N) continue;
    const x = SQ3 * (q + r / 2), z = 1.5 * r, edge = 5.2 + 0.9 * Math.sin(q * 1.3 + r * 0.7) + 0.5 * Math.cos(r * 1.9);
    const j = 0.94 + 0.12 * rnd(q * 31 + r * 17);
    if (d > edge) { if (d <= edge + 1.3) out.push({ q, r, x, z, h: -0.12, col: PAL.shallow, side: PAL.shallow, ring: Math.round(d), under: true }); continue; }
    let h = 0.42, col = PAL.grass;
    if (d > edge - 1.1) { h = 0.26; col = PAL.sand; }
    else if (q >= 2 && r >= -1 && r <= 2) { h = 0.36 + ((q + r) % 2) * 0.03; col = (q + r) % 2 ? PAL.paddy : PAL.paddyWater; }
    else if (r <= -3 && q <= 1) { h = 0.8 + 0.55 * clamp(-r - 3) + 0.45 * rnd(q + r * 9) + 0.3 * clamp(-r - 4); col = h > 1.35 ? PAL.rock : PAL.hill; }
    else if (q === 0 || q === -1 && r >= 0) { col = PAL.path; h = 0.4; }
    else col = rnd(q * 7 + r * 3) > 0.5 ? PAL.grass : PAL.grass2;
    const c = shade(col, j);
    out.push({ q, r, x, z, h, col: c, side: shade(col, j * 0.82), ring: Math.round(d) });
  }
  return out;
};
const TILES = buildTiles();
const tileAt = (q: number, r: number) => TILES.find((t) => t.q === q && t.r === r && !t.under) ?? { q, r, x: SQ3 * (q + r / 2), z: 1.5 * r, h: 0.42, col: PAL.grass, side: PAL.grass, ring: 0 };

export const PROPS: Prop[] = [
  { kind: 'temple', q: 0, r: -2, i: 0 }, { kind: 'tank', q: 2, r: -3, i: 0 },
  { kind: 'house', q: -2, r: 0, i: 0, rot: 0.2 }, { kind: 'house', q: -3, r: 1, i: 1, rot: -0.1, col: PAL.wall2 }, { kind: 'house', q: 1, r: 1, i: 2, rot: 0.1, col: PAL.wall3, roof: PAL.roof2 },
  { kind: 'house', q: -2, r: 2, i: 3 }, { kind: 'house', q: 1, r: 0, i: 4, rot: -0.2, col: PAL.wall2 }, { kind: 'house', q: -3, r: 3, i: 5, roof: PAL.roof2 },
  { kind: 'house', q: 0, r: 3, i: 6, col: PAL.wall3 }, { kind: 'house', q: -4, r: 2, i: 7, rot: 0.3 },
  { kind: 'well', q: -1, r: 1, i: 0 },
  { kind: 'palm', q: -5, r: 2, i: 0 }, { kind: 'palm', q: 3, r: 2, i: 1 }, { kind: 'palm', q: -4, r: 4, i: 2 }, { kind: 'palm', q: 2, r: 3, i: 3 }, { kind: 'palm', q: 4, r: -3, i: 4 }, { kind: 'palm', q: -5, r: 0, i: 5 },
  { kind: 'neem', q: -2, r: -1, i: 0 }, { kind: 'neem', q: 2, r: -1, i: 1 }, { kind: 'neem', q: -1, r: 3, i: 2 }, { kind: 'neem', q: 3, r: -2, i: 3 },
  { kind: 'lamp', q: 0, r: 1, i: 0 }, { kind: 'lamp', q: 0, r: -1, i: 1 }, { kind: 'lamp', q: -1, r: 2, i: 2 },
  { kind: 'person', q: 0, r: 0, i: 0, col: '#d94b4b' }, { kind: 'person', q: -1, r: 0, i: 1, col: '#3f7fbf' }, { kind: 'person', q: 0, r: 2, i: 2, col: '#e0a43a' },
];

const M: React.FC<{ color: string; emissive?: string; ei?: number; transparent?: boolean; opacity?: number }> = ({ color, emissive, ei = 0, transparent, opacity }) =>
  <meshStandardMaterial color={color} flatShading roughness={0.9} metalness={0} emissive={emissive ?? '#000000'} emissiveIntensity={ei} transparent={transparent} opacity={opacity ?? 1} />;

const House: React.FC<{ wall: string; roof: string; lit: number }> = ({ wall, roof, lit }) => (
  <group>
    <mesh position={[0, 0.28, 0]} castShadow receiveShadow><boxGeometry args={[0.95, 0.56, 0.75]} /><M color={wall} /></mesh>
    <mesh position={[0, 0.03, 0]} receiveShadow><boxGeometry args={[1.05, 0.06, 0.85]} /><M color="#c98a6a" /></mesh>
    {/* hip roof of clay tiles: a four-sided pyramid, flattened */}
    <mesh position={[0, 0.78, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.08, 1, 0.86]} castShadow><coneGeometry args={[0.86, 0.46, 4]} /><M color={roof} /></mesh>
    <mesh position={[0.12, 0.2, 0.38]}><boxGeometry args={[0.2, 0.34, 0.02]} /><M color="#7a4a36" /></mesh>
    {[-0.3, 0.38].map((x, i) => <mesh key={i} position={[x, 0.33, 0.381]}><boxGeometry args={[0.14, 0.14, 0.02]} /><M color={lit > 0 ? PAL.window : '#5b6d7a'} emissive={PAL.window} ei={lit * 2.2} /></mesh>)}
    <mesh position={[0.49, 0.33, 0]}><boxGeometry args={[0.02, 0.14, 0.14]} /><M color={lit > 0 ? PAL.window : '#5b6d7a'} emissive={PAL.window} ei={lit * 2.2} /></mesh>
  </group>
);
/** A temple: a gateway tower in stepped tiers with a barrel crown and gold kalasams, a hall in front. */
const Temple: React.FC<{ tiers: number; lit: number }> = ({ tiers, lit }) => (
  <group>
    <mesh position={[0, 0.08, 0]} receiveShadow castShadow><boxGeometry args={[1.5, 0.16, 1.5]} /><M color={PAL.stone2} /></mesh>
    <mesh position={[0, 0.3, 0.4]} castShadow receiveShadow><boxGeometry args={[0.8, 0.3, 0.5]} /><M color={PAL.stone} /></mesh>
    <mesh position={[0, 0.5, 0.4]} castShadow><boxGeometry args={[0.9, 0.08, 0.6]} /><M color={PAL.stone2} /></mesh>
    {Array.from({ length: 6 }, (_, i) => i < tiers && (
      <group key={i}>
        <mesh position={[0, 0.3 + i * 0.27, -0.25]} castShadow receiveShadow><boxGeometry args={[1.0 - i * 0.13, 0.27, 0.62 - i * 0.07]} /><M color={i % 2 ? PAL.stone2 : PAL.stone} /></mesh>
        <mesh position={[0, 0.3 + i * 0.27 + 0.13, -0.25]} castShadow><boxGeometry args={[1.06 - i * 0.13, 0.035, 0.68 - i * 0.07]} /><M color={PAL.stone2} /></mesh>
        {Array.from({ length: Math.max(1, 4 - Math.floor(i / 2)) }, (_, k) => { const n = Math.max(1, 4 - Math.floor(i / 2)), w = 1.0 - i * 0.13; return (
          <mesh key={k} position={[(k - (n - 1) / 2) * (w / (n + 0.4)), 0.28 + i * 0.27, -0.25 + (0.62 - i * 0.07) / 2 + 0.005]}><boxGeometry args={[0.07, 0.12, 0.01]} /><M color={['#d9694f', '#4f8fb0', '#e0b040', '#6aa05a'][(k + i) % 4]} /></mesh>); })}
      </group>
    ))}
    {tiers >= 6 && <group position={[0, 0.3 + 6 * 0.27 - 0.08, -0.25]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.16, 0.16, 0.4, 6, 1, false, 0, Math.PI]} /><M color={PAL.stone2} /></mesh>
      {[-0.13, 0, 0.13].map((x, i) => <mesh key={i} position={[x, 0.22, 0]} castShadow><octahedronGeometry args={[0.05, 0]} /><M color={PAL.gold} emissive={PAL.gold} ei={0.2 + lit} /></mesh>)}
    </group>}
    <mesh position={[0, 0.3, -0.25 + 0.31]}><boxGeometry args={[0.2, 0.3, 0.02]} /><M color="#6b4433" emissive={PAL.window} ei={lit * 1.5} /></mesh>
  </group>
);
const Tank: React.FC = () => (
  <group>
    {[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.02 - i * 0.07, 0]} receiveShadow><boxGeometry args={[1.45 - i * 0.28, 0.06, 1.45 - i * 0.28]} /><M color={i % 2 ? PAL.stone2 : PAL.stone} /></mesh>)}
    <mesh position={[0, -0.14, 0]}><boxGeometry args={[0.6, 0.02, 0.6]} /><M color="#5fa9bf" /></mesh>
  </group>
);
const Palm: React.FC<{ s: number; lean: number; sway: number }> = ({ s, lean, sway }) => (
  <group scale={s} rotation={[0, lean * 3, lean]}>
    <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.035, 0.06, 1.0, 5]} /><M color={PAL.trunk} /></mesh>
    <group position={[0, 1.0, 0]} rotation={[sway, 0, sway * 0.6]}>
      {Array.from({ length: 7 }, (_, i) => (
        <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
          <mesh position={[0.26, -0.06, 0]} rotation={[0, 0, -1.2 - (i % 2) * 0.25]} scale={[1, 1, 0.3]} castShadow><coneGeometry args={[0.09, 0.62, 3]} /><M color={i % 2 ? PAL.leaf : PAL.leaf2} /></mesh>
        </group>
      ))}
      <mesh position={[0, -0.05, 0]}><icosahedronGeometry args={[0.07, 0]} /><M color="#8a7a3a" /></mesh>
    </group>
  </group>
);
const Neem: React.FC<{ s: number }> = ({ s }) => (
  <group scale={s}>
    <mesh position={[0, 0.25, 0]} castShadow><cylinderGeometry args={[0.05, 0.08, 0.5, 5]} /><M color={PAL.trunk} /></mesh>
    <mesh position={[0, 0.72, 0]} scale={[1, 0.8, 1]} castShadow><icosahedronGeometry args={[0.42, 0]} /><M color={PAL.leaf2} /></mesh>
    <mesh position={[0.2, 0.62, 0.15]} castShadow><icosahedronGeometry args={[0.26, 0]} /><M color={PAL.leaf} /></mesh>
  </group>
);
const Well: React.FC = () => (
  <group>
    <mesh position={[0, 0.12, 0]} castShadow receiveShadow><cylinderGeometry args={[0.24, 0.26, 0.24, 8, 1, true]} /><M color={PAL.stone} /></mesh>
    <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.2, 0.2, 0.02, 8]} /><M color="#4f8ea6" /></mesh>
    {[-0.22, 0.22].map((x, i) => <mesh key={i} position={[x, 0.38, 0]} castShadow><boxGeometry args={[0.04, 0.4, 0.04]} /><M color={PAL.trunk} /></mesh>)}
    <mesh position={[0, 0.58, 0]} castShadow><boxGeometry args={[0.52, 0.04, 0.05]} /><M color={PAL.trunk} /></mesh>
  </group>
);
const Lamp: React.FC<{ lit: number }> = ({ lit }) => (
  <group>
    <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.025, 0.03, 0.6, 5]} /><M color="#8a8f96" /></mesh>
    <mesh position={[0, 0.62, 0]}><octahedronGeometry args={[0.07, 0]} /><M color={lit > 0 ? '#ffe2a0' : '#d8d2c4'} emissive={PAL.window} ei={lit * 3} /></mesh>
  </group>
);
const Person: React.FC<{ col: string }> = ({ col }) => (
  <group>
    <mesh position={[0, 0.13, 0]} castShadow><capsuleGeometry args={[0.055, 0.14, 2, 6]} /><M color={col} /></mesh>
    <mesh position={[0, 0.3, 0]} castShadow><icosahedronGeometry args={[0.045, 0]} /><M color="#8a5a40" /></mesh>
  </group>
);

/** Sea: a faceted plane whose vertices bob on summed sines, recomputed every frame (deterministic). */
const Sea: React.FC<{ t: number; color: string }> = ({ t, color }) => {
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(90, 90, 56, 56).toNonIndexed(); g.rotateX(-Math.PI / 2); return g; }, []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; pos.setY(i, 0.09 * Math.sin(x * 0.9 + t * 1.3) + 0.07 * Math.sin(z * 1.1 - t * 1.1) + 0.04 * Math.sin((x + z) * 2.1 + t * 2)); }
  pos.needsUpdate = true; geo.computeVertexNormals();
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} receiveShadow><planeGeometry args={[3000, 3000]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
    <mesh geometry={geo} position={[0, 0, 0]} receiveShadow><meshStandardMaterial color={color} flatShading roughness={0.45} metalness={0.05} transparent opacity={0.92} /></mesh>
  </group>;
};

/** Orthographic camera: azimuth/elevation (deg) around a target, `frustum` = visible height in world units. */
const Rig: React.FC<{ az: number; elev: number; frustum: number; target: [number, number, number]; tod: Tod }> = ({ az, elev, frustum, target, tod }) => {
  const { camera, scene, size } = useThree();
  const cam = camera as THREE.OrthographicCamera, d = Math.max(60, frustum * 4), a = (az * Math.PI) / 180, e = (elev * Math.PI) / 180;
  cam.position.set(target[0] + Math.sin(a) * Math.cos(e) * d, target[1] + Math.sin(e) * d, target[2] + Math.cos(a) * Math.cos(e) * d);
  cam.zoom = size.height / frustum; cam.near = 0.1; cam.far = d * 3; cam.lookAt(target[0], target[1], target[2]); cam.updateProjectionMatrix();
  // distance melts into the low sky colour: fog starts just behind the world
  scene.fog = new THREE.Fog(tod.low, d - frustum * 0.2, d + frustum * 1.6);
  return null;
};
const Lights: React.FC<{ tod: Tod; span?: number }> = ({ tod, span = 14 }) => {
  const a = (tod.az * Math.PI) / 180, e = (tod.elev * Math.PI) / 180, r = 30;
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <hemisphereLight args={[tod.top, '#c9b48a', tod.amb]} />
      <ambientLight intensity={tod.amb * 0.5} color={tod.low} />
      <primitive object={target} position={[0, 0, 0]} />
      <directionalLight position={[Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r]} color={tod.sun} intensity={tod.sunI} castShadow target={target}
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} shadow-camera-near={1} shadow-camera-far={80} shadow-bias={-0.0006} shadow-radius={3} />
    </>
  );
};

export type WorldPlan = {
  /** When each tile (by ring) rises; -1 = already there. */ tileAt?: (tile: Tile) => number;
  /** When each prop lands (seconds); -1 = already there, Infinity = not yet. */ propAt?: (p: Prop) => number;
  /** When each house window / lamp switches on (night), seconds; Infinity = off. */ lightAt?: (p: Prop) => number;
};

/** The whole island at time t under the light `tod`, built by `plan`. `offset` moves it (for many worlds). */
const Island: React.FC<{ t: number; tod: Tod; plan: WorldPlan; offset?: [number, number]; scale?: number; simple?: boolean; props?: Prop[] }> = ({ t, tod, plan, offset = [0, 0], scale = 1, simple, props = PROPS }) => {
  const tileT = plan.tileAt ?? (() => -1), propT = plan.propAt ?? (() => -1), lightT = plan.lightAt ?? (() => Infinity);
  return (
    <group position={[offset[0], 0, offset[1]]} scale={scale}>
      {TILES.map((tl, i) => {
        const at = tileT(tl), u = at < 0 ? 1 : springIn(t, at, 6, 13);
        if (u <= 0) return null;
        const hh = tl.h + 1.2, y = (u - 1) * 1.6;
        return (
          <group key={i} position={[tl.x, y, tl.z]}>
            <mesh position={[0, hh / 2 - 1.2 - 0.03, 0]} castShadow={!tl.under} receiveShadow><cylinderGeometry args={[0.97, 0.97, hh - 0.06, 6]} /><M color={tl.side} /></mesh>
            <mesh position={[0, tl.h - 0.03, 0]} receiveShadow castShadow={!tl.under}><cylinderGeometry args={[0.97, 0.97, 0.06, 6]} /><M color={tl.col} /></mesh>
            {at >= 0 && !tl.under && t - at > 0.05 && t - at < 0.9 && <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.9 + (t - at) * 1.4, 1.0 + (t - at) * 1.5, 12]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.7 * (1 - (t - at) / 0.9)} /></mesh>}
          </group>
        );
      })}
      {!simple && props.map((p, i) => {
        const at = propT(p);
        if (at === Infinity || t < at) return null;
        const tl = tileAt(p.q, p.r), s = t - at;
        const lit = clamp((t - lightT(p)) / 0.25) * tod.night;
        let y = tl.h, sy = 1, sc = 1;
        if (at >= 0) {
          if (p.kind === 'house' || p.kind === 'temple' || p.kind === 'tank' || p.kind === 'well') { const fall = clamp(s / 0.28); y += (1 - fall * fall) * 2.2; if (s > 0.28) { const b = s - 0.28; sy = 1 - 0.22 * Math.exp(-9 * b) * Math.cos(18 * b); y += Math.abs(Math.sin(b * 12)) * 0.12 * Math.exp(-8 * b); } }
          else sc = springIn(t, at, 7, 15);
        }
        const tiers = p.kind === 'temple' ? (at < 0 ? 6 : clamp(Math.floor(s / 0.16) + 1, 1, 6)) : 0;
        const big = p.kind === 'temple' ? 1.9 : p.kind === 'house' ? 1.4 : p.kind === 'person' ? 2.2 : p.kind === 'palm' || p.kind === 'neem' ? 1.5 : p.kind === 'lamp' ? 1.6 : 1.2;
        const body = p.kind === 'house' ? <House wall={p.col ?? PAL.wall} roof={p.roof ?? PAL.roof} lit={lit} />
          : p.kind === 'temple' ? <Temple tiers={tiers} lit={lit} /> : p.kind === 'tank' ? <Tank /> : p.kind === 'palm' ? <Palm s={0.9 + 0.3 * rnd(i)} lean={(rnd(i + 3) - 0.5) * 0.3} sway={Math.sin(t * 1.4 + i) * 0.05} />
          : p.kind === 'neem' ? <Neem s={0.9 + 0.3 * rnd(i)} /> : p.kind === 'well' ? <Well /> : p.kind === 'lamp' ? <Lamp lit={lit} /> : <Person col={p.col ?? '#d94b4b'} />;
        const off = p.kind === 'person' ? [Math.sin(t * 0.6 + i) * 0.3, Math.cos(t * 0.5 + i) * 0.3] : [0, 0];
        return <group key={i} position={[tl.x + off[0], y, tl.z + off[1]]} rotation={[0, p.rot ?? 0, 0]} scale={[sc * big, sc * sy * big, sc * big]}>{body}
          {tod.night > 0 && (p.kind === 'house' || p.kind === 'lamp') && <pointLight position={[0, 0.6, 0.6]} color={PAL.window} intensity={lit * 3} distance={3.2} decay={2} />}
        </group>;
      })}
    </group>
  );
};

/** Many far islands at once: every tile of every island as one instanced mesh (one draw call), each island a few props. */
const Archipelago: React.FC<{ islands: [number, number, number][] }> = ({ islands }) => {
  const mesh = useMemo(() => {
    const land = TILES.filter((tl) => !tl.under), n = islands.length * land.length;
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.97, 0.97, 1, 6), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    let k = 0;
    islands.forEach(([ox, oz, s], j) => {
      const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), j * 1.7), off = new THREE.Vector3(ox, 0, oz);
      for (const tl of land) {
        const hh = tl.h + 1.2, p = new THREE.Vector3(tl.x, tl.h - hh / 2, tl.z).applyQuaternion(rot).multiplyScalar(s).add(off);
        m.compose(p, q, new THREE.Vector3(s, hh * s, s)); im.setMatrixAt(k, m); im.setColorAt(k, col.set(tl.col)); k++;
      }
    });
    im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true;
    return im;
  }, [islands]);
  return <primitive object={mesh} />;
};

/** Words rise one by one from a water line, overshoot and settle: whole words, so the title reads from its first frames (and Telugu stays whole). */
const RiseTitle: React.FC<{ text: string; t: number; at: number; y: number; size: number; color: string; shadow: string; weight?: number; font?: string }> = ({ text, t, at, y, size: size0, color, shadow, weight = 700, font = SANS }) => { const size = Math.min(size0, fitTitle(text, size0, W - 200, { family: font, weight }, 0).size); return (
  <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', overflow: 'hidden', height: size * 1.5, fontFamily: font, fontWeight: weight, fontSize: size, color, letterSpacing: size * 0.02, whiteSpace: 'pre' }}>
    {text.split(/(\s+)/).map((g, i) => { const u = springIn(t, at + Math.floor(i / 2) * 0.12, 8, 14); return <span key={i} style={{ display: 'inline-block', transform: `translateY(${(1 - u) * size * 1.3}px)`, textShadow: `0 3px 14px ${shadow}, 0 1px 2px ${shadow}` }}>{g}</span>; })}
  </div>
); };
const Sub: React.FC<{ text: string; u: number; color: string; shadow: string; y?: number; size?: number }> = ({ text, u, color, shadow, y = H - 180, size = 58 }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: size, color, opacity: clamp(u * 2), transform: `translateY(${(1 - inOut(u)) * 16}px)`, textShadow: `0 2px 14px ${shadow}, 0 1px 3px ${shadow}` }}>{text}</div>
);

const View: React.FC<{ tod: Tod; children: React.ReactNode; overlay?: React.ReactNode; cam: { az: number; elev: number; frustum: number; target: [number, number, number] }; span?: number }> = ({ tod, children, overlay, cam, span }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${tod.top} 0%, ${tod.low} 78%)` }}>
    <ThreeCanvas width={W} height={H} orthographic shadows={{ type: THREE.PCFShadowMap }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }} camera={{ position: [30, 30, 30], zoom: 60, near: 0.1, far: 400 }}>
      <Rig {...cam} tod={tod} />
      <Lights tod={tod} span={span} />
      {children}
    </ThreeCanvas>
    {overlay}
  </AbsoluteFill>
);
const shadowCol = '#2a3a5a';

// ---------------------------------------------------------------- scenes

/** growth-on-the-beat: the island rises ring by ring, then houses drop one per beat, trees pop, the temple stacks. */
const GrowthOnTheBeat: React.FC<SceneProps> = ({ at = 0, title = 'A village grows', label = 'homes' }) => {
  const t = useT(at), tod = TOD.noon;
  const beat = 0.22, houses = PROPS.filter((p) => p.kind === 'house');
  const plan: WorldPlan = {
    tileAt: (tl) => 0.1 + tl.ring * 0.1 + rnd(tl.q * 3 + tl.r) * 0.08,
    propAt: (p) => p.kind === 'house' ? 1.3 + p.i * beat : p.kind === 'temple' ? 1.3 + 8 * beat : p.kind === 'tank' ? 1.3 + 8 * beat + 1.0 : p.kind === 'palm' || p.kind === 'neem' ? 3.6 + (p.kind === 'neem' ? 6 + p.i : p.i) * 0.08 : p.kind === 'well' ? 4.5 : Infinity,
  };
  const count = houses.filter((p) => t >= 1.3 + p.i * beat + 0.28).length;
  return (
    <View tod={tod} cam={{ az: 35 + t * 1.2, elev: 32, frustum: 13.5, target: [-0.6, 0.4, -1.6] }} overlay={<>
        <RiseTitle text={title} t={t} at={0.2} y={70} size={84} color="#fffaf0" shadow={shadowCol} />
        <Sub text={`${count} ${label}`} u={ramp(t, 1.4, 0.4)} color="#fffaf0" shadow={shadowCol} size={56} />
      </>}>
      <Sea t={t} color={tod.sea} />
      <Island t={t} tod={tod} plan={plan} />
    </View>
  );
};

/** light-as-clock: the camera holds while the sun sweeps dawn to dusk; shadows swing, every facet recolours. */
/** light-as-clock: one day passes over the village. The boats push off at dawn, fish out at sea through noon and
 *  come home at dusk, when the first windows and lamps light; the camera drifts round with the sun, and a sun dial
 *  beside the time stamp tracks it across the sky. */
const LightAsClock: React.FC<SceneProps> = ({ at = 0, title = 'A day in the village', items = ['6 AM', '12 NOON', '6 PM'] }) => {
  const t = useT(at), tod = todAt([[0.2, TOD.dawn], [2.7, TOD.noon], [5.2, TOD.dusk]], t);
  const k = t < 1.6 ? 0 : t < 3.9 ? 1 : 2, stamp = items[k] ?? '', since = t - [0, 1.6, 3.9][k];
  const land = useMemo(() => TILES.filter((tl) => !tl.under), []);
  const shore = useMemo(() => land.filter((tl) => Math.abs(tl.h - 0.26) < 0.01).reduce((b, tl) => (tl.z - 0.4 * Math.abs(tl.x) > b.z - 0.4 * Math.abs(b.x) ? tl : b)), [land]);
  // out from 0.6 s, at sea through noon, home from 3.9 s
  const out = inOut(clamp((t - 0.6) / 1.6)) - inOut(clamp((t - 3.9) / 1.6));
  // moored off the shore at dawn; at sea they fish in sight off the island's right side, where the frame shows open water
  const right = useMemo(() => Math.max(...land.map((tl) => tl.x)), [land]);
  const boats = [[0.6, 1.3, 0.6, right + 1.6, -1.0], [-1.6, 1.1, -0.4, right + 2.8, -3.2], [1.9, 0.9, 1.0, right + 1.2, -5.0]] as const; // [x, z, turn, sea x, sea z]
  const order = PROPS.filter((p) => p.kind === 'house' || p.kind === 'lamp' || p.kind === 'temple');
  const lightAt = (p: Prop) => { const i = order.indexOf(p); return i < 0 ? Infinity : 4.6 + i * 0.1; };
  const sun = clamp((t - 0.2) / 5.0), sx = 120 - 100 * Math.cos(sun * Math.PI), sy = 96 - 80 * Math.sin(sun * Math.PI);
  return (
    <View tod={tod} cam={{ az: 30 + t * 2.4, elev: 30, frustum: 14.5, target: [-0.6, 0.4, -1.8] }} overlay={<>
        <RiseTitle text={title} t={t} at={0.2} y={50} size={72} color="#fffaf0" shadow={shadowCol} />
        <div style={{ position: 'absolute', right: 100, top: 150, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
          <svg width={240} height={110} viewBox="0 0 240 110" style={{ filter: `drop-shadow(0 3px 10px ${shadowCol})` }}>
            <path d="M 20 96 A 100 80 0 0 1 220 96" fill="none" stroke="#fffaf0" strokeWidth={4} strokeDasharray="2 12" strokeLinecap="round" />
            <line x1={8} y1={98} x2={232} y2={98} stroke="#fffaf0" strokeWidth={4} strokeLinecap="round" />
            <circle cx={sx} cy={sy} r={15} fill={tod.sun} stroke="#fffaf0" strokeWidth={4} />
          </svg>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 72, color: '#fffaf0', textShadow: `0 3px 16px ${shadowCol}`, opacity: clamp(since * 5), transform: `translateY(${(1 - inOut(clamp(since * 4))) * 18}px)` }}>{stamp}</div>
        </div>
      </>}>
      <Sea t={t} color={tod.sea} />
      <Island t={t} tod={tod} plan={{ lightAt }} />
      {boats.map(([dx, dz, rot, fx, fz], i) => <Boat key={i} t={t + i * 1.3} x={lerp(shore.x + dx, fx, out)} z={lerp(shore.z + dz, fz, out)} rot={rot} />)}
    </View>
  );
};

/** one-among-many: close on the temple, then a pure orthographic zoom out until the village is one island among many. */
/** A warm lamp on each far island: one small glowing cluster per island, lit when `on(j)` passes 0 (scale grows in). */
const IslandLamps: React.FC<{ islands: [number, number, number][]; on: (j: number) => number }> = ({ islands, on }) => {
  const mesh = useMemo(() => new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: PAL.window, emissive: PAL.window, emissiveIntensity: 2.6, flatShading: true }), islands.length * 3), [islands]);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  islands.forEach(([ox, oz, s], j) => { const u = clamp(on(j)); for (let k = 0; k < 3; k++) {
    const a = j * 1.7 + k * 2.1, r = (0.6 + k * 0.9) * s, sz = u * (0.55 + 0.2 * ((j + k) % 2)) * s;
    m.compose(new THREE.Vector3(ox + Math.cos(a) * r, 1.1 * s, oz + Math.sin(a) * r), q, new THREE.Vector3(sz, sz, sz)); mesh.setMatrixAt(j * 3 + k, m); } });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const OneAmongMany: React.FC<SceneProps> = ({ at = 0, title = 'One village', sub = 'among more than six lakh in India' }) => {
  // dusk deepens to night on the pull-back: ours lights its windows first, so it stays the one warm place in the field;
  // once the ring finds it, the other villages light one by one outward from it, the field filling with lamps
  const t = useT(at), tod = todAt([[0.8, TOD.dusk], [3.4, TOD.night]], Math.min(t, 2.2)); // a deep blue dusk, not full night, so the field still reads
  const order = PROPS.filter((p) => p.kind === 'house' || p.kind === 'lamp' || p.kind === 'temple');
  const lightAt = (p: Prop) => { const k = order.indexOf(p); return k < 0 ? Infinity : 1.0 + k * 0.12; };
  const z = inOut((t - 0.6) / 3.6), frustum = Math.exp(lerp(Math.log(6), Math.log(130), z));
  const others = useMemo(() => Array.from({ length: 70 }, (_, i) => { const a = i * 2.399, r = 22 + Math.sqrt(i) * 13; return [Math.cos(a) * r, Math.sin(a) * r, 0.6 + rnd(i) * 0.5] as [number, number, number]; }), []);
  return (
    <View tod={tod} cam={{ az: 35, elev: 34, frustum, target: [0, 3.0 * (1 - z), -2.6 * (1 - z) - 1.2 * z] }} span={lerp(14, 120, z)} overlay={<>
        <RiseTitle text={title} t={t} at={0.3} y={70} size={84} color="#fffaf0" shadow={shadowCol} />
        <Sub text={sub} u={ramp(t, 3.6, 0.6)} color="#fffaf0" shadow={shadowCol} />
        {/* once it is one among many, a ring finds ours again */}
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}><circle cx={W / 2} cy={H / 2} r={lerp(140, 78, ramp(t, 4.0, 0.5, inOut))} fill="none" stroke="#fffaf0" strokeWidth={5} opacity={ramp(t, 4.0, 0.4) * 0.9} /></svg>
      </>}>
      <Sea t={t} color={tod.sea} />
      <Island t={t} tod={tod} plan={{ lightAt }} />
      {z > 0.05 && <Archipelago islands={others} />}
      {z > 0.05 && <IslandLamps islands={others} on={(j) => (t - 4.5 - j * 0.035) / 0.25} />}
    </View>
  );
};

/** lights-in-the-dark: night washes the island blue-grey, then windows and lamps switch on one by one. */
const LightsInTheDark: React.FC<SceneProps> = ({ at = 0, title = 'The village gets power', label = 'homes lit' }) => {
  const t = useT(at), tod = todAt([[0, TOD.dusk], [1.0, TOD.night]], t);
  const order = PROPS.filter((p) => p.kind === 'house' || p.kind === 'lamp' || p.kind === 'temple');
  const lightAt = (p: Prop) => { const k = order.indexOf(p); return k < 0 ? Infinity : 1.4 + k * 0.26; };
  const count = PROPS.filter((p) => p.kind === 'house' && t >= lightAt(p)).length;
  return (
    <View tod={tod} cam={{ az: 35, elev: 30, frustum: 13, target: [-0.6, 0.4, -1.6] }} overlay={<>
        <RiseTitle text={title} t={t} at={0.2} y={70} size={76} color="#fff4dc" shadow="#0b1226" />
        <Sub text={`${count} ${label}`} u={ramp(t, 1.4, 0.4)} color="#ffe2a0" shadow="#0b1226" size={56} />
      </>}>
      <Sea t={t} color={tod.sea} />
      <Island t={t} tod={tod} plan={{ lightAt }} />
    </View>
  );
};

/** Where a world point lands on screen for the orthographic Rig (same azimuth, elevation, frustum, target). */
const toScreen = (p: [number, number, number], cam: { az: number; elev: number; frustum: number; target: [number, number, number] }) => {
  const a = (cam.az * Math.PI) / 180, e = (cam.elev * Math.PI) / 180, k = H / cam.frustum;
  const back = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), up = back.clone().cross(right);
  const d = new THREE.Vector3(p[0] - cam.target[0], p[1] - cam.target[1], p[2] - cam.target[2]);
  return [W / 2 + d.dot(right) * k, H / 2 - d.dot(up) * k] as [number, number];
};
/** A fishing boat: a faceted hull, a thwart and a short mast with a furled sail, bobbing on the sea. */
const Boat: React.FC<{ t: number; x: number; z: number; rot: number }> = ({ t, x, z, rot }) => (
  <group position={[x, 0.04 + 0.05 * Math.sin(t * 2.1), z]} rotation={[0.05 * Math.sin(t * 1.7), rot, 0.06 * Math.sin(t * 2.3)]} scale={1.3}>
    <mesh castShadow scale={[0.36, 0.16, 1]}><cylinderGeometry args={[1, 0.62, 1, 6, 1]} /><M color="#c0563e" /></mesh>
    <mesh position={[0, 0.09, 0]} scale={[0.3, 0.02, 0.86]}><cylinderGeometry args={[1, 1, 1, 6, 1]} /><M color="#8a5a3c" /></mesh>
    <mesh position={[0, 0.45, 0.08]} castShadow><cylinderGeometry args={[0.02, 0.025, 0.75, 5]} /><M color="#6b4a30" /></mesh>
    <mesh position={[0, 0.5, 0.2]} rotation={[0.2, 0, 0]} castShadow><boxGeometry args={[0.05, 0.42, 0.22]} /><M color="#f1e6cf" /></mesh>
  </group>
);

/** island-orbit: the village turns slowly under a low morning sun; pins rise from its places one by one (the shore
 *  where the boats are, the hilltop, the temple tower, the paddy) and their labels track the turn. */
const IslandOrbit: React.FC<SceneProps> = ({ at = 0, title = 'One small island', items = ['Harbour', 'Hill', 'Temple'] }) => {
  const t = useT(at), tod = todAt([[0, TOD.dawn], [6, TOD.noon]], t * 0.35);
  const cam = { az: 20 + t * 9, elev: 31, frustum: 15.5, target: [-0.4, 1.9, -0.8] as [number, number, number] };
  const land = TILES.filter((tl) => !tl.under), shore = land.filter((tl) => Math.abs(tl.h - 0.26) < 0.01).reduce((b, tl) => (tl.z - 0.4 * Math.abs(tl.x) > b.z - 0.4 * Math.abs(b.x) ? tl : b));
  const hill = land.reduce((b, tl) => (tl.h > b.h ? tl : b)), temple = tileAt(0, -2), paddy = tileAt(3, 0);
  const spots: [number, number, number][] = [[shore.x, shore.h + 0.1, shore.z], [hill.x, hill.h + 0.1, hill.z], [temple.x, temple.h + 3.3, temple.z - 0.45], [paddy.x, paddy.h + 0.1, paddy.z]];
  // a label stands on a stem above its place, but never climbs into the title band: there it sits lower, or under its
  // place; a label that would cover an earlier one steps down past it
  const pins = items.slice(0, 4).map((text, i) => { const [x, y] = toScreen(spots[i], cam); let lift = Math.min(120 + (i % 2) * 70, y - 250); if (lift < 60) lift = -80; return { x, y, text, u: springIn(t, 1.0 + i * 0.55, 8, 14), lift }; });
  pins.forEach((q, i) => { for (let k = 0; k < i; k++) { const o = pins[k]; if (Math.abs(o.x - q.x) < 260 && Math.abs((o.y - o.lift) - (q.y - q.lift)) < 76) q.lift -= 80; } });
  return (
    <View tod={tod} cam={cam} overlay={<>
        <RiseTitle text={title} t={t} at={0.2} y={60} size={80} color="#fffaf0" shadow={shadowCol} />
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
          {pins.map((q, i) => q.u > 0 && <g key={i} opacity={clamp(q.u * 2)}>
            <line x1={q.x} y1={q.y} x2={q.x} y2={q.y - q.lift * q.u} stroke="#fffaf0" strokeWidth={4} />
            <circle cx={q.x} cy={q.y} r={9} fill="#e2806a" stroke="#fffaf0" strokeWidth={3} />
          </g>)}
        </svg>
        {pins.map((q, i) => q.u > 0 && <div key={i} style={{ position: 'absolute', left: q.x, top: q.y - q.lift * q.u - 34, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * clamp(q.u)})`, padding: '8px 26px', borderRadius: 40, background: '#fffaf0', color: '#2a3a5a', fontFamily: TEXT, fontWeight: 700, fontSize: 40, whiteSpace: 'nowrap', boxShadow: `0 6px 18px ${shadowCol}66`, opacity: clamp(q.u * 2) }}>{q.text}</div>)}
      </>}>
      <Sea t={t} color={tod.sea} />
      <Island t={t} tod={tod} plan={{}} />
      <Boat t={t} x={shore.x + 0.6} z={shore.z + 2.4} rot={0.6} />
      <Boat t={t + 1.3} x={shore.x - 2.2} z={shore.z + 2.0} rot={-0.4} />
    </View>
  );
};

/** tiny-build: the island is there with its temple and trees; one house per beat drops onto a lot and squashes, the
 *  count ticks up beside the title, and the camera eases in as the village fills. As many houses as the number says. */
const TinyBuild: React.FC<SceneProps> = ({ at = 0, title = 'A village grows', label = 'homes', values = [9] }) => {
  const t = useT(at), tod = TOD.noon, n = Math.max(1, Math.min(16, Math.round(values[0] ?? 9)));
  const props = useMemo(() => {
    const base = PROPS.filter((p) => p.kind !== 'house' && p.kind !== 'person'), have = PROPS.filter((p) => p.kind === 'house');
    const taken = new Set(PROPS.map((p) => `${p.q},${p.r}`));
    const free = TILES.filter((tl) => !tl.under && Math.abs(tl.h - 0.42) < 0.001 && tl.ring <= 4 && !taken.has(`${tl.q},${tl.r}`)).sort((a, b) => rnd(a.q * 13 + a.r * 7) - rnd(b.q * 13 + b.r * 7));
    const walls = [PAL.wall, PAL.wall2, PAL.wall3], roofs = [PAL.roof, PAL.roof2];
    const extra: Prop[] = free.slice(0, Math.max(0, n - have.length)).map((tl, k) => ({ kind: 'house', q: tl.q, r: tl.r, i: have.length + k, rot: (rnd(k * 5) - 0.5) * 0.6, col: walls[k % 3], roof: roofs[k % 2] }));
    return [...base, ...have.slice(0, n), ...extra];
  }, [n]);
  const beat = Math.min(0.45, 3.4 / n), start = 0.9;
  const plan: WorldPlan = { propAt: (p) => (p.kind === 'house' ? start + p.i * beat : -1) };
  const built = props.filter((p) => p.kind === 'house' && t >= start + p.i * beat + 0.28).length;
  const ease = inOut(clamp(t / 5.5)), indic = /[\u0C00-\u0C7F\u0900-\u097F]/.test(label ?? '');
  return (
    <View tod={tod} cam={{ az: 28 + t * 2, elev: 34, frustum: lerp(15.5, 13, ease), target: [-0.8, 0.4, -0.6] }} overlay={<>
        <RiseTitle text={title} t={t} at={0.2} y={56} size={80} color="#fffaf0" shadow={shadowCol} />
        <div style={{ position: 'absolute', left: 110, bottom: 70, fontFamily: SANS, color: '#fffaf0', textShadow: `0 3px 16px ${shadowCol}`, opacity: clamp((t - start) * 3) }}>
          <span style={{ fontWeight: 700, fontSize: 112, display: 'inline-block', transform: `scale(${1 + 0.12 * Math.exp(-14 * Math.max(0, (t - start - 0.28) % beat))})` }}>{built}</span>
          <span style={{ fontFamily: TEXT, fontWeight: 600, fontSize: indic ? 56 : 48, marginLeft: 22 }}>{label}</span>
        </div>
      </>}>
      <Sea t={t} color={tod.sea} />
      <Island t={t} tod={tod} plan={plan} props={props} />
    </View>
  );
};

export const TINY_WORLD_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'lowpoly-world/island-orbit': IslandOrbit,
  'lowpoly-world/tiny-build': TinyBuild,
  'lowpoly-world/growth-on-the-beat': GrowthOnTheBeat,
  'lowpoly-world/light-as-clock': LightAsClock,
  'lowpoly-world/one-among-many': OneAmongMany,
  'lowpoly-world/lights-in-the-dark': LightsInTheDark,
};
export const TINY_WORLD_LOOK = LOWPOLY_WORLD;
