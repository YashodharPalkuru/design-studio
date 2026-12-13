// Generic API of @studio/video-core: brand colour override and deprecated aliases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTheme } from '../src/video-core/theme.ts';
import tokens from '../src/video-core/tokens.ts';

test('buildTheme: colors override the ground palette, the rest stays', () => {
  const t = buildTheme({ ground: 'ink', colors: { bg: '#000000', ink: '#FFFFFF' } });
  assert.equal(t.c.bg, '#000000');
  assert.equal(t.c.ink, '#FFFFFF');
  assert.equal(t.c.accent, tokens.color.dark.accent);
  assert.equal(buildTheme({ ground: 'ink' }).c.bg, tokens.color.dark.bg);
});

test('0.2: Bit* aliases and avatar tokens are gone', async () => {
  const t = await import('../src/video-core/theme.ts'); const tok = await import('../src/video-core/tokens.ts');
  assert.equal((t as any).buildBitTheme, undefined);
  assert.equal((tok.tokens as any).avatar, undefined);
});

test('any language code: unknown languages use Latin (en) metrics', async () => {
  const { fontStacks } = await import('../src/video-core/theme.ts');
  const { scriptLang } = await import('../src/video-core/tokens.ts');
  assert.equal(scriptLang('es'), 'en'); assert.equal(scriptLang('pt-BR'), 'en'); assert.equal(scriptLang('te'), 'te');
  const es = buildTheme({ lang: 'es' }), en = buildTheme({ lang: 'en' });
  assert.deepEqual(es.text('h1'), en.text('h1'));
  assert.equal(fontStacks('es').sans, fontStacks('en').sans);
  assert.ok(fontStacks('hi').sans.includes('Devanagari'));
});

// 0.2: neutral defaults with channel overrides (fonts, currency, maps). Defaults must stay byte-identical.
import { fontStacks } from '../src/video-core/theme.ts';
import { formatNumber, defaultSystem } from '../src/video-core/data-viz/format.ts';
import { convertValue, rateLine } from '../src/video-core/data-viz/money.ts';
import { MAPS, registerMap } from '../src/video-core/maps/index.ts';
import { FONT_DIR } from '../src/video-core/fonts.ts';

test('fonts: families override sans/mono/number/script; defaults unchanged', () => {
  assert.equal(fontStacks('en').sans, "'Inter', sans-serif");
  assert.equal(fontStacks('te').sans, "'Inter', 'Noto Sans Telugu', sans-serif");
  const f = fontStacks('ta', { sans: 'Lexend', number: 'Lexend', script: { ta: 'Noto Sans Tamil' } });
  assert.equal(f.sans, "'Lexend', 'Noto Sans Tamil', sans-serif");
  assert.ok(f.number.startsWith("'Lexend'"));
  assert.equal(buildTheme({ fonts: { mono: 'IBM Plex Mono' } }).font.mono, "'IBM Plex Mono', monospace");
  assert.equal(FONT_DIR, 'fonts/video-core');
});

test('money: any ISO currency; INR/USD output unchanged; grouping by language', () => {
  assert.equal(formatNumber(1234567, { currency: 'INR' }), '₹12,34,567');
  assert.equal(formatNumber(1234567, { currency: 'USD' }), '$1,234,567');
  assert.equal(formatNumber(1234567, { currency: 'EUR' }), '€1,234,567');
  assert.equal(formatNumber(1500, { currency: 'CHF' }), 'CHF 1,500');
  assert.equal(defaultSystem('hi'), 'indian');
  assert.equal(defaultSystem('es'), 'western');
  // Unit words exist for en/hi/te only; other languages fall back to English words (locale packs: 0.3).
  assert.equal(formatNumber(4.2e9, { lang: 'es', compact: true }), '4.2 billion');
  assert.equal(convertValue(10, 'USD', 'INR', { value: 92.74 }), 927.4);
  assert.equal(convertValue(927.4, 'INR', 'USD', { value: 92.74 }), 10);
  assert.equal(convertValue(10, 'EUR', 'GBP', { value: 0.85, base: 'EUR' }), 8.5);
  assert.throws(() => convertValue(10, 'EUR', 'GBP', { value: 0.85 }));
  assert.equal(rateLine('USD', 'INR', 'en', { value: 92.74, asOf: '10 Dec 2026', source: 'Wise' }), '$1 = ₹92.74 · 10 Dec 2026 · Wise');
  assert.equal(rateLine('EUR', 'GBP', 'en', { value: 0.85, asOf: '1 Jan', base: 'EUR' }), '€1 = £0.85 · 1 Jan');
});

test('maps: india + us built in; registerMap adds one', () => {
  assert.deepEqual(Object.keys(MAPS).sort(), ['india', 'us']);
  registerMap({ ...MAPS.us, id: 'test-map' });
  assert.equal(MAPS['test-map'].regions.length, MAPS.us.regions.length);
  delete MAPS['test-map'];
});

test('script registry: built-ins unchanged, new scripts register, unknown codes fall back to Latin', async () => {
  const { scriptOf, scriptLang, registerScript, script } = await import('../src/video-core/tokens.ts');
  const { buildTheme } = await import('../src/video-core/theme.ts');
  assert.equal(scriptOf('hi').scale, script.hi.scale);
  assert.equal(scriptOf('te').family, 'Noto Sans Telugu');
  assert.equal(scriptLang('es'), 'en');
  assert.equal(buildTheme({ lang: 'es' }).latin, true);
  assert.equal(buildTheme({ lang: 'hi' }).latin, false);
  registerScript('ta', { family: 'Noto Sans Tamil', latin: false, scale: 0.88, lineHeight: 1.5, bodyLineHeight: 1.6, advance: 0.8, maxCps: 13 });
  assert.equal(scriptLang('ta'), 'ta');
  assert.equal(scriptLang('ta-IN'), 'ta');
  const t = buildTheme({ lang: 'ta' });
  assert.equal(t.latin, false);
  assert.match(t.font.sans, /Noto Sans Tamil/);
  assert.equal(scriptOf('ta').upper, false);
  assert.equal(t.text('h1').fontSize, Math.round(buildTheme({ lang: 'en' }).text('h1').fontSize as number * 0.88 * 100) / 100);
});

test('registerIcons: channel icons join the kit; kit names are protected; wide boxes keep their ratio', async () => {
  const { registerIcons, getIcon, iconNames, iconSvg, ICON_NAMES } = await import('../src/video-core/icons/library.ts');
  registerIcons({ kettleTest: { parts: ['M 12 40 H 36 L 33 18 H 15 Z', '!M 19 32 H 29', 'd 24 9'] }, flowTest: { kind: 'diagram', box: [480, 270], parts: ['r 20 20 100 60 8', 'M 120 50 H 300'] } });
  assert.deepEqual(getIcon('kettleTest')!.box, [48, 48]);
  assert.ok(iconNames().includes('kettleTest') && iconNames().length === ICON_NAMES.length + 2);
  assert.match(iconSvg('flowTest', { size: 480 }), /viewBox="0 0 480 270" width="480" height="270"/);
  assert.throws(() => registerIcons({ gear: { parts: ['c 24 24 10'] } }), /kit icon/);
  assert.throws(() => registerIcons({ badTest: { parts: ['x 1 2'] } }), /not understood/);
  assert.equal(getIcon('constructor'), undefined);
  registerIcons({ gear: { parts: ['c 24 24 10'] } }, { override: true });
  assert.deepEqual(getIcon('gear')!.parts, ['c 24 24 10']);
});

test('vertical safe area: below the Shorts top zone, above the burned-in caption band', async () => {
  const { captionBox, captionPalette } = await import('../src/video-core/captions/style.ts');
  for (const [w, h] of [[1080, 1920], [720, 1280]]) {
    const s = buildTheme({ width: w, height: h }).safe; const cap = captionBox('vertical', w, h);
    assert.ok(s.y >= h * 0.15, `top ${s.y} clears the top 15%`);
    assert.ok(s.y + s.h <= cap.bottom - (76 * 1.25 * 2) * (w / 1080), 'content ends above two caption lines');
    assert.ok(s.x >= w * 0.09 && s.x + s.w <= w - w * 0.09, 'sides 9%');
  }
  assert.deepEqual(buildTheme({}).safe, { x: tokens.grid.margin, y: 96, w: 1920 - 2 * tokens.grid.margin, h: 1080 - 192 }, 'landscape unchanged');
  assert.equal(captionPalette('light', { accent: '#1F7A8C' }).pill, '#1F7A8C', 'brand accent on the karaoke pill');
  assert.equal(captionPalette('light').pill, tokens.color.light.accent);
});
