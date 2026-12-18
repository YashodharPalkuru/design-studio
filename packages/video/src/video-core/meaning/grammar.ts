// Motion that comes from meaning. Pure maths (no React, no Remotion), so tests and the platform's storyboard checks can
// run it without a browser.
//
// A scene says what each line DOES (`acts`: grow, break, join, ...), on which object (`actor`), and on which spoken
// word it lands (`at`). The grammar turns each act into keyframes: a small anticipation before the word, the hit on the
// word, then a settle. Objects are cast once for a run of scenes, so the same padlock moves and changes across cuts
// instead of being redrawn. Only one act is in focus at a time; an act that would overlap the one before it plays
// smaller and without anticipation (ambient) and is reported, so the storyboard can be fixed.

/** What a line does. Pick the one the narration says; the motion follows from it. */
export const MEANINGS = ['reveal', 'hide', 'grow', 'shrink', 'count', 'become', 'travel', 'join', 'break', 'hold', 'stall', 'cause', 'point'] as const;
export type Meaning = (typeof MEANINGS)[number];

/** Timing of each meaning, in seconds around the hit (the start of the stressed word). `use` = when the narration... */
export const GRAMMAR: Record<Meaning, { lead: number; settle: number; use: string; motion: string }> = {
  reveal: { lead: 0.3, settle: 0.2, use: 'introduces a thing', motion: 'fades up from slightly small and low, lands on the word' },
  hide: { lead: 0.1, settle: 0.3, use: 'drops a thing or moves on', motion: 'fades and sinks a little' },
  grow: { lead: 0.35, settle: 0.45, use: 'says more, bigger, longer, higher', motion: 'small dip, swells past the target, settles' },
  shrink: { lead: 0.35, settle: 0.45, use: 'says less, smaller, cheaper', motion: 'small lift, contracts past the target, settles' },
  count: { lead: 0.05, settle: 0.9, use: 'says a number', motion: 'ticks from the last value to the new one, slowing at the end' },
  become: { lead: 0.4, settle: 0.3, use: 'says a thing changes into another', motion: 'parts morph in a short wave, left to right' },
  travel: { lead: 0.5, settle: 0.15, use: 'sends, moves, goes from A to B', motion: 'eases out of rest, arrives on the word' },
  join: { lead: 0.45, settle: 0.25, use: 'adds, combines, both, together', motion: 'slides into place and clicks (a small snap past size)' },
  break: { lead: 0.45, settle: 0.5, use: 'breaks, cracks, fails, is defeated', motion: 'strains (shake builds), snaps on the word, halves drop apart' },
  hold: { lead: 0.4, settle: 0.35, use: 'holds, survives, still works', motion: 'strains like break, then firms up instead of breaking' },
  stall: { lead: 0.6, settle: 0.6, use: 'is too slow, too high, cannot', motion: 'pushes toward the goal, gives out on the word, slides back' },
  cause: { lead: 0.35, settle: 0.45, use: 'so, because, makes, leads to', motion: 'the cause moves first; the effect follows 0.18 s later' },
  point: { lead: 0.15, settle: 0.3, use: 'names one part (this one)', motion: 'the part lifts and swells a little and gets a short mark' },
};

/** A spoken word (seconds from the start of the scene's audio). */
export type Word = { text: string; start: number; end: number };
/** Values an actor can animate: x, y (1080-reference px, centre), s (scale), o (opacity), plus actor-specific ones. */
export type Props = Record<string, number>;

/**
 * One act. `at`: `@marker` (a voice marker), `~word` (first spoken word starting with it, case and punctuation ignored;
 * `~word#2` for the second) or seconds. `actor` may list several actors that move as one (a group). `to`: target
 * values (grow/shrink/become/count/travel/join/stall). `effect` (cause only): what the cause changes on another actor.
 */
export type Act = {
  at: string | number;
  means: Meaning;
  actor: string | string[];
  to?: Props;
  /** Per-actor targets when `actor` lists a group (each one goes to its own place). */
  toBy?: Record<string, Props>;
  effect?: { actor: string; to: Props } | { actor: string; to: Props }[];
  /** Meant as secondary (a label settling while the main move plays): small, no anticipation, not reported as crowded. */
  ambient?: boolean;
  /** Optional words for people reading the storyboard ("padlock cracks"). */
  what?: string;
};

export type SceneSpec = {
  id: string;
  /** Seconds of the scene's audio (voice length). */
  duration: number;
  words: Word[];
  markers?: Record<string, number>;
  /** Where the cast stands when this scene starts (only actors that change). Absent actors keep their place. */
  place?: Record<string, Props>;
  /** Actors that leave at the start of this scene. */
  exit?: string[];
  acts: Act[];
};

/** Resolve an act's `at` to seconds in the scene. Throws on a cue that does not exist (a storyboard error). */
export function resolveAt(at: string | number, words: Word[], markers: Record<string, number> = {}): number {
  if (typeof at === 'number') return at;
  const m = /^([@~])([^#]+?)(?:#(\d+))?([+-]\d+(?:\.\d+)?)?$/.exec(at.trim());
  if (!m) throw new Error(`bad cue "${at}"`);
  const [, kind, name, nth, off] = m; const shift = off ? Number(off) : 0;
  if (kind === '@') {
    if (!(name in markers)) throw new Error(`no marker @${name}`);
    return markers[name] + shift;
  }
  const want = norm(name); let seen = 0;
  for (const w of words) if (norm(w.text).startsWith(want) && ++seen === Number(nth ?? 1)) return w.start + shift;
  throw new Error(`no word ~${name}${nth ? `#${nth}` : ''}`);
}
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export type PlannedAct = Act & { scene: string; hit: number; start: number; end: number; focus: boolean; actors: string[] };

/** Minimum clear time between two focus acts, in seconds. Closer than this, the later one plays as ambient. */
export const MIN_FOCUS_GAP = 0.15;

/**
 * Absolute timing for every act of a run of scenes. `offsets[i]` = when scene i's audio starts (seconds). One focus at a
 * time: an act whose window [hit - lead, hit + settle] overlaps the previous focus act's window by more than
 * MIN_FOCUS_GAP is demoted to ambient (smaller, no anticipation) and listed in `crowded`.
 */
export function planActs(scenes: SceneSpec[], offsets: number[]): { acts: PlannedAct[]; crowded: { scene: string; act: string; with: string; overlap: number }[] } {
  const acts: PlannedAct[] = [];
  scenes.forEach((sc, i) => {
    for (const a of sc.acts) {
      const g = GRAMMAR[a.means];
      if (!g) throw new Error(`${sc.id}: unknown meaning "${a.means}"`);
      const hit = offsets[i] + resolveAt(a.at, sc.words, sc.markers);
      acts.push({ ...a, scene: sc.id, hit, start: hit - g.lead, end: hit + g.settle, focus: true, actors: Array.isArray(a.actor) ? a.actor : [a.actor] });
    }
  });
  acts.sort((a, b) => a.hit - b.hit);
  const crowded: { scene: string; act: string; with: string; overlap: number }[] = [];
  let last: PlannedAct | null = null;
  for (const a of acts) {
    if (a.ambient) { a.focus = false; continue; }
    if (last && last.end - a.start > MIN_FOCUS_GAP) {
      a.focus = false;
      crowded.push({ scene: a.scene, act: label(a), with: label(last), overlap: +(last.end - a.start).toFixed(2) });
      continue;
    }
    last = a;
  }
  return { acts, crowded };
}
const label = (a: PlannedAct) => `${a.means} ${a.actors.join('+')} at ${a.hit.toFixed(2)}s`;

// ---------- keyframes ----------

export type EaseKey = 'linear' | 'in' | 'out' | 'inOut' | 'back' | 'snap';
export type Key = { t: number; v: number; e?: EaseKey };
/** actor -> prop -> keys, sorted by time. */
export type Tracks = Record<string, Record<string, Key[]>>;

const EASES: Record<EaseKey, (p: number) => number> = {
  linear: (p) => p,
  in: (p) => p * p * p,
  out: (p) => 1 - (1 - p) ** 3,
  inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2),
  back: (p) => { const c = 1.4; return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2; },
  snap: (p) => (p < 1 ? 1 - (1 - p) ** 6 : 1),
};
export const ease = (k: EaseKey, p: number) => EASES[k](Math.min(1, Math.max(0, p)));

/** Value of a track at time t (seconds). Before the first key: its value; between keys: eased by the later key's ease. */
export function sample(keys: Key[] | undefined, t: number, fallback: number): number {
  if (!keys || !keys.length) return fallback;
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b.t) return b.t === a.t ? b.v : a.v + (b.v - a.v) * ease(b.e ?? 'inOut', (t - a.t) / (b.t - a.t));
  }
  return keys[keys.length - 1].v;
}

/** Default value of a prop when nothing set it. */
export const PROP_DEFAULTS: Props = { x: 960, y: 540, s: 1, o: 0, shake: 0, crack: 0, split: 0, firm: 0, lift: 0, mark: 0 };

/**
 * Keyframes for a run of scenes. `cast` = every actor's starting props (o 0 = not yet on screen). Scene `place` moves
 * actors to a new layout with a short glide that starts as the scene starts (continuity: never a cut and redraw).
 */
export function buildTracks(cast: Record<string, Props>, scenes: SceneSpec[], offsets: number[], planned: PlannedAct[]): Tracks {
  const tracks: Tracks = {};
  const cur: Record<string, Props> = {};
  for (const [id, p] of Object.entries(cast)) { cur[id] = { ...p }; tracks[id] = {}; for (const [k, v] of Object.entries(p)) tracks[id][k] = [{ t: 0, v }]; }
  const get = (id: string, k: string) => { if (!cur[id]) throw new Error(`no actor "${id}" in the cast`); return cur[id][k] ?? PROP_DEFAULTS[k] ?? 0; };
  const put = (id: string, k: string, ks: Key[]) => {
    const tr = (tracks[id][k] ??= [{ t: 0, v: get(id, k) }]);
    // A later act overrides whatever the track was still doing: cut keys after this act begins.
    while (tr.length > 1 && tr[tr.length - 1].t > ks[0].t) tr.pop();
    tr.push(...ks); cur[id][k] = ks[ks.length - 1].v;
  };

  type Ev = { t: number; run: () => void };
  const evs: Ev[] = [];
  scenes.forEach((sc, i) => {
    const t0 = offsets[i];
    for (const [id, p] of Object.entries(sc.place ?? {})) evs.push({ t: t0 - 0.2, run: () => { for (const [k, v] of Object.entries(p)) { const a = get(id, k); put(id, k, [{ t: t0 - 0.2, v: a }, { t: t0 + 0.5, v, e: 'inOut' }]); } } });
    for (const id of sc.exit ?? []) evs.push({ t: t0 - 0.25, run: () => put(id, 'o', [{ t: t0 - 0.25, v: get(id, 'o') }, { t: t0 + 0.1, v: 0, e: 'out' }]) });
  });
  for (const a of planned) evs.push({ t: a.start, run: () => { for (const id of a.actors) actKeys(a, id, get, put); } });
  evs.sort((a, b) => a.t - b.t).forEach((e) => e.run());
  return tracks;
}

type Get = (id: string, k: string) => number;
type Put = (id: string, k: string, ks: Key[]) => void;

/** The grammar itself: keyframes for one actor of one act. Ambient acts (focus false) play at half size, no anticipation. */
function actKeys(a: PlannedAct, id: string, get: Get, put: Put) {
  const h = a.hit, big = a.focus ? 1 : 0.5, g = GRAMMAR[a.means];
  const lead = a.focus ? g.lead : Math.min(g.lead, 0.2);
  const to = a.toBy?.[id] ?? a.to ?? {};
  const toward = (k: string, v: number, keys: (from: number, v: number) => Key[]) => put(id, k, keys(get(id, k), v));
  switch (a.means) {
    case 'reveal':
      put(id, 'o', [{ t: h - lead, v: get(id, 'o') }, { t: h + 0.05, v: 1, e: 'out' }]);
      put(id, 's', [{ t: h - lead, v: get(id, 's') * (1 - 0.1 * big) }, { t: h + g.settle, v: get(id, 's'), e: 'back' }]);
      put(id, 'dy', [{ t: h - lead, v: 24 * big }, { t: h + 0.1, v: 0, e: 'out' }]);
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => [{ t: h - lead, v: f }, { t: h + g.settle, v, e: 'out' }]);
      break;
    case 'hide':
      put(id, 'o', [{ t: h - lead, v: get(id, 'o') }, { t: h + g.settle, v: 0, e: 'in' }]);
      put(id, 'dy', [{ t: h - lead, v: 0 }, { t: h + g.settle, v: 14, e: 'in' }]);
      break;
    case 'grow': case 'shrink':
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => {
        const d = v - f;
        return [{ t: h - lead, v: f }, { t: h - lead * 0.45, v: f - d * 0.05 * big, e: 'out' }, { t: h + 0.12, v: v + d * 0.07 * big, e: 'out' }, { t: h + g.settle, v, e: 'inOut' }];
      });
      break;
    case 'count':
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => [{ t: h - lead, v: f }, { t: h + g.settle, v, e: 'out' }]);
      break;
    case 'become':
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => [{ t: h - lead, v: f }, { t: h + g.settle, v, e: 'inOut' }]);
      break;
    case 'travel':
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => [{ t: h - lead, v: f }, { t: h + g.settle, v, e: 'inOut' }]);
      break;
    case 'join':
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => [{ t: h - lead, v: f }, { t: h, v, e: 'snap' }]);
      put(id, 'click', [{ t: h - 0.01, v: 0 }, { t: h + 0.06, v: big, e: 'out' }, { t: h + g.settle, v: 0, e: 'inOut' }]);
      break;
    case 'break':
      put(id, 'shake', [{ t: h - lead, v: 0 }, { t: h - 0.04, v: big, e: 'in' }, { t: h + 0.04, v: 0, e: 'out' }]);
      put(id, 'crack', [{ t: h - 0.02, v: 0 }, { t: h + 0.06, v: 1, e: 'snap' }]);
      put(id, 'split', [{ t: h, v: 0 }, { t: h + g.settle, v: big, e: 'out' }]);
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => [{ t: h, v: f }, { t: h + g.settle, v, e: 'out' }]);
      break;
    case 'hold':
      put(id, 'shake', [{ t: h - lead, v: 0 }, { t: h - 0.05, v: 0.8 * big, e: 'in' }, { t: h + 0.08, v: 0, e: 'out' }]);
      put(id, 'firm', [{ t: h - 0.02, v: get(id, 'firm') }, { t: h + g.settle, v: 1, e: 'back' }]);
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => [{ t: h - 0.02, v: f }, { t: h + g.settle, v, e: 'out' }]);
      break;
    case 'stall':
      // Pushes most of the way toward `to`, gives out on the word, slides back to where it started.
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => [{ t: h - lead, v: f }, { t: h, v: f + (v - f) * 0.7, e: 'out' }, { t: h + 0.1, v: f + (v - f) * 0.72 }, { t: h + g.settle, v: f, e: 'in' }]);
      break;
    case 'cause':
      for (const [k, v] of Object.entries(to)) toward(k, v, (f, v) => [{ t: h - lead, v: f }, { t: h + 0.1, v, e: 'out' }]);
      if (a.effect && id === a.actors[0]) for (const e of Array.isArray(a.effect) ? a.effect : [a.effect]) {
        for (const [k, v] of Object.entries(e.to)) { const f = get(e.actor, k); put(e.actor, k, [{ t: h + 0.18 - lead * 0.6, v: f }, { t: h + 0.18 + g.settle, v, e: 'out' }]); }
      }
      break;
    case 'point':
      put(id, 'lift', [{ t: h - lead, v: get(id, 'lift') }, { t: h + 0.1, v: big, e: 'out' }, { t: h + 0.9, v: 0, e: 'inOut' }]);
      // a short swell with the lift, so pointing reads on a phone (lift and a thin mark alone were 0.2% of the frame)
      put(id, 'click', [{ t: h - lead, v: get(id, 'click') }, { t: h + 0.1, v: 1.6 * big, e: 'out' }, { t: h + 0.6, v: 0, e: 'inOut' }]);
      put(id, 'mark', [{ t: h - 0.05, v: 0 }, { t: h + g.settle, v: 1, e: 'out' }, { t: h + 1.1, v: 1 }, { t: h + 1.4, v: 0, e: 'in' }]);
      break;
  }
}

/** Seconds where each scene's audio starts, given voice durations and the scene pads (lead/tail air). */
export function sceneOffsets(durations: number[], pad = { before: 0.12, after: 0.28 }): { offsets: number[]; total: number } {
  const offsets: number[] = []; let t = 0;
  for (const d of durations) { offsets.push(t + pad.before); t += pad.before + d + pad.after; }
  return { offsets, total: t };
}

/** A small deterministic tremor for `shake` (amplitude 0..1 -> px), never a loop that runs by itself. */
export const tremor = (t: number, amp: number, px = 7) => (amp <= 0 ? 0 : Math.sin(t * 71) * Math.cos(t * 23) * px * amp);

/** Everything a stage needs, planned once: scene offsets, act timing, crowding report and keyframes. */
/** Plan a run. `offsets` = when each scene's voice starts (s from the run start), for a host timeline (vp's storyboard
 * renderer) that places scenes itself; without it scenes follow each other with `pad`. */
export function planRun({ cast, scenes, pad, offsets: given }: { cast: Record<string, { props: Props }>; scenes: SceneSpec[]; pad?: { before: number; after: number }; offsets?: number[] }) {
  const auto = sceneOffsets(scenes.map((s) => s.duration), pad);
  const offsets = given ?? auto.offsets;
  const total = given ? Math.max(...scenes.map((s, i) => given[i] + s.duration)) : auto.total;
  const start = Object.fromEntries(Object.entries(cast).map(([id, m]) => [id, { o: 0, ...m.props }]));
  const { acts, crowded } = planActs(scenes, offsets);
  const tracks = buildTracks(start, scenes, offsets, acts);
  return { offsets, total, acts, crowded, tracks };
}
