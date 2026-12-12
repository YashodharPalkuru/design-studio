// Video kit tokens (Monodot defaults; channels override colours via VideoProvider). Every number a scene uses comes from here.
// Sizes are px at the 1080-px reference edge (height for 16:9, width for 9:16); theme.ts scales them.
// Colours are Monodot's (brands/monodot); test/showcase.test.ts fails if they drift.

export type Mode = 'light' | 'dark';
/** Languages with built-in script tokens (fonts, scale, line height). More via registerScript(). */
export type BuiltInScript = 'en' | 'hi' | 'te';
/** A language with script tokens: built in or registered. */
export type ScriptLang = BuiltInScript | (string & {});
/** Any language code. Codes without script tokens (es, pt-BR, de...) use the Latin (en) metrics. */
export type Lang = ScriptLang;

export const color = {
  light: {
    bg: '#F2F2F2', // off-white ground
    surface: '#FFFFFF',
    surface2: '#E8E8E8',
    ink: '#000000',
    ink2: '#555555',
    ink3: '#6B6B6B', // 4.5:1 on every light ground layer (phone viewing: labels read as small text)
    line: '#DEDEDE',
    lineStrong: '#7A7A7A', // 3:1 on every light layer (axes, outlines carry meaning)
    accent: '#D02A06', // the one red signal
    accentText: '#D02A06',
    accentSoft: '#FDEFEC',
    onAccent: '#FFFFFF',
    dot: 'rgba(0,0,0,0.13)', // survives YouTube compression (design audit 12 Dec)
  },
  dark: {
    // Video-softened Monodot dark: near-black ground, off-white ink (pure #000/#FFF smears on OLED + YouTube compression).
    bg: '#111111',
    surface: '#1E1E1E',
    surface2: '#262626',
    ink: '#E8E8E8',
    ink2: '#A6A6A6',
    ink3: '#8A8A8A', // 4.5:1 on every dark ground layer
    line: '#262626',
    lineStrong: '#7A7A7A',
    accent: '#D02A06',
    accentText: '#FF5438',
    accentSoft: '#2A0F0B',
    onAccent: '#FFFFFF',
    dot: 'rgba(232,232,232,0.12)',
  },
} as const;

export type ColorSet = { [K in keyof typeof color.light]: string };

/** Font families. Files are bundled locally by fonts.ts (no network at render time). */
export const family = {
  sans: 'Inter',
  mono: 'Space Mono',
  /** Accent serif for kinetic headlines and hand-labels (italic). Video only; never body text. */
  serif: 'Instrument Serif',
  /** Marker handwriting for notes beside a drawn mark (HandLabel). Video only; a few words at a time. */
  hand: 'Caveat',
  /** Big numbers. Space Grotesk matches Monodot's display face. 'doto' = the dot-matrix option. */
  number: { doto: 'Doto', grotesk: 'Space Grotesk' },
  script: { hi: 'Noto Sans Devanagari', te: 'Noto Sans Telugu' },
} as const;

export const numberFace: keyof typeof family.number = 'grotesk';

/** Per-script tuning. Indic scripts need taller lines (matras, conjuncts) and no caps/tracking. */
export const script = {
  en: { scale: 1, lineHeight: 1.12, bodyLineHeight: 1.3, upper: true },
  hi: { scale: 0.94, lineHeight: 1.45, bodyLineHeight: 1.55, upper: false },
  te: { scale: 0.9, lineHeight: 1.5, bodyLineHeight: 1.6, upper: false },
} as const;

/**
 * Everything the kit needs to set a writing system: font face, size/line-height tuning, caption metrics.
 * `latin: true` = Latin metrics and casing (caps labels, tight tracking); false = the tuned values below.
 */
export type ScriptProfile = {
  /** Font family for this script (the channel loads its files). Unset = the sans face. */
  family?: string;
  latin: boolean;
  scale: number; lineHeight: number; bodyLineHeight: number; upper: boolean;
  /** Caption advance per grapheme, in em (incl. spaces), at weight 700. */
  advance: number;
  /** Caption reading speed target, characters per second. */
  maxCps: number;
};

// Advance: measured in Chromium with the bundled fonts (scripts/caption-measure.mjs, 10 Dec 2026) + ~12% headroom.
const SCRIPTS: Record<string, ScriptProfile> = {
  en: { latin: true, ...script.en, advance: 0.53, maxCps: 17 },
  hi: { family: family.script.hi, latin: false, ...script.hi, advance: 0.64, maxCps: 15 },
  te: { family: family.script.te, latin: false, ...script.te, advance: 0.82, maxCps: 14 },
};

/**
 * Add or replace a language's script profile (e.g. Tamil, Arabic, a Spanish tweak). Missing fields copy `en`,
 * so `registerScript('ta', { family: 'Noto Sans Tamil', latin: false, scale: 0.9, lineHeight: 1.5, ... })`.
 * Call it once at module load, before rendering.
 */
export function registerScript(lang: string, profile: Partial<ScriptProfile>): ScriptProfile {
  return (SCRIPTS[lang] = { ...SCRIPTS.en, ...(profile.latin === false ? { upper: false } : {}), ...profile });
}

/** The script-token key for a language: itself when registered (en, hi, te built in), its base code (pt-BR -> pt), else en (Latin). */
export const scriptLang = (lang: Lang): ScriptLang => (SCRIPTS[lang] ? lang : SCRIPTS[lang.split('-')[0]] ? lang.split('-')[0] : 'en');
/** The script profile for a language (Latin for unknown codes). */
export const scriptOf = (lang: Lang): ScriptProfile => SCRIPTS[scriptLang(lang)];

/** Type scale. role picks the family; weight + tracking in em. */
export const type = {
  // Space Grotesk 600 with tight tracking, as Monodot display-xl. With numberFace 'doto' use weight 700, tracking 0.
  number: { size: 260, weight: 600, tracking: -0.03, lineHeight: 1, role: 'number' },
  numberS: { size: 160, weight: 600, tracking: -0.025, lineHeight: 1, role: 'number' },
  h1: { size: 112, weight: 700, tracking: -0.03, lineHeight: 1.05, role: 'sans' },
  h2: { size: 80, weight: 700, tracking: -0.02, lineHeight: 1.1, role: 'sans' },
  h3: { size: 60, weight: 600, tracking: -0.01, lineHeight: 1.15, role: 'sans' },
  body: { size: 56, weight: 500, tracking: -0.005, lineHeight: 1.3, role: 'sans' },
  caption: { size: 54, weight: 600, tracking: 0, lineHeight: 1.3, role: 'sans' },
  /** On-screen key word (caption rail, keyword pill). 92 px: larger covers the picture (platform visual standard). */
  keyword: { size: 92, weight: 600, tracking: -0.035, lineHeight: 1.08, role: 'sans' },
  /** Labels 40-45 px (44). labelS is for small credits only. */
  label: { size: 44, weight: 400, tracking: 0.08, lineHeight: 1.2, role: 'mono' },
  labelS: { size: 32, weight: 400, tracking: 0.08, lineHeight: 1.2, role: 'mono' },
} as const;
export type TypeName = keyof typeof type;

/** Spacing scale (4-based). */
export const space = { 0: 0, 1: 8, 2: 16, 3: 24, 4: 32, 5: 48, 6: 64, 7: 96, 8: 128, 9: 192 } as const;
export const radius = { none: 0, sm: 8, md: 16, lg: 28, pill: 999 } as const;
/** Strokes for lines, axes, arrows, outlines. */
/** Lines >= 6 px; lines that carry meaning 8-12 px; hair is for axes and decoration only. */
export const stroke = { hair: 2, thin: 6, base: 8, bold: 10 } as const;

/** Flat system: shadows are a 1-step lift only, never glow. Dark mode uses a border instead. */
export const shadow = {
  light: { none: 'none', lift: '0 2px 0 rgba(0,0,0,0.06), 0 0 0 2px #DEDEDE', float: '0 0 0 2px rgba(0,0,0,0.07), 0 16px 48px rgba(0,0,0,0.10)' },
  dark: { none: 'none', lift: '0 0 0 2px #262626', float: '0 0 0 2px #333333, 0 16px 48px rgba(0,0,0,0.6)' },
} as const;

/** Motion. Durations in ms (converted to whole frames at render fps). */
export const motion = {
  fps: 30,
  duration: { instant: 100, fast: 200, base: 400, slow: 700, draw: 900, count: 1400, scene: 4000 },
  /** cubic-bezier control points */
  ease: {
    standard: [0.2, 0, 0, 1],
    enter: [0.05, 0.7, 0.1, 1],
    exit: [0.3, 0, 0.8, 0.15],
    draw: [0.65, 0, 0.35, 1],
    linear: [0, 0, 1, 1],
  },
  /** Remotion spring() configs */
  spring: {
    snappy: { damping: 200, stiffness: 200, mass: 0.6 }, // no overshoot
    pop: { damping: 14, stiffness: 180, mass: 0.7 }, // small overshoot, for nodes/chips
    gentle: { damping: 26, stiffness: 90, mass: 1 }, // limbs, camera
  },
  stagger: 90, // ms between siblings
  rise: 40, // px a block travels on entry
  scenePad: { lead: 150, tail: 300 }, // ms of air before the first word and after the last
  push: 0.035, // slow camera push-in over a scene (scale delta)
} as const;
export type EaseName = keyof typeof motion.ease;
export type SpringName = keyof typeof motion.spring;

/** Layout grid + dot-grid background. */
export const grid = {
  columns: 12,
  margin: 128, // ~6.7% of 1920: inside YouTube title-safe
  gutter: 32,
  dot: { spacing: 36, radius: 2.4 },
  safe: { x: 0.05, y: 0.07 }, // 5% sides, 7% top/bottom (96 / 75 px at 1080p)
} as const;

export const tokens = { color, family, numberFace, script, type, space, radius, stroke, shadow, motion, grid } as const;
export default tokens;
