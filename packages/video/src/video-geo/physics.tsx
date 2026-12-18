// PhysicsScene: objects that fall, bounce, roll and collide, simulated frame-exactly (physics-sim.ts) and drawn in
// the kit's 3D look (lit flat tones + thin ink edges) with a fixed or slowly moving camera.
import React, { useEffect, useMemo, useState } from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { useVideo } from '../video-core/index.ts';
import { useThree } from '@react-three/fiber';
import { CameraRig } from './space.tsx';
import { simulate, type PhysicsBody, type PhysicsSpec, type PhysicsTrack } from './physics-sim.ts';

export type PhysicsSceneProps = PhysicsSpec & {
  /** Colour per body id (any CSS colour). Default: surface tone; `accent` ids use the accent. */
  colors?: Record<string, string>; accent?: string[];
  camera?: { pos?: [number, number, number]; look?: [number, number, number]; to?: [number, number, number]; fov?: number };
  /** Draw the floor (a soft disc with grid). */
  floorLook?: 'grid' | 'plain' | 'none';
  box?: { x: number; y: number; w: number; h: number };
};

/** Simulates once per render tab (same result everywhere: deterministic build). The frame is held until `release`
 *  is called: inside a ThreeCanvas, call it after the first draw with the track (see <Release>). */
export function usePhysics(spec: PhysicsSpec, frames: number, fps: number): { track: PhysicsTrack | null; release: () => void } {
  const key = JSON.stringify(spec);
  const [track, setTrack] = useState<PhysicsTrack | null>(null);
  const [handle] = useState(() => delayRender('physics', { timeoutInMilliseconds: 60000 }));
  const [released] = useState(() => ({ done: false }));
  const release = () => { if (!released.done) { released.done = true; continueRender(handle); } };
  useEffect(() => {
    let off = false;
    simulate(spec, frames, fps).then((t) => { if (!off) setTrack(t); }, (e) => { console.error('[physics]', e); release(); });
    return () => { off = true; };
  }, [key, frames, fps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { track, release };
}

/** R3F inside Remotion draws only when told: draw once with the bodies in place, then release the frame. */
function Release({ ready, release }: { ready: boolean; release: () => void }) {
  const advance = useThree((s) => s.advance);
  useEffect(() => { if (ready) requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(release); }); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function geometry(b: PhysicsBody): THREE.BufferGeometry {
  if (b.shape === 'ball') return new THREE.SphereGeometry(b.size[0], 32, 20);
  if (b.shape === 'cylinder') return new THREE.CylinderGeometry(b.size[0], b.size[0], b.size[1], 32);
  return new THREE.BoxGeometry(b.size[0], b.size[1], b.size[2]);
}

function Body({ b, color, ink, frame, track }: { b: PhysicsBody; color: string; ink: string; frame: number; track: PhysicsTrack }) {
  const geo = useMemo(() => geometry(b), [b.shape, b.size.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const edges = useMemo(() => new THREE.EdgesGeometry(geo, 30), [geo]);
  const a = track[b.id]; const i = Math.min(frame, a.length / 7 - 1) * 7;
  if (frame < (b.from ?? 0)) return null;
  return (
    <group position={[a[i], a[i + 1], a[i + 2]]} quaternion={[a[i + 3], a[i + 4], a[i + 5], a[i + 6]]}>
      <mesh geometry={geo}><meshLambertMaterial color={color} flatShading={b.shape === 'box'} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} /></mesh>
      <lineSegments geometry={edges}><lineBasicMaterial color={ink} transparent opacity={0.8} /></lineSegments>
    </group>
  );
}

export function PhysicsScene({ colors = {}, accent = [], camera = {}, floorLook = 'grid', box, ...spec }: PhysicsSceneProps) {
  const t = useVideo(); const frame = useCurrentFrame(); const { durationInFrames, fps } = useVideoConfig();
  const { track, release } = usePhysics(spec, durationInFrames, fps);
  const b = box ? { x: t.px(box.x), y: t.px(box.y), w: t.px(box.w), h: t.px(box.h) } : { x: 0, y: 0, w: t.width, h: t.height };
  const { pos = [6, 5, 9], look = [0, 1, 0], to, fov = 35 } = camera;
  const k = frame / Math.max(1, durationInFrames - 1);
  const cam: [number, number, number] = to ? [0, 1, 2].map((i) => pos[i] + (to[i] - pos[i]) * t.ease.standard(k)) as [number, number, number] : pos;
  const base = t.mode === 'dark' ? '#E9E2D2' : '#FFFFFF'; const ink = t.mode === 'dark' ? '#111111' : t.c.ink;
  const floorY = typeof spec.floor === 'object' ? spec.floor.y ?? 0 : 0;
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      <ThreeCanvas width={b.w} height={b.h} camera={{ fov, position: cam, near: 0.05, far: 500 }}>
        <CameraRig pos={cam} look={look} />
        <Release ready={!!track} release={release} />
        <ambientLight intensity={1.1} /><directionalLight position={[4, 8, 5]} intensity={2.4} /><directionalLight position={[-5, 2, -2]} intensity={0.4} />
        {spec.floor !== false && floorLook !== 'none' && <group position={[0, floorY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[14, 64]} /><meshBasicMaterial color={t.c.surface} /></mesh>
          {floorLook === 'grid' && <gridHelper args={[28, 28, t.c.lineStrong, t.c.line]} position={[0, 0.002, 0]} />}
        </group>}
        {track && spec.bodies.map((d) => <Body key={d.id} b={d} frame={frame} track={track} ink={ink} color={colors[d.id] ?? (accent.includes(d.id) ? t.c.accent : base)} />)}
      </ThreeCanvas>
    </div>
  );
}
