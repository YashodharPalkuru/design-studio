// Meaning-driven motion: cue resolution, one focus at a time, keyframes that land on the word, continuity.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRAMMAR, MEANINGS, buildTracks, planActs, planRun, resolveAt, sample, sceneOffsets, type SceneSpec } from '../src/video-core/meaning/grammar.ts';
import story from '../src/showcase/stories/meaning-quantum.json' with { type: 'json' };

const words = 'One picture is enough. Think of un-mixing as a wall. That wall is too high.'.split(' ').map((text, i) => ({ text, start: i * 0.3, end: i * 0.3 + 0.25 }));
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

test('cues: markers, words (hyphens, nth, offsets), seconds; unknown cue throws', () => {
  assert.equal(resolveAt('@wall', words, { wall: 3 }), 3);
  assert.ok(near(resolveAt('@wall+0.4', words, { wall: 3 }), 3.4));
  assert.ok(near(resolveAt('~un-mixing', words), 1.8));
  assert.ok(near(resolveAt('~wall#2', words), 3.3));
  assert.ok(near(resolveAt('~wall-0.5', words), 2.2));
  assert.equal(resolveAt(1.25, words), 1.25);
  assert.throws(() => resolveAt('~nothing', words), /no word/);
  assert.throws(() => resolveAt('@nope', words, {}), /no marker/);
});

test('every meaning has timing and a description', () => {
  for (const m of MEANINGS) { assert.ok(GRAMMAR[m].lead >= 0 && GRAMMAR[m].settle > 0, m); assert.ok(GRAMMAR[m].use && GRAMMAR[m].motion, m); }
});

const scene = (acts: SceneSpec['acts']): SceneSpec => ({ id: 's1', duration: 5, words, acts });

test('one focus at a time: an overlapping act is demoted and reported; ambient acts are not reported', () => {
  const { acts, crowded } = planActs([scene([
    { at: 1.0, means: 'grow', actor: 'a', to: { v: 2 } },
    { at: 1.2, means: 'reveal', actor: 'b' },
    { at: 1.25, means: 'reveal', actor: 'c', ambient: true },
    { at: 3.0, means: 'break', actor: 'a' },
  ])], [0]);
  assert.deepEqual(acts.map((a) => a.focus), [true, false, false, true]);
  assert.equal(crowded.length, 1); assert.match(crowded[0].act, /reveal b/);
});

test('keyframes land on the word: travel arrives at hit + settle, grow overshoots then settles, break cracks on the hit', () => {
  const cast = { a: { x: 100, v: 1, o: 1 } };
  const sc = scene([{ at: 1.0, means: 'travel', actor: 'a', to: { x: 500 } }, { at: 2.5, means: 'grow', actor: 'a', to: { v: 3 } }, { at: 4.0, means: 'break', actor: 'a' }]);
  const { acts } = planActs([sc], [0]);
  const tr = buildTracks(cast, [sc], [0], acts).a;
  assert.equal(sample(tr.x, 1.0 - GRAMMAR.travel.lead, 0), 100, 'still at rest when the wind-up starts');
  assert.equal(sample(tr.x, 1.0 + GRAMMAR.travel.settle, 0), 500);
  assert.ok(sample(tr.v, 2.5 + 0.12, 0) > 3, 'grow overshoots');
  assert.equal(sample(tr.v, 2.5 + GRAMMAR.grow.settle + 0.01, 0), 3);
  assert.ok(sample(tr.v, 2.5 - GRAMMAR.grow.lead * 0.45, 0) < 1, 'grow dips first (anticipation)');
  assert.equal(sample(tr.crack, 3.9, 0), 0); assert.equal(sample(tr.crack, 4.1, 0), 1);
  assert.ok(sample(tr.shake, 3.9, 0) > 0.5, 'strains before it breaks');
});

test('continuity: a later scene moves the same actor with a glide, never a jump', () => {
  const a: SceneSpec = { id: 'a', duration: 2, words, acts: [{ at: 0.5, means: 'reveal', actor: 'lock' }] };
  const b: SceneSpec = { id: 'b', duration: 2, words, place: { lock: { x: 800 } }, acts: [] };
  const { offsets } = sceneOffsets([2, 2]);
  const { acts } = planActs([a, b], offsets);
  const tr = buildTracks({ lock: { x: 200 } }, [a, b], offsets, acts).lock;
  const mid = sample(tr.x, offsets[1] + 0.15, 0);
  assert.ok(mid > 200 && mid < 800, `mid-glide ${mid}`);
  assert.equal(sample(tr.x, offsets[1] + 0.6, 0), 800);
  assert.equal(sample(tr.o, offsets[1], 0), 1, 'still on screen across the cut');
});

test('cause: the effect follows the cause, later and on another actor', () => {
  const sc = scene([{ at: 2, means: 'cause', actor: 'key', to: { v: 400 }, effect: [{ actor: 'ramp', to: { len: 1.2 } }] }]);
  const { acts } = planActs([sc], [0]);
  const tr = buildTracks({ key: { v: 200 }, ramp: { len: 1 } }, [sc], [0], acts);
  const t = 2.1; const kp = (sample(tr.key.v, t, 0) - 200) / 200, rp = (sample(tr.ramp.len, t, 0) - 1) / 0.2;
  assert.ok(kp > rp, `cause ahead of effect (${kp.toFixed(2)} vs ${rp.toFixed(2)})`);
  assert.ok(near(sample(tr.ramp.len, 3, 0), 1.2, 1e-3));
});

test('the quantum prototype plans cleanly: every cue resolves, nothing crowded', () => {
  for (const run of [story.wall, story.lock] as unknown as Parameters<typeof planRun>[0][]) {
    const p = planRun(run);
    assert.deepEqual(p.crowded, []);
    assert.ok(p.acts.length >= 10);
    assert.ok(p.total > 17 && p.total < 20);
  }
});

test('host offsets (vp storyboard timeline) give the same plan as the built-in spacing', () => {
  const run = story.wall as unknown as Parameters<typeof planRun>[0];
  const auto = planRun(run);
  const given = planRun({ ...run, offsets: auto.offsets });
  assert.deepEqual(given.acts.map((a) => a.hit), auto.acts.map((a) => a.hit));
  const later = planRun({ ...run, offsets: auto.offsets.map((o) => o + 1) });
  assert.ok(Math.abs(later.acts[0].hit - auto.acts[0].hit - 1) < 1e-9);
});

// The motion library: every meaning moves visibly inside its window [hit - lead, hit + settle] and is still outside it.
// Visible = past what a viewer notices at 1080p: 12 px, 4% scale, 0.15 opacity or 0.15 of a 0..1 prop, 1 on a count.
const SEEN: Record<string, number> = { x: 12, y: 12, dy: 12, s: 0.04, o: 0.15, n: 1 };
const seen = (k: string, a: number, b: number) => Math.abs(a - b) / (SEEN[k] ?? 0.15);
test('motion library: every meaning shows inside its window and rests outside it (gallery run)', async () => {
  const { galleryRun, GALLERY_HIT, GALLERY_SCENE } = await import('../src/showcase/stories/meaning-gallery.ts');
  const run = galleryRun();
  assert.deepEqual(run.scenes.map((s) => s.id), [...MEANINGS], 'the gallery has one scene per meaning, in order');
  const p = planRun({ cast: run.cast, scenes: run.scenes as SceneSpec[] });
  assert.equal(p.crowded.length, 0);
  const frame = (t: number) => Object.fromEntries(Object.entries(p.tracks).flatMap(([id, tr]) => Object.entries(tr).map(([k, ks]) => [`${id}.${k}`, sample(ks, t, 0)])));
  const change = (a: number, b: number) => { const fa = frame(a), fb = frame(b); return Math.max(0, ...Object.keys(fa).map((k) => seen(k.split('.')[1], fa[k], fb[k] ?? fa[k]))); };
  const faults: string[] = [];
  run.scenes.forEach((s, i) => {
    const m = s.id as keyof typeof GRAMMAR, g = GRAMMAR[m], hit = p.offsets[i] + GALLERY_HIT;
    // the scene-start glide (place) has settled by hit - lead - 0.1: nothing moves from there until the window opens
    const calm = change(p.offsets[i] + 0.7, hit - g.lead - 0.02);
    if (calm >= 1) faults.push(`${m}: moves before its window (${calm.toFixed(1)}x visible)`);
    const peak = Math.max(...Array.from({ length: 20 }, (_, k) => change(hit - g.lead, hit - g.lead + ((g.lead + g.settle + 0.25) * (k + 1)) / 20)));
    if (peak < 1) faults.push(`${m}: not visible in its window (${peak.toFixed(2)}x)`);
    const rest = change(hit + g.settle + 0.3, p.offsets[i] + GALLERY_SCENE - 0.05);
    if (m !== 'point' && rest >= 1) faults.push(`${m}: still moving after it settles (${rest.toFixed(1)}x)`);
  });
  assert.deepEqual(faults, []);
});
