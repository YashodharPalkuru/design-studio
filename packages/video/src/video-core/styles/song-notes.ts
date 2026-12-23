// What a song scene draws from: the notes a voice sang and its pitch line (the platform reads them from the recording,
// `vp notes`). No JSX, so node can read and test it. Scenes draw from the song's own clock, so two shots cut in the
// middle of a phrase show one unbroken picture.

export type Swara = 'S' | 'R' | 'G' | 'M' | 'P' | 'D' | 'N';
/** One sung note. `semi`: semitones above Sa; `oct`: 0 the middle octave, 1 above, -1 below; `t`, `d`: seconds in the song. */
export type SongNote = { n: Swara; oct: number; semi: number; t: number; d: number };
export type Song = {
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

/** A short scale up and down, for previews: S R G M P D N S' and back. */
export const DEMO_SONG: Song = (() => {
  const steps: [Swara, number, number][] = [['S', 0, 0], ['R', 1, 0], ['G', 4, 0], ['M', 5, 0], ['P', 7, 0], ['D', 8, 0], ['N', 11, 0], ['S', 12, 1]];
  const notes: SongNote[] = []; let t = 0.4;
  for (const [i, s] of [...steps, ...[...steps].reverse()].entries()) { const d = i === 7 || i === 15 ? 1.6 : 0.5; notes.push({ n: s[0], semi: s[1], oct: s[2], t: +t.toFixed(2), d }); t += d; }
  const rate = 30, count = Math.ceil((t + 0.5) * rate), cur = (x: number) => { let k = 0; notes.forEach((n, i) => { if (x >= n.t) k = i; }); return notes[k]; };
  return {
    notes, rate,
    line: Array.from({ length: count }, (_, i) => { const x = i / rate, n = cur(x); return x < notes[0].t || x > t ? null : n.semi + (n.d > 1 ? 0.25 * Math.sin((x - n.t) * 32) : 0); }),
    loud: Array.from({ length: count }, (_, i) => { const x = i / rate, n = cur(x), u = (x - n.t) / n.d; return x < notes[0].t || x > t ? 0 : 0.35 + 0.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.9 + 0.08))); }),
  };
})();
