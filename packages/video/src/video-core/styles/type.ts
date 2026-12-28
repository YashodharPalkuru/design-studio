// Type helpers for the drawn styles: font stacks that fall back to the kit's Indic faces glyph by glyph (so a Telugu
// or Hindi word passed as a prop renders in Noto Sans Telugu / Devanagari), a visible-letter count that does not count
// vowel signs and viramas, and a fit that shrinks a size until a line fits its width. No JSX, so node can read it.

const INDIC = '"Noto Sans Telugu", "Noto Sans Devanagari"';
export const SANS = `"Space Grotesk", ${INDIC}, "Inter", sans-serif`;
export const TEXT = `"Inter", ${INDIC}, sans-serif`;
export const SERIF = `"Instrument Serif", ${INDIC}, serif`;
/** Book serif (Noto Serif 400/700): printed pages, manga speech and narration. */
export const BOOK = `"Noto Serif", ${INDIC}, serif`;
/** Engraved small caps (Alegreya SC 400/700): map names, years, history titles. */
export const ENGRAVED = `"Alegreya SC", ${INDIC}, serif`;
/** Humanist sans (Alegreya Sans 400/700): comic speech and captions next to engraved type. */
export const HUMANIST = `"Alegreya Sans", ${INDIC}, sans-serif`;
/** Condensed display (Anton, one weight): sound effects, shouts, poster titles. */
export const DISPLAY = `"Anton", ${INDIC}, "Space Grotesk", sans-serif`;
export const MONO = `"Space Mono", ${INDIC}, monospace`;

/** Letters a reader sees: combining marks (vowel signs, virama, nukta) ride on the letter before them. */
export const glyphs = (s: string) => [...s.replace(/\p{M}/gu, '')].length;
/** True when the text holds Telugu or Devanagari letters (they need more height and no negative tracking). */
export const isIndic = (s: string) => /[\u0900-\u097F\u0C00-\u0C7F]/.test(s);
/** Letter spacing for a line of type: Telugu and Devanagari are set solid (spacing pulls a vowel sign off its letter). */
export const solid = <T extends number | string>(s: string, v: T): T | 0 => (isIndic(s) ? 0 : v);
/** Font size so `s` fits `maxW` px, never above `size`. `k` is the average advance as a share of the size. */
export const fit = (s: string, size: number, maxW: number, k = 0.6) => Math.min(size, maxW / Math.max(1, glyphs(s) * (isIndic(s) ? k * 1.25 : k)));
/** Greedy line wrap by letters seen. */
export const wrapWords = (s: string, n: number) => s.split(' ').reduce<string[]>((a, w) => { const l = a[a.length - 1]; if (l && glyphs(l + ' ' + w) <= n) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);

const hx = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** Mix two #rrggbb colours. */
export const mix = (a: string, b: string, u: number) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, Math.max(0, u))).toString(16).padStart(2, '0')).join(''); };
/** Interpolate along colour keys at 0..1 evenly spaced. */
export const ramp3 = (keys: string[], u: number) => { const x = Math.min(0.9999, Math.max(0, u)) * (keys.length - 1), i = Math.floor(x); return mix(keys[i], keys[i + 1], x - i); };
/** A smooth closed curve through points (Catmull-Rom as cubic Béziers). */
export const blob = (pts: Array<[number, number]>, closed = true) => {
  const n = pts.length, P = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    d += ` C ${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return closed ? d + ' Z' : d;
};
