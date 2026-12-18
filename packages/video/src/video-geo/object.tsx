// Object3D: a real 3D object on a turntable, drawn like a technical illustration (flat tone + ink edges), so a
// mechanism a photo cannot show reads in the kit's look. Model: a .glb in public/ (e.g. NASA 3D Resources models,
// public domain) or a primitive shape. three.js through @remotion/three; every motion is a function of the frame.
import React, { useEffect, useMemo, useState } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useVideo, useStart, type At } from '../video-core/index.ts';
import { fitDistance, turntable } from './geo.ts';
import { CameraRig } from './space.tsx';

export const SHAPES = ['box', 'sphere', 'cylinder', 'cone', 'torus', 'gear'] as const;
export type Shape = (typeof SHAPES)[number];
export type Object3DProps = {
  /** .glb under public/. Omit to draw `shape`. */
  model?: string; shape?: Shape;
  /** Mesh (or material) names drawn in the accent colour: the part the narration is about. */
  accentParts?: string[];
  /** Full turns over the scene and the starting angle in degrees. */
  turns?: number; from?: number;
  /** Lean the object back in degrees before it turns (a gear or coin lying flat: 60-80). */
  lean?: number;
  /** Camera height angle in degrees (0 = level, 90 = from above). */
  pitch?: number; fov?: number;
  /** Where it draws, 1080-reference px. Default: the whole frame. */
  box?: { x: number; y: number; w: number; h: number }; at?: At;
  /** `edges`: flat tone + ink outlines (default). `clay`: soft shaded, no lines. `wire`: lines only. */
  look?: 'edges' | 'clay' | 'wire';
};

function primitive(shape: Shape): THREE.BufferGeometry {
  switch (shape) {
    case 'sphere': return new THREE.SphereGeometry(1, 48, 32);
    case 'cylinder': return new THREE.CylinderGeometry(0.7, 0.7, 1.6, 48);
    case 'cone': return new THREE.ConeGeometry(0.8, 1.7, 48);
    case 'torus': return new THREE.TorusGeometry(0.75, 0.28, 24, 64);
    case 'gear': {
      const s = new THREE.Shape(); const teeth = 12;
      // One tooth = root, flank up, flat tip, flank down: tips narrower than roots, every tooth identical.
      const step = (Math.PI * 2) / teeth; const at = (a: number, r: number, first = false) => s[first ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
      for (let i = 0; i < teeth; i++) { const a = i * step; at(a, 0.8, i === 0); at(a + step * 0.16, 1); at(a + step * 0.44, 1); at(a + step * 0.6, 0.8); }
      s.closePath(); const hole = new THREE.Path(); hole.absarc(0, 0, 0.26, 0, Math.PI * 2, true); s.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false }); g.center(); return g;
    }
    default: return new THREE.BoxGeometry(1.3, 1.3, 1.3);
  }
}

/** Restyles a loaded scene in place: one flat material per tone, ink edge lines on every mesh. Returns its bounding radius. */
function restyle(root: THREE.Object3D, o: { base: string; accent: string; ink: string; look: NonNullable<Object3DProps['look']>; accentParts: string[]; lineWidth: number; size: [number, number] }) {
  // Lit, flat-shaded faces (three tones from one colour) so the form reads; edges are real-width lines (WebGL's own are 1 px).
  const mat = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: o.look !== 'clay', polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  const base = mat(o.base), accent = mat(o.accent);
  const lineMat = (color: string) => { const m = new LineMaterial({ color, linewidth: o.lineWidth }); m.resolution.set(o.size[0], o.size[1]); return m; };
  const line = lineMat(o.ink), accentLine = lineMat(o.accent);
  const meshes: THREE.Mesh[] = [];
  root.traverse((n) => { if ((n as THREE.Mesh).isMesh) meshes.push(n as THREE.Mesh); });
  for (const m of meshes) {
    const names = [m.name, (m.material as THREE.Material | undefined)?.name ?? '', m.parent?.name ?? ''];
    const hit = o.accentParts.some((p) => names.some((n) => n && n.toLowerCase().includes(p.toLowerCase())));
    m.material = hit ? accent : base; m.visible = o.look !== 'wire' || true;
    if (o.look === 'wire') (m.material as THREE.Material).colorWrite = false; // faces are not drawn but still hide the lines behind them
    if (o.look !== 'clay') m.add(new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(m.geometry, 28)), hit && o.look === 'wire' ? accentLine : line));
  }
  const box = new THREE.Box3().setFromObject(root); const c = box.getCenter(new THREE.Vector3()); root.position.sub(c);
  return box.getSize(new THREE.Vector3()).length() / 2 || 1;
}

function Model({ model, shape, angle, lean, colors, look, accentParts, onRadius, lineWidth, size }: { model?: string; shape: Shape; angle: number; lean: number; colors: { base: string; accent: string; ink: string }; look: NonNullable<Object3DProps['look']>; accentParts: string[]; onRadius: (r: number) => void; lineWidth: number; size: [number, number] }) {
  const advance = useThree((s) => s.advance);
  const [root, setRoot] = useState<THREE.Object3D | null>(null);
  const [handle] = useState(() => delayRender('3d object', { timeoutInMilliseconds: 60000 }));
  useEffect(() => {
    let cancelled = false;
    const done = (obj: THREE.Object3D) => { if (cancelled) return; const holder = new THREE.Group(); holder.add(obj); onRadius(restyle(obj, { ...colors, look, accentParts, lineWidth, size })); setRoot(holder); };
    if (!model) { done(new THREE.Mesh(primitive(shape))); return; }
    import('three/examples/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().load(staticFile(model), (g) => done(g.scene), undefined, (e) => { console.error('[object3d] model failed', e); continueRender(handle); }));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, shape]);
  // R3F inside Remotion draws only when told: draw once with the model before releasing the frame.
  useEffect(() => { if (root) requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => continueRender(handle)); }); }, [root, handle, advance]);
  return root ? <group rotation={[0, angle, 0]}><primitive object={root} rotation={[lean, 0, 0]} /></group> : null;
}

export function Object3D({ model, shape = 'box', accentParts = [], turns = 0.5, from = -30, lean = 0, pitch = 22, fov = 30, box, at, look = 'edges' }: Object3DProps) {
  const t = useVideo(); const frame = useCurrentFrame(); const { durationInFrames } = useVideoConfig(); const start = useStart(at);
  const [radius, setRadius] = useState(1);
  const b = box ? { x: t.px(box.x), y: t.px(box.y), w: t.px(box.w), h: t.px(box.h) } : { x: 0, y: 0, w: t.width, h: t.height };
  const colors = useMemo(() => ({ base: t.mode === 'dark' ? '#E9E2D2' : '#FFFFFF', accent: t.c.accent, ink: t.mode === 'dark' ? '#111111' : t.c.ink }), [t.mode, t.c.surface2, t.c.accent, t.c.ink]);
  const dist = fitDistance(radius, fov, 0.92); const p = (pitch * Math.PI) / 180;
  const pos: [number, number, number] = [0, Math.sin(p) * dist, Math.cos(p) * dist];
  const enter = t.ease.enter(Math.min(1, Math.max(0, (frame - start) / t.ms(400))));
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, opacity: enter, transform: `scale(${0.94 + 0.06 * enter})` }}>
      {/* Contact shadow: the object sits on the ground instead of floating in it. */}
      <div style={{ position: 'absolute', left: '20%', right: '20%', bottom: '13%', height: '12%', background: `radial-gradient(ellipse at center, rgba(0,0,0,${t.mode === 'dark' ? 0.5 : 0.2}) 0%, rgba(0,0,0,0) 68%)` }} />
      <ThreeCanvas width={b.w} height={b.h} camera={{ fov, position: pos, near: 0.01, far: 1000 }}>
        <CameraRig pos={pos} />
        <ambientLight intensity={1.1} /><directionalLight position={[3, 6, 5]} intensity={2.6} /><directionalLight position={[-4, 1, 2]} intensity={0.4} />
        <Model model={model} shape={shape} angle={turntable(frame, durationInFrames, turns, from)} lean={(-lean * Math.PI) / 180} colors={colors} look={look} accentParts={accentParts} onRadius={setRadius} lineWidth={Math.max(2, t.px(3.5))} size={[b.w, b.h]} />
      </ThreeCanvas>
    </div>
  );
}
