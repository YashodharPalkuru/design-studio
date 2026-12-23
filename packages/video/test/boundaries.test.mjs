// The published packages must stay channel-agnostic: checks import edges between the source folders.
// video-core: only itself, src/core helpers and npm packages. video-math, video-geo: themselves, the core's index, npm packages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const imports = (f) => [...readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => relative(src, resolve(dirname(f), m[1])));

test('video-core imports nothing from src/showcase or src/video-math', () => {
  const bad = walk(join(src, 'video-core')).flatMap((f) => imports(f).filter((t) => !t.startsWith('video-core/') && !t.startsWith('core/')).map((t) => `${relative(src, f)} -> ${t}`));
  assert.deepEqual(bad, []);
});

test('video-math reaches the core only through its index', () => {
  const bad = walk(join(src, 'video-math')).flatMap((f) => imports(f).filter((t) => !t.startsWith('video-math/') && t !== 'video-core/index.ts').map((t) => `${relative(src, f)} -> ${t}`));
  assert.deepEqual(bad, []);
});

test('video-geo reaches the core only through its index', () => {
  const bad = walk(join(src, 'video-geo')).flatMap((f) => imports(f).filter((t) => !t.startsWith('video-geo/') && t !== 'video-core/index.ts').map((t) => `${relative(src, f)} -> ${t}`));
  assert.deepEqual(bad, []);
});

test('no channel names in the source, showcase or scripts (channel content lives in the channel repo)', () => {
  const scripts = resolve(src, '../scripts');
  const hits = [...walk(src), ...walk(scripts)]
    .filter((f) => /\.(tsx?|jsx?|mjs|py|json)$/.test(f) && /Bit Explorer|@BitExplorer|bitexplorer|src\/bit\/|\bbit:[a-z]/i.test(readFileSync(f, 'utf8'))).map((f) => relative(src, f));
  assert.deepEqual(hits, []);
});

test('no first-channel topic content, owner name or reference channels in the published sources', () => {
  const TOPIC = /\bgps\b|constellation|trilateration|\byash\b|burgundy|bit visual/i;
  const hits = ['video-core', 'video-geo', 'video-math'].flatMap((d) => walk(join(src, d)))
    .filter((f) => /\.(tsx?|jsx?|mjs|json)$/.test(f) && TOPIC.test(readFileSync(f, 'utf8')))
    .map((f) => `${relative(src, f)}: ${readFileSync(f, 'utf8').match(TOPIC)[0]}`);
  assert.deepEqual(hits, []);
});

test('scripts bundle through scripts/bundle.mjs, which clears its copy of public/ when the run ends', () => {
  const scripts = resolve(src, '../scripts');
  const bad = readdirSync(scripts).filter((f) => f.endsWith('.mjs') && f !== 'bundle.mjs' && readFileSync(join(scripts, f), 'utf8').includes('@remotion/bundler'));
  assert.deepEqual(bad, []);
});
