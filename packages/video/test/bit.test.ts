// Bit Explorer kit: pure logic only (tokens, schema, voice timing, plan, geometry, avatar rig). Run: npm run test:bit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import tokens from '../src/bit/tokens.ts';
import { buildBitTheme, fontStacks } from '../src/bit/theme.ts';
import { Story, localize, speakable, toJsonSchema } from '../src/bit/storyboard/schema.ts';
import { estimate, fromCharAlignment, fromMarks, scriptText, segments, toSsml } from '../src/bit/storyboard/voice.ts';
import { buildPlan } from '../src/bit/storyboard/plan.ts';
import { curve, exitPoint, ticks } from '../src/bit/geometry.ts';
import { POSES, armPoints } from '../src/bit/avatar-poses.ts';
import { fontFiles } from '../src/bit/fonts.ts';
import { contrast } from '../src/core/color.js';

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const demo = Story.parse(read('../src/bit/stories/demo.json'));

test('colours match Monodot primitives (no drift)', () => {
  const prim = read('../../../brands/monodot/primitives.json').color;
  const all = new Set<string>([...Object.values(prim.neutral), ...Object.values(prim.red)].map((v: any) => v.$value.toUpperCase()));
  for (const mode of ['light', 'dark'] as const) for (const [k, v] of Object.entries(tokens.color[mode])) if (v.startsWith('#')) assert.ok(all.has(v.toUpperCase()), `${mode}.${k} ${v} is not a Monodot primitive`);
  for (const mode of ['light', 'dark'] as const) for (const [k, v] of Object.entries(tokens.avatar[mode])) assert.ok(all.has(v.toUpperCase()), `avatar.${mode}.${k}`);
  assert.equal(tokens.color.light.accent, '#D02A06');
});

test('contrast: ink 7:1+, ink2 4.5:1+, accent text 3:1+ (large) in both modes', () => {
  for (const mode of ['light', 'dark'] as const) {
    const c = tokens.color[mode];
    assert.ok(contrast(c.ink, c.bg) >= 7, `${mode} ink`); assert.ok(contrast(c.ink2, c.bg) >= 4.5, `${mode} ink2`);
    assert.ok(contrast(c.accentText, c.bg) >= 3, `${mode} accentText`); assert.ok(contrast(c.onAccent, c.accent) >= 3, `${mode} onAccent`);
  }
});

test('type floors: nothing under 32 px at 1080p; reading text >= 54', () => {
  for (const [k, v] of Object.entries(tokens.type)) assert.ok(v.size >= 32, k);
  assert.ok(tokens.type.body.size >= 54 && tokens.type.caption.size >= 54);
});

test('theme scales with frame and picks script fonts', () => {
  const t4 = buildBitTheme({ width: 3840, height: 2160 }); assert.equal(t4.px(100), 200);
  const tv = buildBitTheme({ width: 1080, height: 1920 }); assert.ok(tv.vertical); assert.equal(tv.px(100), 100);
  assert.match(fontStacks('te').sans, /Noto Sans Telugu/); assert.match(fontStacks('hi').sans, /Noto Sans Devanagari/);
  const te = buildBitTheme({ lang: 'te' }).text('body'); assert.ok(te.lineHeight >= 1.5, 'Telugu body line height');
  assert.equal(buildBitTheme({ lang: 'te' }).text('label').textTransform, undefined, 'no caps for Indic labels');
});

test('fonts: every listed file exists in Fontsource and includes Telugu + Devanagari', async () => {
  const { existsSync } = await import('node:fs');
  for (const f of fontFiles) assert.ok(existsSync(new URL(`../node_modules/@fontsource/${f.pkg}/files/${f.file}`, import.meta.url)), f.file);
  for (const fam of ['Inter', 'Space Mono', 'Doto', 'Noto Sans Telugu', 'Noto Sans Devanagari']) assert.ok(fontFiles.some((f) => f.family === fam), fam);
});

test('demo storyboard is valid; JSON Schema exports', () => {
  assert.equal(demo.scenes.length, 7);
  const js = toJsonSchema() as any; assert.ok(js.$defs.TimelineProps && js.$defs.L);
});

test('schema rejects bad props and mismatched cues', () => {
  const bad = structuredClone(read('../src/bit/stories/demo.json'));
  bad.scenes[1].props.events = []; assert.equal(Story.safeParse(bad).success, false);
  const bad2 = structuredClone(read('../src/bit/stories/demo.json'));
  bad2.scenes[1].narration.te = bad2.scenes[1].narration.te.replace('{{t1971}}', ''); assert.equal(Story.safeParse(bad2).success, false);
});

test('localize picks one language, leaves plain strings', () => {
  const p = localize({ a: { en: 'x', hi: 'y', te: 'z' }, b: 'n', c: [{ en: '1', hi: '2', te: '3' }] }, 'te');
  assert.deepEqual(p, { a: 'z', b: 'n', c: ['3'] });
  assert.equal(speakable('In {{a}}1947 it  began'), 'In 1947 it began');
  assert.deepEqual(segments('A {{x}}B {{y}}C').map((s) => s.cue), [null, 'x', 'y']);
});

test('plan: durations follow voice; cues land inside their scene', () => {
  for (const lang of ['en', 'hi', 'te'] as const) {
    const plan = buildPlan(demo, lang, estimate(demo, lang));
    assert.equal(plan.durationInFrames, plan.scenes.reduce((s, x) => s + x.duration, 0));
    for (const s of plan.scenes) for (const [k, f] of Object.entries(s.cues)) assert.ok(f >= 0 && f < s.duration, `${lang} ${s.id} ${k}`);
    const outro = plan.scenes.find((s) => s.id === 'outro')!; assert.ok(outro.duration >= Math.round(3.2 * 30), 'fixed duration is a minimum');
  }
});

test('ElevenLabs char alignment → scene windows + cue times', () => {
  const text = scriptText(demo, 'en'); const chars = [...text];
  const st = chars.map((_, i) => i * 0.05); const en = st.map((x) => x + 0.05);
  const tm = fromCharAlignment(demo, 'en', 'a.mp3', { characters: chars, character_start_times_seconds: st, character_end_times_seconds: en });
  const tl = tm.scenes.timeline; const nar = speakable(demo.scenes[1].narration.en);
  const off = text.indexOf(nar); assert.ok(Math.abs(tl.from - off * 0.05) < 1e-9);
  assert.ok(Math.abs(tl.cues.t1971 - nar.indexOf('1971') * 0.05) < 1e-9, 'cue at the word after the marker');
  assert.equal(tl.words![0].text, 'It');
});

test('SSML marks round-trip (Google / Azure)', () => {
  const ssml = toSsml(demo, 'te'); assert.match(ssml, /<mark name="cue:t1971"\/>/); assert.match(ssml, /<mark name="scene:intro"\/>/);
  const marks: Array<{ markName: string; timeSeconds: number }> = []; let t = 0;
  for (const m of ssml.matchAll(/<mark name="([^"]+)"\/>/g)) marks.push({ markName: m[1], timeSeconds: (t += 0.7) });
  const tm = fromMarks(demo, 'te', 'v.wav', marks); assert.ok(tm.scenes.timeline.cues.t1971 > 0);
});

test('geometry: arc length, border exits, nice ticks', () => {
  const g = curve({ x: 0, y: 0 }, { x: 100, y: 0 }, 0); assert.ok(Math.abs(g.length - 100) < 0.01);
  assert.deepEqual(exitPoint({ x: 0, y: 0 }, { x: 100, y: 0 }, 40, 20), { x: 20, y: 0 });
  assert.deepEqual(ticks(1940, 2030, 6).values.slice(0, 3), [1940, 1960, 1980]);
});

test('avatar rig: every pose keeps hands near the body (no flying limbs)', () => {
  for (const [name, p] of Object.entries(POSES)) for (const side of [-1, 1] as const) {
    const { h } = armPoints(side < 0 ? p.l : p.r, side); assert.ok(h.x > -120 && h.x < 520 && h.y > 0 && h.y < 820, `${name} ${side}`);
  }
});
