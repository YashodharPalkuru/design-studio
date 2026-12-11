// node --test tools/release/release.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bump, maxBump, sectionOf, readChangesets } from './lib.mjs';
import { readComponentProps, controlFor } from '../../scripts/lib/dts-props.mjs';

test('semver bumps, pre-1.0 rule', () => {
  assert.equal(bump('0.5.0', 'patch'), '0.5.1');
  assert.equal(bump('0.5.3', 'minor'), '0.6.0');
  assert.throws(() => bump('0.5.0', 'major'), /before 1.0/);
  assert.equal(bump('0.9.2', 'major', { graduate: true }), '1.0.0');
  assert.equal(bump('1.2.3', 'major'), '2.0.0');
  assert.equal(maxBump(maxBump(undefined, 'patch'), 'minor'), 'minor');
  assert.equal(maxBump('minor', 'patch'), 'minor');
});

test('summary prefix picks the CHANGELOG section', () => {
  assert.deepEqual(sectionOf('Added: Sparkline max'), ['Added', 'Sparkline max']);
  assert.deepEqual(sectionOf('breaking: drop prop'), ['Breaking', 'drop prop']);
  assert.deepEqual(sectionOf('Tweak spacing'), ['Changed', 'Tweak spacing']);
});

test('changeset parsing rejects unknown packages and bad bumps', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cs-'));
  writeFileSync(join(dir, 'a.md'), '---\n"@studio/monodot-react": minor\n---\n\nAdded: x\n');
  assert.deepEqual(readChangesets(dir)[0].bumps, { '@studio/monodot-react': 'minor' });
  const bad = mkdtempSync(join(tmpdir(), 'cs-')); mkdirSync(bad, { recursive: true });
  writeFileSync(join(bad, 'b.md'), '---\n"@studio/nope": minor\n---\n\nx\n');
  assert.throws(() => readChangesets(bad), /unknown package/);
  writeFileSync(join(bad, 'b.md'), '---\n"@studio/monodot-react": huge\n---\n\nx\n');
  assert.throws(() => readChangesets(bad), /bad line/);
});

test('props are read from the .d.ts files', () => {
  const p = readComponentProps();
  const variant = p.Button.find((x) => x.name === 'variant');
  assert.equal(controlFor(variant).kind, 'select');
  assert.deepEqual(controlFor(variant).options, ['primary', 'secondary', 'inverse', 'ghost', 'danger']);
  assert.ok(p.Input.some((x) => x.name === 'hint'), 'FieldProps alias resolved');
  assert.ok(!p.Button.some((x) => x.name === 'type' && x.type === 'string'), 'Omit<> respected');
  assert.ok(p.LineChart.some((x) => x.name === 'series' && !x.optional), 'charts .d.ts + generic alias');
  assert.ok(Object.keys(p).length >= 50);
});
