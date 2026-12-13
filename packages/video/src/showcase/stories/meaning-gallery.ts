// Every meaning-driven move, one scene each, silent: the motion library's gallery and its render test
// (scripts/motion-gallery-check.mjs renders it and checks each move shows on screen in its window).
import { MEANINGS, type Act, type Meaning } from '../../video-core/meaning/grammar.ts';
import type { CastMember } from '../../video-core/meaning/actors.tsx';
import type { StageScene } from '../../video-core/meaning/Stage.tsx';

/** Seconds into each gallery scene where its word lands; each scene lasts GALLERY_SCENE seconds. */
export const GALLERY_HIT = 1.6;
export const GALLERY_SCENE = 3.6;

const cast: Record<string, CastMember> = {
  lock: { kind: 'padlock', props: { x: 760, y: 560, o: 1 }, tone: 'ink', size: 1.4 },
  other: { kind: 'padlock', props: { x: 1300, y: 560, o: 0 }, tone: 'accent', size: 1.4 },
  num: { kind: 'counter', props: { x: 960, y: 880, n: 0, o: 1 }, unit: 'qubits', size: 1.2 },
};

/** The act each meaning gets in the gallery, and where the cast stands at the scene start. */
const ACT: Record<Meaning, { act: Omit<Act, 'at' | 'means'>; place?: Record<string, Record<string, number>> }> = {
  reveal: { act: { actor: 'other' } },
  hide: { act: { actor: 'other' }, place: { other: { o: 1 } } },
  grow: { act: { actor: 'lock', to: { s: 1.6 } }, place: { other: { o: 0 } } },
  shrink: { act: { actor: 'lock', to: { s: 0.6 } } },
  count: { act: { actor: 'num', to: { n: 2048 } }, place: { lock: { s: 1 } } },
  become: { act: { actor: 'lock', to: { dashed: 1 } } },
  travel: { act: { actor: 'lock', to: { x: 1500 } }, place: { lock: { x: 420 } } },
  join: { act: { actor: 'other', to: { x: 1080 } }, place: { lock: { x: 840 }, other: { x: 1600, o: 1 } } },
  break: { act: { actor: 'lock' }, place: { other: { o: 0 } } },
  hold: { act: { actor: 'other' }, place: { other: { o: 1, x: 1300 }, lock: { o: 0 } } },
  stall: { act: { actor: 'other', to: { x: 1700 } }, place: { lock: { o: 0 } } },
  cause: { act: { actor: 'other', to: { x: 1200 }, effect: { actor: 'num', to: { n: 0 } } }, place: { other: { x: 1000 } } },
  point: { act: { actor: 'num' } },
};

const words = (m: Meaning) => [{ text: m, start: GALLERY_HIT, end: GALLERY_HIT + 0.4 }];

export const galleryRun = (): { cast: Record<string, CastMember>; scenes: StageScene[] } => ({
  cast,
  scenes: MEANINGS.map((m) => ({
    id: m, ground: 'paper', duration: GALLERY_SCENE, words: words(m), markers: {},
    ...(ACT[m].place ? { place: ACT[m].place } : {}),
    acts: [{ at: `~${m}`, means: m, what: m, ...ACT[m].act } as Act],
  })) as unknown as StageScene[],
});
