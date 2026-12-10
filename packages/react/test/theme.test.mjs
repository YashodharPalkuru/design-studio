// Theme helper: dark by default, SSR-safe, persists, 'system' follows prefers-color-scheme.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as M from '../src/monodot.js';

test('server render: dark, no window needed', () => {
  const Probe = () => { const t = M.useTheme(); return React.createElement('i', null, t.preference + '/' + t.theme); };
  assert.equal(renderToStaticMarkup(React.createElement(Probe)), '<i>dark/dark</i>');
  assert.equal(M.getThemePreference(), 'dark');
});

test('setTheme writes data-theme and storage; system follows media query', () => {
  const attrs = {}; const store = {}; let light = true;
  globalThis.document = { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } };
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  globalThis.matchMedia = () => ({ matches: light, addEventListener() {}, removeEventListener() {} });
  M.setTheme('light'); assert.equal(attrs['data-theme'], 'light'); assert.equal(store['monodot-theme'], 'light');
  M.setTheme('system'); assert.equal(attrs['data-theme'], 'light');
  light = false; M.setTheme('system'); assert.equal(attrs['data-theme'], 'dark');
  M.setTheme('dark', { persist: false }); assert.equal(store['monodot-theme'], 'system');
  assert.equal(M.getThemePreference(), 'dark');
});

test('themeScript is a valid, self-contained script', () => {
  assert.doesNotThrow(() => new Function(M.themeScript));
  assert.ok(!/<\/script/i.test(M.themeScript));
});
