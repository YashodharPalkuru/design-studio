// Build a video theme from a brand's built tokens + its video.json + the shared video tokens.
// Pure: no React, no Remotion. Used by components and by the Node tests.
import { contrast, ensureContrast, over, withAlpha } from './color.js';

const get = (obj, path) => String(path).split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const resolve = (colors, v) => (typeof v === 'string' && v.startsWith('#') ? v : get(colors, v));

export const DEVANAGARI = 'Noto Sans Devanagari';
const stack = (family, generic) => `'${family}', '${DEVANAGARI}', ${generic}`;

export const SYNTAX_DEFAULT = {
  keyword: 'chart.cat.5', string: 'chart.cat.4', number: 'chart.cat.2', function: 'chart.cat.1',
  type: 'chart.cat.6', comment: 'ink-3', punct: 'ink-2', plain: 'ink',
};

/** Frame geometry for a format id or {width,height,reference}. s = px multiplier for 1080-reference tokens. */
export function frameOf(videoTokens, format) {
  const f = typeof format === 'string' ? videoTokens.format[format] : format;
  if (!f) throw new Error(`Unknown format ${format}`);
  const ref = f.reference === 'width' ? f.width : f.height;
  return { id: typeof format === 'string' ? format : 'custom', width: f.width, height: f.height, s: ref / 1080, vertical: f.height > f.width };
}

/** Safe rectangles in px: {x, y, width, height}. */
export function safeRects(videoTokens, frame) {
  const { width: W, height: H } = frame; const sf = videoTokens.safe;
  const rect = (l, t, r, b) => ({ x: l, y: t, width: W - l - r, height: H - t - b });
  const action = rect(W * sf.action.x, H * sf.action.y, W * sf.action.x, H * sf.action.y);
  const title = rect(W * sf.title.x, H * sf.title.y, W * sf.title.x, H * sf.title.y);
  const ui = sf['vertical-ui'];
  const content = frame.vertical ? rect(W * ui.left, H * ui.top, W * ui.right, H * ui.bottom) : title;
  const ts = sf['thumbnail-timestamp'];
  const timestamp = { x: W * (1 - ts.width), y: H * (1 - ts.height), width: W * ts.width, height: H * ts.height };
  return { action, title, content, timestamp };
}

export function buildTheme({ brand, videoTokens, mode, format = 'landscape-1080' }) {
  const m = mode || brand.video?.defaultMode || brand.defaultMode || 'dark';
  const t = brand.modes[m];
  if (!t) throw new Error(`${brand.id} has no ${m} mode`);
  const base = t.color; const over_ = brand.video?.[m] || {};
  const pick = (key) => resolve(base, over_[key] ?? key);
  const min = videoTokens.contrast;
  const dark = m === 'dark';

  const bg = pick('bg');
  const surface = pick('surface');
  const ink = ensureContrast(pick('ink'), bg, min.text);
  const color = {
    bg, surface, ink,
    ink2: ensureContrast(pick('ink-2'), bg, min.large),
    ink3: pick('ink-3'),
    line: pick('line'), lineStrong: pick('line-strong'),
    accent: pick('accent'), onAccent: pick('on-accent'),
    accentText: ensureContrast(pick('accent-text'), bg, min.large),
    accentSoft: pick('accent-soft'),
    inverse: pick('inverse'), onInverse: pick('on-inverse'),
    chart: base.chart,
  };
  // Code: its own panel, a step off the ground so it reads as a block on phones.
  color.codeBg = dark ? surface : pick('surface-2') || surface;
  const syn = { ...SYNTAX_DEFAULT, ...(brand.video?.syntax || {}) };
  color.syntax = Object.fromEntries(Object.entries(syn).map(([k, p]) => [k, ensureContrast((p === 'ink' ? ink : resolve(base, p)) || ink, color.codeBg, k === 'plain' ? min.text : min.syntax)]));
  color.codeHighlight = withAlpha(color.accent, dark ? 0.22 : 0.12);
  // Captions: ink on a near-opaque box, checked against a white AND a black frame behind it.
  const cap = videoTokens.caption;
  const boxBase = dark ? bg : base.inverse;
  color.captionBg = withAlpha(boxBase, cap['box-opacity']);
  const capInk = dark ? ink : base['on-inverse'];
  color.captionInk = ensureContrast(ensureContrast(capInk, over(color.captionBg, '#ffffff'), min.caption), over(color.captionBg, '#000000'), min.caption);

  const fontT = t.font;
  const displayFamily = fontT.display || fontT.dot || fontT.sans;
  const dotMatrix = (videoTokens['dot-matrix-families'] || []).includes(displayFamily);
  const font = {
    display: stack(displayFamily, 'sans-serif'), sans: stack(fontT.sans, 'sans-serif'), mono: stack(fontT.mono, 'monospace'),
    families: { display: displayFamily, sans: fontT.sans, mono: fontT.mono },
  };

  const frame = frameOf(videoTokens, format);
  const tmin = videoTokens['type-min'];
  const type = {};
  for (const [name, v] of Object.entries(videoTokens.type)) {
    if (name.startsWith('$')) continue;
    let size = v.size, lh = v.lineHeight, tracking = v.tracking, weight = v.weight;
    if (v.role === 'display') {
      weight = dotMatrix ? 700 : brand.modes[m].type?.['display-l']?.['font-weight'] ?? 600;
      if (dotMatrix) { size = Math.max(size, tmin['dot-matrix']); lh = Math.max(lh, 1.1); tracking = 0; }
    }
    type[name] = {
      fontFamily: font[v.role], fontSize: Math.round(size * frame.s), lineHeight: lh,
      fontWeight: weight, letterSpacing: `${tracking}em`,
      ...(v.uppercase ? { textTransform: 'uppercase' } : {}),
      ...(v.tabular ? { fontVariantNumeric: 'tabular-nums' } : {}),
    };
  }

  return {
    brand: brand.id, brandName: brand.name, mode: m, dark, motif: brand.video?.motif || 'none',
    frame, safe: safeRects(videoTokens, frame), color, font, type, dotMatrix,
    radius: { sm: Math.round(8 * frame.s), md: Math.round(16 * frame.s), lg: Math.round(28 * frame.s) },
    px: (n) => Math.round(n * frame.s),
    tokens: videoTokens,
  };
}

/** Every contrast pair the kit relies on, for tests and the report. */
export function contrastPairs(theme) {
  const c = theme.color; const min = theme.tokens.contrast;
  const pairs = [
    ['ink / bg', c.ink, c.bg, min.text], ['ink-2 / bg', c.ink2, c.bg, min.large],
    ['accent-text / bg', c.accentText, c.bg, min.large], ['on-accent / accent', c.onAccent, c.accent, min.large],
    ['ink / surface', c.ink, c.surface, min.large],
    ['caption on white', c.captionInk, over(c.captionBg, '#ffffff'), min.caption],
    ['caption on black', c.captionInk, over(c.captionBg, '#000000'), min.caption],
  ];
  for (const [k, v] of Object.entries(c.syntax)) pairs.push([`syntax.${k} / code`, v, c.codeBg, k === 'plain' ? min.text : min.syntax]);
  return pairs.map(([name, fg, bg, need]) => ({ name, fg, bg, need, ratio: Math.round(contrast(fg, bg) * 100) / 100 }));
}
