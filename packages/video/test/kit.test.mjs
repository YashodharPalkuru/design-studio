// Run: npm test (syncs brands first). Pure logic only; rendering is checked by scripts/render.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brands } from '../src/generated/brands.js';
import { videoTokens as V } from '../src/generated/video-tokens.js';
import { buildTheme, contrastPairs, frameOf } from '../src/core/theme.js';
import { bezier, envelope, easings, frames, frameTable } from '../src/core/motion.js';
import { highlight, sliceLines, charCount } from '../src/core/syntax.js';
import { checkCues, isDevanagari, toSrt, toVtt, wrapCaption } from '../src/core/captions.js';
import { EN, HI } from '../src/compositions/cues.js';

const formats = Object.keys(V.format);

test('brands synced', () => { assert.ok(brands.monodot && brands.inkfold, 'monodot and inkfold present'); });

test('type tokens respect phone floors', () => {
  const min = V['type-min'];
  for (const [name, t] of Object.entries(V.type)) {
    assert.ok(t.size >= min.any, `${name} ${t.size} < ${min.any}`);
    if (['body', 'caption'].includes(name)) assert.ok(t.size >= min.reading, name);
    if (name === 'code') assert.ok(t.size >= min.code, name);
    if (name === 'thumb-xl') assert.ok(t.size >= min.thumbnail, name);
  }
});

for (const id of Object.keys(brands)) for (const mode of Object.keys(brands[id].modes)) for (const format of formats) {
  test(`${id} ${mode} ${format}: contrast, safe zones, type`, () => {
    const t = buildTheme({ brand: brands[id], videoTokens: V, mode, format });
    for (const p of contrastPairs(t)) assert.ok(p.ratio >= p.need, `${p.name} ${p.fg} on ${p.bg} = ${p.ratio} < ${p.need}`);
    const { width: W, height: H } = t.frame;
    for (const [k, r] of Object.entries(t.safe)) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= W + 0.5 && r.y + r.height <= H + 0.5, `${k} inside frame`);
    const ti = t.safe.title, c = t.safe.content;
    assert.ok(c.x >= ti.x && c.y >= ti.y && c.x + c.width <= ti.x + ti.width + 0.5 && c.y + c.height <= ti.y + ti.height + 0.5, 'content inside title safe');
    if (t.dotMatrix) for (const [n, s] of Object.entries(t.type)) if (V.type[n].role === 'display') assert.ok(s.fontSize >= V['type-min']['dot-matrix'] * t.frame.s - 1, `${n} dot-matrix ${s.fontSize}`);
  });
}

test('Monodot dark is softened for video (no pure white on pure black)', () => {
  const t = buildTheme({ brand: brands.monodot, videoTokens: V, mode: 'dark' });
  assert.notEqual(t.color.bg.toLowerCase(), '#000000'); assert.notEqual(t.color.ink.toLowerCase(), '#ffffff');
  assert.equal(t.dotMatrix, brands.monodot.modes.dark.font.dot === 'Doto' && !brands.monodot.modes.dark.font.display);
});

test('frame scale: 4K doubles 1080p, vertical uses width', () => {
  assert.equal(frameOf(V, 'landscape-4k').s, 2); assert.equal(frameOf(V, 'vertical').s, 1); assert.equal(frameOf(V, 'thumbnail').s, 720 / 1080);
});

test('motion: whole frames at 24/30/60, never 0 for a real duration', () => {
  for (const row of frameTable(V.motion)) for (const fps of V.motion.fps) { assert.ok(Number.isInteger(row[fps])); if (row.ms > 0) assert.ok(row[fps] >= 1, row.name); }
  assert.equal(frames(400, 30), 12); assert.equal(frames(400, 24), 10); assert.equal(frames(400, 60), 24); assert.equal(frames(1, 24), 1);
  const env = envelope(V.motion.pattern['lower-third'], 30, easings(V.motion));
  assert.equal(env.total, 12 + 120 + 9); assert.equal(env.opacity(0), 0); assert.equal(env.opacity(60), 1); assert.equal(env.opacity(env.total), 0);
  const e = V.motion.pattern['end-screen']; assert.equal(e.min, 5000); assert.equal(e.max, 20000);
});

test('bezier matches CSS endpoints and is monotonic for the video eases', () => {
  for (const v of Object.values(V.motion.ease)) {
    const f = bezier(...v); assert.equal(f(0), 0); assert.equal(f(1), 1);
    let prev = 0; for (let x = 0.05; x <= 1; x += 0.05) { const y = f(x); assert.ok(y >= prev - 1e-9); prev = y; }
  }
  assert.ok(Math.abs(bezier(0.25, 0.1, 0.25, 1)(0.5) - 0.8024) < 0.002, 'CSS ease at 0.5');
});

test('syntax highlighter keeps every character and finds the obvious tokens', () => {
  const src = 'async function getUser(id: string) {\n  // read\n  return db.find("x", 42);\n}';
  const lines = highlight(src, 'ts');
  assert.equal(lines.map((l) => l.map((t) => t.text).join('')).join('\n'), src);
  const types = (i) => Object.fromEntries(lines[i].filter((t) => t.text.trim()).map((t) => [t.text.trim(), t.type]));
  assert.equal(types(0).async, 'keyword'); assert.equal(types(0).getUser, 'function'); assert.equal(types(0).string, 'type');
  assert.equal(lines[1][1].type, 'comment'); assert.equal(types(2)['"x"'], 'string'); assert.equal(types(2)['42'], 'number');
  assert.equal(highlight('SELECT id FROM users -- all', 'sql')[0].find((t) => t.text === 'SELECT').type, 'keyword');
  assert.equal(highlight('def f(x):\n  return None  # none', 'py')[1].at(-1).type, 'comment');
  assert.equal(charCount(sliceLines(lines, 5)), 6);
});

test('captions: wrap, timing, SRT/VTT, Hindi', () => {
  assert.deepEqual(wrapCaption('Check the cache first. On a miss, read the database.'), ['Check the cache first.', 'On a miss, read the database.']);
  assert.equal(wrapCaption('word '.repeat(40)), null);
  assert.ok(isDevanagari(HI[0].text)); assert.ok(!isDevanagari(EN[0].text));
  assert.deepEqual(checkCues(EN, V.caption), []); assert.deepEqual(checkCues(HI, V.caption), []);
  assert.match(toSrt(EN), /^1\n00:00:00,400 --> 00:00:02,300\nCaching, simply\.\n/);
  assert.match(toVtt(HI), /^WEBVTT\n\n00:00:00\.300 --> 00:00:02\.300\n/);
});
