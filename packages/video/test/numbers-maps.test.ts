// Bit Explorer number + map pieces: formatting (en/hi/te, lakh/crore), units, schema entries, map data + projection.
// Pure logic only; the components are checked by eye with scripts/preview-numbers.mjs. Run: node --test test/numbers-maps.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatNumber, formatParts, group, sayNumber, unitFor } from '../src/video-core/data-viz/format.ts';
import { convert, rateOf, UNITS } from '../src/video-core/data-viz/units.ts';
import { numberMapProps } from '../src/showcase/storyboard/number-map-schema.ts';
import { Story, toJsonSchema, COMPONENTS } from '../src/showcase/storyboard/schema.ts';
import { MAPS, focusBox, findRegion, project } from '../src/video-core/maps/index.ts';
import { fontFiles } from '../src/video-core/fonts.ts';
// Monodot's reference implementation (web app formatting); Bit's must agree on Indian grouping.
import { formatCompactINR, formatINR, groupIndian } from '../../react/src/india.js';

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));

test('grouping: Indian vs western, and parity with Monodot india.js', () => {
  assert.equal(group('1234567', 'indian'), '12,34,567');
  assert.equal(group('1234567', 'western'), '1,234,567');
  for (const n of ['1', '999', '1000', '99999', '100000', '12345678901']) assert.equal(group(n, 'indian'), groupIndian(n), n);
  assert.equal(formatNumber(1234567.5, { currency: 'INR', decimals: 2, fixed: true }), formatINR(1234567.5));
});

test('default system follows language and currency', () => {
  assert.equal(formatNumber(31557600, { lang: 'en' }), '31,557,600');
  assert.equal(formatNumber(31557600, { lang: 'hi' }), '3,15,57,600');
  assert.equal(formatNumber(31557600, { lang: 'te' }), '3,15,57,600');
  assert.equal(formatNumber(1500000, { lang: 'en', currency: 'INR' }), '₹15,00,000', 'INR is Indian even in English');
  assert.equal(formatNumber(1500000, { lang: 'hi', currency: 'USD' }), '$1,500,000', 'USD is western even in Hindi');
});

test('compact: lakh/crore and K/M/B, matching formatCompactINR in English', () => {
  for (const n of [45000, 1250000, 12500000, 345e7, 3.5e12]) assert.equal(formatNumber(n, { currency: 'INR', compact: true }), formatCompactINR(n), String(n));
  assert.equal(formatNumber(4.2e9, { currency: 'USD', compact: true }), '$4.2B');
  assert.equal(formatNumber(12000, { compact: true }), '12K');
  assert.equal(formatNumber(4500, { compact: true }), '4,500', 'under 10,000 stays full');
  assert.equal(formatNumber(1.25e7, { lang: 'en', system: 'indian', compact: 'long' }), '1.25 crore');
});

test('compact words in hi/te; Telugu singular for exactly 1', () => {
  assert.equal(formatNumber(1250000, { lang: 'hi', currency: 'INR', compact: true }), '₹12.5 लाख');
  assert.equal(formatNumber(2.5e7, { lang: 'hi', compact: true }), '2.5 करोड़');
  assert.equal(formatNumber(1250000, { lang: 'te', currency: 'INR', compact: true }), '₹12.5 లక్షలు');
  assert.equal(formatNumber(1e7, { lang: 'te', compact: true }), '1 కోటి');
  assert.equal(formatNumber(2e7, { lang: 'te', compact: true }), '2 కోట్లు');
  assert.equal(formatNumber(4.2e9, { lang: 'te', currency: 'USD', compact: true }), '$4.2 బిలియన్లు');
  assert.equal(sayNumber(1.4e9, { lang: 'hi' }), '140 करोड़');
});

test('signs, zero, locking and hair space', () => {
  assert.equal(formatNumber(-1500, { currency: 'INR' }), '−₹1,500');
  assert.equal(formatNumber(0.004, { decimals: 2 }), '0', 'no −0 / +0');
  assert.equal(formatNumber(250, { sign: true }), '+250');
  assert.equal(unitFor(4.2e9, { compact: true, currency: 'USD' }), 'billion');
  assert.equal(formatNumber(8e8, { currency: 'USD', compact: true, unit: 'billion', decimals: 2, fixed: true }), '$0.80B', 'counter locked to the final unit');
  assert.equal(formatNumber(5, { currency: 'INR', hairSpace: true }), '₹ 5');
  assert.equal(formatParts(1250000, { currency: 'INR', compact: true }).unit, ' L');
});

test('units: exact factors, temperature, category guard', () => {
  assert.equal(convert(1, 'mi', 'km'), 1.609344);
  assert.equal(convert(100, 'C', 'F'), 212);
  assert.ok(Math.abs(convert(98.6, 'F', 'C') - 37) < 1e-9);
  assert.equal(convert(1, 'GiB', 'MB'), 1073.741824);
  assert.equal(convert(1, 'kWh', 'J'), 3.6e6);
  assert.equal(rateOf('C', 'F'), null);
  assert.throws(() => convert(1, 'km', 'kg'), /Cannot convert/);
  for (const [k, u] of Object.entries(UNITS)) assert.ok(u.f > 0, k);
});

test('schema: new components registered; preview story valid; bad props rejected', () => {
  for (const c of ['Counter', 'BigReveal', 'UnitConvert', 'ScaleLadder', 'Map']) assert.ok(COMPONENTS.includes(c as never), c);
  for (const c of ['Title', 'BigNumber', 'Timeline', 'BarChart', 'Diagram']) assert.ok(COMPONENTS.includes(c as never), `existing ${c} kept`);
  const story = read('../src/showcase/stories/numbers-maps.json');
  assert.equal(Story.safeParse(story).success, true);
  assert.equal(Story.safeParse(read('../src/showcase/stories/demo.json')).success, true, 'existing demo still valid');
  const js = toJsonSchema() as any; assert.ok(js.$defs.MapProps && js.$defs.CounterProps && js.$defs.UnitConvertProps);
  const bad = (i: number, f: (p: any) => void) => { const s = structuredClone(story); f(s.scenes[i].props); return Story.safeParse(s).success; };
  const idx = (id: string) => story.scenes.findIndex((s: any) => s.id === id);
  assert.equal(bad(idx('convert-money'), (p) => delete p.rate), false, 'currency needs a dated rate');
  assert.equal(bad(idx('convert-miles'), (p) => (p.to = 'kg')), false, 'length → mass rejected');
  assert.equal(bad(idx('map-india'), (p) => (p.highlight = [{ id: 'Atlantis' }])), false, 'unknown region rejected');
  assert.equal(bad(idx('ladder-time'), (p) => (p.steps = p.steps.slice(0, 1))), false, 'ladder needs 2+ steps');
});

test('map data: every state / UT present, names in 3 languages, India drawn with the official outline', () => {
  const india = MAPS.india, us = MAPS.us;
  assert.equal(india.regions.length, 36, '28 states + 8 union territories');
  assert.equal(india.regions.filter((r) => r.kind === 'state').length, 28);
  assert.equal(us.regions.length, 51, '50 states + DC');
  for (const m of [india, us]) for (const r of m.regions) { assert.ok(r.d.startsWith('M') && r.d.length > 20, r.id); for (const l of ['en', 'hi', 'te'] as const) assert.ok(r.name[l], `${r.id} ${l}`); }
  assert.ok(india.outline && india.source.includes("India's point of view"));
  // Ladakh includes Aksai Chin and Gilgit-Baltistan (India's official map): its box reaches past 37°N and 79°E.
  const [lx, ly] = project(india, 79.5, 35.2); const la = findRegion(india, 'Ladakh')!.bbox;
  assert.ok(lx > la[0] && lx < la[0] + la[2] && ly > la[1] && ly < la[1] + la[3], 'Aksai Chin inside Ladakh');
  const [gx, gy] = project(india, 74.3, 35.9); assert.ok(gx > la[0] && gy > la[1] && gy < la[1] + la[3], 'Gilgit inside Ladakh');
});

test('projection matches the build script; markers land in their state', () => {
  for (const m of Object.values(MAPS)) for (const c of m.checks) {
    const [x, y] = project(m, c.lon, c.lat);
    assert.ok(Math.abs(x - c.x) < 0.01 && Math.abs(y - c.y) < 0.01, `${m.id} ${c.name}`);
    const [bx, by, bw, bh] = findRegion(m, c.region)!.bbox; const tol = 6;
    assert.ok(x > bx - tol && x < bx + bw + tol && y > by - tol && y < by + bh + tol, `${c.name} in ${c.region}`);
  }
});

test('region lookup and zoom box', () => {
  assert.equal(findRegion(MAPS.india, 'TG')?.id, 'IN-TG');
  assert.equal(findRegion(MAPS.india, 'ts')?.id, 'IN-TG', 'vehicle code works');
  assert.equal(findRegion(MAPS.us, 'texas')?.id, 'US-TX');
  const f = focusBox(MAPS.india, ['IN-TG', 'IN-AP'], [], 0.2, 16 / 9);
  assert.ok(Math.abs(f[2] / f[3] - 16 / 9) < 1e-9);
  const tg = findRegion(MAPS.india, 'TG')!.bbox; assert.ok(f[0] <= tg[0] && f[1] <= tg[1] && f[0] + f[2] >= tg[0] + tg[2]);
  assert.ok(numberMapProps);
});

test('₹ fix: Bit uses Monodot\'s patched Space Grotesk for latin-ext', () => {
  const sg = fontFiles.filter((f) => f.family === 'Space Grotesk' && f.unicodeRange.includes('U+20AD-20C0'));
  assert.equal(sg.length, 1); assert.match(sg[0].from ?? '', /react\/fonts\/space-grotesk-latin-ext/);
});
