// Bit Explorer kit: pure logic only (tokens, schema, voice timing, plan, geometry, avatar rig). Run: npm run test:bit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import tokens from '../src/video-core/tokens.ts';
import { buildBitTheme, fontStacks } from '../src/video-core/theme.ts';
import { Story, localize, speakable, toJsonSchema } from '../src/bit/storyboard/schema.ts';
import { estimate, fromCharAlignment, fromMarks, scriptText, segments, toSsml } from '../src/bit/storyboard/voice.ts';
import { buildPlan } from '../src/bit/storyboard/plan.ts';
import { curve, exitPoint, ticks } from '../src/video-core/geometry.ts';
import { POSES, armPoints } from '../src/bit/avatar-poses.ts';
import { EXPRESSIONS, FACES, LOOKS, OUTFITS, OUTFIT_TOPICS, POSE_FACE, POSE_NAMES, isBlinking, legPoints, mixPose, mouthOpen } from '../src/bit/avatar/rig.ts';
import { fontFiles } from '../src/video-core/fonts.ts';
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
  for (const f of fontFiles) assert.ok(existsSync(new URL(f.from ? `../${f.from}` : `../node_modules/@fontsource/${f.pkg}/files/${f.file}`, import.meta.url)), f.file);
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

test('avatar v2: 12 poses, 6 expressions, 5 outfits; every pose has a default face; v1 names still valid', () => {
  assert.equal(POSE_NAMES.length, 12); assert.equal(EXPRESSIONS.length, 6); assert.equal(OUTFITS.length, 5);
  for (const p of POSE_NAMES) { assert.ok(POSES[p], p); assert.ok(EXPRESSIONS.includes(POSE_FACE[p]), p); }
  for (const e of EXPRESSIONS) assert.ok(FACES[e], e);
  for (const o of OUTFITS) assert.ok(OUTFIT_TOPICS[o].length > 0);
  for (const v1 of ['idle', 'point', 'think', 'explain', 'cheer']) assert.ok((POSE_NAMES as readonly string[]).includes(v1), `v1 pose ${v1}`);
  for (const [id, L] of Object.entries(LOOKS)) { assert.equal(L.id, id); assert.ok(L.head.rx > 60 && L.head.ry > 60); }
});

test('avatar v2: think puts a hand at the chin; legs stay on the ground', () => {
  const { h } = armPoints(POSES.think.r, 1); assert.ok(Math.hypot(h.x - 205, h.y - 240) < 30, `chin hand at ${h.x},${h.y}`);
  for (const p of POSE_NAMES) for (const side of [-1, 1] as const) {
    const legs = POSES[p].legs ?? { l: { a1: 3, b: 1 }, r: { a1: 3, b: 1 } };
    const { a } = legPoints(side < 0 ? legs.l : legs.r, side); assert.ok(a.y > 730 && a.y < 790, `${p} ankle ${a.y}`);
  }
});

test('avatar v2: blend switches hand shape at the midpoint; stills never blink; lips move only on words', () => {
  assert.equal(mixPose(POSES.idle, POSES.point, 0.4).r.hand, 'open'); assert.equal(mixPose(POSES.idle, POSES.point, 0.6).r.hand, 'point');
  assert.equal(isBlinking(0, 1, 5), false);
  let blinks = 0; for (let f = 0; f < 300; f++) if (isBlinking(f, 30)) blinks++; assert.ok(blinks >= 6 && blinks <= 12, `blink frames ${blinks}`);
  const words = [{ start: 1, end: 2 }];
  assert.equal(mouthOpen(15, 30, 'voice', words), 0); assert.ok(mouthOpen(45, 30, 'voice', words) >= 0); assert.equal(mouthOpen(45, 30, false, words), 0);
});

test('schema: Avatar v2 props + PointerHand validate', () => {
  const st = structuredClone(read('../src/bit/stories/demo.json'));
  st.scenes[0].layers.push({ component: 'Avatar', props: { pose: 'thumbsUp', expression: 'grin', outfit: 'lab', look: 'bit', talk: 'voice', expressions: [{ expression: 'surprised', at: 'switches' }] } });
  st.scenes[0].layers.push({ component: 'PointerHand', props: { x: 900, y: 500, angle: 45 } });
  assert.equal(Story.safeParse(st).success, true);
  st.scenes[0].layers[1].props.outfit = 'tuxedo'; assert.equal(Story.safeParse(st).success, false);
});

test('icons: 150+ objects, every part parses, inside the 48 grid, at most one red colour', async () => {
  const { ICONS, ICON_NAMES, CATEGORIES, parsePart, iconSvg } = await import('../src/video-core/icons/library.ts');
  assert.ok(ICON_NAMES.length >= 150, `only ${ICON_NAMES.length} icons`);
  for (const c of CATEGORIES) assert.ok(ICON_NAMES.some((n) => ICONS[n].cat === c), c);
  for (const n of ICON_NAMES) {
    const parts = ICONS[n].parts.map(parsePart);
    assert.ok(parts.length > 0, n);
    for (const p of parts) {
      if (p.transform) continue;
      const nums = p.tag === 'path' ? String(p.attrs.d).match(/-?\d+(\.\d+)?/g)!.map(Number) : Object.values(p.attrs).map(Number);
      // path arcs carry radii/flags; check the coordinates stay on the canvas with 2 units of slack
      for (const v of nums) assert.ok(v >= -2 && v <= 50, `${n}: ${v} outside the grid`);
    }
    assert.match(iconSvg(n), /^<svg[^>]+viewBox="0 0 48 48"/);
  }
});

test('diagram maths: waves stay in range, polyline length, slab anchor, tangents touch both circles', async () => {
  const { WAVES, waveAt, wavePath, polyline, slab, tangents } = await import('../src/video-core/diagrams/math.ts');
  for (const k of WAVES) for (let u = 0; u < 3; u += 0.013) { const v = waveAt(k, u); assert.ok(v >= -1.0001 && v <= 1.0001, `${k} ${v}`); }
  assert.match(wavePath('square', { w: 100, amp: 10, cycles: 1 }), /^M /);
  const pl = polyline([{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 40 }]); assert.equal(pl.length, 70); assert.deepEqual({ x: pl.at(50).x, y: pl.at(50).y }, { x: 30, y: 20 });
  assert.deepEqual(slab(100, 100, 200, 80, 20).anchor, { x: 200, y: 110 });
  for (const [p, q] of tangents({ x: 0, y: 0, r: 10 }, { x: 100, y: 0, r: 40 })) {
    assert.ok(Math.abs(Math.hypot(p.x, p.y) - 10) < 1e-6); assert.ok(Math.abs(Math.hypot(q.x - 100, q.y) - 40) < 1e-6);
  }
});

test('schema: icon + diagram parts validate; unknown icon rejected', () => {
  const st = structuredClone(read('../src/bit/stories/demo.json'));
  st.scenes[0].layers.push({ component: 'Icon', props: { name: 'gear', x: 900, y: 500 } });
  st.scenes[0].layers.push({ component: 'Circuit', props: { paths: [{ points: [{ x: 0, y: 0 }, { x: 100, y: 0 }] }], parts: [{ icon: 'battery', x: 50, y: 0 }] } });
  st.scenes[0].layers.push({ component: 'Split', props: { left: { title: 'Before' }, right: { title: { en: 'After', hi: 'बाद में', te: 'తర్వాత' }, icon: 'cpu' } } });
  assert.equal(Story.safeParse(st).success, true);
  st.scenes[0].layers[1].props.name = 'unicorn'; assert.equal(Story.safeParse(st).success, false);
});

test('scene templates: story has all 8 templates, plans in en/hi/te, UI words in every language', async () => {
  const { WORDS } = await import('../src/bit/templates/words.ts');
  const st = Story.parse(read('../src/bit/stories/templates.json'));
  const comps = new Set(st.scenes.map((s) => s.component));
  for (const c of ['ColdOpen', 'Hook', 'Steps', 'MythFact', 'Timeline', 'Compare', 'Recap', 'Outro']) assert.ok(comps.has(c as never), c);
  for (const lang of ['en', 'hi', 'te'] as const) {
    const plan = buildPlan(st, lang, estimate(st, lang));
    assert.equal(plan.scenes.length, st.scenes.length);
    // every cue used by a template prop exists in that scene's narration
    st.scenes.forEach((sc, i) => { for (const m of JSON.stringify(sc.props).matchAll(/"(?:cue|reveal)":"([a-z0-9-]+)"/g)) assert.ok(m[1] in plan.scenes[i].cues, `${lang} ${sc.id} ${m[1]}`); });
  }
  for (const [k, v] of Object.entries(WORDS)) for (const l of ['en', 'hi', 'te'] as const) assert.ok(v[l]?.length, `${k}.${l}`);
});

test('thumbnails: file validates, all 5 layouts, English text 4 words or fewer, callout limits', async () => {
  const { Thumbs, LAYOUTS } = await import('../src/bit/thumbs/schema.ts');
  const f = Thumbs.parse(read('../src/bit/stories/thumbs.json'));
  assert.deepEqual([...new Set(f.thumbs.map((t) => t.layout))].sort(), [...LAYOUTS].sort());
  for (const t of f.thumbs) assert.ok(t.text.en.split(/\s+/).length <= 4, t.id);
  const bad = structuredClone(read('../src/bit/stories/thumbs.json'));
  bad.thumbs[0].callouts = Array(4).fill({ kind: 'circle', x: 0, y: 0 }); assert.equal(Thumbs.safeParse(bad).success, false);
  bad.thumbs[0].callouts = []; bad.thumbs[0].icon = 'unicorn'; assert.equal(Thumbs.safeParse(bad).success, false);
});
