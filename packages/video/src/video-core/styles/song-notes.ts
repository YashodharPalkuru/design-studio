// What a song scene draws from: the notes a voice sang and its pitch line (the platform reads them from the recording,
// `vp notes`). No JSX, so node can read and test it. Scenes draw from the song's own clock, so two shots cut in the
// middle of a phrase show one unbroken picture.

export type Swara = 'S' | 'R' | 'G' | 'M' | 'P' | 'D' | 'N';
/** One sung note. `semi`: semitones above Sa; `oct`: 0 the middle octave, 1 above, -1 below; `t`, `d`: seconds in the song. */
export type SongNote = { n: Swara; oct: number; semi: number; t: number; d: number;
  /** The word sung on it. */ w?: { en: string; te: string }; /** Semitones off its step, when that is what the lesson shows. */ off?: number };
/** A named stretch of a lesson. `notes`: its first note in the list and one past its last. */
export type SongPart = {
  kind: 'listen' | 'sing' | 'line' | 'speed' | 'up' | 'down' | 'tune' | 'wrong' | 'right' | 'whole' | 'talk'; from: number; to: number; te: string; en: string; notes: [number, number];
  /** The learner's turn: the singer sang the same this many seconds earlier. */ back?: number; /** A line's words in plain English. */ meaning?: string; /** Notes in a beat. */ rate?: number };
export type SongBeat = { t: number; /** 0-based place in the tala. */ n: number; hand: string };
/** What is told about a song before it is sung. `step`: which of its places a note takes in the raga (R2 = '2'). */
export type SongAbout = {
  title: { te: string; en: string }; kind: string; raga: { te: string; en: string; note: string };
  up: (Pick<SongNote, 'n' | 'oct'> & { step?: string })[]; down: SongAbout['up'];
  rows: { te: string; en: string; value: [string, string?] }[];
};
export type Song = {
  /** For the opening card. */ about?: SongAbout;
  /** What the teacher explains, each point as she says it. */ points?: { t: number; te: string; en?: string }[];
  /** A lesson of known notes also has these. */ title?: { en: string; te: string }; tala?: { en: string; te: string; beats: number }; parts?: SongPart[]; beats?: SongBeat[];
  /** The words, a line for each phrase; `en` in English letters. */ lyrics?: { from: number; to: number; te: string; en: string }[];
  notes: SongNote[];
  /** `rate` readings a second from 0 s: the pitch in semitones above Sa (null = silent) and the loudness 0-1. */
  rate: number; line: (number | null)[]; loud: number[];
  /** Seconds into the song where this scene starts. */ from?: number;
  /** How long this scene runs, in seconds. Left out: to the end of the song. */ length?: number;
  /** Which letters the notes are written in. */ letters?: 'te' | 'en' | 'both';
  /** A singer stands on the right of the picture: keep the middle of the drawing clear of them. */ beside?: boolean;
};

export const TELUGU: Record<Swara, string> = { S: 'స', R: 'రి', G: 'గ', M: 'మ', P: 'ప', D: 'ద', N: 'ని' };
export const ENGLISH: Record<Swara, string> = { S: 'Sa', R: 'Ri', G: 'Ga', M: 'Ma', P: 'Pa', D: 'Da', N: 'Ni' };

/** A song's data made ready to draw: the line without holes, smoothed, and lookups by time. */
export type Score = {
  notes: SongNote[]; end: number;
  /** Semitones above Sa at t, held through the consonants. */ pitch: (t: number) => number;
  /** 0-1. */ loud: (t: number) => number;
  /** The note being sung or last sung at t; -1 before the first. */ at: (t: number) => number;
  lo: number; hi: number;
};
const smooth = (v: number[], w: number) => v.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(v.length - 1, i + w); j++) { s += v[j]; n++; } return s / n; });
const read = (v: number[], x: number) => { if (!v.length) return 0; const i = Math.min(v.length - 1, Math.max(0, Math.floor(x))), j = Math.min(v.length - 1, i + 1); return v[i] + (v[j] - v[i]) * Math.min(1, Math.max(0, x - i)); };
export const scoreOf = (song: Song): Score => {
  const notes = song.notes, first = notes[0]?.semi ?? 0;
  let last = first;
  const held = smooth(song.line.map((x) => (last = x ?? last)), 2), loud = smooth(song.loud, 3), semis = notes.map((n) => n.semi);
  const end = notes.length ? notes[notes.length - 1].t + notes[notes.length - 1].d : 0;
  return {
    notes, end, lo: Math.min(0, ...semis), hi: Math.max(7, ...semis),
    pitch: (t) => read(held, t * song.rate), loud: (t) => read(loud, t * song.rate),
    at: (t) => { let k = -1; for (let i = 0; i < notes.length && notes[i].t <= t; i++) k = i; return k; },
  };
};
/** The notes that begin inside a scene, and the one still sounding when it opens. */
export const notesIn = (notes: SongNote[], from: number, to: number) => notes.filter((n) => n.t < to - 0.05 && n.t + n.d > from + 0.15);
/** Where each of `n` notes sits in a flower: rings from the inside out, at most 12 petals in one. */
export const petals = (n: number): { ring: number; k: number; of: number }[] => {
  const rings = n <= 8 ? 1 : n <= 20 ? 2 : Math.ceil(n / 12), out: { ring: number; k: number; of: number }[] = [];
  for (let r = 0, left = n; r < rings; r++) { const of = Math.ceil(left / (rings - r)); for (let k = 0; k < of; k++) out.push({ ring: r, k, of }); left -= of; }
  return out;
};

/** The part of a lesson at `t`; -1 when the song has none. */
export const partAt = (song: Pick<Song, 'parts'>, t: number) => { const p = song.parts ?? []; let k = p.length ? 0 : -1; for (let i = 0; i < p.length && p[i].from <= t; i++) k = i; return k; };
/** The notes to show together at `t`, at most `most`: those of the part, or of the row the song has reached. Indices [first, one past the last]. */
export const rowAt = (song: Song, t: number, most = 8): [number, number] => {
  const p = song.parts?.[partAt(song, t)], [a, b] = p?.notes ?? [0, song.notes.length], clock = t - (p?.back ?? 0);
  let k = a; for (let i = a; i < b && song.notes[i].t <= clock; i++) k = i;
  const rows = Math.ceil((b - a) / most), each = Math.ceil((b - a) / Math.max(1, rows)), r = Math.floor((k - a) / Math.max(1, each));
  return [a + r * each, Math.min(b, a + (r + 1) * each)];
};
/** Every pitch the song uses, low to high, each with its name. */
export const stepsOf = (notes: SongNote[]): SongNote[] => [...new Map(notes.map((n) => [n.semi, n])).values()].sort((a, b) => a.semi - b.semi);

/** Notes one after another as a song: [swara, semitones above Sa, seconds, rest after it]. For previews. */
const sung = (v: [Swara, number, number, number?, Partial<SongNote>?][], rest = 0.6, start = 0.4): Song => {
  const notes: SongNote[] = []; let t = start;
  for (const [n, semi, d, gap = 0, more] of v) { notes.push({ n, semi, oct: Math.floor(semi / 12), t: +t.toFixed(3), d, ...more }); t += d + gap; }
  const rate = 30, count = Math.ceil((t + rest) * rate);
  const cur = (x: number) => notes.find((n) => x >= n.t && x < n.t + n.d);
  return { notes, rate,
    line: Array.from({ length: count }, (_, i) => { const x = i / rate, n = cur(x); return n ? n.semi + (n.off ?? 0) + (n.d > 1 ? 0.25 * Math.sin((x - n.t) * 32) : 0) : null; }),
    loud: Array.from({ length: count }, (_, i) => { const x = i / rate, n = cur(x); return n ? 0.35 + 0.6 * Math.sin(Math.PI * clamp01(((x - n.t) / n.d) * 0.9 + 0.08)) : 0; }) };
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const UP: [Swara, number][] = [['S', 0], ['R', 1], ['G', 4], ['M', 5], ['P', 7], ['D', 8], ['N', 11], ['S', 12]];

/** A short scale up and down, for previews: S R G M P D N S' and back. */
export const DEMO_SONG: Song = sung([...UP, ...[...UP].reverse()].map(([n, semi], i) => [n, semi, i === 7 || i === 15 ? 1.6 : 0.5]), 0.5);

/** One small lesson for each kind, for previews and for a scene that is given no song. */
export const DEMO_LESSON = {
  turns: ((): Song => { const s = sung(UP.slice(0, 4).map(([n, semi], i) => [n, semi, i === 3 ? 1 : 0.6]), 4); return { ...s, parts: [{ kind: 'listen', te: 'వినండి', en: 'Listen', from: 0, to: 3.4, notes: [0, 4] }, { kind: 'sing', te: 'మీరు పాడండి', en: 'Now you sing', from: 3.4, to: 7, notes: [0, 4], back: 3.3 }] }; })(),
  words: ((): Song => {
    const w = (en: string, te: string) => ({ w: { en, te } });
    return { ...sung([['G', 4, 0.5, 0, w('va', 'వ')], ['G', 4, 0.5, 0, w('ra', 'ర')], ['P', 7, 0.9, 0, w('vee', 'వీ')], ['P', 7, 0.9, 0, w('naa', 'ణా')], ['D', 9, 0.5, 0, w('mru', 'మృ')], ['P', 7, 0.5, 0, w('du', 'దు')], ['S', 12, 0.9, 0, w('paa', 'పా')], ['S', 12, 1.3, 0, w('ni', 'ణి')]]),
      parts: [{ kind: 'line', te: '1', en: 'Line 1', from: 0, to: 7, notes: [0, 8], meaning: 'She whose soft hands hold the fine veena' }] };
  })(),
  beats: ((): Song => {
    const eight = [...UP, ...[...UP].reverse()], hands = ['clap', 'little finger', 'ring finger', 'middle finger', 'clap', 'wave', 'clap', 'wave'], B = 0.75;
    return { ...sung(eight.map(([n, semi]) => [n, semi, B / 2]), 1), title: { en: 'Sarali 1', te: 'సరళి వరుస 1' }, tala: { en: 'Adi tala', te: 'ఆది తాళం', beats: 8 }, beats: hands.map((hand, n) => ({ t: 0.4 + n * B, n, hand })),
      parts: [{ kind: 'speed', te: 'రెండో కాలం', en: '2 notes a beat', rate: 2, from: 0, to: 7.4, notes: [0, 16] }] };
  })(),
  raga: ((): Song => {
    const up: [Swara, number][] = [['S', 0], ['R', 2], ['G', 4], ['P', 7], ['D', 9], ['S', 12]];
    return { ...sung(up.map(([n, semi], i) => [n, semi, i === 5 ? 2 : 0.7]), 1), title: { en: 'Mohana', te: 'మోహన రాగం' }, parts: [{ kind: 'up', te: 'ఆరోహణ', en: 'Going up', from: 0, to: 7, notes: [0, 6] }] };
  })(),
  offs: ((): Song => {
    const s = sung([['S', 0, 0.5], ['R', 1, 0.5], ['G', 4, 1.3, 0.7, { off: -0.75 }], ['S', 0, 0.5], ['R', 1, 0.5], ['G', 4, 1.3]], 1);
    return { ...s, parts: [{ kind: 'wrong', te: 'కొంచెం తక్కువ', en: 'Ga is too low', from: 0, to: 3.2, notes: [0, 3] }, { kind: 'right', te: 'ఇదీ సరి', en: 'This is right', from: 3.2, to: 7, notes: [3, 6] }] };
  })(),
} satisfies Record<string, Song>;
