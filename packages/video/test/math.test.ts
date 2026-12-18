import { test } from 'node:test';
import assert from 'node:assert/strict';
import { texToFormula, parseTransform } from '../src/video-math/tex.ts';
import { matchGlyphs } from '../src/video-math/match.ts';
import { smooth, thereAndBack, rushInto, rushFrom } from '../src/video-math/rate.ts';
import { cameraAt } from '../src/video-math/camera-math.ts';
import { plotPath, axesMap } from '../src/video-math/plot.ts';
import { VAR_COLORS } from '../src/video-math/colors.ts';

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

import { align, morphPoints, resample, shapePath, SHAPES } from '../src/video-math/morph.ts';
import { applyMat, det, matAt } from '../src/video-math/linear.ts';
import { checkExpr, fillReadout, fnOf } from '../src/video-math/expr.ts';
import { bracePath } from '../src/video-math/marks-math.ts';
import { Story } from '../src/showcase/storyboard/schema.ts';
import { readFileSync } from 'node:fs';

test('every shape resamples to N points and morph ends on the target', () => {
  for (const s of SHAPES) assert.equal(resample(shapePath(s, 100), 64).length, 64);
  const a = resample(shapePath('circle', 100), 64); const b = align(a, resample(shapePath('square', 100), 64));
  assert.deepEqual(morphPoints(a, b, 0), a); assert.deepEqual(morphPoints(a, b, 1), b);
  // aligned start is the nearest point, not an arbitrary one
  assert.ok(Math.hypot(a[0].x - b[0].x, a[0].y - b[0].y) < 30);
});

test('linear maps: steps compose by lerp, determinant', () => {
  assert.deepEqual(applyMat([1, 1, 0, 1], 0, 1), { x: 1, y: 1 });
  assert.equal(det([2, 1, 0, 1.5]), 3);
  const steps = [{ m: [1, 1, 0, 1] as [number, number, number, number], start: 0, dur: 10 }];
  assert.deepEqual(matAt(5, steps, (t) => t), [1, 0.5, 0, 1]);
});

test('formulas from text, readouts', () => {
  assert.equal(fnOf('2*x + 3')(4), 11);
  assert.ok(Math.abs(fnOf('sin(x)/x')(1e-6) - 1) < 1e-6);
  assert.equal(checkExpr('2*x +'), checkExpr('2*x +')); assert.ok(checkExpr('2*x +'));
  assert.equal(checkExpr('x^2'), null);
  assert.equal(fillReadout('x = {x}, y = {y}', { x: 4, y: 3.14159 }), 'x = 4, y = 3.14');
});

test('brace tip sits at the middle, pushed to the left of from -> to', () => {
  const b = bracePath({ x: 0, y: 0 }, { x: 100, y: 0 }, 20);
  assert.ok(Math.abs(b.tip.x - 50) < 1e-9 && Math.abs(b.tip.y + 20) < 1e-9);
});

test('maths demo storyboard validates; bad formula is caught', () => {
  const story = JSON.parse(readFileSync(new URL('../src/showcase/stories/math.json', import.meta.url), 'utf8'));
  assert.ok(Story.safeParse(story).success);
  const bad = structuredClone(story); bad.scenes[1].props.plots[0].fn = '2*x +';
  assert.equal(Story.safeParse(bad).success, false);
});

test('maths 3D demo storyboard (π ticks, warp, surface, physics) validates; bad xy formula is caught', () => {
  const story = JSON.parse(readFileSync(new URL('../src/showcase/stories/math-3d.json', import.meta.url), 'utf8'));
  const r = Story.safeParse(story); assert.ok(r.success, r.success ? '' : JSON.stringify(r.error.issues.slice(0, 3)));
  const bad = structuredClone(story); bad.scenes[1].props.steps[1].fx = 'x + sin(';
  assert.equal(Story.safeParse(bad).success, false);
});

import { axisTicks, piTex, stepTicks } from '../src/video-math/plot.ts';
import { warpAt, matMap, warpPoints } from '../src/video-math/warp.ts';
import { fn2Of, checkExpr2 } from '../src/video-math/expr.ts';

test('π ticks: labels reduce and land on multiples of π/2', () => {
  assert.equal(piTex(1, 1), '\\pi'); assert.equal(piTex(2, 2), '\\pi'); assert.equal(piTex(3, 2), '\\frac{3\\pi}{2}'); assert.equal(piTex(-1, 4), '-\\frac{\\pi}{4}'); assert.equal(piTex(0, 3), '0');
  const t = axisTicks(0, 4 * Math.PI, 'pi', () => []);
  assert.deepEqual(t.map((k) => k.tex), ['0', '\\pi', '2\\pi', '3\\pi', '4\\pi'], 'the end of a 0..4π axis gets its tick despite float error');
  assert.equal(axisTicks(-Math.PI, Math.PI, 'pi/2', () => []).length, 5);
  assert.deepEqual(stepTicks(-1, 1, 0.5), [-1, -0.5, 0, 0.5, 1]);
  assert.deepEqual(axisTicks(0, 10, undefined, () => [0, 5, 10]).map((k) => k.tex), ['0', '5', '10'], 'no step keeps round-number ticks');
});

test('warp: steps are absolute maps blended in order', () => {
  const shear = matMap([1, 1, 0, 1]); const w = (x: number, y: number): [number, number] => [x + Math.sin(y), y];
  const steps = [{ map: shear, start: 0, dur: 10 }, { map: w, start: 20, dur: 10 }];
  const lin = (u: number) => u;
  assert.deepEqual(warpAt(-1, steps, lin)(1, 1), [1, 1], 'before: identity');
  assert.deepEqual(warpAt(5, steps, lin)(1, 1), [1.5, 1], 'half way to the shear');
  assert.deepEqual(warpAt(15, steps, lin)(1, 1), [2, 1], 'held at the shear');
  const end = warpAt(30, steps, lin)(1, 2); assert.ok(Math.abs(end[0] - (1 + Math.sin(2))) < 1e-12, 'second step maps the ORIGINAL point');
  assert.equal(warpPoints((k) => [k, 0], (x, y) => [x, y], { cx: 100, cy: 50, unit: 10 }, 2), '100.0,50.0 105.0,50.0 110.0,50.0', 'y up into px');
});

test('formulas in x and y', () => {
  assert.equal(fn2Of('x + sin(y)')(1, 0), 1); assert.equal(fn2Of('x*y/4')(2, 2), 1);
  assert.equal(checkExpr2('x + y'), null); assert.match(checkExpr2('x +') ?? '', /x \+/);
});
