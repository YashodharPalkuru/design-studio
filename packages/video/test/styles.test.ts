// Style library: every catalog scene has a component and every component has a catalog entry, ids are unique, each
// style has 2 scenes and a Look. Components live in .tsx (node can't import them), so their keys are read from source
// (a key may wrap its component, as in `withArt(Scene)`).
// Run: node --test test/styles.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCENE_CATALOG } from '../src/video-core/styles/catalog.ts';

const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../src/video-core/styles');
const sources = readdirSync(dir).filter((f) => f.endsWith('.tsx') && f !== 'shared.tsx').map((f) => readFileSync(join(dir, f), 'utf8'));
const componentKeys = sources.flatMap((s) => [...s.matchAll(/^\s+'([a-z0-9-]+\/[a-z0-9-]+)': (?:\w+\()?[A-Z]\w+\)?,$/gm)].map((m) => m[1]));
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

test('every style has a finish, and scene hits fall inside the scene', async () => {
  const finish = readFileSync(join(dir, 'finish.tsx'), 'utf8');
  for (const id of lookIds) assert.ok(new RegExp(`^  '${id}': \\{`, 'm').test(finish), `${id}: no finish`);
  for (const s of SCENE_CATALOG) for (const h of s.hits ?? []) assert.ok(h >= 0 && h < s.seconds, `${s.style}/${s.id}: hit ${h}`);
});

test('a sequence overlaps shots by their join and lists its sound cues in order', async () => {
  const { shotStarts, sequenceCues } = await import('../src/video-core/styles/timing.ts');
  const shots = [{ scene: 'circuit-flow/chip-zoom', seconds: 5, join: 'push' as const }, { scene: 'chart-story/bar-build', seconds: 4, join: 'cut' as const }, { scene: 'word-flash/word-cuts', seconds: 3 }];
  const { starts, total } = shotStarts(shots);
  assert.deepEqual(starts.map((x) => +x.toFixed(2)), [0, 4.3, 8.3]);
  assert.equal(+total.toFixed(2), 11.3);
  const cues = sequenceCues(shots);
  assert.ok(cues.some((c) => c.kind === 'whoosh' && Math.abs(c.t - 4.3) < 1e-6));
  assert.ok(cues.some((c) => c.kind === 'impact' && Math.abs(c.t - 8.3) < 1e-6));
  assert.deepEqual(cues.map((c) => c.t), [...cues.map((c) => c.t)].sort((a, b) => a - b));
});

test('renamed library styles still resolve', async () => {
  const { STYLE_ALIASES } = await import('../src/video-core/styles/catalog.ts');
  for (const [old, now] of Object.entries(STYLE_ALIASES)) { assert.ok(lookIds.includes(now), `${old} -> ${now}`); assert.ok(!lookIds.includes(old), old); }
});

test('song scenes: every note gets a petal, and the picture reads the same at a cut as inside a phrase', async () => {
  const { DEMO_SONG, notesIn, petals, scoreOf, TELUGU, ENGLISH } = await import('../src/video-core/styles/song-notes.ts');
  for (const n of [0, 1, 8, 9, 17, 40]) {
    const p = petals(n); assert.equal(p.length, n);
    for (const x of p) assert.ok(x.k < x.of && x.of <= 12);
    assert.equal(new Set(p.map((x) => `${x.ring}/${x.k}`)).size, n);
  }
  const sc = scoreOf(DEMO_SONG), first = DEMO_SONG.notes[0];
  assert.equal(sc.at(first.t - 0.1), -1); assert.equal(sc.at(first.t), 0); assert.equal(sc.at(99), DEMO_SONG.notes.length - 1);
  assert.ok(Math.abs(sc.pitch(4.5) - 12) < 0.4, 'the high Sa'); assert.equal(scoreOf({ notes: [], rate: 30, line: [], loud: [] }).pitch(1), 0);
  // a cut between two notes gives each to one scene; a note held across the cut is in both
  assert.equal(notesIn(DEMO_SONG.notes, 0, 1.9).length + notesIn(DEMO_SONG.notes, 1.9, 99).length, DEMO_SONG.notes.length);
  assert.equal(notesIn(DEMO_SONG.notes, 4.5, 99)[0].semi, 12);
  assert.deepEqual(Object.keys(TELUGU), Object.keys(ENGLISH));
});

test('song notes: the part on screen, the row of notes shown and the steps of a raga', async () => {
  const { DEMO_LESSON, partAt, rowAt, stepsOf } = await import('../src/video-core/styles/song-notes.ts');
  for (const [name, song] of Object.entries(DEMO_LESSON)) {
    for (const [i, p] of (song.parts ?? []).entries()) {
      assert.equal(partAt(song, (p.from + p.to) / 2), i, `${name}: part ${i}`);
      const [a, b] = rowAt(song, (p.from + p.to) / 2, 8);
      assert.ok(a >= p.notes[0] && b <= p.notes[1] && b - a <= 8, `${name}: a row stays inside its part`);
    }
    const steps = stepsOf(song.notes);
    assert.ok(steps.length > 1, name);
  }
});
