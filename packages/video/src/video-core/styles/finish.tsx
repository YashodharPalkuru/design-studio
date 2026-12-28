// The finish layer: what makes a drawn scene feel shot instead of exported. Grain, paper, key light, vignette,
// bloom on bright marks and a slow living camera, set once per style and laid over every scene of that style.
// Scenes draw flat; StyleScene and StyleSequence wrap them in <Finished>. A host can turn a part down or off.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { rnd } from './shared.tsx';

export type Finish = {
  /** Moving film grain, 0–0.3 (overlay). */ grain?: number;
  /** Still paper or print texture, 0–0.4 (multiply). */ paper?: number;
  /** Key light: where it comes from (0–1 of the frame), its colour and strength (soft-light). */ light?: { x: number; y: number; color: string; op: number };
  /** Dark edges, 0–1. */ vignette?: number;
  /** Bloom on bright marks, 0–1: for screens, neon, HUDs, traces. Doubles the draw cost, so only dark styles use it. */ glow?: number;
  /** A living camera: slow push plus a small handheld sway, 0–1. 0 = locked off. */ drift?: number;
  /** Hand-inked line: a fine displacement so ruled strokes waver like a brush pen, 0–3 px. Held per 3 frames (boils, not swims). */ ink?: number;
  /** Lift or crush the blacks a touch for a printed or filmic look (CSS contrast / saturate). */ grade?: { contrast?: number; saturate?: number; brightness?: number };
};

const GRAIN_TILE = (freq: number) => `url("data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`)}")`;
const GRAIN = GRAIN_TILE(0.85), PAPER = GRAIN_TILE(0.035);

/** Per style. Styles that print or film get grain and paper; screen styles get glow; every style gets a living camera. */
export const FINISH: Record<string, Finish> = {
  'comic': { ink: 1.6, grain: 0.12, paper: 0.14, vignette: 0.4, drift: 0.5, light: { x: 0.28, y: 0.18, color: '#fff1cf', op: 0.3 } },
  'secret-agent': { grain: 0.1, paper: 0.18, vignette: 0.45, drift: 0.6, light: { x: 0.35, y: 0.2, color: '#fff3d6', op: 0.25 } },
  'swiss-grid': { grain: 0.05, paper: 0.08, drift: 0.4, light: { x: 0.2, y: 0.1, color: '#ffffff', op: 0.15 } },
  'word-flash': { grain: 0.05, drift: 0.2 },
  'silhouette-beat': { grain: 0.06, vignette: 0.28, drift: 0.3 },
  'print-scroll': { paper: 0.22, vignette: 0.3, drift: 0.4, light: { x: 0.3, y: 0.15, color: '#fff6e0', op: 0.2 } },
  'neon-sign': { glow: 0.9, grain: 0.08, vignette: 0.6, drift: 0.5 },
  'orbit-view': { grain: 0.06, vignette: 0.5, glow: 0.35, drift: 0.4 },
  'map-story': { grain: 0.035, vignette: 0.32, drift: 0.25 },
  'metro-map': { grain: 0.035, vignette: 0.35, drift: 0.2 },
  'chart-story': { paper: 0.05, grain: 0.04, vignette: 0.22, drift: 0.6, light: { x: 0.25, y: 0.1, color: '#fffaf0', op: 0.2 } },
  'scope-maths': { glow: 0.9, grain: 0.06, vignette: 0.5, drift: 0.3 },
  'holo-spec': { glow: 0.8, grain: 0.05, vignette: 0.55, drift: 0.5 },
  'circuit-flow': { glow: 0.6, grain: 0.05, vignette: 0.55, drift: 0.6, light: { x: 0.3, y: 0.2, color: '#fff1c4', op: 0.3 } },
  'screen-walkthrough': { grain: 0.03, vignette: 0.3, drift: 0.7, light: { x: 0.3, y: 0.1, color: '#ffffff', op: 0.2 } },
  'blueprint-cutaway': { paper: 0.16, grain: 0.04, vignette: 0.16, drift: 0.3, light: { x: 0.3, y: 0.15, color: '#fff6e0', op: 0.16 } },
  'heat-vision': { glow: 0.6, grain: 0.1, vignette: 0.5, drift: 0.4 },
  'laser-scan': { grain: 0.05, vignette: 0.45, drift: 0.25 },
  'archive-table': { grain: 0.03, vignette: 0.3, drift: 0.2 },
  'dark-report': { glow: 0.3, vignette: 0.3, drift: 0.3 },
  'scale-zoom': { vignette: 0.2, drift: 0.3 },
  'history-comic': { paper: 0.2, grain: 0.04, drift: 0.4, light: { x: 0.3, y: 0.15, color: '#fff4dc', op: 0.2 } },
  'manga-action': { paper: 0.16, grain: 0.03, drift: 0.3 },
  'pixel-diorama': { glow: 0.4, vignette: 0.4, drift: 0.3 },
  'line-art': { drift: 0.25 },
  'painted': { paper: 0.1, vignette: 0.42, drift: 0.15, light: { x: 0.25, y: 0.2, color: '#ffe9c4', op: 0.18 } },
  'crayon-book': { paper: 0.1, grain: 0.025, vignette: 0.14, drift: 0.2, light: { x: 0.3, y: 0.12, color: '#fff4d8', op: 0.14 } },
  'shadow-puppet': { grain: 0.07, vignette: 0.35, drift: 0.25, grade: { contrast: 1.04, saturate: 1.06 } },
  'night-glow': { grain: 0.035, vignette: 0.3, drift: 0.25 },
  'sketch-note': { grain: 0.02, vignette: 0.1, drift: 0.15, light: { x: 0.25, y: 0.1, color: '#ffffff', op: 0.12 } },
  'cheriyal-scroll': { paper: 0.2, grain: 0.03, vignette: 0.28, drift: 0.25, light: { x: 0.3, y: 0.15, color: '#fff2d0', op: 0.16 } },
  'music-school': { grain: 0.05, vignette: 0.35, drift: 0 },
  'dusk-river': { grain: 0.08, vignette: 0.45, drift: 0 }, // drawn from the song's clock: a camera drift would jump at every cut
  'muggu': { grain: 0.08, vignette: 0.35, drift: 0 },
  'old-radio': { grain: 0.07, vignette: 0.35, drift: 0 },
  'palm-leaf': { grain: 0.07, vignette: 0.3, drift: 0 },
  'lamp-hall': { grain: 0.08, vignette: 0.4, drift: 0 },
  'star-path': { grain: 0.06, vignette: 0.35, drift: 0 },
  'paper-steps': { paper: 0.12, grain: 0.03, drift: 0 },
  'lowpoly-world': { grain: 0.04, vignette: 0.3, drift: 0.4, light: { x: 0.7, y: 0.15, color: '#fff0d0', op: 0.3 } },
};
/** A scene that needs its own finish over its style's (a 3D set that draws its own bloom, a lit painting). Key: style/id. */
export const SCENE_FINISH: Record<string, Finish> = Object.fromEntries([
  ...['lights-one-by-one', 'shadows-swing', 'carried-light', 'chapter-card'].map((id) => [`pixel-diorama/${id}`, { vignette: 0.55, drift: 0.15, grade: { contrast: 1.06, saturate: 1.1 } }]),
  ...['growth-on-the-beat', 'light-as-clock', 'one-among-many', 'lights-in-the-dark'].map((id) => [`lowpoly-world/${id}`, { vignette: 0.22, drift: 0.2 }]),
]);
export const finishOf = (style: string, over?: Partial<Finish> | false, id?: string): Finish => (over === false ? {} : { ...(SCENE_FINISH[`${style}/${id}`] ?? FINISH[style] ?? { grain: 0.05, vignette: 0.3, drift: 0.4 }), ...(over ?? {}) });

/** A slow push plus a sum-of-sines sway (deterministic): never still, never noticed. */
export const driftTransform = (t: number, amount: number, seed = 0) => {
  if (!amount) return undefined;
  const sx = Math.sin(t * 0.7 + rnd(seed) * 6) * 0.6 + Math.sin(t * 1.3 + rnd(seed + 1) * 6) * 0.4;
  const sy = Math.sin(t * 0.9 + rnd(seed + 2) * 6) * 0.6 + Math.sin(t * 1.7 + rnd(seed + 3) * 6) * 0.4;
  const push = 1.025 + 0.012 * amount * t;
  return `translate(${(sx * 7 * amount).toFixed(2)}px, ${(sy * 5 * amount).toFixed(2)}px) scale(${push.toFixed(4)}) rotate(${(sx * 0.12 * amount).toFixed(3)}deg)`;
};

/** Wraps one scene: camera drift and bloom act on the drawing; light, paper, vignette and grain lie on top. */
export const Finished: React.FC<{ finish: Finish; seed?: number; children: React.ReactNode }> = ({ finish: f, seed = 0, children }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps;
  const g = f.grade;
  const filter = g ? `contrast(${g.contrast ?? 1}) saturate(${g.saturate ?? 1}) brightness(${g.brightness ?? 1})` : undefined;
  const drift = driftTransform(t, f.drift ?? 0, seed);
  const gx = Math.floor(rnd(frame * 2 + seed) * 300), gy = Math.floor(rnd(frame * 2 + 1 + seed) * 300);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <AbsoluteFill style={{ transform: drift, filter }}>
        {f.ink ? <svg width={0} height={0} style={{ position: 'absolute' }}><filter id={`ink-${seed}`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency={0.045} numOctaves={2} seed={Math.floor(frame / 3) % 7 + 1} /><feDisplacementMap in="SourceGraphic" scale={f.ink * 2} xChannelSelector="R" yChannelSelector="G" /></filter></svg> : null}
        <AbsoluteFill style={f.ink ? { filter: `url(#ink-${seed})` } : undefined}>{children}</AbsoluteFill>
        {f.glow ? <AbsoluteFill style={{ filter: 'blur(14px) brightness(1.6) contrast(2.2)', mixBlendMode: 'screen', opacity: f.glow * 0.7 }}>{children}</AbsoluteFill> : null}
      </AbsoluteFill>
      {f.light ? <AbsoluteFill style={{ background: `radial-gradient(circle at ${f.light.x * 100}% ${f.light.y * 100}%, ${f.light.color} 0%, transparent 65%)`, mixBlendMode: 'soft-light', opacity: f.light.op * 2 }} /> : null}
      {f.paper ? <AbsoluteFill style={{ backgroundImage: PAPER, backgroundSize: '900px 900px', mixBlendMode: 'multiply', opacity: f.paper }} /> : null}
      {f.vignette ? <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 48%, transparent 52%, rgba(0,0,0,0.9) 135%)', opacity: f.vignette }} /> : null}
      {f.grain ? <AbsoluteFill style={{ backgroundImage: GRAIN, backgroundPosition: `${gx}px ${gy}px`, mixBlendMode: 'overlay', opacity: f.grain * 2.2 }} /> : null}
    </AbsoluteFill>
  );
};
