// TeX -> flat list of glyph paths, via MathJax 4 (SVG output, no font cache). Pure: runs in Node (tests) and in the Remotion bundle.
// Each glyph keeps its absolute transform so it can move on its own (write-in, step transforms).
import { mathjax } from '@mathjax/src/mjs/mathjax.js';
import { TeX } from '@mathjax/src/mjs/input/tex.js';
import { SVG } from '@mathjax/src/mjs/output/svg.js';
import { liteAdaptor } from '@mathjax/src/mjs/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from '@mathjax/src/mjs/handlers/html.js';
import '@mathjax/src/mjs/input/tex/base/BaseConfiguration.js';
import '@mathjax/src/mjs/input/tex/ams/AmsConfiguration.js';
import { MathJaxNewcmFont } from '@mathjax/mathjax-newcm-font/mjs/svg.js';
import { MathJaxFiraFont } from '@mathjax/mathjax-fira-font/mjs/svg.js';
import { MATH } from './colors.ts';

/** 2D affine matrix [a b c d e f] as in SVG matrix(). */
export type M = [number, number, number, number, number, number];
export type Glyph = {
  /** Path in font units (1000/em). */
  d: string;
  /** Absolute transform, y pointing down, origin at the baseline start. */
  m: M;
  /** Match key: unicode code point of the glyph ('rule' for fraction bars / radicals' bars). */
  key: string;
  /** TeX of the innermost token this glyph came from (e.g. 'x', '11'), for colouring. */
  tex: string;
  /** Centre in font units (for alignment and sorting). */
  cx: number; cy: number;
};
export type Formula = { tex: string; glyphs: Glyph[]; box: { x: number; y: number; w: number; h: number } };

let doc: any = null; let adaptor: any = null;
function jax() {
  if (doc) return doc;
  adaptor = liteAdaptor(); RegisterHTMLHandler(adaptor);
  doc = mathjax.document('', { InputJax: new TeX({ packages: ['base', 'ams'] }), OutputJax: new SVG({ fontCache: 'none', fontData: MATH.font === 'fira' ? MathJaxFiraFont : MathJaxNewcmFont }) });
  return doc;
}

const mul = (p: M, q: M): M => [p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1], p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3], p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5]];
export const apply = (m: M, x: number, y: number) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });

/** Parse an SVG transform attribute (translate / scale / matrix, as MathJax emits). */
export function parseTransform(s: string | null | undefined): M {
  let m: M = [1, 0, 0, 1, 0, 0];
  if (!s) return m;
  for (const [, fn, args] of s.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const n = args.split(/[\s,]+/).filter(Boolean).map(Number);
    if (fn === 'translate') m = mul(m, [1, 0, 0, 1, n[0], n[1] ?? 0]);
    else if (fn === 'scale') m = mul(m, [n[0], 0, 0, n[1] ?? n[0], 0, 0]);
    else if (fn === 'matrix') m = mul(m, n as M);
  }
  return m;
}

/** Rough bounds of a path from its numbers (good enough for glyph centres). */
function pathBounds(d: string) {
  const n = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(Number);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
  return { x0, y0, x1, y1 };
}

const cache = new Map<string, Formula>();
export function texToFormula(tex: string): Formula {
  const hit = cache.get(tex); if (hit) return hit;
  const node = jax().convert(tex, { display: true });
  const glyphs: Glyph[] = [];
  const walk = (el: any, m: M, latex: string) => {
    const kind = adaptor.kind(el);
    if (kind === '#text' || kind === '#comment') return;
    const own = parseTransform(adaptor.getAttribute(el, 'transform'));
    const mm = mul(m, own);
    const lx = adaptor.getAttribute(el, 'data-latex') ?? latex;
    if (kind === 'path') {
      const d = adaptor.getAttribute(el, 'd'); if (!d) return;
      const b = pathBounds(d); const c = apply(mm, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
      glyphs.push({ d, m: mm, key: adaptor.getAttribute(el, 'data-c') ?? 'path', tex: lx, cx: c.x, cy: c.y });
      return;
    }
    if (kind === 'rect') {
      const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((k) => Number(adaptor.getAttribute(el, k) ?? 0));
      const c = apply(mm, x + w / 2, y + h / 2);
      glyphs.push({ d: `M${x} ${y}H${x + w}V${y + h}H${x}Z`, m: mm, key: 'rule', tex: lx, cx: c.x, cy: c.y });
      return;
    }
    for (const ch of adaptor.childNodes(el)) walk(ch, mm, lx);
  };
  const svg = adaptor.firstChild(node);
  const [vx, vy, vw, vh] = (adaptor.getAttribute(svg, 'viewBox') as string).split(/\s+/).map(Number);
  // MathJax flips y with scale(1,-1) on its root <g>; walking from the <svg> keeps that, so glyph y points down.
  for (const ch of adaptor.childNodes(svg)) walk(ch, [1, 0, 0, 1, 0, 0], tex);
  const f: Formula = { tex, glyphs, box: { x: vx, y: vy, w: vw, h: vh } };
  cache.set(tex, f);
  return f;
}

/** SVG transform for a glyph placed at scale k (px per font unit) and offset (dx, dy) px. */
export const placeCss = (m: M, k: number, dx = 0, dy = 0) => `matrix(${m[0] * k},${m[1] * k},${m[2] * k},${m[3] * k},${m[4] * k + dx},${m[5] * k + dy})`;
