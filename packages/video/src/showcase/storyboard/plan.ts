// Storyboard + voice timing -> frame plan. Pure; calculateMetadata calls it so the video length follows the voice.
import tokens from '../../video-core/tokens.ts';
import type { LangT, StoryT } from './schema.ts';
import type { VoiceTiming, Word } from './voice.ts';

export type ScenePlan = {
  id: string; from: number; duration: number; lead: number;
  audio?: { src: string; startFrom: number; endAt: number };
  cues: Record<string, number>; // frames from scene start
  words: Word[]; // seconds from scene start
};
export type Plan = { lang: LangT; source: string; fps: number; durationInFrames: number; scenes: ScenePlan[] };

export function buildPlan(story: StoryT, lang: LangT, timing: VoiceTiming, fps = story.fps): Plan {
  const f = (s: number) => Math.round(s * fps);
  const lead = tokens.motion.scenePad.lead / 1000, tail = tokens.motion.scenePad.tail / 1000;
  let cursor = 0; const scenes: ScenePlan[] = [];
  for (const sc of story.scenes) {
    const clip = timing.scenes[sc.id];
    if (!clip) throw new Error(`voice timing has no scene "${sc.id}" (${timing.source}, ${lang})`);
    const speech = Math.max(0, clip.to - clip.from);
    const duration = Math.max(f(sc.duration ?? 0), f(lead + speech + tail), 1);
    scenes.push({
      id: sc.id, from: cursor, duration, lead: f(lead),
      ...(clip.src ? { audio: { src: clip.src, startFrom: f(clip.from), endAt: Math.max(f(clip.from) + 1, f(clip.to)) } } : {}),
      cues: Object.fromEntries(Object.entries(clip.cues).map(([k, s]) => [k, f(lead + s)])),
      words: (clip.words ?? []).map((w) => ({ ...w, start: w.start + lead, end: w.end + lead })),
    });
    cursor += duration;
  }
  return { lang, source: timing.source, fps, durationInFrames: cursor, scenes };
}
