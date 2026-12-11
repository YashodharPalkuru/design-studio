// Word timestamps -> caption pages (what is on screen at once) -> lines. Pure.
// Words come from the storyboard voice timing (plan.words: seconds from scene start, including the lead pad).
import { scriptOf, type Lang, type BuiltInScript } from '../tokens.ts';
/** The timing a caption track needs: any storyboard engine's plan fits (frames for from/duration, seconds for words). */
export type CaptionPlan = { lang: Lang; fps: number; scenes: Array<{ from: number; duration: number; words: Array<{ text: string; start: number; end: number }> }> };
import { CAPTION_STYLE, charsPerLine, glyphs, type CaptionStyleName, type Format } from './style.ts';

export type Word = { text: string; start: number; end: number };
export type Page = { start: number; end: number; lines: Word[][] };
export type Cue = { start: number; end: number; text: string }; // ms, for SRT/VTT

const SENTENCE_END = /[.!?।॥]["')\]]*$/u;
const CLAUSE_END = /[,;:—–]["')\]]*$/u;
const len = (ws: Word[]) => ws.reduce((n, w, i) => n + glyphs(w.text) + (i ? 1 : 0), 0);

export type PaginateOpts = { maxChars: number; maxLines: number; maxPageMs: number; maxGapMs?: number; holdMs?: number };

/** Split words into pages. Breaks at sentence ends, long pauses, page length, and (when half full) at commas. */
export function paginate(words: Word[], o: PaginateOpts): Page[] {
  const gap = (o.maxGapMs ?? 600) / 1000, maxPage = o.maxPageMs / 1000, hold = (o.holdMs ?? 400) / 1000;
  const capacity = o.maxChars * o.maxLines;
  const groups: Word[][] = []; let cur: Word[] = [];
  for (const w of words) {
    if (cur.length) {
      const prev = cur[cur.length - 1];
      const fits = fitLines([...cur, w], o.maxChars, o.maxLines) !== null;
      const brk = !fits || SENTENCE_END.test(prev.text) || w.start - prev.end > gap || w.end - cur[0].start > maxPage
        || (CLAUSE_END.test(prev.text) && len(cur) >= capacity * 0.5);
      if (brk) { groups.push(cur); cur = []; }
    }
    cur.push(w);
  }
  if (cur.length) groups.push(cur);
  return groups.map((g, i) => {
    const next = groups[i + 1]?.[0]?.start ?? Infinity;
    const end = Math.min(next, g[g.length - 1].end + hold);
    return { start: g[0].start, end, lines: fitLines(g, o.maxChars, o.maxLines) ?? [g] };
  });
}

/** Lay words into at most maxLines lines of maxChars; balance two lines (prefer a break after punctuation). null = does not fit. */
export function fitLines(ws: Word[], maxChars: number, maxLines: number): Word[][] | null {
  if (len(ws) <= maxChars) return [ws];
  if (maxLines < 2) return null;
  let best: Word[][] | null = null; let score = Infinity;
  for (let i = 1; i < ws.length; i++) {
    const a = ws.slice(0, i), b = ws.slice(i);
    if (len(a) > maxChars) break;
    if (len(b) > maxChars) continue;
    const s = Math.abs(len(a) - len(b)) + (CLAUSE_END.test(a[a.length - 1].text) || SENTENCE_END.test(a[a.length - 1].text) ? 0 : 12);
    if (s < score) { best = [a, b]; score = s; }
  }
  // A single word longer than a line (rare: long URLs, Telugu compounds) gets its own line rather than vanishing.
  if (!best && ws.length === 1) return [ws];
  return best;
}

export function pageOptions(style: CaptionStyleName, lang: Lang, format: Format, width: number, height: number): PaginateOpts {
  const st = CAPTION_STYLE[style];
  return { maxChars: charsPerLine(style, lang, format, width, height), maxLines: st.maxLines, maxPageMs: st.maxPageMs };
}

/** Index of the word being spoken at `sec` (or the last spoken one in a pause), -1 before the first. */
export function activeIndex(page: Page, sec: number) {
  const ws = page.lines.flat(); let k = -1;
  for (let i = 0; i < ws.length; i++) if (sec >= ws[i].start) k = i;
  return k;
}

/** Whole-video cues (ms) from a plan: one cue per page, scene offsets added. Feeds toSrt / toVtt. */
export function planCues(plan: CaptionPlan, style: CaptionStyleName, format: Format, width = format === 'vertical' ? 1080 : 1920, height = format === 'vertical' ? 1920 : 1080): Cue[] {
  const o = pageOptions(style, plan.lang, format, width, height); const cues: Cue[] = [];
  for (const sc of plan.scenes) {
    const off = sc.from / plan.fps;
    for (const p of paginate(sc.words, o)) cues.push({ start: Math.round((off + p.start) * 1000), end: Math.round((off + Math.min(p.end, sc.duration / plan.fps)) * 1000), text: p.lines.map((l) => l.map((w) => w.text).join(' ')).join('\n') });
  }
  return cues;
}

/** Reading-speed and length problems. Speed follows the voice, so these are warnings for the script, not the layout. */
/** Built-in values; registered scripts carry their own (`scriptOf(lang).maxCps`). */
export const MAX_CPS: Record<BuiltInScript, number> = { en: 17, hi: 15, te: 14 };
export function checkCaptionCues(cues: Cue[], lang: Lang) {
  const issues: Array<{ i: number; issue: string }> = [];
  cues.forEach((c, i) => {
    const sec = (c.end - c.start) / 1000; const cps = glyphs(c.text.replace(/\s+/g, ' ')) / Math.max(sec, 0.001);
    if (sec < 0.7) issues.push({ i, issue: `on screen ${sec.toFixed(2)} s (< 0.7 s)` });
    if (cps > scriptOf(lang).maxCps * 1.25) issues.push({ i, issue: `${cps.toFixed(1)} chars/s (${lang} target ${scriptOf(lang).maxCps})` });
    if (i && c.start < cues[i - 1].end) issues.push({ i, issue: 'overlaps previous cue' });
  });
  return issues;
}
