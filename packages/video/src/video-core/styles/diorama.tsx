// Pixel Quest (pixel-diorama) in real 3D: a Telugu village street built as a miniature set (boxes and pyramids wrapped
// in nearest-neighbour pixel textures at one density), with flat pixel sprites standing in it like paper cut-outs that
// catch the light and cast shadows. A high, far camera and a narrow band of focus make it read as a tabletop model.
// Light is the subject: a cold moon key against small warm practicals (windows, street lamps, a lamp at the tulasi
// planter, a lantern carried down the lane), each with a glow, fog per place. Sprites step (walk 4 frames at 8 fps);
// camera, light, fog and focus glide. The interface is one metal (gold) and one paper white on a dark plate.
import React, { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { type SceneProps, W, H, clamp, inOut, lerp, ramp, rnd, useT } from './shared.tsx';
import { PIXEL_DIORAMA } from './worlds.tsx';
import { ENGRAVED, solid } from './type.ts';

const SERIF = '"Instrument Serif", "Noto Sans Telugu", "Noto Sans Devanagari", serif';
/** The inscriptional capitals of style.md (name plates, chapter titles, gauges, place names): Alegreya SC, the bundled
 *  engraved small caps standing in for Marcellus SC, so every plate reads as carved in the same metal. */
const CAPS = ENGRAVED;
const P = { ink: '#1d1512', night: '#1c2840', fog: '#56688a', stone: '#8a8478', wood: '#6b4a32', lamp: '#ffb85a', hero: '#e0405a', metal: '#d6b46a', paper: '#f4ecdc', plate: 'rgba(18,15,20,0.86)' };

// ---------------------------------------------------------------- pixel textures (deterministic, drawn once)

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const hexRgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** Pick from a ramp of swatches by value v (0..1) through a narrow 4x4 Bayer dither. */
const pick = (ramp: string[], v: number, x: number, y: number, band = 0.35) => {
  const f = clamp(v) * (ramp.length - 1), i = Math.floor(f), fr = f - i, th = 0.5 + (BAYER[(y % 4) * 4 + (x % 4)] - 0.5) * band * 2;
  return ramp[Math.min(ramp.length - 1, fr > th ? i + 1 : i)];
};
const texCache = new Map<string, THREE.CanvasTexture>();
const pixTex = (key: string, w: number, h: number, fn: (x: number, y: number) => string | null) => {
  let t = texCache.get(key);
  if (t) return t;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const col = fn(x, y); if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); } }
  t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  texCache.set(key, t); return t;
};
const n2 = (x: number, y: number, s = 1) => rnd(x * 31.7 + y * 17.3 + s * 101);
const TEX = {
  dirt: () => pixTex('dirt', 32, 32, (x, y) => pick(['#4e3a2c', '#6b5039', '#836345', '#9c7a55'], 0.45 + (n2(x >> 1, y >> 1) - 0.5) * 0.5 + (n2(x, y, 2) > 0.94 ? 0.4 : 0), x, y)),
  lane: () => pixTex('lane', 32, 32, (x, y) => { const stone = ((x >> 3) + (y >> 3)) % 2, edge = x % 8 === 0 || y % 8 === 0; return edge ? '#5a4a3e' : pick(['#7b6a58', '#948066', '#ab9676'], 0.4 + stone * 0.2 + (n2(x, y) - 0.5) * 0.4, x, y); }),
  grass: () => pixTex('grass', 32, 32, (x, y) => pick(['#2f4a2c', '#3f6236', '#557a3e', '#6f9446'], 0.5 + (n2(x >> 1, y >> 1, 3) - 0.5) * 0.7, x, y)),
  lime: () => pixTex('lime', 16, 16, (x, y) => { const v = 0.65 + (n2(x, y, 4) - 0.5) * 0.25 - (y > 13 ? 0.35 : 0); return pick(['#8f8676', '#bdb3a0', '#ddd3bf', '#efe6d2'], v, x, y); }),
  ochre: () => pixTex('ochre', 16, 16, (x, y) => pick(['#7a4a2a', '#a8683a', '#c98a4e', '#dca76a'], 0.62 + (n2(x, y, 5) - 0.5) * 0.3 - (y > 13 ? 0.35 : 0), x, y)),
  roof: () => pixTex('roof', 16, 16, (x, y) => { const row = y % 4, off = (y >> 2) % 2 ? 2 : 0, seam = (x + off) % 4 === 0; return row === 3 ? '#5a2418' : pick(['#7a3424', '#a8462e', '#c95c3a', '#de7a4e'], 0.55 - row * 0.12 + (seam ? -0.25 : 0) + (n2(x, y, 6) - 0.5) * 0.2, x, y); }),
  stone: () => pixTex('stone', 16, 16, (x, y) => { const seam = y % 5 === 0 || (x + ((y / 5) | 0) * 3) % 8 === 0; return seam ? '#5e574e' : pick(['#6e675c', '#8a8478', '#a59e90', '#c2baa8'], 0.55 + (n2(x, y, 7) - 0.5) * 0.35, x, y); }),
  wood: () => pixTex('wood', 16, 16, (x, y) => pick(['#3e2a1c', '#5a3e28', '#6b4a32', '#86603e'], 0.5 + Math.sin(x * 0.9 + n2(0, y) * 2) * 0.2, x, y)),
  glow: () => { const key = 'glow'; let t = texCache.get(key); if (t) return t; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d')!; const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); t = new THREE.CanvasTexture(cv); texCache.set(key, t); return t; },
};
/** A texture at one pixel density on a face of size w x h world units (16 texels per unit). */
const at = (tex: THREE.CanvasTexture, w: number, h: number, density = 16) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set((w * density) / tex.image.width, (h * density) / tex.image.height); return t; };

// ---------------------------------------------------------------- sprites: people drawn as small pixel grids

type Figure = { kind: 'halfsaree' | 'saree' | 'dhoti' | 'kid'; main: string; second: string; drape?: string; skin: string; hair?: string; carry?: 'lamp' | 'pot' };
const shadeHex = (h: string, k: number) => '#' + hexRgb(h).map((v) => Math.round(clamp(v * k, 0, 255)).toString(16).padStart(2, '0')).join('');
/** Draws a 16x32 figure (plus a one-pixel ink outline) for walk frame f (0-3; 0 = stand). Light from the left: right side a step darker. */
const figureTex = (key: string, fig: Figure, f: number) => pixTex(`${key}-${f}`, 20, 36, (() => {
  const g: (string | null)[][] = Array.from({ length: 36 }, () => Array(20).fill(null));
  const put = (x: number, y: number, col: string) => { if (x >= 0 && x < 20 && y >= 0 && y < 36) g[y][x] = x > 10 ? shadeHex(col, 0.78) : col; };
  const box = (x0: number, y0: number, x1: number, y1: number, col: string) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, col); };
  const hair = fig.hair ?? '#1d1512', ox = 2, oy = 2, kid = fig.kind === 'kid';
  const step = [0, 1, 0, -1][f % 4], swing = [0, 1, 0, -1][f % 4];
  const top = kid ? 6 : 0;
  // head
  box(ox + 6, oy + 2 + top, ox + 9, oy + 8 + top, fig.skin); box(ox + 5, oy + 3 + top, ox + 10, oy + 7 + top, fig.skin);
  box(ox + 5, oy + 1 + top, ox + 10, oy + 3 + top, hair); put(ox + 5, oy + 4 + top, hair); put(ox + 10, oy + 4 + top, hair);
  if (fig.kind === 'halfsaree') for (let y = 5; y < 15; y++) put(ox + 11, oy + y + top, hair); // the braid
  if (fig.kind === 'saree') box(ox + 10, oy + 3 + top, ox + 11, oy + 5 + top, hair); // bun
  put(ox + 7, oy + 5 + top, '#2a1a14'); // eye
  box(ox + 7, oy + 9 + top, ox + 8, oy + 9 + top, shadeHex(fig.skin, 0.85));
  // torso and arms
  const t0 = oy + 10 + top, t1 = oy + (kid ? 21 : 17);
  box(ox + 5, t0, ox + 10, t1, fig.second);
  box(ox + 4, t0 + 1, ox + 4, t1 - 1 + swing, fig.skin); box(ox + 11, t0 + 1, ox + 11, t1 - 1 - swing, fig.skin);
  if (fig.drape) for (let i = 0; i < 8; i++) { put(ox + 10 - Math.floor(i * 0.7), t0 + i, fig.drape); put(ox + 9 - Math.floor(i * 0.7), t0 + i, fig.drape); }
  // lower body
  if (fig.kind === 'dhoti') {
    box(ox + 5, t1 + 1, ox + 10, oy + 26, fig.main); for (let y = 18; y < 26; y += 3) put(ox + 8, oy + y, shadeHex(fig.main, 0.8));
    box(ox + 6 - step, oy + 27, ox + 6 - step, oy + 30, fig.skin); box(ox + 9 + step, oy + 27, ox + 9 + step, oy + 30, fig.skin);
    box(ox + 5 - step, oy + 31, ox + 6 - step, oy + 31, '#3a2a20'); box(ox + 9 + step, oy + 31, ox + 10 + step, oy + 31, '#3a2a20');
  } else {
    const hem = oy + (kid ? 29 : 30);
    for (let y = t1 + 1; y <= hem; y++) { const w = Math.floor((y - t1) * 0.25); box(ox + 5 - w + (y > hem - 4 ? step : 0), y, ox + 10 + w + (y > hem - 4 ? step : 0), y, fig.main); }
    box(ox + 4 + step, hem, ox + 11 + step + 1, hem, shadeHex(fig.main, 0.6));
    if (fig.kind === 'halfsaree' || fig.kind === 'saree') box(ox + 4 + step, hem - 1, ox + 12 + step, hem - 1, P.metal); // zari border
    box(ox + 6, hem + 1, ox + 7, hem + 1, '#3a2a20'); box(ox + 9, hem + 1, ox + 10, hem + 1, '#3a2a20');
  }
  if (fig.carry === 'lamp') { box(ox + 12, t1 - 3, ox + 14, t1, '#8a6a3a'); box(ox + 12, t1 - 4, ox + 14, t1 - 4, '#ffd77a'); box(ox + 13, t1 - 5, ox + 13, t1 - 5, '#fff2c0'); }
  if (fig.carry === 'pot') box(ox + 12, t0 + 2, ox + 15, t0 + 5, '#c9902e');
  // selout: a one-pixel ink edge round the figure
  const out = g.map((row) => row.slice());
  for (let y = 0; y < 36; y++) for (let x = 0; x < 20; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx])) out[y][x] = P.ink;
  return (x: number, y: number) => out[y][x];
})());

/** A flat sprite that stands upright and turns to face the camera's direction (yaw only), casting a shadow. */
const Sprite: React.FC<{ tex: THREE.Texture; pos: [number, number, number]; h: number; yaw: number; flip?: boolean; lift?: number }> = ({ tex, pos, h, yaw, flip, lift = 0 }) => {
  const w = (h * (tex.image as HTMLCanvasElement).width) / (tex.image as HTMLCanvasElement).height;
  return (
    <mesh position={[pos[0], pos[1] + h / 2 + lift, pos[2]]} rotation={[0, yaw, 0]} scale={[flip ? -1 : 1, 1, 1]} castShadow receiveShadow>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} roughness={1} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.08} />
    </mesh>
  );
};

/** Pixel-art trees as cards: a neem (round crown) or a coconut palm. */
const treeTex = (kind: 'neem' | 'palm') => pixTex(`tree-${kind}`, 40, 56, (x, y) => {
  if (kind === 'neem') {
    const dx = (x - 20) / 18, dy = (y - 20) / 16, r = dx * dx + dy * dy + (n2(x >> 2, y >> 2, 8) - 0.5) * 0.5;
    if (r < 1) return pick(['#1f3420', '#2f4a2c', '#46683a', '#6a8c48'], 0.75 - dx * 0.35 - dy * 0.35 + (n2(x, y) - 0.5) * 0.2, x, y);
    if (x >= 18 && x <= 22 && y >= 30) return pick(['#3e2a1c', '#5a3e28', '#6b4a32'], x < 20 ? 0.8 : 0.3, x, y);
    return null;
  }
  const tx = 20 + Math.round(Math.sin(y * 0.08) * 2);
  if (y >= 14 && Math.abs(x - tx) <= 1) return pick(['#4e3a2c', '#6b5039', '#8a6e50'], x <= tx ? 0.8 : 0.3, x, y);
  for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k / 6 - 0.5) * Math.PI * 1.6, L = 16, px = x - 20, py = y - 14; const along = px * Math.cos(a) + py * Math.sin(a), across = -px * Math.sin(a) + py * Math.cos(a) - along * along * 0.03; if (along > 0 && along < L && Math.abs(across) < 2.2 - along * 0.08) return pick(['#2f4a2c', '#46683a', '#6a8c48'], 0.7 - Math.abs(across) * 0.2 - (k % 2) * 0.2, x, y); }
  return null;
});

// ---------------------------------------------------------------- the set

const Box: React.FC<{ pos: [number, number, number]; size: [number, number, number]; tex: THREE.CanvasTexture; rot?: number; color?: string }> = ({ pos, size, tex, rot = 0, color = '#ffffff' }) => {
  const map = useMemo(() => at(tex, Math.max(size[0], size[2]), size[1]), [tex, size[0], size[1], size[2]]);
  return <mesh position={pos} rotation={[0, rot, 0]} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial map={map} color={color} roughness={1} /></mesh>;
};
const Roof: React.FC<{ pos: [number, number, number]; w: number; d: number; h: number }> = ({ pos, w, d, h }) => {
  const map = useMemo(() => at(TEX.roof(), w, h * 1.4), [w, h]);
  return <mesh position={pos} rotation={[0, Math.PI / 4, 0]} scale={[w / Math.SQRT2 / 0.7, 1, d / Math.SQRT2 / 0.7]} castShadow receiveShadow><coneGeometry args={[0.7, h, 4]} /><meshStandardMaterial map={map} roughness={1} flatShading /></mesh>;
};
/** A window pane that glows when lit: emissive square plus a glow card that bloom-like spills light. */
const Pane: React.FC<{ pos: [number, number, number]; rot?: number; level: number; size?: number; light?: boolean }> = ({ pos, rot = 0, level, size = 0.42, light = true }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    <mesh><planeGeometry args={[size, size]} /><meshStandardMaterial color={level > 0.02 ? '#ffd38a' : '#2a2a36'} emissive={P.lamp} emissiveIntensity={level * 3.2} roughness={1} /></mesh>
    {light && <pointLight position={[0, -0.2, 0.7]} color={P.lamp} intensity={level * 6} distance={4.5} decay={1.6} />}
    {level > 0.02 && <sprite position={[0, 0, 0.1]} scale={[size * 6 * level, size * 6 * level, 1]}><spriteMaterial map={TEX.glow()} color={P.lamp} transparent opacity={0.75 * level} blending={THREE.AdditiveBlending} depthWrite={false} /></sprite>}
  </group>
);
/** A practical light: its level drives the point light, its glow and the flame together (intensity ~ level^1.3). */
const Practical: React.FC<{ pos: [number, number, number]; level: number; color?: string; shadow?: boolean; range?: number; t: number; seed?: number }> = ({ pos, level, color = P.lamp, shadow, range = 7, t, seed = 0 }) => {
  // the light is always present (intensity 0 when off) so the light count never changes and shaders never recompile
  const fl = Math.max(0, level * (1 + 0.1 * Math.sin(t * 13 + seed) + 0.06 * Math.sin(t * 7.1 + seed * 2)));
  return (
    <group position={pos}>
      <pointLight color={color} intensity={Math.pow(fl, 1.3) * 9} distance={range} decay={1.6} castShadow={shadow} shadow-mapSize-width={512} shadow-mapSize-height={512} shadow-bias={-0.004} position={[0, 0, 0.35]} />
      {fl > 0.01 && <sprite scale={[2.4 * fl, 2.4 * fl, 1]}><spriteMaterial map={TEX.glow()} color={color} transparent opacity={0.8 * Math.min(1, fl)} blending={THREE.AdditiveBlending} depthWrite={false} /></sprite>}
      <mesh><boxGeometry args={[0.1, 0.16, 0.1]} /><meshBasicMaterial color="#fff2c0" /></mesh>
    </group>
  );
};
const House: React.FC<{ x: number; z: number; w?: number; d?: number; h?: number; ochre?: boolean; face?: 1 | -1; lit: number }> = ({ x, z, w = 3, d = 2.6, h = 1.9, ochre, face = 1, lit }) => (
  <group>
    <Box pos={[x, h / 2, z]} size={[w, h, d]} tex={ochre ? TEX.ochre() : TEX.lime()} />
    <Roof pos={[x, h + 0.55, z]} w={w * 1.18} d={d * 1.22} h={1.1} />
    <Box pos={[x - w * 0.18, 0.62, z + (face * d) / 2 + face * 0.01]} size={[0.6, 1.2, 0.04]} tex={TEX.wood()} />
    <Pane pos={[x + w * 0.22, 1.05, z + (face * d) / 2 + face * 0.03]} rot={face > 0 ? 0 : Math.PI} level={lit} />
    {/* raised verandah step (arugu) */}
    <Box pos={[x, 0.12, z + (face * (d / 2 + 0.3))]} size={[w, 0.24, 0.6]} tex={TEX.stone()} />
  </group>
);
/** Gopuram at the end of the lane: stacked tiers in stone, a barrel crown and lamps. */
const Gopuram: React.FC<{ x: number; z: number; lit: number }> = ({ x, z, lit }) => (
  <group>
    {Array.from({ length: 6 }, (_, i) => <Box key={i} pos={[x, 0.7 + i * 0.75, z]} size={[3.4 - i * 0.42, i === 0 ? 1.4 : 0.75, 2.2 - i * 0.22]} tex={TEX.stone()} color={i % 2 ? '#f0e2c4' : '#ffffff'} />)}
    <mesh position={[x, 5.0, z]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.4, 0.4, 1.4, 6, 1, false, 0, Math.PI]} /><meshStandardMaterial map={TEX.stone()} roughness={1} /></mesh>
    {[-0.4, 0, 0.4].map((dx, i) => <mesh key={i} position={[x + dx, 5.55, z]}><octahedronGeometry args={[0.12, 0]} /><meshStandardMaterial color={P.metal} emissive={P.metal} emissiveIntensity={0.3 + lit} /></mesh>)}
    <Pane pos={[x, 0.7, z + 1.12]} level={lit} size={0.7} />
  </group>
);
const TulasiKota: React.FC<{ x: number; z: number }> = ({ x, z }) => (
  <group>
    <Box pos={[x, 0.45, z]} size={[0.7, 0.9, 0.7]} tex={TEX.ochre()} color="#ffe0c0" />
    <Box pos={[x, 0.95, z]} size={[0.85, 0.1, 0.85]} tex={TEX.stone()} />
    <mesh position={[x, 1.2, z]} castShadow><icosahedronGeometry args={[0.28, 0]} /><meshStandardMaterial color="#3f7a3a" flatShading roughness={1} /></mesh>
  </group>
);
const Well: React.FC<{ x: number; z: number }> = ({ x, z }) => (
  <group>
    <mesh position={[x, 0.35, z]} castShadow receiveShadow><cylinderGeometry args={[0.7, 0.75, 0.7, 10]} /><meshStandardMaterial map={at(TEX.stone(), 2, 0.7)} roughness={1} /></mesh>
    <mesh position={[x, 0.66, z]}><cylinderGeometry args={[0.55, 0.55, 0.02, 10]} /><meshStandardMaterial color="#223448" roughness={0.4} /></mesh>
  </group>
);

/** Fog per place, set on the scene every frame. */
const Atmos: React.FC<{ fog: string; near: number; far: number }> = ({ fog, near, far }) => { const { scene } = useThree(); scene.fog = new THREE.Fog(fog, near, far); return null; };
/** A high, far perspective camera: azimuth/elevation (deg) and distance around a target. Never at eye level. */
const Cam: React.FC<{ az: number; elev: number; dist: number; target: [number, number, number]; fov?: number }> = ({ az, elev, dist, target, fov = 22 }) => {
  const { camera } = useThree(); const c = camera as THREE.PerspectiveCamera, a = (az * Math.PI) / 180, e = (Math.max(28, elev) * Math.PI) / 180;
  c.fov = fov; c.position.set(target[0] + Math.sin(a) * Math.cos(e) * dist, target[1] + Math.sin(e) * dist, target[2] + Math.cos(a) * Math.cos(e) * dist); c.lookAt(...target); c.near = 1; c.far = 400; c.updateProjectionMatrix();
  return null;
};
/** The moon key: one dim, cold, shadow-casting light; a hemisphere fill keeps the midtones readable. */
const Moon: React.FC<{ level?: number; dusk?: number }> = ({ level = 1, dusk = 0 }) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <hemisphereLight args={[dusk > 0 ? '#8a7fb0' : '#6d82b8', '#3a2c2a', 1.35 * level + dusk * 0.6]} />
      <primitive object={tgt} position={[0, 0, 0]} />
      <directionalLight position={[-14, 22, 10]} target={tgt} color={dusk > 0 ? '#c8a0c0' : '#9fb4e8'} intensity={1.5 * level + dusk} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0008} />
    </>
  );
};

/** The lane: houses both sides, the temple at the end, a well, trees as cards. Windows light by `lit(i)`. */
const HOUSES: { x: number; z: number; face: 1 | -1; ochre?: boolean; w?: number }[] = [
  { x: -7, z: -3.4, face: 1 }, { x: -3.4, z: -3.6, face: 1, ochre: true, w: 2.8 }, { x: 0.2, z: -3.4, face: 1 }, { x: 4, z: -3.5, face: 1, ochre: true },
  { x: -6, z: 3.6, face: -1, ochre: true }, { x: -2.4, z: 3.4, face: -1 }, { x: 1.4, z: 3.6, face: -1, ochre: true, w: 2.6 }, { x: 5, z: 3.4, face: -1 },
];
const LAMPS: [number, number][] = [[-5, -1.6], [-1, 1.6], [3, -1.6], [7, 1.6]];
const Lane: React.FC<{ t: number; lit: (i: number) => number; lamp: (i: number) => number; temple: number; camYaw: number }> = ({ t, lit, lamp, temple, camYaw }) => {
  const ground = useMemo(() => at(TEX.dirt(), 140, 140), []), lane = useMemo(() => at(TEX.lane(), 22, 2.6), []), grass = useMemo(() => at(TEX.grass(), 140, 40), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[140, 140]} /><meshStandardMaterial map={ground} roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><planeGeometry args={[22, 2.6]} /><meshStandardMaterial map={lane} roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -26]} receiveShadow><planeGeometry args={[140, 40]} /><meshStandardMaterial map={grass} roughness={1} /></mesh>
      {HOUSES.map((h, i) => <House key={i} x={h.x} z={h.z} face={h.face} ochre={h.ochre} w={h.w} lit={lit(i)} />)}
      <Gopuram x={11.5} z={0} lit={temple} />
      <Practical pos={[10.2, 0.9, 1.3]} level={temple} t={t} seed={9} />
      <Practical pos={[12.8, 0.9, 1.3]} level={temple} t={t} seed={10} />
      <Well x={-9.6} z={0.4} />
      {LAMPS.map(([x, z], i) => <group key={i}>
        <Box pos={[x, 1.1, z]} size={[0.14, 2.2, 0.14]} tex={TEX.wood()} />
        <Practical pos={[x, 2.3, z]} level={lamp(i)} t={t} seed={i} range={6} />
      </group>)}
      {[[-9, -6, 'neem'], [-4.6, -7, 'palm'], [2, -6.6, 'neem'], [7, -6.8, 'palm'], [-8, 6.6, 'palm'], [3.4, 6.8, 'neem'], [8.6, 6.2, 'palm']].map(([x, z, k], i) => (
        <Sprite key={i} tex={treeTex(k as 'neem' | 'palm')} pos={[x as number, 0, z as number]} h={k === 'palm' ? 6.5 : 4.8} yaw={camYaw} />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- interface

/** Tilt-shift: the band of focus sits at `y` (0..1 of the frame); above and below blur progressively. */
/** Tilt-shift: the band of focus sits at `y` (0..1 of the frame); above and below it the set goes soft (one blur layer). */
const TiltShift: React.FC<{ y: number; band?: number; blur?: number }> = ({ y, band = 0.18, blur = 5 }) => {
  const p = (v: number) => `${clamp(v) * 100}%`;
  return <div style={{ position: 'absolute', inset: 0, backdropFilter: `blur(${blur}px)`, WebkitMaskImage: `linear-gradient(180deg, #000 0%, rgba(0,0,0,0.7) ${p(y - band * 1.6)}, transparent ${p(y - band * 0.6)}, transparent ${p(y + band * 0.6)}, rgba(0,0,0,0.7) ${p(y + band * 1.6)}, #000 100%)` }} />;
};
const graphemes = (s: string) => { const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter; return Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment) : Array.from(s); };
/** Narration: italic serif low and centred on a soft dark band. */
const Subtitle: React.FC<{ text: string; u: number }> = ({ text, u }) => u <= 0 ? null : (
  <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 230, background: 'linear-gradient(180deg, rgba(10,8,12,0) 0%, rgba(10,8,12,0.72) 100%)', opacity: clamp(u * 2) }}>
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, textAlign: 'center', fontFamily: SERIF, fontStyle: 'italic', fontSize: 56, color: P.paper, textShadow: '0 2px 10px #000' }}>{text}</div>
  </div>
);
/** A framed dialogue box with a name plate; the line types on by whole grapheme clusters. */
const Dialogue: React.FC<{ name: string; text: string; t: number; at: number; dur?: number }> = ({ name, text, t, at: a0, dur = 1.8 }) => {
  if (t < a0) return null;
  const gs = graphemes(text), n = Math.floor(clamp((t - a0 - 0.15) / dur) * gs.length), u = clamp((t - a0) / 0.25);
  return (
    <div style={{ position: 'absolute', left: 260, right: 260, bottom: 70, height: 190, background: P.plate, border: `4px solid ${P.metal}`, boxShadow: `0 0 0 2px #000, inset 0 0 0 2px rgba(214,180,106,0.35)`, opacity: u, transform: `translateY(${(1 - u) * 20}px)` }}>
      {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], i) => <div key={i} style={{ position: 'absolute', width: 14, height: 14, background: P.metal, left: x ? undefined : -9, right: x ? -9 : undefined, top: y ? undefined : -9, bottom: y ? -9 : undefined, transform: 'rotate(45deg)' }} />)}
      <div style={{ position: 'absolute', left: 40, top: -34, padding: '4px 26px', background: '#2a2018', border: `3px solid ${P.metal}`, fontFamily: CAPS, fontWeight: 700, fontSize: 40, letterSpacing: solid(name, 3), color: P.metal }}>{name.toUpperCase()}</div>
      <div style={{ position: 'absolute', left: 50, right: 50, top: 46, fontFamily: SERIF, fontSize: 52, color: P.paper, lineHeight: 1.2 }}>{gs.slice(0, n).join('')}<span style={{ opacity: Math.floor(t * 3) % 2 ? 1 : 0, color: P.metal }}>▌</span></div>
    </div>
  );
};
/** A framed chapter card in the inscriptional capitals. */
const ChapterCardUI: React.FC<{ kicker: string; title: string; sub?: string; u: number }> = ({ kicker, title, sub, u }) => u <= 0 ? null : (
  <div style={{ position: 'absolute', left: '50%', top: '50%', width: 1060, transform: `translate(-50%, -50%) scale(${0.94 + 0.06 * inOut(u)})`, opacity: clamp(u * 1.6), background: P.plate, border: `4px solid ${P.metal}`, outline: `2px solid rgba(214,180,106,0.45)`, outlineOffset: 10, padding: '44px 60px', textAlign: 'center' }}>
    <div style={{ fontFamily: CAPS, fontWeight: 700, fontSize: 42, letterSpacing: solid(kicker, 12), color: P.metal }}>{kicker.toUpperCase()}</div>
    <div style={{ height: 4, width: 260 * inOut(u), background: P.metal, margin: '18px auto' }} />
    <div style={{ fontFamily: CAPS, fontWeight: 700, fontSize: 104, letterSpacing: solid(title, 4), color: P.paper, lineHeight: 1.05 }}>{title}</div>
    {sub && <div style={{ fontFamily: SERIF, fontSize: 52, color: P.paper, opacity: 0.85, marginTop: 16 }}>{sub}</div>}
  </div>
);
/** A small gauge in the same metal-and-plate frame: label and a bar. */
const Gauge: React.FC<{ label: string; v: number; u: number }> = ({ label, v, u }) => u <= 0 ? null : (
  <div style={{ position: 'absolute', right: 110, top: 90, width: 420, padding: '18px 26px', background: P.plate, border: `3px solid ${P.metal}`, opacity: clamp(u * 2) }}>
    <div style={{ fontFamily: CAPS, fontWeight: 700, fontSize: 42, letterSpacing: solid(label, 5), color: P.metal }}>{label.toUpperCase()}</div>
    <div style={{ marginTop: 12, height: 26, border: `3px solid ${P.metal}`, padding: 3 }}><div style={{ height: '100%', width: `${clamp(v) * 100}%`, background: `repeating-linear-gradient(90deg, ${P.lamp} 0 18px, #c98a3a 18px 22px)` }} /></div>
  </div>
);

const Set: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode; bg: string; focus: number; blur?: number }> = ({ children, overlay, bg, focus, blur }) => (
  <AbsoluteFill style={{ background: bg }}>
    <ThreeCanvas width={W} height={H} shadows={{ type: THREE.PCFShadowMap }} gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 22, position: [0, 30, 30], near: 1, far: 400 }}>
      {children}
    </ThreeCanvas>
    <TiltShift y={focus} blur={blur} />
    {overlay}
  </AbsoluteFill>
);
const yawOf = (az: number) => (az * Math.PI) / 180;
const fig = (k: string, f: Figure, frame: number) => figureTex(k, f, frame);
const HERO: Figure = { kind: 'halfsaree', main: P.hero, second: '#3f8a5a', drape: '#f2b632', skin: '#a86a4a' };
const AMMA: Figure = { kind: 'saree', main: '#2f6b8a', second: '#8b2f3a', drape: '#2f6b8a', skin: '#8a5a40' };
const NANNA: Figure = { kind: 'dhoti', main: '#efe6d2', second: '#c9b48a', skin: '#7d4a34' };
const KID: Figure = { kind: 'kid', main: '#3d6fa8', second: '#e9dcc2', skin: '#a86a4a' };

// ---------------------------------------------------------------- scenes

/** lights-one-by-one: a wide over the lane at dusk; windows and lamps light at a steady cadence across the set. */
const LightsOneByOne: React.FC<SceneProps> = ({ at: a = 0, sub = 'One by one, the houses lit up.' }) => {
  const t = useT(a), az = lerp(16, 24, inOut(t / 5.5)), dist = lerp(42, 37, inOut(t / 5.5));
  const order = [0, 5, 2, 7, 1, 4, 3, 6], on = (k: number) => clamp((t - (0.9 + k * 0.38)) / 0.2);
  return (
    <Set bg="#1e2640" focus={0.5} overlay={<Subtitle text={sub} u={ramp(t, 0.5, 0.5)} />}>
      {/* wide while the first houses light, then the camera comes down the lane to meet the man walking home */}
      <Cam az={az} elev={lerp(46, 44, ramp(t, 2.2, 3.0, inOut))} dist={lerp(dist, 25, ramp(t, 2.2, 3.0, inOut))} target={[lerp(2.4, 2.8, ramp(t, 2.2, 3.0, inOut)), lerp(0, 0.8, ramp(t, 2.2, 3.0, inOut)), 0]} />
      <Atmos fog="#1e2640" near={lerp(30, 20, ramp(t, 2.2, 3.0, inOut))} far={58} />
      <Moon level={0.8} dusk={0.25} />
      <Lane t={t} lit={(i) => on(order.indexOf(i))} lamp={(i) => on(2 + i * 1.6)} temple={clamp((t - 0.3) / 0.6)} camYaw={yawOf(az)} />
      {/* a man walks home down the lane (4-frame walk at 8 fps); a child and a mother wait at their doors */}
      <Sprite tex={fig('n', NANNA, [1, 2, 3, 2][Math.floor(t * 8) % 4])} pos={[lerp(-4, 3.2, clamp(t / 5.5)), 0, 0.3]} h={2.1} yaw={yawOf(az)} lift={[0, 0.04, 0, 0.04][Math.floor(t * 8) % 4]} />
      <Sprite tex={fig('k', KID, 0)} pos={[2.5, 0, -1.0]} h={1.5} yaw={yawOf(az)} lift={0.04 * Math.max(0, Math.sin(t * 3.4))} />
      <Sprite tex={fig('a', AMMA, 0)} pos={[6.2, 0, 0.9]} h={2.2} yaw={yawOf(az)} lift={0.02 * Math.max(0, Math.sin(t * 2.2 + 2))} />
    </Set>
  );
};

/** shadows-swing: a lamp is lit at the tulasi planter; every shadow swings from the moon's direction to the lamp. */
const ShadowsSwing: React.FC<SceneProps> = ({ at: a = 0, label = 'Lakshmi', sub = 'Light the lamp before the moon rises.' }) => {
  const t = useT(a), az = lerp(172, 182, inOut(t / 5.5)) + 14 * ramp(t, 3.2, 4.3, inOut), lamp = clamp((t - 1.5) / 0.35);
  // once the lamp is lit the kid edges in to look, so the family's shadows keep swinging as the camera keeps circling
  const peek = ramp(t, 3.6, 1.6, inOut);
  return (
    <Set bg="#141c30" focus={0.5} blur={5} overlay={<Dialogue name={label} text={sub} t={t} at={2.2} dur={1.8} />}>
      {/* the camera comes in as the match is struck: a slow push and a slight crane down to the lamp's height, so the
          shadows swing round while we close on the family */}
      <Cam az={az} elev={lerp(54, 48, ramp(t, 0.6, 2.6, inOut))} dist={lerp(17.5, 15.5, ramp(t, 0.6, 2.6, inOut))} target={[-2.4, lerp(0.95, 0.85, ramp(t, 0.6, 2.6, inOut)), 1.5]} />
      <Atmos fog="#232c48" near={26} far={60} />
      <Moon level={0.75} />
      <Lane t={t} lit={(i) => (i === 5 ? lamp * 0.8 : 0)} lamp={() => 0} temple={0} camYaw={yawOf(az)} />
      <TulasiKota x={-2.4} z={1.0} />
      <Practical pos={[-2.4, 1.05, 0.5]} level={lamp * 1.15} t={t} shadow range={9} />
      <Sprite tex={fig('hero', HERO, 0)} pos={[-1.5, 0, 0.6]} h={2.1} yaw={yawOf(az)} lift={0.025 * Math.max(0, Math.sin(t * 2.6))} />
      <Sprite tex={fig('amma', AMMA, 0)} pos={[-3.5, 0, 1.4]} h={2.2} yaw={yawOf(az)} lift={0.02 * Math.max(0, Math.sin(t * 2.2 + 1.3))} />
      <Sprite tex={fig('kid', KID, 0)} pos={[lerp(-3.1, -2.85, peek), 0, lerp(0.3, 0.55, peek)]} h={1.5} yaw={yawOf(az)} lift={0.04 * Math.max(0, Math.sin(t * 3.4 + 0.5)) + 0.05 * Math.max(0, Math.sin(t * 9)) * (peek > 0 && peek < 1 ? 1 : 0)} />
      {/* moths find the flame: three specks circle it, each on its own wobbling orbit */}
      {lamp > 0.5 && [0, 1, 2].map((k) => { const w = t * (2.2 + k * 0.6) + k * 2.1, r = 0.32 + 0.1 * Math.sin(t * 1.3 + k);
        return <mesh key={k} position={[-2.4 + Math.cos(w) * r, 1.3 + 0.12 * Math.sin(t * 3 + k * 1.7) + k * 0.06, 0.5 + Math.sin(w) * r]}>
          <boxGeometry args={[0.05, 0.05, 0.05]} /><meshBasicMaterial color="#ffe6b0" transparent opacity={0.9 * clamp((t - 1.85) / 0.5)} /></mesh>; })}
    </Set>
  );
};

/** carried-light: the girl walks the lane at night; her lantern is the key light and the gauge, dimming as the oil runs low. */
const CarriedLight: React.FC<SceneProps> = ({ at: a = 0, label = 'Lamp oil', sub = 'The oil was running out.', values = [1, 0.25] }) => {
  // she lights each lane lamp from her own as she passes it (a light comes up over 0.5 s with a small flare), and every
  // lamp she lights is paid for from her oil: the gauge steps down once per lamp, so the light she leaves behind is the
  // light she has lost. The camera rides with her, then eases back and up so the trail of lit lamps reads at the end.
  const t = useT(a), x = lerp(-8, 3.5, clamp(t / 5.5));
  const passed = LAMPS.map(([lx]) => (lx - 0.6 + 8) / 11.5 * 5.5).filter((tp) => tp > 0.3 && tp < 5.4); // when her lamp reaches each post
  const lampOn = (i: number) => { const tp = (LAMPS[i][0] - 0.6 + 8) / 11.5 * 5.5; if (!passed.includes(tp)) return 0; const u = clamp((t - tp) / 0.5); return u * (1 + 0.35 * Math.sin(Math.PI * u)); };
  const spent = passed.reduce((n, tp) => n + inOut(clamp((t - tp) / 0.5)), 0);
  const v = lerp(values[0] ?? 1, values[1] ?? 0.25, passed.length ? spent / passed.length : clamp(t / 5));
  const frame = Math.floor(t * 8) % 4 + 0; // 4-frame walk at 8 fps
  const back = ramp(t, 4.0, 1.5, inOut);
  return (
    <Set bg="#0f1526" focus={0.55} overlay={<><Gauge label={label} v={v} u={ramp(t, 0.3, 0.4)} /><Subtitle text={sub} u={ramp(t, 1.2, 0.5)} /></>}>
      <Cam az={lerp(8, 14, back)} elev={lerp(60, 52, back)} dist={lerp(13.5, 21, back)} target={[lerp(x + 1.0, x - 1.6, back), 0.8, -0.9]} />
      <Atmos fog="#1a2340" near={lerp(16, 22, back)} far={44} />
      <Moon level={0.55} />
      <Lane t={t} lit={() => 0} lamp={lampOn} temple={0.35} camYaw={yawOf(lerp(8, 14, back))} />
      <Sprite tex={fig('hero-lamp', { ...HERO, carry: 'lamp' }, [1, 2, 3, 2][frame] ?? 0)} pos={[x, 0, 0.2]} h={2.1} yaw={yawOf(lerp(8, 14, back))} lift={[0, 0.04, 0, 0.04][frame]} />
      <Practical pos={[x + 0.6, 1.2, 0.55]} level={0.4 + v * 0.75} t={t} shadow range={6 + v * 7} />
    </Set>
  );
};

/** chapter-card: the framed card lands over the new place, which lights up behind it. */
const ChapterCard: React.FC<SceneProps> = ({ at: a = 0, label = 'Chapter one', title = 'The Lamp Lighter', sub = 'దీపాలు వెలిగించే అమ్మాయి' }) => {
  const t = useT(a), az = lerp(30, 22, inOut(t / 5.5)), lit = clamp((t - 1.0) / 2.2);
  return (
    <Set bg="#1e2640" focus={0.55} overlay={<ChapterCardUI kicker={label} title={title} sub={sub} u={ramp(t, 0.5, 0.8) - ramp(t, 4.6, 0.6)} />}>
      <Cam az={az} elev={52} dist={48} target={[1, 0, 0]} />
      <Atmos fog="#1e2640" near={36} far={70} />
      <Moon level={0.7} />
      <Lane t={t} lit={(i) => clamp(lit * 8 - i)} lamp={(i) => clamp(lit * 4 - i)} temple={lit} camYaw={yawOf(az)} />
    </Set>
  );
};

/** Where a world point lands on screen for the Cam rig (same azimuth, elevation, distance, target, lens). */
const project = (pt: [number, number, number], c: { az: number; elev: number; dist: number; target: [number, number, number]; fov?: number }) => {
  const cam = new THREE.PerspectiveCamera(c.fov ?? 22, W / H, 1, 400), a = (c.az * Math.PI) / 180, e = (Math.max(28, c.elev) * Math.PI) / 180;
  cam.position.set(c.target[0] + Math.sin(a) * Math.cos(e) * c.dist, c.target[1] + Math.sin(e) * c.dist, c.target[2] + Math.cos(a) * Math.cos(e) * c.dist); cam.lookAt(...c.target); cam.updateMatrixWorld();
  const v = new THREE.Vector3(...pt).project(cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] as [number, number];
};
/** A small plate in the interface metal: the chapter or place name, in the engraved capitals. */
const Plate: React.FC<{ text: string; x: number; y: number; u: number; anchor?: 'left' | 'centre'; size?: number }> = ({ text, x, y, u, anchor = 'left', size = 40 }) => u <= 0 ? null : (
  <div style={{ position: 'absolute', left: x, top: y, transform: `${anchor === 'centre' ? 'translate(-50%, -100%) ' : ''}scale(${0.9 + 0.1 * clamp(u)})`, transformOrigin: anchor === 'centre' ? '50% 100%' : '0 0', opacity: clamp(u * 2), padding: '6px 22px', background: P.plate, border: `3px solid ${P.metal}`, boxShadow: '0 0 0 2px #000', fontFamily: CAPS, fontWeight: 700, fontSize: size, letterSpacing: solid(text, 4), color: P.metal, whiteSpace: 'nowrap' }}>{text.toUpperCase()}</div>
);

/** pixel-walk: dusk on the lane; a father and his son walk it together toward the temple, the camera low and riding
 *  beside them, lamps and windows warm as they pass; the chapter plate at the corner, the boy's line in the dialogue box. */
const PixelWalk: React.FC<SceneProps> = ({ at: a = 0, title = 'Chapter 1', sub = 'The road to the old mill', label = 'Ravi' }) => {
  const t = useT(a), x = lerp(-7.5, 3.6, clamp(t / 6)), frame = [1, 2, 3, 2][Math.floor(t * 8) % 4], az = lerp(-16, -6, inOut(t / 6));
  return (
    <Set bg="#2a2a4a" focus={0.52} overlay={<><Plate text={title} x={110} y={86} u={ramp(t, 0.3, 0.4)} /><Dialogue name={label} text={sub} t={t} at={1.6} dur={1.6} /></>}>
      <Cam az={az} elev={47} dist={19} target={[x + 1.4, 0.8, -0.4]} />
      <Atmos fog="#3a3458" near={14} far={46} />
      <Moon level={0.85} dusk={0.7} />
      <Lane t={t} lit={(i) => [0.7, 0, 0.8, 0.5, 0, 0.9, 0.6, 0][i] ?? 0} lamp={(i) => clamp((x - LAMPS[i][0] + 3) / 1.2)} temple={0.8} camYaw={yawOf(az)} />
      <Sprite tex={fig('n', NANNA, frame)} pos={[x, 0, -1.0]} h={2.1} yaw={yawOf(az)} lift={[0, 0.04, 0, 0.04][Math.floor(t * 8) % 4]} />
      <Sprite tex={fig('k', KID, [2, 3, 2, 1][Math.floor(t * 8) % 4])} pos={[x - 0.9, 0, -0.35]} h={1.5} yaw={yawOf(az)} lift={[0.04, 0, 0.04, 0][Math.floor(t * 8) % 4]} />
    </Set>
  );
};

/** quest-map: the whole village seen from high above like a board; a dotted trail of lamp-light runs down the lane
 *  from stop to stop, a flag rises at each with its name on a metal plate, and the girl's marker walks the trail. */
const QuestMap: React.FC<SceneProps> = ({ at: a = 0, label = 'Guide', sub = 'Next stop: the temple!', items = ['Well', 'Lane', 'Temple'] }) => {
  const t = useT(a), az = lerp(-4, 6, inOut(t / 6)), cam = { az, elev: 66, dist: 52, target: [1.2, 0, 0.4] as [number, number, number] };
  const path: [number, number][] = [[-9.6, 1.6], [-7, 0.2], [-3, 0], [0.6, 0], [4.5, 0], [8, 0.2], [10.2, 1.4]];
  const stopsAt = [0, 3, 6].slice(0, Math.max(1, Math.min(3, items.length)));
  const lens = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1])), total = lens.reduce((x, y) => x + y, 0);
  const along = (d: number): [number, number] => { let r = d; for (let i = 0; i < lens.length; i++) { if (r <= lens[i]) { const u = r / lens[i]; return [lerp(path[i][0], path[i + 1][0], u), lerp(path[i][1], path[i + 1][1], u)]; } r -= lens[i]; } return path[path.length - 1]; };
  const prog = clamp((t - 0.6) / 3.6) * total, dots = Math.floor(total / 0.55);
  const reach = (k: number) => path.slice(0, k).reduce((s2, _, i) => s2 + lens[i], 0), [hx, hz] = along(prog), frame = Math.floor(t * 8) % 4;
  const plates = stopsAt.map((k, i) => { const [px, py] = project([path[k][0], 1.9, path[k][1]], cam); return { px, py, text: items[i] ?? '', u: ramp(t, 0.6 + (reach(k) / total) * 3.6, 0.35) }; });
  return (
    <Set bg="#1e2640" focus={0.5} blur={3} overlay={<>{plates.map((q, i) => <Plate key={i} text={q.text} x={q.px} y={q.py - 8} u={q.u} anchor="centre" size={34} />)}<Dialogue name={label} text={sub} t={t} at={3.0} dur={1.4} /></>}>
      <Cam {...cam} />
      <Atmos fog="#1e2640" near={44} far={90} />
      <Moon level={0.95} dusk={0.4} />
      <Lane t={t} lit={(i) => (i % 3 === 1 ? 0 : 0.8)} lamp={() => 0.85} temple={0.9} camYaw={yawOf(az)} />
      {Array.from({ length: dots }, (_, i) => { const d = (i + 0.5) * 0.55; if (d > prog) return null; const [dx, dz] = along(d);
        return <mesh key={i} position={[dx, 0.06, dz]}><boxGeometry args={[0.24, 0.08, 0.24]} /><meshStandardMaterial color={P.lamp} emissive={P.lamp} emissiveIntensity={1.4} /></mesh>; })}
      {stopsAt.map((k, i) => { const u = clamp((prog - reach(k)) / 0.6 + 1); if (u <= 0) return null; const [fx, fz] = path[k];
        return <group key={i} position={[fx, 0, fz]} scale={[1, clamp(u), 1]}><Box pos={[0, 0.8, 0]} size={[0.1, 1.6, 0.1]} tex={TEX.wood()} />
          <mesh position={[0.32, 1.42, 0]}><boxGeometry args={[0.6, 0.36, 0.04]} /><meshStandardMaterial color={P.hero} emissive={P.hero} emissiveIntensity={0.35} /></mesh></group>; })}
      <Sprite tex={fig('hero-map', HERO, prog < total - 0.05 ? [1, 2, 3, 2][frame] : 0)} pos={[hx, 0, hz]} h={2.0} yaw={yawOf(az)} lift={prog < total - 0.05 ? [0, 0.05, 0, 0.05][frame] : 0} />
      <Practical pos={[hx + 0.4, 1.1, hz + 0.3]} level={0.9} t={t} range={6} />
    </Set>
  );
};

export const DIORAMA_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'pixel-diorama/pixel-walk': PixelWalk,
  'pixel-diorama/quest-map': QuestMap,
  'pixel-diorama/lights-one-by-one': LightsOneByOne,
  'pixel-diorama/shadows-swing': ShadowsSwing,
  'pixel-diorama/carried-light': CarriedLight,
  'pixel-diorama/chapter-card': ChapterCard,
};
export const DIORAMA_LOOK = PIXEL_DIORAMA;
