// Grounds keep the brand core: a ground may only change background keys (GROUND_KEYS), plus text and signal keys on
// the full-red `accent` ground. Readable on every ground. Run: node --test test/grounds.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import tokens from '../src/video-core/tokens.ts';
import { grounds, GROUND_KEYS, ACCENT_GROUND_KEYS, GROUND_NAMES, resolveGround, groundMode } from '../src/video-core/grounds.ts';
import { buildTheme } from '../src/video-core/theme.ts';
import { contrast } from '../src/core/color.js';

test('grounds only change background keys (brand core stays fixed)', () => {
  for (const name of GROUND_NAMES) {
    const allowed = new Set<string>([...GROUND_KEYS, ...(name === 'accent' ? ACCENT_GROUND_KEYS : [])]);
    const cs = (grounds[name] as { colors?: Record<string, string> }).colors ?? {};
    for (const k of Object.keys(cs)) assert.ok(allowed.has(k), `ground ${name} changes core colour "${k}"`);
  }
});

test('every ground is readable: ink, ink2, accent text, on-accent', () => {
  for (const name of GROUND_NAMES) {
    const c = resolveGround(name).colors;
    const inkMin = name === 'accent' ? 4.5 : 7; // white on the red field
    assert.ok(contrast(c.ink, c.bg) >= inkMin, `${name} ink ${contrast(c.ink, c.bg).toFixed(2)}`);
    assert.ok(contrast(c.ink2, c.bg) >= (name === 'accent' ? 3 : 4.5), `${name} ink2 ${contrast(c.ink2, c.bg).toFixed(2)}`);
    assert.ok(contrast(c.accentText, c.bg) >= 3, `${name} accentText ${contrast(c.accentText, c.bg).toFixed(2)}`);
    assert.ok(contrast(c.onAccent, c.accent) >= 3, `${name} onAccent`);
  }
});

test('the red is the same red everywhere it is the signal', () => {
  for (const name of GROUND_NAMES) if (name !== 'accent') assert.equal(resolveGround(name).colors.accent, tokens.color.light.accent, name);
  assert.equal(grounds.accent.colors.bg, tokens.color.light.accent, 'accent ground = the brand red');
});

test('theme: ground sets mode, palette and texture; brand colours sit under the ground keys', () => {
  const t = buildTheme({ ground: 'paper' });
  assert.equal(t.mode, 'light'); assert.equal(t.c.bg, '#EFEBE3'); assert.equal(t.texture, 'dots'); assert.equal(t.ground, 'paper');
  const b = buildTheme({ ground: 'blueprint', colors: { accent: '#123456', bg: '#000000' } });
  assert.equal(b.mode, 'dark'); assert.equal(b.c.accent, '#123456'); assert.equal(b.c.bg, '#14171C'); assert.equal(b.texture, 'grid');
  const plain = buildTheme({ mode: 'dark' });
  assert.equal(plain.ground, undefined); assert.equal(plain.c.bg, tokens.color.dark.bg); assert.equal(plain.texture, 'dots');
  assert.equal(groundMode('deep'), 'dark'); assert.equal(groundMode('nope'), undefined);
});

test('every ground has a use-when line for the visuals skill', () => {
  for (const name of GROUND_NAMES) assert.ok((grounds[name] as { use: string }).use.length > 20, name);
});
