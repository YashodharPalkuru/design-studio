// Generic API of @studio/video-core: brand colour override and deprecated aliases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTheme, buildBitTheme } from '../src/video-core/theme.ts';
import tokens from '../src/video-core/tokens.ts';

test('buildTheme: colors override the mode palette, the rest stays', () => {
  const t = buildTheme({ mode: 'dark', colors: { bg: '#000000', ink: '#FFFFFF' } });
  assert.equal(t.c.bg, '#000000');
  assert.equal(t.c.ink, '#FFFFFF');
  assert.equal(t.c.accent, tokens.color.dark.accent);
  assert.equal(buildTheme({ mode: 'dark' }).c.bg, tokens.color.dark.bg);
});

test('deprecated alias buildBitTheme is buildTheme', () => { assert.equal(buildBitTheme, buildTheme); });

test('any language code: unknown languages use Latin (en) metrics', async () => {
  const { fontStacks } = await import('../src/video-core/theme.ts');
  const { scriptLang } = await import('../src/video-core/tokens.ts');
  assert.equal(scriptLang('es'), 'en'); assert.equal(scriptLang('pt-BR'), 'en'); assert.equal(scriptLang('te'), 'te');
  const es = buildTheme({ lang: 'es' }), en = buildTheme({ lang: 'en' });
  assert.deepEqual(es.text('h1'), en.text('h1'));
  assert.equal(fontStacks('es').sans, fontStacks('en').sans);
  assert.ok(fontStacks('hi').sans.includes('Devanagari'));
});
