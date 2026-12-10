// Bit Explorer script + fact tooling: extractor, claims sheet, checker, sources card. Run: npm run test:bit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Story, type StoryT } from '../src/bit/storyboard/schema.ts';
import { ClaimsSheet, claimsJsonSchema, type ClaimsSheetT } from '../src/bit/factcheck/claims.ts';
import { numbers } from '../src/bit/factcheck/extract.ts';
import { check, descriptionText, readAloud, sourceList, sourcesCard, type Issue } from '../src/bit/factcheck/check.ts';

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const demoRaw = read('../src/bit/stories/demo.json');
const sheetRaw = read('../src/bit/stories/demo.claims.json');
const story = () => Story.parse(structuredClone(demoRaw));
const sheet = () => ClaimsSheet.parse(structuredClone(sheetRaw));
const TODAY = '2026-12-10';
const codes = (is: Issue[], level?: Issue['level']) => is.filter((i) => !level || i.level === level).map((i) => i.code);
const run = (s: StoryT, c: ClaimsSheetT | null, o = {}) => check(s, c, { today: TODAY, ...o });
const vals = (s: string, l: 'en' | 'hi' | 'te' = 'en', names: string[] = []) => numbers(s, l, names).map((t) => t.value);

test('extract: digits, units, Indian grouping, spelled numbers, magnitudes', () => {
  assert.deepEqual(vals('In {{a}}1947 and 2,300 and 1,00,000'), [1947, 2300, 100000]);
  assert.deepEqual(vals('1.2 M, 134 B, 42M, 1.5 million, 5 m tall'), [1.2e6, 1.34e11, 4.2e7, 1.5e6, 5]);
  assert.deepEqual(vals('about twelve thousand miles, two hundred and fifty, every two years'), [12000, 250]);
  assert.deepEqual(vals('billions of switches'), [1e9]);
  assert.deepEqual(vals('M2 Ultra, 1st, s01, Intel 4004', 'en', ['Intel 4004']), []);
  assert.deepEqual(vals('12 लाख, 4.2 करोड़, 134 अरब', 'hi'), [1.2e6, 4.2e7, 1.34e11]);
  assert.deepEqual(vals('13,400 కోట్ల, 1947లో', 'te'), [1.34e11, 1947]);
});

test('claims sheet: demo sheet is schema-valid; schema JSON is up to date', () => {
  sheet();
  const onDisk = readFileSync(new URL('../schema/claims.schema.json', import.meta.url), 'utf8');
  assert.equal(onDisk, JSON.stringify(claimsJsonSchema(), null, 1) + '\n', 'run npm run bit:facts -- schema');
  assert.equal(ClaimsSheet.safeParse({ story: 'x', claims: [sheetRaw.claims[0], sheetRaw.claims[0]] }).success, false, 'duplicate ids rejected');
});

test('demo passes at draft stage: every number sourced, no errors', () => {
  const is = run(story(), sheet());
  assert.deepEqual(codes(is, 'error'), []);
  assert.ok(!codes(is).includes('CLAIM_UNUSED'), 'every demo claim matches something on screen or in narration');
  assert.ok(codes(is, 'warn').includes('CLAIM_UNVERIFIED'), 'claims are not human-verified yet');
});

test('voice stage blocks unverified claims and missing sign-offs', () => {
  const is = run(story(), sheet(), { stage: 'voice' });
  assert.ok(codes(is, 'error').includes('CLAIM_UNVERIFIED'));
  assert.ok(codes(is, 'error').includes('SIGNOFF_MISSING'));
  const s = sheet();
  for (const c of s.claims) { c.verified = true; c.verifiedBy = 'Yash'; c.confidence = 'high'; }
  for (const g of ['topic', 'research', 'script', 'storyboard', 'translation-hi', 'translation-te'] as const) s.signoff = { ...s.signoff, [g]: { by: 'Yash', date: TODAY } };
  assert.deepEqual(codes(run(story(), s, { stage: 'voice' }), 'error'), []);
  assert.ok(codes(run(story(), s, { stage: 'upload' }), 'error').includes('SIGNOFF_MISSING'), 'upload needs every gate');
});

test('missing claim → spoken, on-screen and chart numbers are flagged', () => {
  const s = sheet(); s.claims = s.claims.filter((c) => c.id !== 'intel-4004');
  const is = run(story(), s).filter((i) => i.level === 'error');
  assert.ok(is.some((i) => i.code === 'NUMBER_UNSOURCED' && i.scene === 'count' && i.where === 'narration'));
  assert.ok(is.some((i) => i.code === 'DATA_UNSOURCED' && i.scene === 'count' && i.where === 'props.value'));
  assert.ok(is.some((i) => i.code === 'DATA_UNSOURCED' && i.scene === 'doubling'));
  assert.equal(codes(run(story(), null), 'error').includes('NUMBER_UNSOURCED'), true, 'no sheet → everything unsourced');
});

test('claim hygiene: no source, http, future date, stale, unknown scene, low confidence', () => {
  const s = sheet(); const c = s.claims[1];
  c.sources = []; s.claims[2].sources[0].url = 'http://example.com/x'; s.claims[3].checked = '2027-01-01';
  s.claims[4].checked = '2024-01-01'; s.claims[5].scenes = [...s.claims[5].scenes, 'nope']; s.claims[6].confidence = 'low';
  const is = codes(run(story(), s));
  for (const k of ['CLAIM_NO_SOURCE', 'SOURCE_NOT_HTTPS', 'CHECKED_IN_FUTURE', 'CHECK_STALE', 'CLAIM_UNKNOWN_SCENE', 'LOW_CONFIDENCE']) assert.ok(is.includes(k), k);
  assert.ok(codes(run(story(), s, { stage: 'voice' }), 'error').includes('LOW_CONFIDENCE'));
});

test('en/hi/te completeness: untranslated, wrong script, numbers differ, placeholders', () => {
  const st = story();
  st.scenes[0].narration.hi = st.scenes[0].narration.en;
  st.scenes[1].text = { en: 'Timeline', hi: 'Timeline हिंदी', te: 'Timeline' };
  (st.scenes[2].narration as any).te = 'Intel 4004లో కేవలం {{count}}2,400 ట్రాన్సిస్టర్లు ఉండేవి.';
  st.scenes[3].narration.en += ' [VERIFY]';
  const is = run(st, sheet());
  assert.ok(is.some((i) => i.code === 'UNTRANSLATED' && i.lang === 'hi' && i.scene === 'intro'));
  assert.ok(is.some((i) => i.code === 'UNTRANSLATED' && i.lang === 'te' && i.scene === 'timeline'));
  assert.ok(is.some((i) => i.code === 'NUMBERS_DIFFER' && i.lang === 'te' && i.scene === 'count'));
  assert.ok(is.some((i) => i.code === 'MARKER_LEFT' && i.level === 'warn'));
  assert.ok(run(st, sheet(), { stage: 'voice' }).some((i) => i.code === 'MARKER_LEFT' && i.level === 'error'));
  const st2 = story(); st2.scenes[0].narration.te = 'Your phone {{switches}}switches latin only';
  assert.ok(run(st2, sheet()).some((i) => i.code === 'WRONG_SCRIPT' && i.lang === 'te'));
});

test('reading speed: long scene, dense screen text, fast voice, length target, banned words', () => {
  const st = story();
  st.scenes[3].narration.en = 'Then the count kept doubling, about every two years. '.repeat(6);
  st.scenes[5].narration.en = 'This is insane. ' + st.scenes[5].narration.en;
  const is = codes(run(st, sheet()));
  assert.ok(is.includes('SCENE_TOO_LONG')); assert.ok(is.includes('BANNED_WORD')); assert.ok(is.includes('SCREEN_TEXT_TOO_FAST'));
  const fast = { version: 1 as const, lang: 'en' as const, source: 'test', scenes: Object.fromEntries(story().scenes.map((s) => [s.id, { from: 0, to: 1.5, cues: {} }])) };
  assert.ok(codes(run(story(), sheet(), { voice: { en: fast } })).includes('VOICE_TOO_FAST'));
  const t = codes(run(story(), sheet(), { targetMinutes: [5, 8] }));
  assert.ok(t.includes('LENGTH_OFF_TARGET') && t.includes('SECTION_MISSING'));
});

test('sources: deduped in order of use; card + description; card completeness check', () => {
  const list = sourceList(story(), sheet());
  assert.equal(new Set(list.map((s) => s.url)).size, list.length);
  assert.equal(list[0].publisher, "Tom's Hardware", 'first source belongs to the intro scene');
  assert.match(descriptionText(story(), sheet()), /^Sources\n1\. /);
  const raw = structuredClone(demoRaw);
  const card = sourcesCard(story(), sheet());
  raw.scenes.push({ id: 'sources', section: 'sources', component: 'Sources', narration: { en: 'Sources.', hi: 'स्रोत।', te: 'మూలాలు.' }, props: { ...card, items: card.items.slice(1) } });
  const is = run(Story.parse(raw), sheet());
  assert.ok(codes(is).includes('SOURCES_CARD_INCOMPLETE'));
  assert.ok(!is.some((i) => i.scene === 'sources' && i.code === 'NUMBER_UNSOURCED'), 'years in source titles are citations, not claims');
  assert.match(readAloud(story()), /\[0:00\] intro · Title/);
});

test('CLI: bit:check exits 0 on the demo (draft) and 1 at stage voice', () => {
  const cli = fileURLToPath(new URL('../scripts/bit-facts.mjs', import.meta.url));
  const demo = fileURLToPath(new URL('../src/bit/stories/demo.json', import.meta.url));
  assert.match(execFileSync(process.execPath, [cli, 'check', demo], { encoding: 'utf8' }), /0 errors/);
  assert.equal(spawnSync(process.execPath, [cli, 'check', demo, '--stage', 'voice'], { encoding: 'utf8' }).status, 1);
});

test('research statuses (bit-explorer-research): WRONG/UNVERIFIED block, ESTIMATE needs a hedge, tertiary-only', () => {
  const s = sheet();
  s.claims[0].status = 'WRONG'; s.claims[1].status = 'UNVERIFIED'; s.claims[2].status = 'STALE';
  s.claims[8].status = 'ESTIMATE'; // transistor-switch: scene narration has no hedge word
  s.claims[4].sources = s.claims[4].sources.map((x) => ({ ...x, type: 'tertiary' as const }));
  const is = run(story(), s);
  for (const k of ['STATUS_WRONG', 'STATUS_UNVERIFIED']) assert.ok(codes(is, 'error').includes(k), k);
  for (const k of ['STATUS_STALE', 'ESTIMATE_UNHEDGED', 'TERTIARY_ONLY']) assert.ok(codes(is, 'warn').includes(k), k);
  assert.ok(!is.some((i) => i.code === 'ESTIMATE_UNHEDGED' && i.claim === 'moores-law-two-years'), '"about every two years" is hedged');
  const v = codes(run(story(), s, { stage: 'voice' }), 'error');
  assert.ok(v.includes('STATUS_STALE') && v.includes('TERTIARY_ONLY'));
});

test('number + map pieces: Counter, BigReveal, UnitConvert (value + rate), ScaleLadder, Map values/markers need claims', () => {
  const raw = structuredClone(demoRaw);
  const L = (s: string) => ({ en: s, hi: 'हिंदी ' + s, te: 'తెలుగు ' + s });
  const scene = (id: string, component: string, props: object) => ({ id, component, narration: L('A short line.'), props });
  raw.scenes.push(
    scene('n-counter', 'Counter', { value: 4200000000, currency: 'USD' }),
    scene('n-reveal', 'BigReveal', { value: 31557600 }),
    scene('n-convert', 'UnitConvert', { value: 1000, from: 'USD', to: 'INR', rate: { value: 92.74, asOf: '10 Dec 2026', source: 'Wise' } }),
    scene('n-ladder', 'ScaleLadder', { steps: [{ label: L('Grain'), value: 0.06 }, { label: L('Field'), value: 7140 }] }),
    scene('n-map', 'Map', { map: 'india', values: { TG: 35 }, markers: [{ lon: 78.47, lat: 17.38, value: 10 }] }),
  );
  const st = Story.parse(raw);
  const s = sheet();
  s.claims.push({ id: 'covered', text: 'Covered values.', kind: 'number', values: [4200000000, 1000, 7140, 35], scenes: ['n-counter', 'n-convert', 'n-ladder', 'n-map'], sources: s.claims[3].sources, checked: TODAY, confidence: 'high', verified: false });
  const miss = run(st, s).filter((i) => i.code === 'DATA_UNSOURCED').map((i) => `${i.scene} ${i.where}`).sort();
  assert.deepEqual(miss, ['n-convert props.rate.value', 'n-ladder props.steps[0].value', 'n-map props.markers[0].value', 'n-reveal props.value']);
  assert.ok(!run(st, s).some((i) => i.code === 'NUMBER_UNSOURCED' && i.scene === 'n-convert'), 'rate asOf date and source are metadata, not claims');
});
