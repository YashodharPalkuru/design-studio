// Sequence timing with no JSX (node scripts and tests read it): shot starts with their joins, and the sound cues.
import type { SceneProps } from './shared.tsx';
import { SCENE_CATALOG } from './catalog.ts';
import type { Finish } from './finish.tsx';

export type Join = 'cut' | 'push' | 'match' | 'whip' | 'dissolve';
/** A point and size on the 1920x1080 stage: where the eye is when a shot ends or begins. */
export type Focus = { x: number; y: number; r?: number };
export type SeqShot = {
  scene: string; props?: SceneProps; seconds: number;
  /** How this shot hands over to the next one. Default push. */ join?: Join;
  /** Where the eye is at the end of this shot (push and match aim here). Default the centre. */ exit?: Focus;
  /** Where the eye lands at the start of this shot (a match cut aims the last shot's exit here). Default the centre. */ enter?: Focus;
  finish?: false | Partial<Finish>;
};
export const JOIN_SECONDS: Record<Join, number> = { cut: 0, push: 0.7, match: 0.6, whip: 0.45, dissolve: 0.8 };

/** Start time (s) of every shot: each overlaps the one before by its join length. */
export const shotStarts = (shots: SeqShot[]) => {
  const out: number[] = []; let t = 0;
  shots.forEach((s, i) => { out.push(t); t += s.seconds - (i < shots.length - 1 ? JOIN_SECONDS[s.join ?? 'push'] : 0); });
  return { starts: out, total: t };
};

export type Cue = { t: number; kind: 'hit' | 'whoosh' | 'impact' | 'swell'; scene?: string };
/** Hits from each scene's catalog entry (its own beats) plus one cue per join, in absolute seconds. */
export const sequenceCues = (shots: SeqShot[]): Cue[] => {
  const { starts } = shotStarts(shots), cues: Cue[] = [];
  shots.forEach((s, i) => {
    const [style, id] = s.scene.split('/');
    const meta = SCENE_CATALOG.find((m) => m.style === style && m.id === id);
    for (const h of meta?.hits ?? []) if (h < s.seconds) cues.push({ t: starts[i] + h, kind: 'hit', scene: s.scene });
    if (i < shots.length - 1) {
      const j = s.join ?? 'push', at = starts[i] + s.seconds - JOIN_SECONDS[j];
      cues.push({ t: at, kind: j === 'cut' ? 'impact' : j === 'dissolve' ? 'swell' : 'whoosh', scene: s.scene });
    }
  });
  return cues.sort((a, b) => a.t - b.t);
};

