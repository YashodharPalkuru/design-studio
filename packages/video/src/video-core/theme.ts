// Pure theme resolver: tokens + mode + lang + frame size -> ready-to-use values. No React, so Node tests can import it.
import tokens, { scriptOf, type Lang, type Mode, type TypeName, type EaseName, type ColorSet } from './tokens.ts';
import { bezier } from '../core/motion.js';
import { resolveGround, type GroundName, type Texture } from './grounds.ts';

export type TextStyle = {
  fontFamily: string; fontSize: number; fontWeight: number; lineHeight: number;
  letterSpacing: string; textTransform?: 'uppercase'; fontVariantNumeric?: string;
};

export type VideoTheme = {
  /** Light or dark base of the ground (derived, not a choice): components use it for shadows and blend modes. */
  mode: Mode; lang: Lang; width: number;
  /** The scene's ground (grounds.ts) and its default texture. Videos choose grounds per scene; there is no video light/dark mode. */
  ground: GroundName; texture: Texture; height: number; s: number; vertical: boolean;
  /** The language uses Latin metrics (en, es, de... or any script registered with latin: true). */
  latin: boolean;
  c: ColorSet; shadow: (typeof tokens.shadow)[Mode];
  px: (n: number) => number; space: (k: keyof typeof tokens.space) => number;
  font: { sans: string; mono: string; number: string; label: string; serif: string; hand: string };
  text: (name: TypeName, opts?: { latin?: boolean }) => TextStyle;
  ease: Record<EaseName, (t: number) => number>;
  ms: (ms: number) => number; // ms -> frames
  fps: number;
  safe: { x: number; y: number; w: number; h: number };
};

const q = (f: string) => `'${f}'`;
const eases = Object.fromEntries(Object.entries(tokens.motion.ease).map(([k, v]) => [k, bezier(...(v as [number, number, number, number]))])) as Record<EaseName, (t: number) => number>;

/** Font family overrides (a channel's brand fonts). Unset keys keep the Monodot defaults. `script` adds or replaces the face per language. */
export type FontFamilies = { sans?: string; mono?: string; number?: string; serif?: string; hand?: string; script?: Record<string, string> };

export function fontStacks(lang: Lang, families: FontFamilies = {}) {
  const script = families.script?.[lang] ?? scriptOf(lang).family;
  const scriptFace = script ? [q(script)] : [];
  const sansFace = families.sans ?? tokens.family.sans; const monoFace = families.mono ?? tokens.family.mono;
  const sans = [q(sansFace), ...scriptFace, 'sans-serif'].join(', ');
  return {
    sans,
    // Accent serif: Latin only; other scripts fall back to their script face (set upright, coloured by the component).
    serif: [q(families.serif ?? tokens.family.serif), ...scriptFace, 'serif'].join(', '),
    // Marker hand: Latin only; other scripts use their script face (the component sets it upright and smaller).
    hand: [q(families.hand ?? tokens.family.hand), ...scriptFace, 'cursive'].join(', '),
    mono: [q(monoFace), 'monospace'].join(', '),
    // Labels: the mono face for Latin; Indic labels fall back to the script face (Space Mono has no Indic glyphs).
    label: [q(monoFace), ...scriptFace, 'monospace'].join(', '),
    number: [q(families.number ?? tokens.family.number[tokens.numberFace]), q(sansFace), 'sans-serif'].join(', '),
  };
}

/**
 * Content area of a vertical frame (Shorts): below the top 15% (search bar, channel name), above the burned-in caption
 * band, which sits on the bottom UI zone (33%, see captions/style.ts SAFE). Sides 9% (the right-hand buttons sit lower,
 * beside the captions). 1080x1920: x 98, y 288, w 884, h 701.
 */
export const VERTICAL_CAPTION_BAND = 240; // 2 caption lines + box padding + gap, px at the 1080 edge
export function verticalSafe(width: number, height: number, px: (n: number) => number) {
  const x = Math.ceil(width * 0.09), y = Math.ceil(height * 0.15);
  const bottom = height * (1 - 0.33) - height * 0.03 - px(VERTICAL_CAPTION_BAND);
  return { x, y, w: width - 2 * x, h: Math.round(bottom - y) };
}

/** Theme for one frame size and ground. `colors` = brand palette, `fonts` = brand families. Default ground: `light`. */
export function buildTheme({ lang = 'en', width = 1920, height = 1080, fps = 30, colors, fonts, ground = 'light' }: { lang?: Lang; width?: number; height?: number; fps?: number; colors?: Partial<ColorSet>; fonts?: FontFamilies; ground?: GroundName }): VideoTheme {
  // The ground sets the light/dark base and its own background keys; brand colours sit between (grounds.ts).
  const g = resolveGround(ground, colors);
  const mode: Mode = g.mode;
  const vertical = height > width;
  const s = (vertical ? width : height) / 1080;
  const px = (n: number) => Math.round(n * s * 100) / 100;
  const font = fontStacks(lang, fonts);
  const sc = scriptOf(lang);
  const text = (name: TypeName, opts: { latin?: boolean } = {}): TextStyle => {
    const t = tokens.type[name];
    const latin = opts.latin || sc.latin || t.role === 'number';
    const role = t.role === 'number' ? 'number' : t.role === 'mono' ? 'label' : 'sans';
    const scale = latin ? 1 : sc.scale;
    const lh = latin ? t.lineHeight : Math.max(t.lineHeight, t.role === 'sans' && t.size <= 60 ? sc.bodyLineHeight : sc.lineHeight);
    return {
      fontFamily: font[role], fontSize: px(t.size * scale), fontWeight: t.role === 'mono' && !latin ? 600 : t.weight, lineHeight: lh,
      // Indic: no negative tracking, no caps.
      letterSpacing: `${latin ? t.tracking : Math.max(0, Math.min(t.tracking, 0.02))}em`,
      ...(t.role === 'mono' && latin ? { textTransform: 'uppercase' as const } : {}),
      ...(t.role === 'number' ? { fontVariantNumeric: 'tabular-nums' } : {}),
    };
  };
  const m = tokens.grid.margin;
  return {
    mode, ground, texture: g.texture, lang, latin: sc.latin, width, height, s, vertical, fps,
    c: g.colors, shadow: tokens.shadow[mode],
    px, space: (k) => px(tokens.space[k]), font, text, ease: eases,
    ms: (ms) => (ms === 0 ? 0 : ms < 0 ? Math.round((ms * fps) / 1000) : Math.max(1, Math.round((ms * fps) / 1000))),
    safe: vertical ? verticalSafe(width, height, px) : { x: px(m), y: px(96), w: width - 2 * px(m), h: height - 2 * px(96) },
  };
}

