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
  assert.deepEqual(controlFor(variant).options, ['primary', 'secondary', 'inverse', 'ghost', 'danger', 'success']);
  assert.ok(p.Input.some((x) => x.name === 'hint'), 'FieldProps alias resolved');
  assert.ok(!p.Button.some((x) => x.name === 'type' && x.type === 'string'), 'Omit<> respected');
  assert.ok(p.LineChart.some((x) => x.name === 'series' && !x.optional), 'charts .d.ts + generic alias');
  assert.ok(Object.keys(p).length >= 50);
});

test('release entry takes the Unreleased notes and leaves an empty Unreleased heading', async () => {
  const { insertEntry } = await import('./lib.mjs');
  const log = '# Changelog\n\nIntro.\n\n## Unreleased\n\n### Fixed (Monodot)\n- Hand note\n\n## 0.6.0 (2026-12-10)\n\n- old\n';
  const out = insertEntry(log, '## 0.7.0 (2026-12-11)', '### Added\n- From changeset\n');
  assert.equal(out, '# Changelog\n\nIntro.\n\n## Unreleased\n\n## 0.7.0 (2026-12-11)\n\n### Added\n- From changeset\n\n### Fixed (Monodot)\n- Hand note\n\n## 0.6.0 (2026-12-10)\n\n- old\n');
  // Same heading in both: one list, changeset lines first.
  const log2 = '# C\n\n## Unreleased\n\n### Added\n- Hand\n\n### Fixed\n- Bug\n\n## 0.1.0 (d)\n';
  assert.equal(insertEntry(log2, '## 0.2.0 (e)', 'Also released: x 1.0.0.\n\n### Added\n- CS a\n- CS b\n\n### Removed\n- Gone\n'),
    '# C\n\n## Unreleased\n\n## 0.2.0 (e)\n\nAlso released: x 1.0.0.\n\n### Removed\n- Gone\n\n### Added\n- CS a\n- CS b\n- Hand\n\n### Fixed\n- Bug\n\n## 0.1.0 (d)\n');
  // Unreleased as the last section, and no Unreleased section at all.
  assert.match(insertEntry('# C\n\n## Unreleased\n\n- x\n', '## 1.0.0 (d)', ''), /## Unreleased\n\n## 1\.0\.0 \(d\)\n\n- x\n\n$/);
  assert.equal(insertEntry('# C\n\n## 0.1.0 (d)\n', '## 0.2.0 (e)', '- y'), '# C\n\n## 0.2.0 (e)\n\n- y\n\n## 0.1.0 (d)\n');
});
