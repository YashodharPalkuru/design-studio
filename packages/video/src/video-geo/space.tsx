// Real Earth in 3D (three.js via @remotion/three): the Globe scene plus building blocks (Earth, SpaceLights, CameraRig,
// SpaceCopy, Segment) for a channel's own space scenes. Every motion is a function of the frame.
// Earth texture: NASA Blue Marble (public domain), Monodot mono version; pass its public/ path as `earthTexture`.
import React, {useEffect, useMemo, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import { useVideo, useEnter, type At } from '../video-core/index.ts';
import { EARTH_CREDIT, latLngToVec } from './geo.ts';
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
export const Earth: React.FC<{spin: number; dot?: {lat: number; lng: number; k: number}; accent: string; texture: string}> = ({spin, dot, accent, texture}) => {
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

export const SpaceLights: React.FC = () => (
  <>
    <ambientLight intensity={0.9} />
    <directionalLight position={[4, 3, 6]} intensity={2.6} />
  </>
);

/** Overlay text shared by the space scenes. */
export const SpaceCopy: React.FC<{kicker?: string; big?: string; bigAt: number; sub?: string; subAt: number; start: number; credit: string}> = ({kicker, big, bigAt, sub, subAt, start, credit}) => {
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
  /** Earth texture under the channel's public/ (not shipped in this package). Default path: assets/earth/blue-marble-mono-4096.jpg. */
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
          <SpaceLights />
          <Earth spin={spin} dot={focus && dotK > 0 ? {...focus, k: dotK} : undefined} accent={c.accent} texture={earthTexture} />
        </ThreeCanvas>
      </div>
      <SpaceCopy kicker={kicker} big={big} bigAt={frameOf(b, bigAt, start + 10)} sub={sub} subAt={frameOf(b, subAt, start + 20)} start={start} credit={EARTH_CREDIT} />
    </Stage>
  );
};

/** Sets the camera every frame (props on ThreeCanvas only apply at creation). Offsetting x puts the Earth right of centre. */
export const CameraRig: React.FC<{pos: [number, number, number]; look?: [number, number, number]; shiftX?: number}> = ({pos, look = [0, 0, 0], shiftX = 0}) => {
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

/** A straight line between two points (signals, links). */
export const Segment: React.FC<{a: THREE.Vector3; b: THREE.Vector3; color: string; opacity?: number}> = ({a, b, color, opacity = 1}) => {
  const geom = useMemo(() => new THREE.BufferGeometry(), []);
  geom.setFromPoints([a, b]);
  return (
    // @ts-expect-error three's <line> element (not SVG)
    <line geometry={geom}>
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </line>
  );
};
