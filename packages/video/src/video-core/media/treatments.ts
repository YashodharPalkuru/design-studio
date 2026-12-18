// Treatments: how real media (photos, b-roll, GIFs, cutouts) is recoloured so it sits inside the brand.
// Pure: colour maths only, no React. The <MediaFilter> SVG filter in filter.tsx applies the result.
//
// Rule (docs/brand-core.md): media never brings its own palette into the frame. Every image is mapped onto two brand
// colours (a dark "ink" end and a light "paper" end) or kept natural only when colour is the point (`none`).
import { parseHex, mix, contrast } from '../../core/color.js';
import type { ColorSet, Mode } from '../tokens.ts';

export type Treatment = 'none' | 'mono' | 'duotone' | 'accent' | 'print' | 'invert';
export const TREATMENTS: Treatment[] = ['none', 'mono', 'duotone', 'accent', 'print', 'invert'];

export type TreatmentDef = {
  /** Dark end (shadows map here) and light end (highlights). */
  lo: string; hi: string;
  /** Contrast boost before mapping: 1 = as is. Old engravings and flat stock both read better a little harder. */
  contrast: number;
  /** Add film grain (print look). */
  grain: boolean;
  /** One line for the visuals skill. */
  use: string;
};

/**
 * The two-colour map for a treatment on a ground palette.
 * - mono: ink to ground. Default for archive photos, portraits, objects.
 * - duotone: ink to a red-tinted ground. Warmer; pairs with paper.
 * - accent: red to ground. One image per section at most: the hero object.
 * - print: warm black to paper, with grain. Engravings, old documents, maps.
 * - invert: ground to ink (light image on a dark ground), for line drawings and diagrams scanned on white.
 */
export function treatment(name: Treatment, c: ColorSet, mode: Mode): TreatmentDef | null {
  const darkGround = mode === 'dark';
  // On a dark ground the "paper" end is the ink colour (light), so images still read as light-on-dark.
  const paper = darkGround ? c.ink : c.bg;
  const ink = darkGround ? c.bg : c.ink;
  switch (name) {
    case 'none': return null;
    case 'mono': return { lo: darkGround ? '#000000' : mix(ink, '#000000', 0.2), hi: paper, contrast: 1.1, grain: false, use: 'Archive photos, portraits, objects. The safe default.' };
    case 'duotone': return { lo: darkGround ? '#000000' : mix(ink, c.accent, 0.12), hi: mix(paper, c.accent, darkGround ? 0.08 : 0.06), contrast: 1.15, grain: false, use: 'Warmer mono that pairs with paper and red. Scenes about people and places.' };
    case 'accent': return { lo: mix(c.accent, '#000000', 0.35), hi: darkGround ? mix(c.accent, '#FFFFFF', 0.55) : paper, contrast: 1.2, grain: false, use: 'The hero object of a section, in the brand red. At most one per section.' };
    case 'print': return { lo: '#1E1A14', hi: darkGround ? '#D9D2C4' : mix(c.bg, '#E8DCC4', 0.35), contrast: 1.3, grain: true, use: 'Engravings, old documents, maps, patents. Looks printed on paper.' };
    case 'invert': return { lo: paper, hi: ink, contrast: 1.1, grain: false, use: 'Line art scanned on white, shown on a dark ground.' };
  }
}

/** feComponentTransfer tables that map grey 0..1 onto lo..hi, per channel ("tableValues" strings). */
export function duotoneTables(lo: string, hi: string): { r: string; g: string; b: string } {
  const a = parseHex(lo), b = parseHex(hi);
  const f = (x: number, y: number) => `${round(x)} ${round(y)}`;
  return { r: f(a.r, b.r), g: f(a.g, b.g), b: f(a.b, b.b) };
}

/** feColorMatrix values: luminance grey with a contrast boost around mid grey. */
export function greyMatrix(k = 1): string {
  const w = [0.2126, 0.7152, 0.0722].map((v) => round(v * k));
  const off = round(0.5 * (1 - k));
  const row = `${w[0]} ${w[1]} ${w[2]} 0 ${off}`;
  return `${row} ${row} ${row} 0 0 0 1 0`;
}

/**
 * Text over a treated image: the scrim colour and opacity that keep `ink` readable (4.5:1) against the image's
 * light end. Images are uneven, so the scrim is sized for the worst pixel (hi).
 */
export function scrimFor(def: TreatmentDef | null, c: ColorSet, mode: Mode): { color: string; opacity: number } {
  const text = c.ink; const back = mode === 'dark' ? c.bg : c.bg;
  const worst = def ? (contrast(text, def.hi) < contrast(text, def.lo) ? def.hi : def.lo) : (mode === 'dark' ? '#FFFFFF' : '#000000');
  for (let o = 0; o <= 1.0001; o += 0.05) if (contrast(text, mix(worst, back, o)) >= 4.5) return { color: back, opacity: round(o) };
  return { color: back, opacity: 1 };
}

const round = (v: number) => Math.round(v * 1000) / 1000;
