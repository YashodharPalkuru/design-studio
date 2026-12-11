// Voice timing: every TTS provider is normalised to one shape, then plan.ts turns it into frames.
//
// VoiceTiming (public/showcase/voice/<story>.<lang>.json):
//   { version: 1, lang, source, scenes: { [sceneId]: { src, from, to, cues: { [cueId]: s }, words?: [{ text, start, end }] } } }
//   src = audio file in public/; from/to = the scene's window inside it (s); cue + word times are relative to `from`.
//
// Adapters:
//   fromCharAlignment  — ElevenLabs /with-timestamps (character start/end times for one take of the whole script)
//   fromMarks          — Google Cloud TTS (SSML <mark> timepoints, v1beta1) / Azure (bookmark events); use toSsml()
//   segment synthesis  — any TTS without timestamps (Sarvam, Indic Parler-TTS, espeak): synthesise each piece
//                        between cues separately; scripts/showcase-voice.mjs measures and joins them (exact by construction)
import { CUE, speakable, type LangT, type StoryT } from './schema.ts';

export type Word = { text: string; start: number; end: number };
export type SceneClip = { src?: string; from: number; to: number; cues: Record<string, number>; words?: Word[] };
export type VoiceTiming = { version: 1; lang: LangT; source: string; scenes: Record<string, SceneClip> };

/** Narration split at cue markers: [{ cue: null, text }, { cue: 'launch', text }, ...]. */
export function segments(narration: string) {
  const out: Array<{ cue: string | null; text: string }> = []; let cue: string | null = null; let last = 0;
  for (const m of narration.matchAll(CUE)) {
    out.push({ cue, text: narration.slice(last, m.index).trim() }); cue = m[1]; last = (m.index ?? 0) + m[0].length;
  }
  out.push({ cue, text: narration.slice(last).trim() });
  return out.filter((s, i) => s.text || s.cue || i === 0);
}

/** Words of a span spread over [start, end] by character share (used when a provider gives no word times). */
export function spreadWords(text: string, start: number, end: number): Word[] {
  const ws = text.split(/\s+/).filter(Boolean); const total = ws.reduce((n, w) => n + w.length + 1, 0) || 1;
  let t = start; return ws.map((w) => { const d = ((w.length + 1) / total) * (end - start); const r = { text: w, start: t, end: t + d }; t += d; return r; });
}

/** Character-aligned single take (ElevenLabs). `text` must be the exact string sent: scriptText(story, lang). */
export function scriptText(story: StoryT, lang: LangT) {
  return story.scenes.map((s) => speakable(s.narration[lang])).join('\n\n');
}
export function fromCharAlignment(story: StoryT, lang: LangT, src: string, al: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] }): VoiceTiming {
  const text = al.characters.join('');
  if (text !== scriptText(story, lang)) throw new Error('alignment text differs from the storyboard narration');
  const st = al.character_start_times_seconds, en = al.character_end_times_seconds;
  const scenes: Record<string, SceneClip> = {}; let pos = 0;
  for (const sc of story.scenes) {
    const nar = sc.narration[lang]; const flat = speakable(nar); const begin = pos; const cuesAt: Record<string, number> = {};
    for (const m of nar.matchAll(CUE)) { let i = speakable(nar.slice(0, m.index)).length; while (flat[i] === ' ') i++; cuesAt[m[1]] = begin + i; }
    const end = begin + flat.length; const from = st[begin] ?? 0; const to = en[Math.max(begin, end - 1)] ?? from;
    const words: Word[] = []; const re = /\S+/g; let m: RegExpExecArray | null;
    while ((m = re.exec(flat))) words.push({ text: m[0], start: st[begin + m.index] - from, end: en[begin + m.index + m[0].length - 1] - from });
    scenes[sc.id] = { src, from, to, cues: Object.fromEntries(Object.entries(cuesAt).map(([k, i]) => [k, Math.max(0, (st[Math.min(i, st.length - 1)] ?? from) - from)])), words };
    pos = end + 2; // '\n\n'
  }
  return { version: 1, lang, source: 'char-alignment', scenes };
}

/** SSML with marks for Google (v1beta1 enableTimePointing: ["SSML_MARK"]) and Azure (bookmark events). */
export function toSsml(story: StoryT, lang: LangT) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const body = story.scenes.map((sc) => `<mark name="scene:${sc.id}"/>` + sc.narration[lang].split(CUE).map((part, i) => (i % 2 ? `<mark name="cue:${part}"/>` : esc(part))).join('') + `<mark name="end:${sc.id}"/>`).join('<break time="400ms"/>');
  return `<speak>${body}</speak>`;
}
export function fromMarks(story: StoryT, lang: LangT, src: string, marks: Array<{ markName: string; timeSeconds: number }>): VoiceTiming {
  const at = Object.fromEntries(marks.map((m) => [m.markName, m.timeSeconds]));
  const scenes: Record<string, SceneClip> = {};
  for (const sc of story.scenes) {
    const from = at[`scene:${sc.id}`]; const to = at[`end:${sc.id}`];
    if (from == null || to == null) throw new Error(`missing marks for scene ${sc.id}`);
    const cues: Record<string, number> = {};
    for (const s of segments(sc.narration[lang])) if (s.cue) cues[s.cue] = (at[`cue:${s.cue}`] ?? from) - from;
    scenes[sc.id] = { src, from, to, cues, words: spreadWords(speakable(sc.narration[lang]), 0, to - from) };
  }
  return { version: 1, lang, source: 'ssml-marks', scenes };
}

/** No audio yet: estimate from reading speed (chars/s). Lets you lay out a storyboard before any TTS. */
export const READ_CPS: Record<LangT, number> = { en: 15, hi: 13, te: 12 };
export function estimate(story: StoryT, lang: LangT): VoiceTiming {
  const scenes: Record<string, SceneClip> = {};
  for (const sc of story.scenes) {
    let t = 0; const cues: Record<string, number> = {}; const words: Word[] = [];
    for (const s of segments(sc.narration[lang])) { if (s.cue) cues[s.cue] = t; const d = s.text.length / READ_CPS[lang]; words.push(...spreadWords(s.text, t, t + d)); t += d; }
    scenes[sc.id] = { from: 0, to: t, cues, words };
  }
  return { version: 1, lang, source: 'estimate', scenes };
}
