// Style library: every catalog scene has a component and every component has a catalog entry, ids are unique, each
// style has 2 scenes and a Look. Components live in .tsx (node can't import them), so their keys are read from source.
// Run: node --test test/styles.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCENE_CATALOG } from '../src/video-core/styles/catalog.ts';

const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../src/video-core/styles');
const sources = readdirSync(dir).filter((f) => f.endsWith('.tsx') && f !== 'shared.tsx').map((f) => readFileSync(join(dir, f), 'utf8'));
const componentKeys = sources.flatMap((s) => [...s.matchAll(/^\s+'([a-z0-9-]+\/[a-z0-9-]+)': [A-Z]\w+,$/gm)].map((m) => m[1]));
const lookIds = sources.flatMap((s) => [...s.matchAll(/: Look = \{ id: '([a-z0-9-]+)'/g)].map((m) => m[1]));
const INTENTS = new Set(['establish', 'focus', 'reveal', 'context', 'cause', 'compare', 'count', 'punchline', 'breath', 'section']);

test('catalog and components match one to one', () => {
  const keys = SCENE_CATALOG.map((s) => `${s.style}/${s.id}`);
  assert.equal(new Set(keys).size, keys.length, 'duplicate catalog entries');
  assert.deepEqual([...keys].sort(), [...componentKeys].sort());
});

test('every style has a Look and at least two scenes, with known intents', () => {
  const styles = [...new Set(SCENE_CATALOG.map((s) => s.style))];
  assert.deepEqual([...styles].sort(), [...lookIds].sort());
  for (const st of styles) assert.ok(SCENE_CATALOG.filter((s) => s.style === st).length >= 2, st);
  for (const s of SCENE_CATALOG) {
    for (const i of s.intents) assert.ok(INTENTS.has(i), `${s.style}/${s.id}: unknown intent ${i}`);
    assert.ok(s.seconds >= 2.5 && s.seconds <= 8, `${s.style}/${s.id}: ${s.seconds} s`);
  }
});
