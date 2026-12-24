// Fonts bundled locally (Fontsource woff2, all SIL OFL 1.1). scripts/sync-brands.mjs copies the files listed here
// into public/<FONT_DIR>/; loadFonts() registers them with @remotion/fonts (which blocks rendering until loaded).
// No request leaves the machine at render time.

const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
// latin-ext carries ₹ (U+20B9) for Inter / Space Mono / Doto.
const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
const TELUGU = 'U+0951-0952,U+0964-0965,U+0C00-0C7F,U+1CDA,U+1CF2,U+200C-200D,U+25CC';
const DEVANAGARI = 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09';

export type FontFile = { family: string; weight: number | string; pkg: string; file: string; unicodeRange: string; from?: string; style?: 'italic' };

const faces: Array<[family: string, pkg: string, slug: string, weights: number[], subsets: Array<[string, string]>]> = [
  ['Inter', 'inter', 'inter', [400, 500, 600, 700], [['latin', LATIN], ['latin-ext', LATIN_EXT]]],
  ['Space Mono', 'space-mono', 'space-mono', [400, 700], [['latin', LATIN], ['latin-ext', LATIN_EXT]]],
  ['Doto', 'doto', 'doto', [700, 900], [['latin', LATIN], ['latin-ext', LATIN_EXT]]],
  ['Caveat', 'caveat', 'caveat', [600], [['latin', LATIN], ['latin-ext', LATIN_EXT]]], // marker notes (HandLabel)
  ['Space Grotesk', 'space-grotesk', 'space-grotesk', [500, 600, 700], [['latin', LATIN]]], // latin-ext (₹): PATCHED below
  // Style display faces: latin only to keep the package small; ₹ and accented letters fall back down the stack.
  ['Noto Serif', 'noto-serif', 'noto-serif', [400, 700], [['latin', LATIN]]], // book serif (print, manga speech)
  ['Alegreya SC', 'alegreya-sc', 'alegreya-sc', [400, 700], [['latin', LATIN]]], // engraved small caps (history titles, places)
  ['Alegreya Sans', 'alegreya-sans', 'alegreya-sans', [400, 700], [['latin', LATIN]]], // humanist sans (comic speech, captions)
  ['Anton', 'anton', 'anton', [400], [['latin', LATIN]]], // condensed display (sound effects, shouts)
  ['Ramabhadra', 'ramabhadra', 'ramabhadra', [400], [['telugu', TELUGU]]], // big sung letters in Telugu (song styles)
  ['Tiro Telugu', 'tiro-telugu', 'tiro-telugu', [400], [['latin', LATIN], ['telugu', TELUGU]]], // their names in English, and a song's words cut in a leaf
  ['Noto Sans Telugu', 'noto-sans-telugu', 'noto-sans-telugu', [400, 500, 600, 700], [['telugu', TELUGU]]],
  ['Noto Sans Devanagari', 'noto-sans-devanagari', 'noto-sans-devanagari', [400, 500, 600, 700], [['devanagari', DEVANAGARI]]],
];

// ₹ fix from Monodot (PR 17): Fontsource's Space Grotesk ₹ touches the next digit. Monodot's self-hosted latin-ext file is
// patched (₹ advance +70 units, tools/fonts/patch-rupee.py), so big ₹ numbers use it. Variable font: one file, weights 300-700.
const PATCHED: FontFile[] = [
  { family: 'Space Grotesk', weight: '300 700', pkg: 'monodot', file: 'space-grotesk-latin-ext-wght-normal.woff2', unicodeRange: LATIN_EXT, from: '../react/fonts/space-grotesk-latin-ext-wght-normal.woff2' },
];

// Accent serif (Headline, HandLabel): one weight, upright + italic.
const SERIF: FontFile[] = (['normal', 'italic'] as const).flatMap((st) => ([['latin', LATIN], ['latin-ext', LATIN_EXT]] as const).map(([sub, unicodeRange]) => ({
  family: 'Instrument Serif', weight: 400, pkg: 'instrument-serif', file: `instrument-serif-${sub}-400-${st}.woff2`, unicodeRange, ...(st === 'italic' ? { style: 'italic' as const } : {}),
})));

export const fontFiles: FontFile[] = [...SERIF, ...faces.flatMap(([family, pkg, slug, weights, subsets]) =>
  weights.flatMap((weight) => subsets.map(([sub, unicodeRange]) => ({ family, weight, pkg, file: `${slug}-${sub}-${weight}-normal.woff2`, unicodeRange })))), ...PATCHED];

/** Default folder under public/ that holds the font files (what `copyFonts()` from '@studio/video-core/node' writes).
 * Pass `dir` to loadFonts to use another folder. */
export const FONT_DIR = 'fonts/video-core';

let loading: Promise<unknown> | null = null;
/** Register every face once per bundle (the first call's `dir` wins). Safe to call from many components. */
export function loadFonts({ dir = FONT_DIR }: { dir?: string } = {}): Promise<unknown> {
  if (loading) return loading;
  const base = dir.replace(/\/$/, '');
  loading = Promise.all([import('@remotion/fonts'), import('remotion')]).then(([{ loadFont }, { staticFile }]) =>
    Promise.all(fontFiles.map((f) => loadFont({ family: f.family, url: staticFile(`${base}/${f.file}`), weight: String(f.weight), ...(f.style ? { style: f.style } : {}), unicodeRange: f.unicodeRange, format: 'woff2' }))));
  return loading;
}

