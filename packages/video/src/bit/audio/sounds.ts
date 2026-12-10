// The Bit Explorer sound pack: 4 UI sounds + 3 loopable music beds, synthesised in code (own work, no licence to track).
// `npm run bit:audio` writes them to public/bit/audio/ as 48 kHz 16-bit WAV. Same seed = same file.
import { Biquad, SR, bass, dbToGain, foldLoop, hat, kick, midiHz, pad, peak, pluck, reverb, rng, scale, secs, softLimit, type Stereo } from './dsp.ts';
import { integratedLoudness } from './loudness.ts';

export const SFX_IDS = ['click', 'tick', 'pop', 'whoosh'] as const;
export const BED_IDS = ['focus', 'curious', 'build'] as const;
export type SfxId = (typeof SFX_IDS)[number];
export type BedId = (typeof BED_IDS)[number];

/** Stem levels the generator writes. Mix gains in mix.ts are relative to these. */
export const STEM = { sfxPeakDb: -1, bedLufs: -16, bedCeilDb: -1 } as const;

const env = (t: number, tau: number) => Math.exp(-t / tau);

// ---------- UI sounds (mono) ----------

/** click: UI tap for a chip / row appearing. 60 ms. */
function click(): Float32Array {
  const n = secs(0.06), out = new Float32Array(n), r = rng(11), hp = new Biquad('highpass', 2500, 0.7);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const noise = i < secs(0.0015) ? hp.run(r() * 2 - 1) : hp.run(0);
    out[i] = noise * 0.6 + Math.sin(2 * Math.PI * 3200 * t) * env(t, 0.004) * 0.5 + Math.sin(2 * Math.PI * 900 * t) * env(t, 0.008) * 0.35;
  }
  return out;
}

/** tick: counter / timeline tick. Softer and more tonal than click. 80 ms. */
function tick(): Float32Array {
  const n = secs(0.08), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, a = Math.min(1, i / 24);
    out[i] = a * env(t, 0.012) * (Math.sin(2 * Math.PI * 2400 * t) + 0.3 * Math.sin(2 * Math.PI * 4800 * t) + 0.2 * Math.sin(2 * Math.PI * 1200 * t));
  }
  return out;
}

/** pop: node / badge / number landing. Rising bubble, 140 ms. */
function pop(): Float32Array {
  const n = secs(0.14), out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = 380 + 720 * (1 - Math.exp(-t / 0.012));
    ph += (2 * Math.PI * f) / SR;
    out[i] = Math.min(1, i / 48) * env(t, 0.035) * (Math.sin(ph) + 0.15 * Math.sin(2 * ph));
  }
  return out;
}

/** whoosh: scene / camera move. Band-passed noise sweeping up then down, 700 ms. Stereo L->R. */
function whoosh(): Stereo {
  const n = secs(0.7), l = new Float32Array(n), r = new Float32Array(n), rand = rng(5);
  const bp1 = new Biquad('bandpass', 400, 1.1), bp2 = new Biquad('bandpass', 400, 1.1);
  for (let i = 0; i < n; i++) {
    const x = i / n;
    const bell = Math.pow(Math.sin(Math.PI * Math.pow(x, 1.36)), 2); // peaks ~60% in
    const fc = 250 + 2300 * Math.sin(Math.PI * Math.min(1, x * 0.9));
    bp1.set(fc, 1.1); bp2.set(fc, 1.1);
    const s = bp2.run(bp1.run(rand() * 2 - 1)) * bell;
    const pan = 0.2 + 0.6 * x; // left to right
    l[i] = s * Math.cos((pan * Math.PI) / 2); r[i] = s * Math.sin((pan * Math.PI) / 2);
  }
  return { l, r };
}

export function makeSfx(id: SfxId): Float32Array[] {
  const s = id === 'whoosh' ? whoosh() : { l: { click, tick, pop }[id](), r: null as Float32Array | null };
  const chs = s.r ? [s.l, s.r] : [s.l];
  const fade = secs(0.005); // 5 ms fade-out so no sound ends on a non-zero sample
  for (const ch of chs) for (let i = 0; i < fade; i++) ch[ch.length - 1 - i] *= i / fade;
  scale(dbToGain(STEM.sfxPeakDb) / peak(...chs), ...chs);
  return chs;
}

// ---------- Music beds (stereo, seamless loop) ----------

type BedSpec = { bpm: number; bars: number; chords: number[][]; barsPerChord: number; hint: string };
/** Chords as MIDI notes (root first). Bars = loop length. */
export const BEDS: Record<BedId, BedSpec> = {
  // Calm, under explanation. Cmaj9 - Am9 - Fmaj9 - G6, 84 bpm.
  focus: { bpm: 84, bars: 16, barsPerChord: 2, chords: [[48, 64, 67, 71, 74], [45, 60, 64, 67, 71], [41, 57, 64, 69, 72], [43, 59, 62, 64, 69]], hint: 'calm pad + sparse pluck; default under narration' },
  // Light, playful, for "how does it work?" setups. Dm9 - Bbmaj7 - F - C, 100 bpm.
  curious: { bpm: 100, bars: 16, barsPerChord: 2, chords: [[38, 62, 65, 69, 72], [46, 62, 65, 69, 70], [41, 60, 65, 69, 72], [36, 60, 64, 67, 72]], hint: 'pizzicato plucks, light hat; setups and questions' },
  // Forward pulse for intro / outro / montage. Am - F - C - G, 112 bpm.
  build: { bpm: 112, bars: 16, barsPerChord: 1, chords: [[45, 60, 64, 69, 72], [41, 60, 65, 69, 72], [48, 60, 64, 67, 72], [43, 59, 62, 67, 71]], hint: 'kick + bass pulse + 16th arpeggio; intro, outro, montage' },
};

export function bedSeconds(id: BedId, bars = BEDS[id].bars) { return (bars * 4 * 60) / BEDS[id].bpm; }

/** Render a bed. `bars` overrides length (tests use 2). Returns [L, R], loudness-normalised to STEM.bedLufs. */
export function makeBed(id: BedId, bars = BEDS[id].bars): Float32Array[] {
  const spec = BEDS[id], beat = 60 / spec.bpm, bar = beat * 4;
  const loop = secs(bars * bar), tail = secs(4);
  const L = new Float32Array(loop + tail), R = new Float32Array(loop + tail);
  const mono = new Float32Array(loop + tail); // centre: bass, kick
  const send = new Float32Array(loop + tail); // reverb send
  const r = rng(id.length * 101 + 7);
  for (let b = 0; b < bars; b++) {
    const chord = spec.chords[Math.floor(b / spec.barsPerChord) % spec.chords.length];
    const t0 = b * bar, at = (beats: number) => secs(t0 + beats * beat);
    const root = chord[0], tones = chord.slice(1);
    // Pad on chord change, detuned L/R for width.
    if (b % spec.barsPerChord === 0) {
      const dur = bar * spec.barsPerChord;
      const g = id === 'curious' ? 0.012 : id === 'build' ? 0.016 : 0.022;
      for (const m of tones) { pad(L, at(0), midiHz(m), dur, { gain: g, detuneCents: -5 }); pad(R, at(0), midiHz(m), dur, { gain: g, detuneCents: 5 }); pad(send, at(0), midiHz(m), dur, { gain: g }); }
    }
    if (id === 'focus') {
      bass(mono, at(0), midiHz(root), bar * 0.95, { gain: 0.16 });
      // Sparse eighth-note arpeggio, ~60% density, panned by pitch.
      for (let e = 0; e < 8; e++) {
        if (r() > 0.6 && e !== 0) continue;
        const m = tones[(e * 2 + b) % tones.length] + 12, p = (m % 12) / 12;
        const tmp = new Float32Array(secs(2.2));
        pluck(tmp, 0, midiHz(m), { gain: 0.13, decay: 0.997, bright: 0.25, len: 2.1, seed: b * 8 + e });
        addPanned(tmp, L, R, send, at(e / 2), 0.25 + 0.5 * p, 0.6);
      }
    } else if (id === 'curious') {
      for (const [beatPos, mult] of [[0, 1], [1.5, 1], [2.5, 0.7]] as const) bass(mono, at(beatPos), midiHz(root), beat * 0.45, { gain: 0.18 * mult });
      // Syncopated pentatonic plucks.
      const pattern = [0, 0.75, 1.5, 2, 2.75, 3.5];
      pattern.forEach((pos, k) => {
        if (r() > 0.8) return;
        const m = tones[(k + b) % tones.length] + 12 + (k % 3 === 2 ? 12 : 0);
        const tmp = new Float32Array(secs(1));
        pluck(tmp, 0, midiHz(m), { gain: 0.15, decay: 0.99, bright: 0.6, len: 0.9, seed: b * 16 + k });
        addPanned(tmp, L, R, send, at(pos), k % 2 ? 0.3 : 0.7, 0.35);
      });
      for (let q = 0; q < 4; q++) hat(mono, at(q + 0.5), { gain: 0.025, seed: b * 4 + q });
    } else {
      for (let q = 0; q < 4; q++) kick(mono, at(q), { gain: 0.28 });
      for (let e = 0; e < 8; e++) bass(mono, at(e / 2), midiHz(root), beat * 0.4, { gain: 0.11 });
      for (let q = 0; q < 4; q++) hat(mono, at(q + 0.5), { gain: 0.03, seed: b * 4 + q });
      // Rising 16th arpeggio.
      for (let s = 0; s < 16; s++) {
        const m = tones[s % tones.length] + 12 + (s >= 8 ? 12 : 0);
        const tmp = new Float32Array(secs(0.6));
        pluck(tmp, 0, midiHz(m), { gain: 0.07 + 0.03 * (s / 16), decay: 0.985, bright: 0.7, len: 0.5, seed: b * 16 + s });
        addPanned(tmp, L, R, send, at(s / 4), s % 2 ? 0.35 : 0.65, 0.3);
      }
    }
  }
  const wet = reverb(send, { size: 1.1, damp: 0.45, fb: id === 'build' ? 0.74 : 0.82 });
  const wetGain = id === 'build' ? 0.5 : 0.9;
  for (let i = 0; i < L.length; i++) { L[i] += mono[i] * 0.7 + wet.l[i] * wetGain; R[i] += mono[i] * 0.7 + wet.r[i] * wetGain; }
  const l = foldLoop(L, loop), rr = foldLoop(R, loop);
  // Remove DC, level to the stem target, then keep sample peaks under the ceiling.
  for (const ch of [l, rr]) { let m = 0; for (const v of ch) m += v; m /= ch.length; for (let i = 0; i < ch.length; i++) ch[i] -= m; }
  scale(dbToGain(STEM.bedLufs - integratedLoudness([l, rr])), l, rr);
  softLimit(STEM.bedCeilDb, l, rr);
  return [l, rr];
}

function addPanned(src: Float32Array, L: Float32Array, R: Float32Array, send: Float32Array, start: number, pan: number, sendAmt: number) {
  const gl = Math.cos((pan * Math.PI) / 2), gr = Math.sin((pan * Math.PI) / 2);
  for (let i = 0; i < src.length && start + i < L.length; i++) { L[start + i] += src[i] * gl; R[start + i] += src[i] * gr; send[start + i] += src[i] * sendAmt; }
}

/** Public paths (in public/) of the generated files. */
export const soundFile = (id: SfxId | BedId) => `bit/audio/${(SFX_IDS as readonly string[]).includes(id) ? 'sfx' : 'beds'}/${id}.wav`;
