// Grounds keep the brand core: a ground may only change background keys (GROUND_KEYS), plus text and signal keys on
// the full-red `accent` ground. Readable on every ground. Run: node --test test/grounds.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import tokens from '../src/video-core/tokens.ts';
import { grounds, GROUND_KEYS, ACCENT_GROUND_KEYS, GROUND_NAMES, resolveGround, groundMode, cardGround } from '../src/video-core/grounds.ts';
import { buildTheme } from '../src/video-core/theme.ts';
import { contrast, parseHex, toHex } from '../src/core/color.js';

test('grounds only change background keys (brand core stays fixed)', () => {
  for (const name of GROUND_NAMES) {
    const allowed = new Set<string>([...GROUND_KEYS, ...(name === 'accent' ? ACCENT_GROUND_KEYS : [])]);
    const cs = (grounds[name] as { colors?: Record<string, string> }).colors ?? {};
    for (const k of Object.keys(cs)) assert.ok(allowed.has(k), `ground ${name} changes core colour "${k}"`);
  }
});

// Video bars (docs/brand-core.md): a 1080p frame on a phone shrinks a 44 px label to ~16 pt, so text is held to the
// normal-text bar (4.5:1), not WCAG's large-text 3:1. Checked on bg, surface and surface2: text sits on all three.
// The full-red `accent` ground cannot reach 4.5 for black (max 4.0), so its signal and ink3 get 3.5.
const LAYERS = ['bg', 'surface', 'surface2'] as const;
const BARS: Record<string, [normal: number, accentGround: number]> = {
  ink: [7, 4.5], ink2: [4.5, 4.5], ink3: [4.5, 3.5], accentText: [4.5, 3.5], accent: [3, 3.5], lineStrong: [3, 3],
};
// surface2 is for small chips; text there gets a little slack.
// The red fill on dark chips (#262626, a Monodot primitive) is 2.9:1; its hue carries the rest, so 2.8 there.
const SURFACE2_SLACK: Record<string, number> = { ink3: 0.5, accentText: 0.5, accent: 0.2 };

test('every ground is readable on every layer (video bars)', () => {
  const fails: string[] = [];
  for (const name of GROUND_NAMES) {
    const c = resolveGround(name).colors as Record<string, string>;
    for (const [key, [normal, onRed]] of Object.entries(BARS)) for (const layer of LAYERS) {
      const bar = (name === 'accent' ? onRed : normal) - (layer === 'surface2' ? SURFACE2_SLACK[key] ?? 0 : 0);
      const r = contrast(c[key], c[layer]);
      if (r < bar) fails.push(`${name} ${key} on ${layer} ${r.toFixed(2)} < ${bar}`);
    }
    if (contrast(c.onAccent, c.accent) < 4.5) fails.push(`${name} onAccent on accent ${contrast(c.onAccent, c.accent).toFixed(2)}`);
  }
  assert.deepEqual(fails, []);
});

test('textures stay quiet: dots visible but never compete with text', () => {
  for (const name of GROUND_NAMES) {
    const c = resolveGround(name).colors;
    const m = c.dot.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
    assert.ok(m, `${name} dot is rgba`);
    const a = +m[4]; const bg = parseHex(c.bg);
    const over = toHex({ r: (+m[1] / 255) * a + bg.r * (1 - a), g: (+m[2] / 255) * a + bg.g * (1 - a), b: (+m[3] / 255) * a + bg.b * (1 - a) });
    const r = contrast(over, c.bg);
    assert.ok(r >= 1.15 && r <= 1.45, `${name} dot ${r.toFixed(2)} outside 1.15-1.45`);
  }
});

test('the red is the same red everywhere it is the signal', () => {
  for (const name of GROUND_NAMES) if (name !== 'accent') assert.equal(resolveGround(name).colors.accent, tokens.color.light.accent, name);
  assert.equal(grounds.accent.colors.bg, tokens.color.light.accent, 'accent ground = the brand red');
});

test('theme: ground sets mode, palette and texture; brand colours sit under the ground keys', () => {
  const t = buildTheme({ ground: 'paper' });
  assert.equal(t.mode, 'light'); assert.equal(t.c.bg, '#F8EFDC'); assert.equal(t.texture, 'dots'); assert.equal(t.ground, 'paper');
  const b = buildTheme({ ground: 'blueprint', colors: { accent: '#123456', bg: '#000000' } });
  assert.equal(b.mode, 'dark'); assert.equal(b.c.accent, '#123456'); assert.equal(b.c.bg, '#0E1A2B'); assert.equal(b.texture, 'grid');
  // No light/dark mode: without a ground the theme is the light ground; ink is the dark palette.
  const plain = buildTheme({});
  assert.equal(plain.ground, 'light'); assert.equal(plain.mode, 'light'); assert.equal(plain.c.bg, tokens.color.light.bg); assert.equal(plain.texture, 'dots');
  assert.equal(buildTheme({ ground: 'ink' }).c.bg, tokens.color.dark.bg);
  assert.equal(groundMode('deep'), 'dark'); assert.equal(groundMode('nope'), undefined);
});

test('every ground has a use-when line for the visuals skill', () => {
  for (const name of GROUND_NAMES) assert.ok((grounds[name] as { use: string }).use.length > 20, name);
});

test('cards: the red field gets white cards with dark text; other grounds keep their own', () => {
  assert.equal(cardGround('accent'), 'light');
  const card = resolveGround(cardGround('accent')).colors;
  assert.equal(card.surface, '#FFFFFF');
  assert.ok(contrast(card.ink, card.surface) >= 7 && contrast(card.accentText, card.surface) >= 4.5);
  for (const name of GROUND_NAMES) if (name !== 'accent') assert.equal(cardGround(name), name);
});

test('aliases: dark is ink (one look, one name in sheets and the variety gate)', () => {
  assert.ok(!GROUND_NAMES.includes('dark' as never));
  assert.deepEqual(resolveGround('dark').colors, resolveGround('ink').colors);
  assert.equal(groundMode('dark'), 'dark');
  assert.equal(buildTheme({ ground: 'dark' }).c.bg, resolveGround('ink').colors.bg);
});
