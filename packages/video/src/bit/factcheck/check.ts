// Storyboard + claims sheet checker. Pure: returns issues; scripts/bit-facts.mjs prints them and sets the exit code.
import { LANGS, speakable, type LangT, type SceneT, type StoryT } from '../storyboard/schema.ts';
import { READ_CPS, type VoiceTiming } from '../storyboard/voice.ts';
import tokens from '../../video-core/tokens.ts';
import { STAGES, type ClaimsSheetT, type ClaimT, type SourceT, type Stage } from './claims.ts';
import { dataNumbers, inMagnitude, numbers, sameValue, screenSpots, spots, type NumToken } from './extract.ts';

export type Level = 'error' | 'warn' | 'info';
export type Issue = { level: Level; code: string; message: string; scene?: string; claim?: string; where?: string; lang?: LangT };

export const LIMITS = {
  wpm: { target: 155, max: 175, min: 120 },
  sceneSeconds: { min: 3, max: 15 },
  screenWords: 6,            // per on-screen string (skill: on-screen text <= 6 words)
  readWordsPerSecond: 3,     // ~180 wpm silent reading while listening; above this viewers can't finish the text
  coldOpenSeconds: 45,
  langRatio: 1.4,            // hi/te narration may run this much longer than en before it needs tightening
  maxSourceAgeDays: 365,
  shortSentenceShare: [0.45, 0.65] as const,
};

/** Banned in narration (bit-explorer-script skill, rule 10) plus calls to action. */
export const BANNED = ['freaking', 'insane', 'mind-blowing', 'mind blowing', "you won't believe", 'ladies and gentlemen', 'evil', 'like and subscribe', 'smash that'];
/** Words that mark a spoken estimate. Magnitude words ("billions") already hedge. */
const HEDGE = /\b(about|roughly|around|nearly|almost|approximately|estimated?|some|up to|more than|over|under|less than|hundreds|thousands|millions|billions|trillions)\b/i;
const MARKER = /\[VERIFY\]|\bTODO\b|\bTBD\b|\bXXX\b/;
const SCRIPT: Record<'hi' | 'te', RegExp> = { hi: /[ऀ-ॿ]/, te: /[ఀ-౿]/ };

export type CheckOptions = {
  stage?: Stage;                                   // draft (default) | voice | upload
  today?: string;                                  // YYYY-MM-DD; tests pin it
  voice?: Partial<Record<LangT, VoiceTiming>>;     // real timing, when the voice exists
  targetMinutes?: [number, number];                // e.g. [5, 8] for a full video; omit for demos
};

/** Seconds of speech per scene: real voice timing if given, else the reading-speed estimate used by the renderer. */
export function sceneSeconds(scene: SceneT, lang: LangT, voice?: VoiceTiming) {
  const clip = voice?.scenes[scene.id];
  const speech = clip ? clip.to - clip.from : speakable(scene.narration[lang]).length / READ_CPS[lang];
  const pad = (tokens.motion.scenePad.lead + tokens.motion.scenePad.tail) / 1000;
  return { speech, total: Math.max(scene.duration ?? 0, speech + pad) };
}

const wordsOf = (s: string) => speakable(s).split(/\s+/).filter(Boolean);
const sentences = (s: string) => speakable(s).split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);

export function check(story: StoryT, sheet: ClaimsSheetT | null, opts: CheckOptions = {}): Issue[] {
  const stage = opts.stage ?? 'draft'; const strict = stage !== 'draft';
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const out: Issue[] = []; const add = (i: Issue) => out.push(i);
  const sceneIds = new Set(story.scenes.map((s) => s.id));
  const claims = sheet?.claims ?? [];
  const used = new Set<string>();

  if (!sheet) add({ level: strict ? 'error' : 'warn', code: 'NO_CLAIMS_SHEET', message: `no claims sheet for "${story.id}". Create one: npm run bit:facts -- init <story.json>` });
  else if (sheet.story !== story.id) add({ level: 'error', code: 'SHEET_STORY_MISMATCH', message: `claims sheet is for "${sheet.story}", storyboard is "${story.id}"` });

  // 1. Every number (spoken, on screen, or in chart data) is covered by a claim for that scene, or exempted.
  const names = sheet?.names ?? [];
  const exempt = sheet?.exempt ?? [];
  const claimsFor = (scene: string) => claims.filter((c) => c.scenes.includes(scene));
  const isExempt = (scene: string, value: number, text: string) => exempt.some((e) => (!e.scene || e.scene === scene) && ((e.value != null && sameValue(value, e.value)) || (e.phrase != null && text.toLowerCase().includes(e.phrase.toLowerCase()))));
  const cover = (scene: string, tok: NumToken | { value: number; kind: 'data' }, text: string, span?: [number, number]): ClaimT | undefined =>
    claimsFor(scene).find((c) =>
      (c.values ?? []).some((v) => (tok.kind === 'magnitude' ? inMagnitude(tok.value, v) : sameValue(tok.value, v))) ||
      (span && (c.phrases ?? []).some((p) => { const t = speakable(text).toLowerCase(); let i = t.indexOf(p.toLowerCase()); while (i >= 0) { if (i <= span[0] && i + p.length >= span[1]) return true; i = t.indexOf(p.toLowerCase(), i + 1); } return false; })));

  for (const scene of story.scenes) {
    for (const sp of spots(scene, 'en')) {
      for (const tok of numbers(sp.text, 'en', names)) {
        const c = cover(scene.id, tok, sp.text, [tok.index, tok.end]);
        if (c) used.add(c.id);
        else if (!isExempt(scene.id, tok.value, sp.text)) add({ level: 'error', code: 'NUMBER_UNSOURCED', scene: scene.id, where: sp.where, message: `"${tok.raw}" has no claim in the claims sheet for this scene` });
      }
      // Phrase-only claims (no digits) count as used when their phrase appears.
      for (const c of claimsFor(scene.id)) if ((c.phrases ?? []).some((p) => speakable(sp.text).toLowerCase().includes(p.toLowerCase()))) used.add(c.id);
      if (MARKER.test(sp.text)) add({ level: strict ? 'error' : 'warn', code: 'MARKER_LEFT', scene: scene.id, where: sp.where, lang: 'en', message: `placeholder left in text: ${sp.text.match(MARKER)![0]}` });
    }
    for (const d of dataNumbers(scene)) {
      const c = cover(scene.id, { value: d.value, kind: 'data' }, '');
      if (c) used.add(c.id);
      else if (!isExempt(scene.id, d.value, '')) add({ level: 'error', code: 'DATA_UNSOURCED', scene: scene.id, where: d.where, message: `chart/number value ${d.value} has no claim for this scene` });
    }
  }

  // 2. Claims are sourced, fresh, verified by a person.
  for (const c of claims) {
    const at = { claim: c.id };
    for (const s of c.scenes) if (!sceneIds.has(s)) add({ ...at, level: 'error', code: 'CLAIM_UNKNOWN_SCENE', message: `claim refers to scene "${s}", which is not in the storyboard` });
    if (!c.sources.length) add({ ...at, level: 'error', code: 'CLAIM_NO_SOURCE', message: 'claim has no source' });
    for (const s of c.sources) if (!s.url.startsWith('https://')) add({ ...at, level: 'error', code: 'SOURCE_NOT_HTTPS', message: `source is not https: ${s.url}` });
    if (c.sources.length && !c.sources.some((s) => s.type === 'primary')) add({ ...at, level: 'info', code: 'NO_PRIMARY_SOURCE', message: 'no primary source; fine for context, weak for a headline number' });
    const age = (Date.parse(today) - Date.parse(c.checked)) / 864e5;
    if (age < 0) add({ ...at, level: 'error', code: 'CHECKED_IN_FUTURE', message: `checked date ${c.checked} is after ${today}` });
    else if (age > LIMITS.maxSourceAgeDays) add({ ...at, level: 'warn', code: 'CHECK_STALE', message: `sources last checked ${c.checked} (${Math.round(age)} days ago); re-check before voicing` });
    if (c.confidence === 'low') add({ ...at, level: strict ? 'error' : 'warn', code: 'LOW_CONFIDENCE', message: 'confidence is low: find a better source, soften the wording, or cut it' });
    if (c.status === 'WRONG' || c.status === 'UNVERIFIED') add({ ...at, level: 'error', code: `STATUS_${c.status}`, message: c.status === 'WRONG' ? 'research found the source contradicts this claim; use the rewrite' : 'no acceptable source found; cut it' });
    if (c.status === 'STALE') add({ ...at, level: strict ? 'error' : 'warn', code: 'STATUS_STALE', message: 'figure is older than 12 months: re-check, or say "as of <year>"' });
    if (c.status === 'WEAK') add({ ...at, level: 'warn', code: 'STATUS_WEAK', message: 'weak sourcing: hedge in the same clause and name the source, or cut' });
    if (c.status === 'ESTIMATE' && !c.scenes.some((id) => HEDGE.test(speakable(story.scenes.find((x) => x.id === id)?.narration.en ?? '')))) add({ ...at, level: 'warn', code: 'ESTIMATE_UNHEDGED', message: 'an estimate is spoken without "about / roughly / around / nearly"' });
    if (!c.status) add({ ...at, level: 'info', code: 'NO_STATUS', message: 'no research status (VERIFIED, ESTIMATE, WEAK…)' });
    if (c.sources.length && c.sources.every((s) => s.type === 'tertiary')) add({ ...at, level: strict ? 'error' : 'warn', code: 'TERTIARY_ONLY', message: 'only tertiary sources (Wikipedia etc.); find the primary it cites' });
    if (c.onScreenCite && wordsOf(c.onScreenCite).length > LIMITS.screenWords) add({ ...at, level: 'warn', code: 'CITE_LONG', message: `on-screen cite is over ${LIMITS.screenWords} words` });
    if (!c.verified) add({ ...at, level: strict ? 'error' : 'warn', code: 'CLAIM_UNVERIFIED', message: 'not verified by a person yet (set verified + verifiedBy after reading the sources)' });
    else if (!c.verifiedBy) add({ ...at, level: 'error', code: 'VERIFIED_WITHOUT_NAME', message: 'verified is true but verifiedBy is empty' });
    if (MARKER.test(c.text)) add({ ...at, level: strict ? 'error' : 'warn', code: 'MARKER_LEFT', message: 'claim text still has a placeholder' });
    if (sheet && !used.has(c.id)) add({ ...at, level: 'warn', code: 'CLAIM_UNUSED', message: 'no number or phrase in its scenes matches this claim (stale claim, or add values/phrases)' });
  }

  // 3. hi/te are complete: translated, in the right script, same numbers as en.
  for (const scene of story.scenes) {
    const en = spots(scene, 'en');
    for (const lang of ['hi', 'te'] as const) {
      const tr = spots(scene, lang);
      tr.forEach((sp, i) => {
        const src = en[i]?.text ?? '';
        if (/[A-Za-z]{3,}/.test(speakable(src)) && isLocalized(scene, sp.where)) {
          if (src === sp.text) add({ level: 'error', code: 'UNTRANSLATED', scene: scene.id, where: sp.where, lang, message: `${lang} text is identical to en` });
          else if (!SCRIPT[lang].test(sp.text)) add({ level: 'error', code: 'WRONG_SCRIPT', scene: scene.id, where: sp.where, lang, message: `${lang} text has no ${lang === 'hi' ? 'Devanagari' : 'Telugu'} letters` });
        }
        if (MARKER.test(sp.text)) add({ level: strict ? 'error' : 'warn', code: 'MARKER_LEFT', scene: scene.id, where: sp.where, lang, message: `placeholder left in ${lang} text` });
      });
      const a = valueSet(en, 'en', names), b = valueSet(tr, lang, names);
      const missing = [...a].filter((v) => ![...b].some((x) => sameValue(x, v))), extra = [...b].filter((v) => ![...a].some((x) => sameValue(x, v)));
      if (missing.length || extra.length) add({ level: 'warn', code: 'NUMBERS_DIFFER', scene: scene.id, lang, message: `${lang} numbers differ from en${missing.length ? `; missing ${missing.join(', ')}` : ''}${extra.length ? `; extra ${extra.join(', ')}` : ''}` });
    }
  }

  // 4. Reading speed and pacing.
  const total: Record<LangT, number> = { en: 0, hi: 0, te: 0 };
  for (const scene of story.scenes) {
    for (const lang of LANGS) {
      const { speech, total: secs } = sceneSeconds(scene, lang, opts.voice?.[lang]);
      total[lang] += secs;
      if (lang !== 'en') continue;
      if (speech > LIMITS.sceneSeconds.max) add({ level: 'warn', code: 'SCENE_TOO_LONG', scene: scene.id, message: `about ${speech.toFixed(1)} s of narration on one scene; split it (aim 4-12 s, something new on screen each time)` });
      const screen = screenSpots(scene, 'en');
      const screenWords = screen.reduce((n, s) => n + wordsOf(s.text).length, 0);
      if (screenWords / secs > LIMITS.readWordsPerSecond) add({ level: 'warn', code: 'SCREEN_TEXT_TOO_FAST', scene: scene.id, message: `${screenWords} on-screen words in ${secs.toFixed(1)} s (> ${LIMITS.readWordsPerSecond}/s); cut text or hold the scene longer` });
      if (scene.text && wordsOf(scene.text.en).length > LIMITS.screenWords) add({ level: 'warn', code: 'SCREEN_TEXT_LONG', scene: scene.id, where: 'text', message: `main on-screen text is ${wordsOf(scene.text.en).length} words (max ${LIMITS.screenWords}); it should label, not repeat the narration` });
      const clip = opts.voice?.en?.scenes[scene.id];
      if (clip && speech > 1) {
        const wpm = wordsOf(scene.narration.en).length / (speech / 60);
        if (wpm > LIMITS.wpm.max) add({ level: 'warn', code: 'VOICE_TOO_FAST', scene: scene.id, message: `voice runs ${Math.round(wpm)} wpm (target ${LIMITS.wpm.target}, max ${LIMITS.wpm.max})` });
      }
    }
  }
  for (const lang of ['hi', 'te'] as const) if (total[lang] > total.en * LIMITS.langRatio) add({ level: 'warn', code: 'TRANSLATION_LONG', lang, message: `${lang} runs ${total[lang].toFixed(0)} s vs en ${total.en.toFixed(0)} s (> ${LIMITS.langRatio}×); tighten the translation` });

  // 5. Script style (en narration) and structure.
  const narr = story.scenes.map((s) => speakable(s.narration.en)).join(' ');
  const low = narr.toLowerCase();
  for (const b of BANNED) if (low.includes(b)) add({ level: 'error', code: 'BANNED_WORD', message: `banned in narration: "${b}"`, scene: story.scenes.find((s) => s.narration.en.toLowerCase().includes(b))?.id });
  for (const scene of story.scenes) {
    if (/[()]/.test(scene.narration.en)) add({ level: 'warn', code: 'NARRATION_PARENS', scene: scene.id, message: 'parentheses in narration; write for the ear' });
    const caps = speakable(scene.narration.en).match(/\b[A-Z]{6,}\b/g)?.filter((w) => !names.some((n) => n.includes(w)));
    if (caps?.length) add({ level: 'warn', code: 'ALL_CAPS', scene: scene.id, message: `ALL-CAPS in narration: ${caps.join(', ')}` });
  }
  const sents = story.scenes.flatMap((s) => sentences(s.narration.en));
  const short = sents.filter((s) => s.split(/\s+/).length <= 10).length / (sents.length || 1);
  const [lo, hi] = LIMITS.shortSentenceShare;
  add({ level: opts.targetMinutes && (short < lo || short > hi) ? 'warn' : 'info', code: 'SHORT_SENTENCES', message: `${Math.round(short * 100)}% of sentences are 10 words or fewer (aim ${lo * 100}-${hi * 100}%)` });
  const words = wordsOf(narr).length;
  if (opts.targetMinutes) {
    const [a, b] = opts.targetMinutes; const min = words / LIMITS.wpm.target;
    if (min < a || min > b) add({ level: 'warn', code: 'LENGTH_OFF_TARGET', message: `${words} words ≈ ${min.toFixed(1)} min at ${LIMITS.wpm.target} wpm (target ${a}-${b} min = ${a * LIMITS.wpm.target}-${b * LIMITS.wpm.target} words)` });
    const present = new Set(story.scenes.map((s) => s.section).filter(Boolean));
    for (const sec of ['cold_open', 'mechanism', 'history', 'twist', 'close'] as const) if (!present.has(sec)) add({ level: 'warn', code: 'SECTION_MISSING', message: `no scene tagged section "${sec}"` });
  }
  let t = 0; let openEnds = 0;
  for (const s of story.scenes) { t += sceneSeconds(s, 'en', opts.voice?.en).total; if (s.section === 'cold_open') openEnds = t; }
  if (openEnds > LIMITS.coldOpenSeconds) add({ level: 'warn', code: 'COLD_OPEN_LONG', message: `cold open runs to ${openEnds.toFixed(0)} s (aim ≤ ${LIMITS.coldOpenSeconds} s and state the payoff by then)` });

  // 6. Sources end card lists every source of a used claim.
  const card = story.scenes.flatMap((s) => [s, ...s.layers].filter((x) => x.component === 'Sources').map((x) => x.props as { items: Array<{ url?: string }> }));
  const need = sourceList(story, { ...(sheet ?? { story: story.id, claims: [] }), claims: claims.filter((c) => used.has(c.id)) });
  if (!card.length) add({ level: 'info', code: 'NO_SOURCES_CARD', message: 'no Sources end card in the storyboard (npm run bit:facts -- sources <story>); the description must then carry the list' });
  else {
    const have = new Set(card.flatMap((c) => c.items.map((i) => i.url)).filter(Boolean));
    for (const s of need) if (!have.has(s.url)) add({ level: 'warn', code: 'SOURCES_CARD_INCOMPLETE', message: `Sources card is missing ${s.publisher}: ${s.url}` });
  }

  // 7. Human sign-offs for the stage.
  for (const g of STAGES[stage]) if (!sheet?.signoff?.[g]) add({ level: 'error', code: 'SIGNOFF_MISSING', message: `"${g}" gate has no sign-off (required at stage ${stage})` });

  return out;
}

function isLocalized(scene: SceneT, where: string) {
  if (where === 'narration' || where === 'text') return true;
  const v = where.split(/\.|\[|\]/).filter(Boolean).reduce<any>((o, k) => (o == null ? o : o[k]), scene);
  return !!(v && typeof v === 'object' && 'en' in v);
}
function valueSet(sp: ReturnType<typeof spots>, lang: LangT, names: string[]) {
  return new Set(sp.flatMap((s) => numbers(s.text, lang, names).filter((t) => t.kind === 'digits').map((t) => t.value)));
}

/** Unique sources of the claims, in the order the video first uses them. Feeds the end card and the description. */
export function sourceList(story: StoryT, sheet: ClaimsSheetT) {
  const order = new Map(story.scenes.map((s, i) => [s.id, i]));
  const ranked = [...sheet.claims].sort((a, b) => Math.min(...a.scenes.map((s) => order.get(s) ?? 1e9)) - Math.min(...b.scenes.map((s) => order.get(s) ?? 1e9)));
  const seen = new Map<string, { publisher: string; title: string; url: string; type: SourceT['type']; quote?: string; claims: string[] }>();
  for (const c of ranked) for (const s of c.sources) {
    const e = seen.get(s.url);
    if (e) { e.claims.push(c.id); e.quote ??= s.quote; } else seen.set(s.url, { publisher: s.publisher, title: s.title, url: s.url, type: s.type, ...(s.quote ? { quote: s.quote } : {}), claims: [c.id] });
  }
  return [...seen.values()];
}

/** Props for a Sources end-card scene. */
export function sourcesCard(story: StoryT, sheet: ClaimsSheetT) {
  return {
    title: { en: 'Sources', hi: 'स्रोत', te: 'మూలాలు' },
    note: { en: 'Links in the description', hi: 'लिंक विवरण में हैं', te: 'లింక్‌లు వివరణలో ఉన్నాయి' },
    more: { en: 'more sources', hi: 'और स्रोत', te: 'మరిన్ని మూలాలు' },
    variant: 'evidence' as const,
    items: sourceList(story, sheet).map((s) => ({ publisher: s.publisher, title: s.title, url: s.url, type: s.type, ...(s.quote ? { quote: s.quote } : {}) })),
  };
}

/** Plain-text block for the YouTube description. */
export function descriptionText(story: StoryT, sheet: ClaimsSheetT) {
  return ['Sources', ...sourceList(story, sheet).map((s, i) => `${i + 1}. ${s.publisher}, "${s.title}": ${s.url}`)].join('\n');
}

/** Read-aloud script from the storyboard (gate 3: read it aloud, cut 20%). */
export function readAloud(story: StoryT, lang: LangT = 'en') {
  let t = 0; const lines: string[] = [`# ${story.title[lang]}`, ''];
  let section: string | undefined;
  for (const s of story.scenes) {
    if (s.section && s.section !== section) { section = s.section; lines.push(`## ${section.replace('_', ' ')}`, ''); }
    const mm = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    lines.push(`[${mm}] ${s.id} · ${s.component}`, s.narration[lang], '');
    t += sceneSeconds(s, lang).total;
  }
  const words = story.scenes.reduce((n, s) => n + wordsOf(s.narration[lang]).length, 0);
  lines.push(`— ${words} words, about ${Math.round(t)} s (estimate)`);
  return lines.join('\n');
}
