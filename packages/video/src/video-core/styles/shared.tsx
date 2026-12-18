// Shared pieces for the style library: a scene clock, easing, seeded noise, a palette every style fills in and a host
// can override (a guest scene takes the host video's colours), and small SVG helpers. Every scene draws at 1920x1080
// in its own viewBox, so it scales to any frame size.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

export type Palette = { ground: string; ground2: string; ink: string; paper: string; accent: string; dim: string };
export type Feel = { ease: 'in-out' | 'out' | 'linear' | 'overshoot' | 'stepped'; maxSpeed: number };
export type Look = { id: string; title: string; palette: Palette; fonts: { display: string; text: string; mono: string }; feel: Feel };

/** Every scene takes these: colours from the host, a start offset (seconds) and its own words. */
export type SceneProps = { palette?: Partial<Palette>; at?: number; title?: string; sub?: string; items?: string[]; values?: number[]; label?: string; /** Real pictures (paths or URLs) for styles built on photos; without them the scene draws stand-ins. */ images?: string[] };

export const W = 1920, H = 1080;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const easeOut = (u: number) => 1 - Math.pow(1 - clamp(u), 3);
export const easeIn = (u: number) => Math.pow(clamp(u), 3);
export const inOut = (u: number) => { const x = clamp(u); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const back = (u: number) => { const x = clamp(u); if (x <= 0) return 0; const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
/** Snap to `n` steps per second: a stepped feel for HUDs and pixel art. */
export const stepped = (t: number, n: number) => Math.floor(t * n) / n;
/** 0 -> 1 over `d` seconds starting at `at`, eased. */
export const ramp = (t: number, at: number, d = 0.5, e: (u: number) => number = easeOut) => e((t - at) / d);
/** Deterministic noise (no Math.random in renders). */
export const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

/** Seconds since this scene started (frame / fps − at). */
export const useT = (at = 0) => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return f / fps - at; };
export const usePalette = (look: Look, over?: Partial<Palette>): Palette => ({ ...look.palette, ...(over ?? {}) });

/** A full-frame SVG stage in 1920x1080 units. */
export const Stage: React.FC<{ bg: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({ bg, children, style }) => (
  <AbsoluteFill style={{ background: bg, overflow: 'hidden', ...style }}>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>{children}</svg>
  </AbsoluteFill>
);

/** A camera over SVG content: centre (cx, cy) in stage units, zoom, rotation (deg). */
export const Cam: React.FC<{ cx?: number; cy?: number; zoom?: number; rot?: number; children?: React.ReactNode }> = ({ cx = W / 2, cy = H / 2, zoom = 1, rot = 0, children }) => (
  <g transform={`translate(${W / 2} ${H / 2}) rotate(${rot}) scale(${zoom}) translate(${-cx} ${-cy})`}>{children}</g>
);

/** Text with letters revealed over `d` seconds (typewriter). */
export const typed = (text: string, t: number, at: number, cps = 28) => text.slice(0, Math.max(0, Math.floor((t - at) * cps)));

/** Film grain as an SVG turbulence filter; `seed` changes per frame for a living grain. */
export const Grain: React.FC<{ id: string; seed: number; op?: number; freq?: number }> = ({ id, seed, op = 0.12, freq = 0.9 }) => (
  <>
    <defs><filter id={id}><feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={2} seed={seed} /><feColorMatrix type="saturate" values="0" /></filter></defs>
    <rect width={W} height={H} filter={`url(#${id})`} opacity={op} style={{ mixBlendMode: 'overlay' }} />
  </>
);

/** Soft vignette. */
export const Vignette: React.FC<{ id: string; op?: number; color?: string }> = ({ id, op = 0.6, color = '#000' }) => (
  <>
    <defs><radialGradient id={id} cx="50%" cy="50%" r="75%"><stop offset="55%" stopColor={color} stopOpacity={0} /><stop offset="100%" stopColor={color} stopOpacity={op} /></radialGradient></defs>
    <rect width={W} height={H} fill={`url(#${id})`} />
  </>
);



