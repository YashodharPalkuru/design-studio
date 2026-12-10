// Mix rules for Bit Explorer: levels, music ducking under voice, SFX placement. Pure (no React), so Node tests cover it.
// Levels are dB relative to the stems: voice stem ~-16 LUFS, beds -16 LUFS (sounds.ts STEM), SFX peak -1 dBFS.
// The rendered mp4 is then mastered to -14 LUFS / -1 dBTP by scripts/bit-loudnorm.mjs.
import type { Plan } from '../storyboard/plan.ts';
import type { StoryT } from '../storyboard/schema.ts';
import { BED_IDS, SFX_IDS, soundFile, type SfxId } from './sounds.ts';

export const LEVELS = {
  /** YouTube normalises playback to about -14 LUFS and only turns loud uploads down; -1 dBTP leaves room for AAC/Opus encoding. */
  master: { lufs: -14, truePeak: -1, lra: 11 },
  /** Bring TTS / mic stems here before rendering (bit-loudnorm --stem). */
  voiceStemLufs: -16,
  music: {
    under: -18, // dB, bed while someone is talking (~-34 LUFS: felt, not heard over words)
    open: -8, // dB, bed with no voice (title cards, breaths, montage)
    attack: 180, // ms the duck starts before the first word
    release: 500, // ms the bed takes to come back after the last word
    hold: 700, // ms: pauses shorter than this stay ducked (no pumping between sentences)
    fadeIn: 1200, fadeOut: 2500, // ms, at the start and end of the video
    muteRamp: 300, // ms to fade in/out of a scene with music 'off'
  },
  /** Default SFX gain in dB (stems peak at -1 dBFS). Tuned to sit under the voice, not on it. */
  sfx: { click: -16, tick: -18, pop: -14, whoosh: -12, file: -14 } as Record<SfxId | 'file', number>,
} as const;

export const dbToGain = (db: number) => (db <= -90 ? 0 : Math.pow(10, db / 20));
const isBuiltIn = (s: string) => (SFX_IDS as readonly string[]).includes(s) || (BED_IDS as readonly string[]).includes(s);
/** Built-in id -> generated file; anything else is a path in public/ (or an https URL) used as-is. */
export const resolveSound = (s: string) => (isBuiltIn(s) ? soundFile(s as SfxId) : s);

export type SfxCue = { src: string; frame: number; volume: number; sound: string; scene: string };
export type MusicTrack = { src: string; volume: Float32Array };
export type AudioPlan = { sfx: SfxCue[]; music?: MusicTrack; voice: Array<[number, number]> };

/** Frames where narration is audible: real voice clips if present, else estimated word timings. */
export function voiceSpans(plan: Plan): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  for (const s of plan.scenes) {
    if (s.audio) spans.push([s.from + s.lead, s.from + s.lead + (s.audio.endAt - s.audio.startFrom)]);
    else for (const w of s.words) spans.push([s.from + Math.round(w.start * plan.fps), s.from + Math.round(w.end * plan.fps)]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  return spans;
}

/** Merge spans whose gap is shorter than `gap` frames. */
export function mergeSpans(spans: Array<[number, number]>, gap: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const [a, b] of spans) {
    const last = out[out.length - 1];
    if (last && a - last[1] <= gap) last[1] = Math.max(last[1], b); else out.push([a, b]);
  }
  return out;
}

/**
 * Per-frame music gain (linear). Ducks to `under` while voice is audible (attack before, release after),
 * sits at `open` otherwise, follows per-scene 'on' | 'open' | 'off', fades in/out at the ends.
 */
export function musicCurve(story: StoryT, plan: Plan): Float32Array {
  const m = story.music!; const L = LEVELS.music; const fps = plan.fps;
  const f = (ms: number) => Math.max(1, Math.round((ms / 1000) * fps));
  const under = m.under ?? L.under, open = m.open ?? L.open, duck = m.duck ?? true;
  const n = plan.durationInFrames, att = f(L.attack), rel = f(L.release);
  const d = new Float32Array(n); // 0 = open, 1 = fully ducked
  if (duck) for (const [a, b] of mergeSpans(voiceSpans(plan), f(L.hold))) {
    for (let i = Math.max(0, a - att); i < Math.min(n, b + rel); i++) {
      const v = i < a ? (i - (a - att)) / att : i <= b ? 1 : 1 - (i - b) / rel;
      if (v > d[i]) d[i] = v;
    }
  }
  const target = new Float32Array(n); // dB
  plan.scenes.forEach((s, k) => {
    const mode = story.scenes[k].music ?? 'on';
    for (let i = s.from; i < Math.min(n, s.from + s.duration); i++) target[i] = mode === 'off' ? -90 : mode === 'open' ? open : open + (under - open) * d[i];
  });
  // Slew-limit only big jumps (scene mute / unmute) so they ramp instead of click; ducking already has its own ramps.
  const maxStep = 60 / f(L.muteRamp);
  const out = new Float32Array(n);
  let prev = target[0];
  for (let i = 0; i < n; i++) {
    const t = target[i];
    prev = Math.abs(t - prev) > maxStep ? prev + Math.sign(t - prev) * maxStep : t;
    const fade = Math.min(1, i / f(m.fadeIn ?? L.fadeIn), (n - 1 - i) / f(m.fadeOut ?? L.fadeOut));
    out[i] = dbToGain(prev) * Math.max(0, fade);
  }
  return out;
}

/** Resolve the storyboard's optional `music` and per-scene `sfx` into frame-exact cues. */
export function buildAudioPlan(story: StoryT, plan: Plan): AudioPlan {
  const sfx: SfxCue[] = [];
  story.scenes.forEach((sc, k) => {
    const p = plan.scenes[k];
    for (const s of sc.sfx ?? []) {
      const rel = typeof s.at === 'string' ? p.cues[s.at] : Math.round(((s.at ?? 0) / 1000) * plan.fps);
      if (rel === undefined) throw new Error(`scene "${sc.id}": sfx cue "${s.at}" not in narration`);
      const def = isBuiltIn(s.sound) ? LEVELS.sfx[s.sound as SfxId] : LEVELS.sfx.file;
      sfx.push({ src: resolveSound(s.sound), sound: s.sound, scene: sc.id, frame: p.from + rel, volume: Math.min(1, dbToGain(s.gain ?? def)) });
    }
  });
  const voice = voiceSpans(plan);
  return { sfx, voice, ...(story.music ? { music: { src: resolveSound(story.music.bed), volume: musicCurve(story, plan) } } : {}) };
}
