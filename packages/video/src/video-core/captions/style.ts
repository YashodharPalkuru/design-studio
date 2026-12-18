// Caption styles, safe zones and contrast. Pure (no React) so Node tests can check them.
import tokens, { scriptOf, type Lang, type Mode, type BuiltInScript, type ColorSet } from '../tokens.ts';
import { contrast, ensureContrast, over } from '../../core/color.js';

export const CAPTION_STYLES = ['karaoke', 'build', 'standard'] as const;
export type CaptionStyleName = (typeof CAPTION_STYLES)[number];
export type Format = 'landscape' | 'vertical';

type StyleSpec = {
  about: string;
  /** px at the 1080 reference edge (Inter). Other scripts are scaled by scriptOf(lang).scale. */
  size: number; weight: number;
  maxLines: number; maxPageMs: number;
  /** How the spoken word is shown. pill = red pill behind it; text = red text; none = plain. */
  highlight: 'pill' | 'text' | 'none';
  /** Words not yet spoken: shown dimmer (karaoke), hidden until spoken (build), or plain (standard). */
  upcoming: 'dim' | 'hidden' | 'plain';
};

export const CAPTION_STYLE: Record<CaptionStyleName, StyleSpec> = {
  karaoke: { about: 'Shorts. Whole phrase on screen, spoken word sits on a red pill.', size: 76, weight: 700, maxLines: 2, maxPageMs: 2600, highlight: 'pill', upcoming: 'dim' },
  build: { about: 'Shorts. Words appear as they are spoken; the newest is red.', size: 76, weight: 700, maxLines: 2, maxPageMs: 2600, highlight: 'text', upcoming: 'hidden' },
  standard: { about: 'Long videos (burned-in only if you must; upload the .srt instead). Two lines, no highlight.', size: tokens.type.caption.size, weight: tokens.type.caption.weight, maxLines: 2, maxPageMs: 6000, highlight: 'none', upcoming: 'plain' },
};

/** Default style per format when a scene just says `captions: true`. */
export const defaultStyle = (format: Format): CaptionStyleName => (format === 'vertical' ? 'karaoke' : 'standard');

/**
 * Safe zones from docs/video.md, as fractions of the frame.
 * landscape: title safe, 5% inset. vertical (Shorts): top 15%, bottom 33%, left 9%, right 18% kept clear of the Shorts UI.
 */
export const SAFE = {
  landscape: { left: 0.05, right: 0.05, top: 0.05, bottom: 0.05 },
  vertical: { left: 0.09, right: 0.18, top: 0.15, bottom: 0.33 },
} as const;

/** Caption box in px: full safe width, anchored to the bottom of the safe area (vertical: a little above it). */
export function captionBox(format: Format, width: number, height: number) {
  const z = SAFE[format];
  const x = width * z.left, w = width * (1 - z.left - z.right);
  const bottom = height * (1 - z.bottom) - (format === 'vertical' ? height * 0.03 : 0);
  return { x, w, bottom, top: height * z.top };
}

/**
 * Advance per grapheme, in em, incl. spaces. Measured in Chromium with the bundled fonts on the demo narration
 * at weight 700 (scripts/caption-measure.mjs, 10 Dec 2026): en 0.472, hi 0.569, te 0.728. Values here add
 * ~12% so a line of wide words still fits.
 */
/** Built-in values; registered scripts carry their own (`scriptOf(lang).advance`). */
export const ADVANCE: Record<BuiltInScript, number> = { en: 0.53, hi: 0.64, te: 0.82 };

const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
/** Visible length: grapheme clusters, so a Telugu conjunct counts once. */
export const glyphs = (s: string) => (seg ? [...seg.segment(s)].length : [...s].length);

export function fontPx(style: CaptionStyleName, lang: Lang, s: number) { return CAPTION_STYLE[style].size * scriptOf(lang).scale * s; }

/** Characters per line that fit the caption box (minus the box padding). */
export function charsPerLine(style: CaptionStyleName, lang: Lang, format: Format, width: number, height: number) {
  const s = (format === 'vertical' ? width : height) / 1080;
  const box = captionBox(format, width, height);
  const inner = box.w - 2 * tokens.space[3] * s;
  const n = Math.floor(inner / (fontPx(style, lang, s) * scriptOf(lang).advance));
  return format === 'landscape' && style === 'standard' ? Math.min(n, 42) : n; // 42 = docs/video.md caption rule
}

/** Colours per mode (and brand overrides). Box is translucent so footage shows through; contrast is checked against white AND black behind it. */
export function captionPalette(mode: Mode, brand?: Partial<ColorSet>) {
  const c = { ...tokens.color[mode], ...brand }; // brand = VideoProvider colors (the channel's accent on the pill)
  const box = mode === 'dark' ? '#111111E6' : '#FFFFFFEB'; // 90% / 92% (same as the v1 Caption)
  const worst = (fg: string) => Math.min(contrast(fg, over(box, '#FFFFFF')), contrast(fg, over(box, '#000000')));
  // Fix accent text in place if the box would push it under 4.5:1 (keeps hue).
  const darkestBox = mode === 'dark' ? over(box, '#FFFFFF') : over(box, '#000000');
  const activeText = ensureContrast(c.accentText, darkestBox, 4.5);
  return { box, ink: c.ink, upcoming: c.ink2, pill: c.accent, onPill: c.onAccent, activeText, worst };
}

/** Every pair the captions draw, with its minimum. Tests assert these; docs list the values. */
export function captionContrast(mode: Mode) {
  const p = captionPalette(mode);
  return [
    { pair: 'ink on box', ratio: p.worst(p.ink), min: 7 },
    { pair: 'upcoming word on box', ratio: p.worst(p.upcoming), min: 4.5 },
    { pair: 'active word (build) on box', ratio: p.worst(p.activeText), min: 4.5 },
    { pair: 'word on red pill', ratio: contrast(p.onPill, p.pill), min: 4.5 },
  ];
}
