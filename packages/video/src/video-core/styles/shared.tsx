// Shared pieces for the style library: a scene clock, easing, seeded noise, a palette every style fills in and a host
// can override (a guest scene takes the host video's colours), and small SVG helpers. Every scene draws at 1920x1080
// in its own viewBox, so it scales to any frame size.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { fitText } from '@remotion/layout-utils';
import type { Song } from './song-notes.ts';

export type Palette = { ground: string; ground2: string; ink: string; paper: string; accent: string; dim: string };
export type Feel = { ease: 'in-out' | 'out' | 'linear' | 'overshoot' | 'stepped'; maxSpeed: number };
export type Look = { id: string; title: string; palette: Palette; fonts: { display: string; text: string; mono: string }; feel: Feel };

/** Every scene takes these: colours from the host, a start offset (seconds) and its own words. */
export type SceneProps = { palette?: Partial<Palette>; at?: number; title?: string; sub?: string; items?: string[]; values?: number[]; label?: string; /** Real pictures (paths or URLs) for styles built on photos; without them the scene draws stand-ins. */ images?: string[];
  /** Seconds into the scene when each step lands, so a picture can wait for its spoken word (scenes that count or cut in steps read it). */ beats?: number[];
  /** Playback speed of the whole scene for calmer channels: 0.5 plays it at half speed (give the shot twice the scene's length). Default 1. */ pace?: number;
  /** Who a style's drawn people are: 'everyday' (default) or 'epic' (myth and legend: crowns, dhotis, bows), where the style draws people. */ cast?: 'everyday' | 'epic';
  /** The hero object as a real or generated cut-out (PNG with transparency, or a photo): scenes with a hero spot draw it there in the style's treatment instead of their built-in drawing. */ hero?: string;
  /** A sung voice's notes and pitch line, for the song styles, with a lesson's parts, words and beats. The platform fills it from the recording. */ song?: Song;
  /** Where things are in a painted scene, in its own pixels at 1920 x 1080: who sits where ([x, y of the lap, height], the teacher first) its lamps, and the board she writes on ([x, y, width, height]). */ stage?: { seats: [number, number, number][]; lamps: [number, number][]; board?: [number, number, number, number] } };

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
/** How fast a library scene plays: 1 as designed, 0.5 half speed (every move and reveal takes twice as long). */
export const Pace = React.createContext(1);
export const useT = (at = 0) => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return (f / fps) * React.useContext(Pace) - at; };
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




export type Treat = 'none' | 'mono' | 'duotone' | 'thermal' | 'holo' | 'blueprint';
const hex = (c: string) => { const n = parseInt(c.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255).toFixed(3)); };
/**
 * A real or generated picture placed as a scene's hero, graded to the style so it never looks pasted in:
 * mono (grey), duotone (dark → light from two palette colours), thermal (black → purple → orange → white),
 * holo (cyan lines, the light parts only), blueprint (pale lines on the ground). Keep transparency for cut-outs.
 * `spot`: the picture's strongly red parts skip the grade and print flat in this colour (a style's one spot colour,
 * such as Manga's red ball), so a drawing can carry it.
 */
export const HeroImage: React.FC<{ href: string; x: number; y: number; w: number; h: number; treat?: Treat; dark?: string; light?: string; id: string; opacity?: number; fit?: 'meet' | 'slice'; align?: string; spot?: string }> = ({ href, x, y, w, h, treat = 'none', dark = '#101010', light = '#f4efe0', id, opacity = 1, fit = 'meet', align = 'xMidYMid', spot }) => {
  const [dr, dg, db] = hex(dark), [lr, lg, lb] = hex(light);
  const lum = <feColorMatrix in="SourceGraphic" type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" />;
  const filter = treat === 'none' ? null : (
    <filter id={id} colorInterpolationFilters="sRGB">
      {spot && <>
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 -3 0 0 -0.6" />
        <feComposite in2="SourceAlpha" operator="in" result={`${id}-sm`} />
        <feFlood floodColor={spot} /><feComposite in2={`${id}-sm`} operator="in" result={`${id}-sp`} />
      </>}
      {lum}
      {treat === 'duotone' && <feComponentTransfer><feFuncR type="table" tableValues={`${dr} ${lr}`} /><feFuncG type="table" tableValues={`${dg} ${lg}`} /><feFuncB type="table" tableValues={`${db} ${lb}`} /></feComponentTransfer>}
      {treat === 'thermal' && <feComponentTransfer><feFuncR type="table" tableValues="0.02 0.35 0.85 1 1" /><feFuncG type="table" tableValues="0.0 0.05 0.25 0.65 1" /><feFuncB type="table" tableValues="0.08 0.55 0.35 0.1 0.9" /></feComponentTransfer>}
      {treat === 'holo' && <><feComponentTransfer><feFuncR type="table" tableValues={`0 ${lr}`} /><feFuncG type="table" tableValues={`0 ${lg}`} /><feFuncB type="table" tableValues={`0 ${lb}`} /><feFuncA type="table" tableValues="0 0.2 0.9 1" /></feComponentTransfer></>}
      {treat === 'blueprint' && <><feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha /><feComponentTransfer><feFuncR type="table" tableValues={`0 ${lr} ${lr}`} /><feFuncG type="table" tableValues={`0 ${lg} ${lg}`} /><feFuncB type="table" tableValues={`0 ${lb} ${lb}`} /></feComponentTransfer></>}
      {spot && <feMerge><feMergeNode /><feMergeNode in={`${id}-sp`} /></feMerge>}
    </filter>
  );
  return <g opacity={opacity}>{filter && <defs>{filter}</defs>}<image href={href} x={x} y={y} width={w} height={h} preserveAspectRatio={`${align} ${fit}`} filter={filter ? `url(#${id})` : undefined} style={treat === 'holo' || treat === 'blueprint' ? { mixBlendMode: 'screen' } : undefined} /></g>;
};

/**
 * A title that fits its box whatever the script gives it: one line at `size` when it fits, one line shrunk down to 72%
 * of `size` when that fits (`minK`; 1 for body text, which wraps rather than shrinks), else two balanced lines (split at a space) at the size the longer one fits. Measured in the
 * browser with the scene's own font, so a long Telugu or English title neither runs off the frame nor needs a person to
 * trim it. `gap` is the line pitch as a share of the size.
 */
const INDIC = /[\u0900-\u097F\u0C00-\u0C7F]/;
export const fitTitle = (text: string, size: number, maxW: number, font: { family: string; weight?: number | string; spacing?: number; italic?: boolean }, minK = 0.72) => {
  const fits = (s: string) => fitText({ text: s, withinWidth: maxW, fontFamily: font.family, fontWeight: font.weight, letterSpacing: font.spacing ? `${font.spacing}px` : undefined, fontStyle: font.italic ? 'italic' : undefined } as Parameters<typeof fitText>[0]).fontSize;
  if (!text) return { lines: [text], size };
  // Telugu and Devanagari letters sit smaller on the line than Latin at the same font size (short x-height, tall marks
  // above and below): an Indic line starts a fifth larger, so it reads at the size of the English it replaces.
  if (INDIC.test(text)) size = Math.round(size * 1.2);
  const one = fits(text);
  if (one >= size) return { lines: [text], size };
  const words = text.split(' ');
  if (one >= size * minK || words.length < 2) return { lines: [text], size: one };
  let best = 1, bestW = Infinity;
  for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '); const w = Math.max([...a].length, [...b].length); if (w < bestW) { bestW = w; best = i; } }
  const lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  return { lines, size: Math.min(size, ...lines.map(fits)) };
};

/**
 * A title drawn with fitTitle: one line when it fits `maxW`, else shrunk, else two lines. Extra lines grow UP from `y`
 * (the baseline of the last line stays put), so whatever the scene places under its title keeps its place.
 */
export const FitLines: React.FC<{ text: string; x: number; y: number; size: number; maxW: number; family: string; weight?: number | string; spacing?: number; italic?: boolean; minK?: number; gap?: number; up?: boolean } & Omit<React.SVGProps<SVGTextElement>, 'x' | 'y'>> = ({ text, x, y, size, maxW, family, weight, spacing, italic, minK, gap = 1.08, up = true, ...rest }) => {
  // Letter spacing pulls Indic syllables apart (vowel signs leave their consonant): Telugu and Devanagari are set solid.
  const indic = /[\u0900-\u0DFF]/.test(text), track = indic ? 0 : spacing;
  const ft = fitTitle(text, size, maxW, { family, weight, spacing: track, italic }, minK), n = ft.lines.length;
  // Lines grow up from y; when that would pass the top of the frame (cap 48 px from the edge) they get smaller instead.
  const fs = up && n > 1 ? Math.min(ft.size, (y - 48) / ((n - 1) * gap + 0.78)) : ft.size, pitch = fs * gap;
  const sp = track === undefined ? undefined : track * (fs / size);
  return (
    <text x={x} fontFamily={family} fontWeight={weight} fontStyle={italic ? 'italic' : undefined} fontSize={fs} letterSpacing={sp} {...rest}>
      {ft.lines.map((l, i) => <tspan key={i} x={x} y={y + (up ? i - (n - 1) : i) * pitch}>{l}</tspan>)}
    </text>
  );
};
