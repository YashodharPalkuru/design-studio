// Media treatments keep real images inside the brand: two brand colours, enough range to read, text over them readable.
// Run: node --test test/media.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUND_NAMES, resolveGround } from '../src/video-core/grounds.ts';
import { treatment, TREATMENTS, duotoneTables, greyMatrix, scrimFor } from '../src/video-core/media/treatments.ts';
import { contrast, mix } from '../src/core/color.js';

test('every treatment resolves on every ground; only `none` keeps the original colours', () => {
  for (const g of GROUND_NAMES) {
    const { colors, mode } = resolveGround(g);
    for (const name of TREATMENTS) {
      const d = treatment(name, colors, mode);
      if (name === 'none') { assert.equal(d, null); continue; }
      assert.ok(d && /^#[0-9a-f]{6}$/i.test(d.lo) && /^#[0-9a-f]{6}$/i.test(d.hi), `${g}/${name}`);
      assert.ok(d.use.length > 20, `${name} has a use line`);
    }
  }
});

test('treated images keep tonal range (lo vs hi >= 4.5:1) so detail survives YouTube compression', () => {
  for (const g of GROUND_NAMES) {
    const { colors, mode } = resolveGround(g);
    for (const name of TREATMENTS.filter((n) => n !== 'none')) {
      const d = treatment(name, colors, mode)!;
      const r = contrast(d.lo, d.hi);
      assert.ok(r >= 4.5, `${g}/${name} range ${r.toFixed(2)}`);
    }
  }
});

test('accent treatment uses the brand red', () => {
  const { colors, mode } = resolveGround('paper');
  const d = treatment('accent', colors, mode)!;
  assert.equal(d.lo, mix(colors.accent, '#000000', 0.35));
});

test('duotone tables map 0 -> lo and 1 -> hi per channel', () => {
  assert.deepEqual(duotoneTables('#000000', '#FFFFFF'), { r: '0 1', g: '0 1', b: '0 1' });
  assert.deepEqual(duotoneTables('#FF0000', '#0000FF'), { r: '1 0', g: '0 0', b: '0 1' });
});

test('grey matrix: luminance weights, contrast boost keeps mid grey fixed', () => {
  const v = greyMatrix(1).split(' ').map(Number);
  assert.equal(v.length, 20); assert.deepEqual(v.slice(0, 5), [0.213, 0.715, 0.072, 0, 0]);
  const k = greyMatrix(1.2).split(' ').map(Number);
  const mid = (k[0] + k[1] + k[2]) * 0.5 + k[4];
  assert.ok(Math.abs(mid - 0.5) < 0.01, `mid ${mid}`);
});

test('scrim keeps ink 4.5:1 over the worst end of the image', () => {
  for (const g of GROUND_NAMES) {
    const { colors, mode } = resolveGround(g);
    for (const name of TREATMENTS) {
      const d = treatment(name, colors, mode);
      const s = scrimFor(d, colors, mode);
      const worst = d ? (contrast(colors.ink, d.hi) < contrast(colors.ink, d.lo) ? d.hi : d.lo) : (mode === 'dark' ? '#FFFFFF' : '#000000');
      assert.ok(contrast(colors.ink, mix(worst, s.color, s.opacity)) >= 4.5, `${g}/${name} scrim ${s.opacity}`);
    }
  }
});
