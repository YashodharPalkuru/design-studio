// Pure theme resolver: tokens + mode + lang + frame size -> ready-to-use values. No React, so Node tests can import it.
import tokens, { scriptLang, type Lang, type Mode, type TypeName, type EaseName, type ColorSet } from './tokens.ts';
import { bezier } from '../core/motion.js';

export type TextStyle = {
  fontFamily: string; fontSize: number; fontWeight: number; lineHeight: number;
  letterSpacing: string; textTransform?: 'uppercase'; fontVariantNumeric?: string;
};

export type VideoTheme = {
  mode: Mode; lang: Lang; width: number; height: number; s: number; vertical: boolean;
  c: ColorSet; shadow: (typeof tokens.shadow)[Mode];
  px: (n: number) => number; space: (k: keyof typeof tokens.space) => number;
  font: { sans: string; mono: string; number: string; label: string };
  text: (name: TypeName, opts?: { latin?: boolean }) => TextStyle;
  ease: Record<EaseName, (t: number) => number>;
  ms: (ms: number) => number; // ms -> frames
  fps: number;
  safe: { x: number; y: number; w: number; h: number };
};

const q = (f: string) => `'${f}'`;
const eases = Object.fromEntries(Object.entries(tokens.motion.ease).map(([k, v]) => [k, bezier(...(v as [number, number, number, number]))])) as Record<EaseName, (t: number) => number>;

/** Font family overrides (a channel's brand fonts). Unset keys keep the Monodot defaults. `script` adds or replaces the face per language. */
export type FontFamilies = { sans?: string; mono?: string; number?: string; script?: Record<string, string> };

export function fontStacks(lang: Lang, families: FontFamilies = {}) {
  const k = scriptLang(lang);
  const script = families.script?.[lang] ?? (k === 'en' ? undefined : tokens.family.script[k]);
  const scriptFace = script ? [q(script)] : [];
  const sansFace = families.sans ?? tokens.family.sans; const monoFace = families.mono ?? tokens.family.mono;
  const sans = [q(sansFace), ...scriptFace, 'sans-serif'].join(', ');
  return {
    sans,
    mono: [q(monoFace), 'monospace'].join(', '),
    // Labels: the mono face for Latin; Indic labels fall back to the script face (Space Mono has no Indic glyphs).
    label: [q(monoFace), ...scriptFace, 'monospace'].join(', '),
    number: [q(families.number ?? tokens.family.number[tokens.numberFace]), q(sansFace), 'sans-serif'].join(', '),
  };
}

/** Theme for one frame size. `colors` overrides the mode's palette, `fonts` the families (a channel's brand). */
export function buildTheme({ mode = 'light', lang = 'en', width = 1920, height = 1080, fps = 30, colors, fonts }: { mode?: Mode; lang?: Lang; width?: number; height?: number; fps?: number; colors?: Partial<ColorSet>; fonts?: FontFamilies }): VideoTheme {
  const vertical = height > width;
  const s = (vertical ? width : height) / 1080;
  const px = (n: number) => Math.round(n * s * 100) / 100;
  const font = fontStacks(lang, fonts);
  const sc = tokens.script[scriptLang(lang)];
  const text = (name: TypeName, opts: { latin?: boolean } = {}): TextStyle => {
    const t = tokens.type[name];
    const latin = opts.latin || scriptLang(lang) === 'en' || t.role === 'number';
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
    mode, lang, width, height, s, vertical, fps,
    c: { ...tokens.color[mode], ...colors }, shadow: tokens.shadow[mode],
    px, space: (k) => px(tokens.space[k]), font, text, ease: eases,
    ms: (ms) => (ms === 0 ? 0 : ms < 0 ? Math.round((ms * fps) / 1000) : Math.max(1, Math.round((ms * fps) / 1000))),
    safe: vertical ? { x: px(64), y: px(260), w: width - 2 * px(64), h: height - px(260) - px(420) } : { x: px(m), y: px(96), w: width - 2 * px(m), h: height - 2 * px(96) },
  };
}

/** @deprecated Use VideoTheme. Kept until 0.3. */
export type BitTheme = VideoTheme;
/** @deprecated Use buildTheme. Kept until 0.3. */
export const buildBitTheme = buildTheme;
