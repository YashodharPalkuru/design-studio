// Surface3D: z = f(x, y) as a shaded, height-coloured 3D surface with a wire grid and arrowed axes, growing from
// flat and seen by an orbiting camera. Every value is a function of the frame (Remotion-safe).
import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { useVideo, useStart, type At } from '../video-core/index.ts';
import { useThree } from '@react-three/fiber';
import { surfaceMesh, orbitPos } from './surface-math.ts';

export type Surface3DProps = {
  /** Height as a function of x and y (maths units). */
  f: (x: number, y: number) => number;
  x?: [number, number]; y?: [number, number];
  /** Grid cells per side (mesh detail and wire lines). */
  resolution?: number;
  /** Colours from lowest to highest z (2+). Default cool to warm. */
  colors?: string[];
  /** Surface rises from flat over `ms` from `at`. */
  at?: At; ms?: number;
  /** Camera: height angle from straight down (deg), turn angle from -> to (deg) over the rest of the scene, distance. */
  camera?: { phi?: number; theta?: [number, number]; distance?: number; fov?: number };
  axes?: boolean; wire?: number;
  box?: { x: number; y: number; w: number; h: number };
};

const DEFAULT_COLORS = ['#5B9BFF', '#3FC28F', '#F2A33A'];

export function Surface3D({ f, x = [-3, 3], y = [-3, 3], resolution = 40, colors = DEFAULT_COLORS, at, ms = 2000, camera = {}, axes = true, wire = 0.3, box }: Surface3DProps) {
  const t = useVideo(); const frame = useCurrentFrame(); const { durationInFrames } = useVideoConfig(); const start = useStart(at);
  const grow = t.ease.draw(Math.min(1, Math.max(0, (frame - start) / t.ms(ms))));
  const b = box ? { x: t.px(box.x), y: t.px(box.y), w: t.px(box.w), h: t.px(box.h) } : { x: 0, y: 0, w: t.width, h: t.height };
  const { phi = 65, theta = [-60, 50], distance = 11, fov = 40 } = camera;
  const turn = Math.min(1, Math.max(0, (frame - start) / Math.max(1, durationInFrames - start)));
  const pos = orbitPos(phi, theta[0] + (theta[1] - theta[0]) * turn, distance);
  const mesh = useMemo(() => surfaceMesh(f, x, y, resolution, grow, colors), [f, x[0], x[1], y[0], y[1], resolution, grow, colors.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(mesh.pos, 3));
    // Ramp colours are sRGB; three.js lights in linear space.
    const lin = new Float32Array(mesh.col.length); const c = new THREE.Color();
    for (let i = 0; i < lin.length; i += 3) { c.setRGB(mesh.col[i], mesh.col[i + 1], mesh.col[i + 2], THREE.SRGBColorSpace); lin[i] = c.r; lin[i + 1] = c.g; lin[i + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(lin, 3)); g.setIndex(mesh.idx); g.computeVertexNormals(); return g;
  }, [mesh]);
  const wireGeo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(mesh.wire, 3)); return g; }, [mesh]);
  const span = Math.max(x[1] - x[0], y[1] - y[0]) / 2 + 0.4; const zTop = Math.max(1.2, mesh.zMax + 0.6);
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      <ThreeCanvas width={b.w} height={b.h} camera={{ fov, position: pos, near: 0.01, far: 1000, up: [0, 0, 1] }}>
        <ZUpRig pos={pos} />
        <ambientLight intensity={1.2} /><directionalLight position={[2, -3, 6]} intensity={1.5} /><directionalLight position={[-4, 3, 2]} intensity={0.4} />
        <mesh geometry={geo}><meshLambertMaterial vertexColors side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} /></mesh>
        {wire > 0 && <lineSegments geometry={wireGeo}><lineBasicMaterial color={t.c.ink} transparent opacity={wire} /></lineSegments>}
        {axes && <>
          <Axis to={[span, 0, 0]} color={t.c.ink2} /><Axis to={[0, span, 0]} color={t.c.ink2} /><Axis to={[0, 0, zTop]} color={t.c.ink2} />
        </>}
      </ThreeCanvas>
    </div>
  );
}

/** Camera at pos looking at the origin, with z up like maths (props on ThreeCanvas only apply at creation). */
function ZUpRig({ pos }: { pos: [number, number, number] }) {
  const camera = useThree((s) => s.camera);
  camera.up.set(0, 0, 1); camera.position.set(...pos); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  return null;
}

/** Axis line from -to to +to with an arrowhead, drawn over the surface so it reads. */
function Axis({ to, color }: { to: [number, number, number]; color: string }) {
  const v = new THREE.Vector3(...to); const len = v.length(); const dir = v.clone().normalize();
  const geo = useMemo(() => new THREE.BufferGeometry().setFromPoints([v.clone().multiplyScalar(-1).setZ(to[2] ? -Math.min(1.5, len) : 0), v]), [to[0], to[1], to[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return (<>
    <lineSegments geometry={geo}><lineBasicMaterial color={color} depthTest={false} transparent opacity={0.9} /></lineSegments>
    <mesh position={v} quaternion={q} renderOrder={2}><coneGeometry args={[0.07, 0.24, 16]} /><meshBasicMaterial color={color} depthTest={false} /></mesh>
  </>);
}
