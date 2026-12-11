import { test } from 'node:test';
import assert from 'node:assert/strict';
import { texToFormula, parseTransform } from '../src/bit/math/tex.ts';
import { matchGlyphs } from '../src/bit/math/match.ts';
import { smooth, thereAndBack, rushInto, rushFrom } from '../src/bit/math/rate.ts';
import { cameraAt } from '../src/bit/math/camera-math.ts';
import { plotPath, axesMap } from '../src/bit/math/plot.ts';
import { VAR_COLORS } from '../src/bit/math/colors.ts';

test('TeX becomes one glyph per character, y down, with token tags', () => {
  const f = texToFormula('2x + 3 = 11');
  assert.equal(f.glyphs.length, 7);
  assert.deepEqual(f.glyphs.map((g) => g.key), ['32', '1D465', '2B', '33', '3D', '31', '31']);
  assert.equal(f.glyphs[1].tex, 'x');
  for (const g of f.glyphs) assert.ok(g.cy < 0, 'glyph centres sit above the baseline (y down)');
  // reading order
  for (let i = 1; i < f.glyphs.length; i++) assert.ok(f.glyphs[i].cx > f.glyphs[i - 1].cx);
});

test('fractions keep a rule glyph', () => {
  assert.ok(texToFormula('x = \\frac{8}{2}').glyphs.some((g) => g.key === 'rule'));
});

test('transform parsing composes translate and scale', () => {
  assert.deepEqual(parseTransform('translate(10,5) scale(2)'), [2, 0, 0, 2, 10, 5]);
  assert.deepEqual(parseTransform('scale(1,-1)'), [1, 0, 0, -1, 0, 0]);
});

test('step matching: shared glyphs move, the rest fade', () => {
  const a = texToFormula('2x = 8').glyphs, b = texToFormula('x = \\frac{8}{2}').glyphs;
  const m = matchGlyphs(a, b);
  assert.equal(m.pairs.length, 4); // 2, x, =, 8 all survive (2 becomes the denominator)
  assert.deepEqual(m.out, []);
  assert.equal(m.in.length, 1); // fraction bar
  const plus = matchGlyphs(texToFormula('a + b').glyphs, texToFormula('a - b').glyphs, { '2B': '2212' });
  assert.equal(plus.pairs.length, 3);
});

test('rate functions hit their ends', () => {
  for (const f of [smooth, rushInto, rushFrom]) { assert.equal(f(0), 0); assert.ok(Math.abs(f(1) - 1) < 1e-9); }
  assert.equal(thereAndBack(0), 0); assert.ok(Math.abs(thereAndBack(0.5) - 1) < 1e-9); assert.ok(Math.abs(thereAndBack(1)) < 1e-9);
});

test('camera holds, then eases to each key; zoom in log space', () => {
  const keys = [{ start: 0, dur: 0, x: 0, y: 0, zoom: 1 }, { start: 10, dur: 10, x: 100, y: 0, zoom: 4 }];
  assert.deepEqual(cameraAt(5, keys), { x: 0, y: 0, zoom: 1 });
  const mid = cameraAt(15, keys); assert.ok(Math.abs(mid.x - 50) < 1e-9); assert.ok(Math.abs(mid.zoom - 2) < 1e-9);
  assert.deepEqual(cameraAt(30, keys), { x: 100, y: 0, zoom: 4 });
});

test('plots map data to px and break on gaps', () => {
  const { ux, uy } = axesMap([0, 10], [0, 10], { x: 0, y: 0, w: 100, h: 100 });
  assert.equal(ux(5), 50); assert.equal(uy(10), 0);
  const d = plotPath((x) => (x === 5 ? NaN : x), 0, 10, ux, uy, 10);
  assert.equal((d.match(/M/g) || []).length, 2);
});

test('variable colours pass 4.5:1 on both grounds', () => {
  const L = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const cr = (a: string, b: string) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const c of Object.values(VAR_COLORS.dark)) assert.ok(cr(c, '#111111') >= 4.5 && cr(c, '#1E1E1E') >= 4.5, c);
  for (const c of Object.values(VAR_COLORS.light)) assert.ok(cr(c, '#F2F2F2') >= 4.5 && cr(c, '#FFFFFF') >= 4.5, c);
});
