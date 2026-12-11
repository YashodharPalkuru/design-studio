/**
 * A procedural GPS III-style satellite (own work, no external model; NASA's 3D library has no GPS model).
 * Box bus in gold multi-layer insulation (MLI) foil, two long solar wings of three panels each, a nadir face with the
 * L-band helix antenna array and a few small dishes. Physically based materials; the colours are real but toned down
 * to sit inside Monodot (muted gold, grey-blue cells).
 *
 * Units: the whole satellite spans about 1 unit across the wings at scale 1. Local axes: +Z = nadir (towards Earth),
 * X = solar wing axis. Point it with `lookAt` towards Earth's centre.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';

/** Seeded random so every render of a frame is identical. */
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

let foilTex: THREE.CanvasTexture | null = null;
let cellTex: THREE.CanvasTexture | null = null;

/** Crinkled gold foil: soft facets of slightly different brightness, plus seams. */
const foil = () => {
  if (foilTex) return foilTex;
  const s = 256, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d')!;
  const r = rng(7);
  g.fillStyle = '#9c7f3c';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) {
    const x = r() * s, y = r() * s, w = 14 + r() * 40, h = 10 + r() * 34, l = Math.round(120 + r() * 90);
    g.fillStyle = `rgba(${l + 40},${l + 10},${Math.round(l * 0.45)},${0.18 + r() * 0.25})`;
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y + r() * 8); g.lineTo(x + w - r() * 8, y + h); g.lineTo(x + r() * 6, y + h - r() * 6);
    g.closePath(); g.fill();
  }
  g.strokeStyle = 'rgba(60,45,15,.55)';
  g.lineWidth = 2;
  for (const p of [64, 128, 192]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p + 6, s); g.stroke(); }
  foilTex = new THREE.CanvasTexture(cv);
  foilTex.colorSpace = THREE.SRGBColorSpace;
  return foilTex;
};

/** Solar cells: dark grey-blue cells in a grid, thin silver bus lines, a frame. */
const cells = () => {
  if (cellTex) return cellTex;
  const w = 512, h = 192, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#8d9096';
  g.fillRect(0, 0, w, h);
  const cols = 16, rows = 6, pad = 3, cw = w / cols, ch = h / rows;
  const r = rng(11);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const l = 26 + r() * 10;
    g.fillStyle = `rgb(${l},${l + 6},${l + 18})`;
    g.fillRect(i * cw + pad, j * ch + pad, cw - 2 * pad, ch - 2 * pad);
    g.fillStyle = 'rgba(180,190,205,.18)';
    g.fillRect(i * cw + pad, j * ch + ch / 2 - 0.5, cw - 2 * pad, 1);
  }
  g.strokeStyle = '#b7bcc4';
  g.lineWidth = 6;
  g.strokeRect(0, 0, w, h);
  cellTex = new THREE.CanvasTexture(cv);
  cellTex.colorSpace = THREE.SRGBColorSpace;
  cellTex.anisotropy = 4;
  return cellTex;
};

const Wing: React.FC<{side: 1 | -1}> = ({side}) => {
  const tex = cells();
  const panel = [0.17, 0.0, 0.26]; // panel size x (along wing), thickness, z
  return (
    <group position={[side * 0.16, 0, 0]}>
      {/* boom (yoke) */}
      <mesh position={[side * 0.06, 0, 0]}>
        <boxGeometry args={[0.12, 0.012, 0.012]} />
        <meshStandardMaterial color="#9a9a9a" metalness={0.8} roughness={0.35} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[side * (0.13 + panel[0] / 2 + i * (panel[0] + 0.008)), 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <boxGeometry args={[panel[0], panel[2], 0.008]} />
          <meshStandardMaterial map={tex} metalness={0.35} roughness={0.38} />
        </mesh>
      ))}
    </group>
  );
};

export const GpsSatellite: React.FC<{position: THREE.Vector3; scale?: number; target?: THREE.Vector3}> = ({position, scale = 1, target}) => {
  const tex = foil();
  const q = useMemo(() => new THREE.Quaternion(), []);
  // Nadir (+Z) towards the target (Earth's centre).
  const m = new THREE.Matrix4().lookAt(position, target ?? new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0));
  q.setFromRotationMatrix(m);
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)); // lookAt points -Z; flip so +Z is nadir
  const helices = useMemo(() => Array.from({length: 12}, (_, i) => {
    const a = (i / 12) * Math.PI * 2, rr = i % 2 ? 0.075 : 0.045;
    return [Math.cos(a) * rr, Math.sin(a) * rr] as const;
  }), []);
  return (
    <group position={position} quaternion={q} scale={scale}>
      {/* bus: gold MLI foil, darker panels on two faces (radiators) */}
      <mesh>
        <boxGeometry args={[0.2, 0.22, 0.24]} />
        <meshStandardMaterial map={tex} metalness={0.7} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.111, 0]}>
        <boxGeometry args={[0.18, 0.004, 0.22]} />
        <meshStandardMaterial color="#cfd2d6" metalness={0.2} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.111, 0]}>
        <boxGeometry args={[0.18, 0.004, 0.22]} />
        <meshStandardMaterial color="#cfd2d6" metalness={0.2} roughness={0.5} />
      </mesh>
      {/* nadir deck with the L-band helix array (navigation signal antenna) */}
      <mesh position={[0, 0, 0.125]}>
        <boxGeometry args={[0.19, 0.2, 0.01]} />
        <meshStandardMaterial color="#d9d9d9" metalness={0.3} roughness={0.45} />
      </mesh>
      {helices.map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.155]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.011, 0.011, 0.05, 10]} />
          <meshStandardMaterial color="#efefef" metalness={0.1} roughness={0.6} />
        </mesh>
      ))}
      {/* small dishes: UHF crosslink and telemetry */}
      {[[0.085, 0.085], [-0.085, -0.08]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.14]} rotation={[-Math.PI / 2, 0, 0]}>
          <sphereGeometry args={[0.03, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
          <meshStandardMaterial color="#e4e4e4" metalness={0.2} roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* zenith thrusters / sensors */}
      <mesh position={[0.05, 0.05, -0.13]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.024, 0.03, 12]} />
        <meshStandardMaterial color="#5a5a5a" metalness={0.8} roughness={0.3} />
      </mesh>
      <Wing side={1} />
      <Wing side={-1} />
    </group>
  );
};

/** A thin red ring that always faces the camera: marks a satellite without repainting the real object. */
export const SatMarker: React.FC<{position: THREE.Vector3; radius: number; color: string; opacity?: number}> = ({position, radius, color, opacity = 1}) => {
  const camera = useThree((s) => s.camera);
  return (
    <mesh position={position} quaternion={camera.quaternion}>
      <ringGeometry args={[radius * 0.93, radius, 64]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} depthTest={false} />
    </mesh>
  );
};
