// Bit Explorer sound pack + channel branding: pure logic. Run: node --test test/bit-audio.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Story } from '../src/bit/storyboard/schema.ts';
import { estimate } from '../src/bit/storyboard/voice.ts';
import { buildPlan } from '../src/bit/storyboard/plan.ts';
import { integratedLoudness } from '../src/bit/audio/loudness.ts';
import { BED_IDS, SFX_IDS, STEM, makeBed, makeSfx, soundFile } from '../src/bit/audio/sounds.ts';
import { LEVELS, buildAudioPlan, mergeSpans, musicCurve } from '../src/bit/audio/mix.ts';
import { encodeWav, decodeWav } from '../src/bit/audio/wav.ts';
import { gainToDb, peak } from '../src/bit/audio/dsp.ts';
import { BANNER, END_SCREEN, PROFILE, PROFILE_CONCEPTS, SHORTS, inside, overlaps } from '../src/bit/branding/specs.ts';

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const demoRaw = read('../src/bit/stories/demo.json');

test('loudness meter: 997 Hz sine, RMS -20 dBFS in both channels, reads -17 LUFS (BS.1770 reference, ±0.2)', () => {
  const n = 48000 * 5, a = Math.pow(10, -20 / 20) * Math.SQRT2; // peak amplitude for RMS -20 dBFS
  const s = Float32Array.from({ length: n }, (_, i) => a * Math.sin((2 * Math.PI * 997 * i) / 48000));
  // BS.1770: a 997 Hz sine reads its RMS level in LUFS per channel; two equal channels add 3 dB. Matches ffmpeg ebur128.
  const L = integratedLoudness([s, s]);
  assert.ok(Math.abs(L - -17) < 0.2, `got ${L.toFixed(2)}`);
  assert.equal(integratedLoudness([new Float32Array(n)]), -Infinity);
});

test('SFX: four sounds, short, peak at stem level, end on silence', () => {
  for (const id of SFX_IDS) {
    const chs = makeSfx(id);
    assert.ok(chs[0].length < 48000, `${id} under 1 s`);
    assert.ok(Math.abs(gainToDb(peak(...chs)) - STEM.sfxPeakDb) < 0.01, `${id} peak`);
    for (const ch of chs) assert.ok(Math.abs(ch[ch.length - 1]) < 1e-3, `${id} ends at zero`);
  }
  assert.deepEqual(makeSfx('pop'), makeSfx('pop'), 'deterministic');
});

test('beds: loop seam is continuous, loudness at stem target, peaks under ceiling', () => {
  for (const id of BED_IDS) {
    const [l, r] = makeBed(id, 2); // 2 bars keeps the test fast
    const L = integratedLoudness([l, r]);
    assert.ok(Math.abs(L - STEM.bedLufs) < 0.6, `${id} ${L.toFixed(2)} LUFS`);
    assert.ok(gainToDb(peak(l, r)) <= STEM.bedCeilDb + 0.01, `${id} peak`);
    // Seam: jump from last sample to first is no bigger than a typical neighbour step (no click on loop).
    const steps = l.slice(1).map((v, i) => Math.abs(v - l[i])).sort();
    const p999 = steps[Math.floor(steps.length * 0.999)];
    assert.ok(Math.abs(l[0] - l[l.length - 1]) <= p999 + 1e-4, `${id} seam ${Math.abs(l[0] - l[l.length - 1])} vs ${p999}`);
  }
});

test('WAV round trip (16-bit) within 2 LSB', () => {
  const chs = makeSfx('tick');
  const back = decodeWav(encodeWav(chs)).channels[0];
  for (let i = 0; i < back.length; i++) assert.ok(Math.abs(back[i] - chs[0][i]) < 2 / 32768 + 1e-6);
});

test('schema: sound fields are optional (old storyboards unchanged), and checked when present', () => {
  const old = structuredClone(demoRaw); delete old.music; for (const s of old.scenes) { delete s.sfx; delete s.music; }
  const p = Story.parse(old);
  assert.equal(p.music, undefined); assert.equal(p.scenes[0].sfx, undefined);
  const bad = structuredClone(demoRaw); bad.scenes[0].sfx = [{ sound: 'pop', at: 'nope' }];
  assert.equal(Story.safeParse(bad).success, false, 'sfx cue must exist in narration');
  const loud = structuredClone(demoRaw); loud.music = { bed: 'focus', under: 3 };
  assert.equal(Story.safeParse(loud).success, false, 'gains are <= 0 dB');
  const off = structuredClone(demoRaw); off.scenes[2].music = 'loud';
  assert.equal(Story.safeParse(off).success, false);
});

test('audio plan: sfx land on their voice cues; built-in ids map to generated files', () => {
  const story = Story.parse(demoRaw);
  const plan = buildPlan(story, 'en', estimate(story, 'en'));
  const a = buildAudioPlan(story, plan);
  const tl = plan.scenes.find((s) => s.id === 'timeline')!;
  const ticks = a.sfx.filter((s) => s.scene === 'timeline');
  assert.deepEqual(ticks.map((s) => s.frame), [tl.from + tl.cues.t1947, tl.from + tl.cues.t1971]);
  assert.equal(a.music!.src, soundFile('focus'));
  assert.equal(a.sfx.find((s) => s.sound === 'whoosh')!.src, 'bit/audio/sfx/whoosh.wav');
  for (const s of a.sfx) assert.ok(s.volume > 0 && s.volume <= 1);
  const custom = structuredClone(demoRaw); custom.scenes[0].sfx = [{ sound: 'assets/sonniss/door.wav', at: 500 }];
  const c = buildAudioPlan(Story.parse(custom), plan);
  assert.equal(c.sfx[0].src, 'assets/sonniss/door.wav'); assert.equal(c.sfx[0].frame, 15);
});

test('ducking: bed sits at `under` while voice plays, `open` in long gaps, fades at both ends', () => {
  const story = Story.parse({ ...structuredClone(demoRaw), music: { bed: 'focus' } });
  const plan = buildPlan(story, 'en', estimate(story, 'en'));
  // Fake a long silent gap: scene 'breath' gets no words.
  const br = plan.scenes.find((s) => s.id === 'breath')!; br.words = []; br.duration = 120;
  const curve = musicCurve(story, plan);
  const db = (f: number) => 20 * Math.log10(curve[f]);
  const w = plan.scenes[1].words[1]; const mid = plan.scenes[1].from + Math.round(((w.start + w.end) / 2) * plan.fps);
  assert.ok(Math.abs(db(mid) - LEVELS.music.under) < 0.01, `under ${db(mid)}`);
  assert.ok(curve[0] === 0 && curve[curve.length - 1] === 0, 'fades from/to silence');
  const off = structuredClone(story); off.scenes[2].music = 'off';
  const c2 = musicCurve(off, plan); const sc = plan.scenes[2];
  assert.ok(c2[sc.from + Math.floor(sc.duration / 2)] < 0.01, 'scene off is muted');
  const noDuck = { ...story, music: { bed: 'focus', duck: false } } as typeof story;
  assert.ok(Math.abs(20 * Math.log10(musicCurve(noDuck, plan)[mid]) - LEVELS.music.open) < 0.01);
});

test('mergeSpans keeps short pauses ducked', () => {
  assert.deepEqual(mergeSpans([[0, 10], [15, 20], [60, 70]], 10), [[0, 20], [60, 70]]);
});

test('branding: banner safe area matches YouTube (1235x338 at 2048 wide) and is centred', () => {
  assert.equal(BANNER.width / BANNER.height, 16 / 9);
  assert.ok(Math.abs(BANNER.safe.w - 1544) <= 1 && Math.abs(BANNER.safe.h - 423) <= 1);
  assert.equal(BANNER.safe.x * 2 + BANNER.safe.w, BANNER.width);
  assert.ok(inside(BANNER.safe, BANNER.desktop) && inside(BANNER.desktop, BANNER.tv));
  assert.equal(PROFILE.width, PROFILE.height);
});

test('branding: end-screen slots fit the frame, do not overlap, <= 4 elements', () => {
  const frame = { x: 0, y: 0, w: END_SCREEN.width, h: END_SCREEN.height };
  const slots = Object.values(END_SCREEN.slots);
  assert.ok(slots.length <= END_SCREEN.maxElements);
  for (const s of slots) assert.ok(inside(s, frame));
  for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) assert.ok(!overlaps(slots[i], slots[j]));
  for (const k of ['video1', 'video2'] as const) assert.ok(Math.abs(END_SCREEN.slots[k].w / END_SCREEN.slots[k].h - 16 / 9) < 0.01);
  assert.ok(inside(SHORTS.safe, { x: 0, y: 0, w: SHORTS.width, h: SHORTS.height }));
});

test('branding: profile concepts have unique ids and a note', () => {
  const ids = PROFILE_CONCEPTS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 12 && ids[0] === 'classic');
  for (const c of PROFILE_CONCEPTS) assert.ok(c.note.length > 5 && (c.mode === 'light' || c.mode === 'dark'));
});
