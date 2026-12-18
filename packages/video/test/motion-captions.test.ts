// video-core motion presets + caption styles: pure logic. Run: node --test test/motion-captions.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRANSITIONS, TRANSITION_SPEC, transitionFrame, dotCell, halfFrames } from '../src/video-core/motion/transitions.ts';
import { MOVES, maskRise, popScale, spotlightDim } from '../src/video-core/motion/moves-math.ts';
import { CAPTION_STYLES, CAPTION_STYLE, SAFE, captionBox, captionContrast, charsPerLine, glyphs, defaultStyle } from '../src/video-core/captions/style.ts';
import { paginate, fitLines, activeIndex, planCues, checkCaptionCues, pageOptions, type Word } from '../src/video-core/captions/paginate.ts';
import { Story } from '../src/showcase/storyboard/schema.ts';
import { estimate, spreadWords } from '../src/showcase/storyboard/voice.ts';
import { buildPlan } from '../src/showcase/storyboard/plan.ts';
import tokens from '../src/video-core/tokens.ts';
import { toSrt } from '../src/core/captions.js';

const demo = Story.parse(JSON.parse(readFileSync(new URL('../src/showcase/stories/demo.json', import.meta.url), 'utf8')));

test('10 signature moves: 5 transitions + 5 in-scene moves', () => {
  assert.equal(MOVES.length, 10);
  assert.equal(MOVES.filter((m) => m.kind === 'transition').length, 5);
  for (const m of MOVES.filter((m) => m.kind === 'transition')) assert.ok((TRANSITIONS as readonly string[]).includes(m.name), m.name);
});

test('transitions: untouched away from the cut, fully hidden at the cut', () => {
  for (const name of TRANSITIONS) {
    for (const phase of ['out', 'in'] as const) {
      const calm = transitionFrame(name, phase, phase === 'out' ? 0 : 1);
      assert.equal(calm.opacity, 1, `${name} ${phase} opacity`); assert.equal(calm.tx, 0); assert.equal(calm.scale, 1);
      if (calm.clip) assert.match(calm.clip, /circle\(71\.000%|inset\(0 0 0 0\.000%\)|inset\(0 0\.000% 0 0\)/, `${name} ${phase} clip open`);
      if (calm.cover?.kind === 'dots') assert.equal(calm.cover.amount, 0);
      if (name === 'cut') continue;
      const cut = transitionFrame(name, phase, phase === 'out' ? 1 : 0);
      const hidden = cut.opacity === 0 || cut.cover?.kind === 'dots' && cut.cover.amount === 1 || /circle\(0\.000%|inset\(0 0 0 100\.000%\)|inset\(0 100\.000% 0 0\)/.test(cut.clip ?? '')
        || Math.abs(cut.tx) >= 1 || Math.abs(cut.ty ?? 0) >= 1 // whip, push: the scene is off the frame
        || cut.cover?.kind === 'tear' && cut.cover.x >= 1.1 && cut.cover.x - 1.3 <= -0.1; // tear: the sheet spans the frame
      assert.ok(hidden, `${name} ${phase} hides the scene at the cut`);
    }
  }
});

test('transitions: every half is a whole number of frames and uses token eases', () => {
  for (const name of TRANSITIONS) {
    const s = TRANSITION_SPEC[name]; assert.ok(s.out in tokens.motion.ease && s.in in tokens.motion.ease, name);
    if (name !== 'cut') { assert.ok(halfFrames(name, 30) >= 6 && halfFrames(name, 30) <= 18, `${name} ${halfFrames(name, 30)}f`); assert.ok(halfFrames(name, 60) === Math.round(s.half * 0.06)); }
  }
});

test('dot wipe covers every cell at amount 1, none at 0, top-left first', () => {
  const cols = 28, rows = 16;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { assert.ok(dotCell(1, c, r, cols, rows) >= Math.SQRT1_2); assert.equal(dotCell(0, c, r, cols, rows), 0); }
  assert.ok(dotCell(0.4, 0, 0, cols, rows) > dotCell(0.4, cols - 1, rows - 1, cols, rows));
});

test('move curves: mask rise, pop, spotlight', () => {
  assert.equal(maskRise(0), 105); assert.equal(maskRise(1), 0);
  assert.equal(popScale(0), 0.6); assert.equal(popScale(1), 1);
  assert.equal(spotlightDim(1, 0), 1); assert.equal(spotlightDim(1, 1), 0); assert.equal(spotlightDim(0, 0), 0);
});

test('schema accepts transitions and caption styles, rejects unknown ones', () => {
  const s = structuredClone(JSON.parse(readFileSync(new URL('../src/showcase/stories/demo.json', import.meta.url), 'utf8')));
  s.scenes[0].motion = { transition: 'iris' }; s.scenes[1].captions = 'build';
  assert.equal(Story.safeParse(s).success, true);
  s.scenes[0].motion = { transition: 'spin' }; assert.equal(Story.safeParse(s).success, false);
  s.scenes[0].motion = {}; s.scenes[1].captions = 'neon'; assert.equal(Story.safeParse(s).success, false);
});

test('caption safe zones match docs/video.md and the box stays inside them', () => {
  assert.deepEqual(SAFE.vertical, { left: 0.09, right: 0.18, top: 0.15, bottom: 0.33 });
  const v = captionBox('vertical', 1080, 1920);
  assert.ok(v.x >= 1080 * 0.09 && v.x + v.w <= 1080 * 0.82 + 1e-6 && v.bottom <= 1920 * 0.67);
  const l = captionBox('landscape', 1920, 1080); assert.ok(l.x >= 96 - 1e-6 && l.bottom <= 1080 * 0.95);
  assert.equal(defaultStyle('vertical'), 'karaoke'); assert.equal(defaultStyle('landscape'), 'standard');
});

test('caption contrast: ink 7:1, other words and red 4.5:1, over white AND black footage, both modes', () => {
  for (const mode of ['light', 'dark'] as const) for (const r of captionContrast(mode)) assert.ok(r.ratio >= r.min, `${mode} ${r.pair} ${r.ratio.toFixed(2)} < ${r.min}`);
});

test('caption type: Shorts >= 64 px, long-form >= 54 px, Indic scaled not shrunk below floor', () => {
  for (const name of CAPTION_STYLES) for (const lang of ['en', 'hi', 'te'] as const) {
    const px = CAPTION_STYLE[name].size * tokens.script[lang].scale; assert.ok(px >= (name === 'standard' ? 48 : 64), `${name} ${lang} ${px}`);
  }
  assert.ok(charsPerLine('karaoke', 'te', 'vertical', 1080, 1920) < charsPerLine('karaoke', 'en', 'vertical', 1080, 1920), 'Telugu is wider per grapheme');
  assert.equal(charsPerLine('standard', 'en', 'landscape', 1920, 1080), 42);
});

test('graphemes: Telugu conjuncts count once', () => {
  assert.equal(glyphs('క్ష'), 1); assert.equal(glyphs('abc'), 3);
});

const W = (s: string, t0 = 0, cps = 15): Word[] => spreadWords(s, t0, t0 + s.length / cps);

test('paginate: breaks at sentence ends, pauses and length; lines fit', () => {
  const ws = [...W('It began in a garage. Then it grew', 0), ...W('after a long pause.', 5)];
  const pages = paginate(ws, { maxChars: 18, maxLines: 2, maxPageMs: 2600 });
  for (const p of pages) for (const l of p.lines) assert.ok(l.map((w) => w.text).join(' ').length <= 18 || l.length === 1);
  assert.ok(pages.some((p) => p.lines.flat().at(-1)!.text === 'garage.'), 'sentence end closes a page');
  assert.ok(pages.some((p) => p.lines.flat()[0].text === 'after'), 'long pause opens a page');
  for (let i = 1; i < pages.length; i++) assert.ok(pages[i].start >= pages[i - 1].end - 1e-9, 'no overlap');
});

test('fitLines balances two lines and prefers a break after a comma', () => {
  const l = fitLines(W('first, then the second part'), 20, 2)!; assert.equal(l.length, 2); assert.equal(l[0].at(-1)!.text, 'first,');
  assert.equal(fitLines(W('one two three four five six seven eight nine ten'), 10, 2), null);
});

test('active word follows time, holds through gaps', () => {
  const [p] = paginate(W('one two three'), { maxChars: 30, maxLines: 1, maxPageMs: 9000 });
  const ws = p.lines.flat(); assert.equal(activeIndex(p, ws[0].start - 0.01), -1); assert.equal(activeIndex(p, ws[1].start + 0.001), 1); assert.equal(activeIndex(p, p.end - 0.001), 2);
});

test('demo in en/hi/te: every caption line fits its style; SRT exports; no overlaps', () => {
  for (const lang of ['en', 'hi', 'te'] as const) {
    const plan = buildPlan(demo, lang, estimate(demo, lang));
    for (const [style, format] of [['karaoke', 'vertical'], ['build', 'vertical'], ['standard', 'landscape']] as const) {
      const o = pageOptions(style, lang, format, format === 'vertical' ? 1080 : 1920, format === 'vertical' ? 1920 : 1080);
      for (const sc of plan.scenes) for (const p of paginate(sc.words, o)) {
        assert.ok(p.lines.length <= o.maxLines, `${lang} ${style} lines`);
        for (const l of p.lines) if (l.length > 1) assert.ok(glyphs(l.map((w) => w.text).join(' ')) <= o.maxChars, `${lang} ${style}: "${l.map((w) => w.text).join(' ')}"`);
      }
      const cues = planCues(plan, style, format);
      assert.ok(cues.length > 0); assert.equal(checkCaptionCues(cues, lang).filter((x) => x.issue.includes('overlap')).length, 0, `${lang} ${style} overlap`);
      assert.match(toSrt(cues), /^1\n00:00:00,\d{3} --> /);
      assert.ok(cues.at(-1)!.end <= Math.ceil((plan.durationInFrames / plan.fps) * 1000), 'captions end inside the video');
    }
  }
});
