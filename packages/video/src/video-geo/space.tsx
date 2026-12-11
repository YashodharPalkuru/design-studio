// Real Earth in 3D and the GPS constellation (three.js via @remotion/three). Every motion is a function of the frame.
// Earth texture: NASA Blue Marble (public domain), Monodot mono version; pass its public/ path as `earthTexture`.
import React, {useEffect, useMemo, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import { GpsSatellite, SatMarker } from './satellite.tsx';
import * as THREE from 'three';
import {continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import { useVideo, useEnter, type At } from '../video-core/index.ts';
import { EARTH_CREDIT, latLngToVec, ORBIT, satPos, visibleSats } from './geo.ts';
import { clamp, frameOf, Kicker, Stage, STAGE, useNumberStyle } from './kit.tsx';

const DEG = Math.PI / 180;
let texCache: THREE.Texture | null = null;
/**
 * Loads the Earth texture once. Holds the frame (delayRender) until three has actually drawn WITH the texture:
 * Inside Remotion R3F only draws when told (advance), so we draw once with the texture before releasing.
 */
const useEarthTexture = (path: string) => {
  const [tex, setTex] = useState<THREE.Texture | null>(texCache);
  // ThreeCanvas runs R3F with frameloop="never": draw explicitly with advance().
  const advance = useThree((s) => s.advance);
  const [handle] = useState(() => (texCache ? null : delayRender('earth texture')));
  useEffect(() => {
    if (texCache || handle === null) return;
    new THREE.TextureLoader().load(staticFile(path), (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      texCache = t;
      setTex(t);
    }, undefined, (e) => { console.error('[earth] texture failed', e); continueRender(handle); });
  }, [handle]);
  useEffect(() => {
    if (!tex || handle === null) return;
    requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => continueRender(handle)); });
  }, [tex, handle, advance]);
  return tex;
};

/** The Earth mesh: rotation in radians about Y; a red dot at `dot` (lat, lng) when given. */
const Earth: React.FC<{spin: number; dot?: {lat: number; lng: number; k: number}; accent: string; texture: string}> = ({spin, dot, accent, texture}) => {
  const tex = useEarthTexture(texture);
  const dotPos = useMemo(() => (dot ? latLngToVec(dot.lat, dot.lng, 1.004) : null), [dot?.lat, dot?.lng]);
  return (
    <group rotation={[0, spin, 0]}>
      <mesh>
        <sphereGeometry args={[1, 128, 64]} />
        {/* keyed: a material that gains a map needs a new shader */}
        {tex ? <meshStandardMaterial key="tex" map={tex} roughness={1} metalness={0} /> : <meshStandardMaterial key="plain" color="#222" />}
      </mesh>
      {/* thin rim so the limb reads against black */}
      <mesh scale={1.015}>
        <sphereGeometry args={[1, 64, 32]} />
        <meshBasicMaterial color="#9a9a9a" transparent opacity={0.08} side={THREE.BackSide} />
      </mesh>
      {dot && dotPos ? (
        <mesh position={dotPos} scale={dot.k}>
          <sphereGeometry args={[0.022, 16, 16]} />
          <meshBasicMaterial color={accent} />
        </mesh>
      ) : null}
    </group>
  );
};

const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.9} />
    <directionalLight position={[4, 3, 6]} intensity={2.6} />
  </>
);

/** Overlay text shared by the space scenes. */
const Copy: React.FC<{kicker?: string; big?: string; bigAt: number; sub?: string; subAt: number; start: number; credit: string}> = ({kicker, big, bigAt, sub, subAt, start, credit}) => {
  const t = useVideo(); const num = useNumberStyle();
  const bigK = useEnter(bigAt); const subK = useEnter(subAt);
  return (
    <>
      {kicker ? <Kicker text={kicker} start={start} style={{position: 'absolute', left: STAGE.margin, top: 110}} /> : null}
      {big ? <div style={{position: 'absolute', left: STAGE.margin, top: 170, maxWidth: 820, ...num, fontSize: 120, lineHeight: 1.05, color: t.c.ink, ...bigK}}>{big}</div> : null}
      {sub ? <div style={{position: 'absolute', left: STAGE.margin, top: big ? 330 : 170, maxWidth: 760, fontFamily: t.font.sans, fontSize: 40, color: t.c.ink2, ...subK}}>{sub}</div> : null}
      <div style={{position: 'absolute', right: 40, bottom: 28, fontFamily: t.font.sans, fontSize: 16, color: t.c.ink3}}>{credit}</div>
    </>
  );
};

export type GlobeProps = {
  kicker?: string; big?: string; bigAt?: At; sub?: string; subAt?: At;
  /** Turn the globe to face this place and mark it red. */
  focus?: {lat: number; lng: number};
  dotAt?: At;
  /** Camera distance in Earth radii, start -> end over the scene (push in). */
  distFrom?: number; distTo?: number;
  at?: At;
  /** Scene length in frames for the slow camera (default: the composition's). */
  dur?: number;
  /** Earth texture under public/. */
  earthTexture?: string;
};

/** Hero globe: big, cropped Earth turning slowly; optional push-in toward a red point. */
export const Globe: React.FC<GlobeProps> = ({kicker, big, bigAt, sub, subAt, focus, dotAt, distFrom = 4.6, distTo = 3.6, at, dur, earthTexture = 'assets/earth/blue-marble-mono-4096.jpg'}) => {
  const b = useVideo(); const c = b.c;
  const {durationInFrames} = useVideoConfig();
  const start = frameOf(b, at, 0); const dotF = dotAt === undefined ? undefined : frameOf(b, dotAt, start);
  const width = STAGE.w, height = STAGE.h;
  const f = useCurrentFrame();
  const t = interpolate(f, [0, Math.max(1, dur ?? durationInFrames)], [0, 1], {...clamp, easing: b.ease.draw});
  const face = focus ? -((focus.lng + 90) * DEG) : 0; // rotate so the focus longitude faces +z (the camera)
  const spin = face + (1 - t) * 0.5 + f * 0.0006;
  const dist = distFrom + (distTo - distFrom) * t;
  const tilt = focus ? focus.lat * DEG * 0.8 : 0.25;
  const dotK = dotF === undefined ? 0 : interpolate(f, [dotF, dotF + 10], [0, 1], clamp);
  const enter = interpolate(f, [start, start + 20], [0, 1], clamp);
  return (
    <Stage>
      <div style={{position: 'absolute', inset: 0, opacity: enter}}>
        <ThreeCanvas width={width} height={height} camera={{fov: 30, position: [0, Math.sin(tilt) * dist, Math.cos(tilt) * dist], near: 0.1, far: 100}}>
          <CameraRig pos={[0, Math.sin(tilt) * dist, Math.cos(tilt) * dist]} shiftX={0.2} />
          <Lights />
          <Earth spin={spin} dot={focus && dotK > 0 ? {...focus, k: dotK} : undefined} accent={c.accent} texture={earthTexture} />
        </ThreeCanvas>
      </div>
      <Copy kicker={kicker} big={big} bigAt={frameOf(b, bigAt, start + 10)} sub={sub} subAt={frameOf(b, subAt, start + 20)} start={start} credit={EARTH_CREDIT} />
    </Stage>
  );
};

/** Sets the camera every frame (props on ThreeCanvas only apply at creation). Offsetting x puts the Earth right of centre. */
const CameraRig: React.FC<{pos: [number, number, number]; look?: [number, number, number]; shiftX?: number}> = ({pos, look = [0, 0, 0], shiftX = 0}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  // Shift the picture sideways without changing perspective: subject sits right of the copy.
  if (shiftX) camera.setViewOffset(size.width, size.height, -shiftX * size.width, 0, size.width, size.height);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  return null;
};

export type ConstellationProps = {
  kicker?: string; big?: string; bigAt?: At; sub?: string; subAt?: At;
  /** Orbit rings draw on, one plane after another. */
  planesAt?: At;
  /** Satellites appear. */
  satsAt?: At;
  /** One satellite turns red and its signal reaches the receiver. */
  signalAt?: At;
  /** Four satellites link to the receiver (the fix). */
  fourAt?: At;
  /** Receiver on the ground. Default Chicago. */
  receiver?: {lat: number; lng: number};
  at?: At;
  /** Scene length in frames for the slow camera (default: the composition's). */
  dur?: number;
  /** Earth texture under public/. */
  earthTexture?: string;
};

/** Satellites are drawn far larger than to scale (a real one is ~40 m across; the orbit is 26,560 km) so they read on screen. */
const SAT_SCALE = 0.55;
/** The GPS constellation: Earth, 6 orbital planes at 55°, 30 satellites (about the real count), signals to a receiver. */
export const Constellation: React.FC<ConstellationProps> = ({kicker, big, bigAt, sub, subAt, planesAt, satsAt, signalAt, fourAt, receiver = {lat: 41.88, lng: -87.63}, at, dur, earthTexture = 'assets/earth/blue-marble-mono-4096.jpg'}) => {
  const b = useVideo(); const c = b.c;
  const {durationInFrames} = useVideoConfig();
  const start = frameOf(b, at, 0);
  const planesF = planesAt === undefined ? undefined : frameOf(b, planesAt, start), satsF = satsAt === undefined ? undefined : frameOf(b, satsAt, start);
  const signalF = signalAt === undefined ? undefined : frameOf(b, signalAt, start), fourF = fourAt === undefined ? undefined : frameOf(b, fourAt, start);
  const width = STAGE.w, height = STAGE.h;
  const f = useCurrentFrame();
  const t = interpolate(f, [0, Math.max(1, dur ?? durationInFrames)], [0, 1], clamp);
  const u = f * 0.0045; // orbital motion (sped up for the eye)
  const spin = -((receiver.lng + 90) * DEG) + f * 0.0008;
  const camAng = 0.35 + t * 0.35; // slow orbit of the camera
  const dist = 12.5 - t * 1.5;
  const ringP = (p: number) => (planesF === undefined ? 1 : interpolate(f, [planesF + p * 5, planesF + p * 5 + 24], [0, 1], {...clamp, easing: b.ease.enter}));
  const satK = satsF === undefined ? 1 : interpolate(f, [satsF, satsF + 14], [0, 1], clamp);
  const sig = signalF === undefined ? 0 : interpolate(f, [signalF, signalF + 20], [0, 1], clamp);
  const four = fourF === undefined ? 0 : interpolate(f, [fourF, fourF + 24], [0, 1], clamp);
  const rx = useMemo(() => latLngToVec(receiver.lat, receiver.lng, 1.01), [receiver.lat, receiver.lng]);
  const rxWorld = rx.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spin);
  const sats: {p: number; k: number; v: THREE.Vector3}[] = [];
  for (let p = 0; p < ORBIT.planes; p++) for (let k = 0; k < ORBIT.perPlane; k++) sats.push({p, k, v: satPos(p, k, u)});
  // The 4 visible satellites closest to the receiver (above its horizon).
  const visible = visibleSats(sats, rxWorld, 4);
  const hero = visible[0];
  const enter = interpolate(f, [start, start + 20], [0, 1], clamp);
  return (
    <Stage>
      <div style={{position: 'absolute', inset: 0, opacity: enter}}>
        <ThreeCanvas width={width} height={height} camera={{fov: 32, position: [0, 4, dist], near: 0.1, far: 200}}>
          <CameraRig pos={[Math.sin(camAng) * dist, 3.4, Math.cos(camAng) * dist]} shiftX={0.22} />
          <Lights />
          <Earth spin={spin} dot={{...receiver, k: 1}} accent={c.accent} texture={earthTexture} />
          {Array.from({length: ORBIT.planes}, (_, p) => <OrbitRing key={p} p={p} progress={ringP(p)} />)}
          {sats.map((s, i) => {
            const red = (hero && s === hero && sig > 0) || (four > 0 && visible.includes(s));
            return (
              <React.Fragment key={i}>
                <GpsSatellite position={s.v} scale={SAT_SCALE * satK} />
                {red ? <SatMarker position={s.v} radius={0.27} color={c.accent} /> : null}
              </React.Fragment>
            );
          })}
          {hero && sig > 0 ? <Segment a={hero.v} b={hero.v.clone().lerp(rxWorld, sig)} color={c.accent} /> : null}
          {four > 0 ? visible.slice(1).map((s, i) => <Segment key={i} a={s.v} b={s.v.clone().lerp(rxWorld, four)} color={c.accent} opacity={0.85} />) : null}
        </ThreeCanvas>
      </div>
      <Copy kicker={kicker} big={big} bigAt={frameOf(b, bigAt, start + 10)} sub={sub} subAt={frameOf(b, subAt, start + 20)} start={start} credit={EARTH_CREDIT} />
    </Stage>
  );
};

/** Camera distance for the pull-back, in Earth radii: geometric (each frame covers the same zoom ratio). */
export const zoomDist = (u: number, from: number, to: number) => Math.exp(Math.log(from) + (Math.log(to) - Math.log(from)) * Math.min(1, Math.max(0, u)));

export type EarthZoomProps = {
  /** Receiver on the ground (the red dot). Default Chicago. */
  receiver?: {lat: number; lng: number};
  /** When the pull-back starts and how long it takes (frames). Default: whole scene. */
  pullAt?: At; pullFrames?: number;
  /** Camera distance in Earth radii, close start -> wide end. */
  fromDist?: number; toDist?: number;
  /** Orbit rings draw on during the pull (default: when the camera passes 40%). */
  planesAt?: At;
  /** Links from the 4 nearest satellites to the dot (default: from the start, so it matches a 2D "4 spheres meet" shot). */
  fourAt?: At;
  kicker?: string; big?: string; bigAt?: At; sub?: string; subAt?: At;
  at?: At; dur?: number; earthTexture?: string;
};

/**
 * One continuous shot from just above the receiver (red dot, 4 satellites linked to it) back to the whole Earth and
 * the full constellation. Use it after a flat 2D explanation to show "the complete picture".
 */
export const EarthZoom: React.FC<EarthZoomProps> = ({receiver = {lat: 41.88, lng: -87.63}, pullAt, pullFrames, fromDist = 1.35, toDist = 12, planesAt, fourAt, kicker, big, bigAt, sub, subAt, at, dur, earthTexture = 'assets/earth/blue-marble-mono-4096.jpg'}) => {
  const b = useVideo(); const c = b.c;
  const {durationInFrames} = useVideoConfig();
  const f = useCurrentFrame();
  const total = dur ?? durationInFrames;
  const start = frameOf(b, at, 0);
  const pullF = frameOf(b, pullAt, start);
  const pullN = pullFrames ?? Math.max(1, total - pullF);
  const u = interpolate(f, [pullF, pullF + pullN], [0, 1], {...clamp, easing: b.ease.draw});
  const dist = zoomDist(u, fromDist, toDist);
  const planesF = planesAt === undefined ? pullF + pullN * 0.4 : frameOf(b, planesAt, start);
  const fourF = fourAt === undefined ? undefined : frameOf(b, fourAt, start);
  const four = fourF === undefined ? 1 : interpolate(f, [fourF, fourF + 20], [0, 1], clamp);
  const ringP = (p: number) => interpolate(f, [planesF + p * 4, planesF + p * 4 + 22], [0, 1], {...clamp, easing: b.ease.enter});
  const spin = -((receiver.lng + 90) * DEG) + f * 0.0008;
  const rx = useMemo(() => latLngToVec(receiver.lat, receiver.lng, 1.01), [receiver.lat, receiver.lng]);
  const rxWorld = rx.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spin);
  const uOrbit = f * 0.0045;
  const sats: {v: THREE.Vector3}[] = [];
  for (let p = 0; p < ORBIT.planes; p++) for (let k = 0; k < ORBIT.perPlane; k++) sats.push({v: satPos(p, k, uOrbit)});
  const visible = visibleSats(sats, rxWorld, 4);
  // Camera: straight above the dot when close, swinging to an oblique view of the whole system when wide.
  const up = rxWorld.clone().normalize();
  const wide = new THREE.Vector3(Math.sin(0.55), 0.27, Math.cos(0.55)).normalize();
  const dir = up.clone().lerp(wide, Math.pow(u, 1.4)).normalize();
  const pos = dir.multiplyScalar(dist);
  const look = rxWorld.clone().multiplyScalar(1 - u);
  const satScale = SAT_SCALE * interpolate(dist, [fromDist, toDist], [0.35, 1], clamp);
  return (
    <Stage>
      <ThreeCanvas width={STAGE.w} height={STAGE.h} camera={{fov: 32, position: [pos.x, pos.y, pos.z], near: 0.01, far: 200}}>
        <CameraRig pos={[pos.x, pos.y, pos.z]} look={[look.x, look.y, look.z]} />
        <Lights />
        <Earth spin={spin} dot={{...receiver, k: interpolate(dist, [fromDist, toDist], [0.35, 1.3], clamp)}} accent={c.accent} texture={earthTexture} />
        {Array.from({length: ORBIT.planes}, (_, p) => <OrbitRing key={p} p={p} progress={ringP(p)} />)}
        {sats.map((s, i) => <GpsSatellite key={i} position={s.v} scale={satScale} />)}
        {visible.map((s, i) => (
          <React.Fragment key={'v' + i}>
            <SatMarker position={s.v} radius={0.27 * satScale / SAT_SCALE} color={c.accent} />
            <Segment a={s.v} b={s.v.clone().lerp(rxWorld, four)} color={c.accent} />
          </React.Fragment>
        ))}
      </ThreeCanvas>
      <Copy kicker={kicker} big={big} bigAt={frameOf(b, bigAt, start + 10)} sub={sub} subAt={frameOf(b, subAt, start + 20)} start={start} credit={EARTH_CREDIT} />
    </Stage>
  );
};

const OrbitRing: React.FC<{p: number; progress: number}> = ({p, progress}) => {
  const geom = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 256; i++) pts.push(satPos(p, 0, (i / 256) * 2 * Math.PI - p * ORBIT.phase));
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [p]);
  geom.setDrawRange(0, Math.max(0, Math.round(257 * progress)));
  return (
    // @ts-expect-error three's <line> element (not SVG)
    <line geometry={geom}>
      <lineBasicMaterial color="#6b6b6b" transparent opacity={0.55} />
    </line>
  );
};

const Segment: React.FC<{a: THREE.Vector3; b: THREE.Vector3; color: string; opacity?: number}> = ({a, b, color, opacity = 1}) => {
  const geom = useMemo(() => new THREE.BufferGeometry(), []);
  geom.setFromPoints([a, b]);
  return (
    // @ts-expect-error three's <line> element (not SVG)
    <line geometry={geom}>
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </line>
  );
};
