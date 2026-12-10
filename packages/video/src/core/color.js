// Colour maths for video themes: WCAG contrast, alpha compositing, contrast repair.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function parseHex(hex) {
  const h = String(hex).replace('#', '').trim();
  const full = h.length === 3 || h.length === 4 ? h.split('').map((c) => c + c).join('') : h;
  const n = (i) => parseInt(full.slice(i, i + 2), 16) / 255;
  return { r: n(0), g: n(2), b: n(4), a: full.length >= 8 ? n(6) : 1 };
}
export const toHex = ({ r, g, b }) => '#' + [r, g, b].map((v) => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');
export const withAlpha = (hex, a) => toHex(parseHex(hex)) + Math.round(clamp(a) * 255).toString(16).padStart(2, '0');

/** Composite fg (may carry alpha) over an opaque bg. */
export function over(fg, bg) {
  const f = parseHex(fg), b = parseHex(bg);
  return toHex({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a) });
}

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export function luminance(hex) { const { r, g, b } = parseHex(hex); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); }
export function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

/** Mix two opaque colours: t = 0 gives a, 1 gives b. */
export function mix(a, b, t) {
  const x = parseHex(a), y = parseHex(b);
  return toHex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t });
}

/**
 * Move fg toward white or black (whichever the bg is not) until it reaches min contrast.
 * Keeps hue as far as possible. Returns fg unchanged when it already passes.
 */
export function ensureContrast(fg, bg, min) {
  if (contrast(fg, bg) >= min) return toHex(parseHex(fg));
  const target = luminance(bg) > 0.18 ? '#000000' : '#ffffff';
  for (let t = 0.02; t <= 1.0001; t += 0.02) { const c = mix(fg, target, t); if (contrast(c, bg) >= min) return c; }
  return target;
}
