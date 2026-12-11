// Find the numbers a viewer hears or reads, in English, Hindi and Telugu. Pure; used by check.ts.
import { speakable, type LangT, type SceneT } from '../storyboard/schema.ts';

export type NumToken = { raw: string; value: number; kind: 'digits' | 'words' | 'magnitude'; index: number; end: number };

const UNIT: Array<[RegExp, number]> = [
  [/^(K|[Tt]housand)$/, 1e3], [/^(M|Mn|[Mm]illion)$/, 1e6], [/^(B|Bn|[Bb]illion)$/, 1e9], [/^(T|Tn|[Tt]rillion)$/, 1e12],
  [/^([Ll]akhs?|लाख|లక్ష)/, 1e5], [/^([Cc]rores?|करोड़|करोड|కోట్ల|కోటి|కోట్లు)/, 1e7], [/^(अरब)/, 1e9], [/^(खरब)/, 1e11],
];
// Single-letter units are upper case only, so "5 m" (metres) is not read as five million.
const UNIT_WORDS = 'K|Mn|M|Bn|B|Tn|T|[Tt]housand|[Mm]illion|[Bb]illion|[Tt]rillion|[Ll]akhs?|[Cc]rores?|लाख|करोड़|करोड|अरब|खरब|లక్ష\\S*|కోట్ల\\S*|కోటి\\S*|కోట్లు';
// Digits not glued to a Latin letter or digit on the left (M2, s01) or a Latin letter on the right (1st, 4K handled as unit).
const DIGITS = new RegExp(`(?<![A-Za-z0-9.,])(\\d{1,3}(?:,\\d{2,3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)(?:\\s?(${UNIT_WORDS})(?![A-Za-z]))?(?![A-Za-z0-9])`, 'gu');

const SMALL: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90,
};
const SCALE: Record<string, number> = { hundred: 100, thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 };
const MAGNITUDE: Record<string, number> = { hundreds: 100, thousands: 1e3, millions: 1e6, billions: 1e9, trillions: 1e12 };

/** Spoken English numbers: "twelve thousand", "two hundred and fifty", "1.5 million". Lone words under 10 are skipped (too often not a claim). */
function spelled(text: string): NumToken[] {
  const out: NumToken[] = []; const re = /[A-Za-z]+(?:-[A-Za-z]+)?/g; let m: RegExpExecArray | null;
  let run: { start: number; end: number; total: number; cur: number; words: number; raw: string[] } | null = null;
  const flush = () => {
    if (run) { const v = run.total + run.cur; if (run.words > 1 || v >= 10) out.push({ raw: run.raw.join(' '), value: v, kind: 'words', index: run.start, end: run.end }); }
    run = null;
  };
  while ((m = re.exec(text))) {
    const w = m[0].toLowerCase(); const parts = w.split('-');
    const isNum = parts.every((p) => p in SMALL) || w in SCALE;
    const gap = run ? text.slice(run.end, m.index) : '';
    if (w === 'and' && run && /^\s+$/.test(gap)) continue;
    if (!isNum || (run && !/^[\s,]*(and\s+)?$/i.test(gap))) { flush(); if (!isNum) {
      if (w in MAGNITUDE) out.push({ raw: m[0], value: MAGNITUDE[w], kind: 'magnitude', index: m.index, end: m.index + m[0].length });
      continue; } }
    run ??= { start: m.index, end: m.index, total: 0, cur: 0, words: 0, raw: [] };
    if (w in SCALE) { const s = SCALE[w]; if (s === 100) run.cur = (run.cur || 1) * 100; else { run.total += (run.cur || 1) * s; run.cur = 0; } }
    else run.cur += parts.reduce((n, p) => n + SMALL[p], 0);
    run.words++; run.end = m.index + m[0].length; run.raw.push(m[0]);
  }
  flush();
  return out;
}

/** Every number in a string. `names` (e.g. "Intel 4004") are blanked first so model numbers don't count. */
export function numbers(text: string, lang: LangT, names: string[] = []): NumToken[] {
  let s = speakable(text);
  for (const n of names) s = s.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (x) => ' '.repeat(x.length));
  const out: NumToken[] = [];
  for (const m of s.matchAll(DIGITS)) {
    let v = Number(m[1].replace(/,/g, ''));
    if (m[2]) { const u = UNIT.find(([re]) => re.test(m[2])); if (u) v *= u[1]; }
    out.push({ raw: m[0].trim(), value: round(v), kind: 'digits', index: m.index!, end: m.index! + m[0].length });
  }
  if (lang === 'en') {
    // "1.5 million" is already a digits token; skip a words token that only repeats its unit.
    for (const t of spelled(s)) if (!out.some((d) => t.index >= d.index && t.index < d.end)) out.push(t);
  }
  return out.sort((a, b) => a.index - b.index);
}
const round = (v: number) => Math.round(v * 1e6) / 1e6;

/** Same value, allowing display rounding ("1.2 M" for 1,200,000; "134 B"). */
export const sameValue = (a: number, b: number, tol = 0.005) => a === b || Math.abs(a - b) <= Math.abs(b) * tol;
/** "billions" is covered by any value from 1e9 up to (not including) 1e12. */
export const inMagnitude = (mag: number, v: number) => v >= mag && v < mag * 1000;

/** A string the viewer reads or hears, with where it came from. */
export type Spot = { scene: string; where: string; text: string; lang: LangT };
const SKIP_KEYS = new Set(['at', 'cue', 'id', 'from', 'to', 'src', 'pose', 'poses', 'tone', 'shape', 'size', 'align', 'facing', 'scale', 'box', 'x', 'y', 'w', 'h', 'weight', 'bend', 'height', 'tickStep', 'decimals', 'variant', 'url', 'icon', 'name', 'zoomIcon', 'kind', 'compare', 'accent', 'draw',
  // number + map pieces: formatting options, map ids and the date/source of a rate are not claims
  'currency', 'system', 'compact', 'layout', 'map', 'style', 'zoom', 'asOf', 'source', 'lon', 'lat', 'tone']);

function walk(v: unknown, path: string, lang: LangT, push: (where: string, text: string) => void) {
  if (typeof v === 'string') { push(path, v); return; }
  if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${path}[${i}]`, lang, push)); return; }
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (typeof o.en === 'string' && typeof o.hi === 'string' && typeof o.te === 'string') { push(path, o[lang] as string); return; }
    for (const [k, x] of Object.entries(o)) if (!SKIP_KEYS.has(k)) walk(x, path ? `${path}.${k}` : k, lang, push);
  }
}

/** All narration and on-screen strings of a scene in one language. */
export function spots(scene: SceneT, lang: LangT): Spot[] {
  const out: Spot[] = []; const push = (where: string, text: string) => out.push({ scene: scene.id, where, text, lang });
  push('narration', scene.narration[lang]);
  if (scene.text) push('text', scene.text[lang]);
  // The Sources card lists source titles ("1947: Invention of..."); they are citations, not claims.
  if (scene.component !== 'Sources') walk(scene.props, 'props', lang, push);
  scene.layers.forEach((l, i) => { if (l.component !== 'Sources') walk(l.props, `layers[${i}].props`, lang, push); });
  return out;
}
/** On-screen strings only (no narration). */
export const screenSpots = (scene: SceneT, lang: LangT) => spots(scene, lang).filter((s) => s.where !== 'narration');

/** Numbers drawn from data props rather than text: BigNumber, BarChart, Timeline years, Counter, BigReveal, UnitConvert (value + rate), ScaleLadder steps, Map values + marker values. */
export function dataNumbers(scene: SceneT): Array<{ where: string; value: number }> {
  const out: Array<{ where: string; value: number }> = [];
  const take = (component: string, props: any, base: string) => {
    if (component === 'BigNumber') out.push({ where: `${base}.value`, value: props.value });
    if (component === 'BarChart') props.bars.forEach((b: any, i: number) => out.push({ where: `${base}.bars[${i}].value`, value: b.value }));
    if (component === 'Timeline') props.events.forEach((e: any, i: number) => out.push({ where: `${base}.events[${i}].at`, value: e.at }));
    // Number + map pieces (src/video-core/data-viz). Converted UnitConvert outputs are arithmetic on value × rate, so only the inputs need claims.
    if (component === 'Counter' || component === 'BigReveal') out.push({ where: `${base}.value`, value: props.value });
    if (component === 'UnitConvert') {
      out.push({ where: `${base}.value`, value: props.value });
      if (props.rate) out.push({ where: `${base}.rate.value`, value: props.rate.value });
    }
    if (component === 'ScaleLadder') props.steps.forEach((st: any, i: number) => out.push({ where: `${base}.steps[${i}].value`, value: st.value }));
    if (component === 'Map') {
      for (const [k, v] of Object.entries(props.values ?? {})) out.push({ where: `${base}.values.${k}`, value: v as number });
      (props.markers ?? []).forEach((m: any, i: number) => { if (m.value != null) out.push({ where: `${base}.markers[${i}].value`, value: m.value }); });
    }
  };
  take(scene.component, scene.props, 'props');
  scene.layers.forEach((l, i) => take(l.component, l.props, `layers[${i}].props`));
  return out;
}
