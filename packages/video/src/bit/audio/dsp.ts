// Tiny DSP toolkit for the Bit Explorer sound pack. Pure TypeScript, no deps, deterministic (seeded).
// Everything here is our own synthesis code: the sounds it makes carry no third-party licence.

export const SR = 48000;
export type Stereo = { l: Float32Array; r: Float32Array };

/** Seeded PRNG (mulberry32) so every render of a sound is bit-identical. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const dbToGain = (db: number) => Math.pow(10, db / 20);
export const gainToDb = (g: number) => (g <= 0 ? -Infinity : 20 * Math.log10(g));
export const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
export const secs = (s: number, sr = SR) => Math.round(s * sr);

/** RBJ biquad. Coefficients can be recomputed per sample for sweeps (call set()). */
export class Biquad {
  b0 = 1; b1 = 0; b2 = 0; a1 = 0; a2 = 0; x1 = 0; x2 = 0; y1 = 0; y2 = 0;
  type: 'lowpass' | 'highpass' | 'bandpass'; sr: number;
  constructor(type: 'lowpass' | 'highpass' | 'bandpass', freq: number, q = 0.707, sr = SR) { this.type = type; this.sr = sr; this.set(freq, q); }
  set(freq: number, q = 0.707) {
    const w = (2 * Math.PI * Math.min(freq, this.sr * 0.45)) / this.sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
    let b0: number, b1: number, b2: number;
    if (this.type === 'lowpass') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; }
    else if (this.type === 'highpass') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
    else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al;
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = (-2 * cs) / a0; this.a2 = (1 - al) / a0;
  }
  run(x: number) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** Karplus-Strong plucked string: warm, cheap, sounds like a muted guitar / kalimba. */
export function pluck(out: Float32Array, start: number, hz: number, { gain = 0.3, decay = 0.996, bright = 0.5, len = 2, seed = 1 } = {}) {
  const rand = rng(seed);
  const n = Math.max(2, Math.round(SR / hz));
  const buf = new Float32Array(n);
  // Excitation: noise softened by a one-pole lowpass (lower `bright` = rounder attack).
  let lp = 0;
  for (let i = 0; i < n; i++) { lp += (rand() * 2 - 1 - lp) * (0.2 + 0.8 * bright); buf[i] = lp; }
  const total = Math.min(secs(len), out.length - start);
  let idx = 0, prev = 0;
  for (let i = 0; i < total; i++) {
    const cur = buf[idx];
    const nxt = 0.5 * (cur + prev) * decay;
    prev = cur; buf[idx] = nxt; idx = (idx + 1) % n;
    const fade = i > total - 480 ? (total - i) / 480 : 1; // 10 ms release so notes never click when cut
    out[start + i] += cur * gain * fade;
  }
}

/** Soft additive "pad" voice: band-limited saw-ish (6 partials), slow attack/release. */
export function pad(out: Float32Array, start: number, hz: number, dur: number, { gain = 0.05, attack = 0.8, release = 1.2, detuneCents = 0, partials = 6 } = {}) {
  const f = hz * Math.pow(2, detuneCents / 1200);
  const total = Math.min(secs(dur + release), out.length - start);
  const a = secs(attack), hold = secs(dur);
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    let env = i < a ? i / a : 1;
    if (i > hold) env *= Math.max(0, 1 - (i - hold) / secs(release));
    let s = 0;
    for (let k = 1; k <= partials; k++) s += Math.sin(2 * Math.PI * f * k * t) / (k * k * 0.6 + 0.4);
    out[start + i] += s * env * env * gain;
  }
}

/** Round sine bass with a little 2nd harmonic. */
export function bass(out: Float32Array, start: number, hz: number, dur: number, { gain = 0.25, release = 0.12 } = {}) {
  const total = Math.min(secs(dur + release), out.length - start), hold = secs(dur);
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    let env = Math.min(1, i / 240);
    if (i > hold) env *= Math.max(0, 1 - (i - hold) / secs(release));
    out[start + i] += (Math.sin(2 * Math.PI * hz * t) + 0.25 * Math.sin(4 * Math.PI * hz * t)) * env * gain;
  }
}

/** Soft kick: sine pitch drop 110 -> 45 Hz. */
export function kick(out: Float32Array, start: number, { gain = 0.5 } = {}) {
  const total = Math.min(secs(0.35), out.length - start);
  let ph = 0;
  for (let i = 0; i < total; i++) {
    const t = i / SR, f = 45 + 65 * Math.exp(-t / 0.03);
    ph += (2 * Math.PI * f) / SR;
    out[start + i] += Math.sin(ph) * Math.exp(-t / 0.11) * gain;
  }
}

/** Closed hat: high-passed noise, very short. */
export function hat(out: Float32Array, start: number, { gain = 0.05, seed = 7 } = {}) {
  const rand = rng(seed), hp = new Biquad('highpass', 7000, 0.8);
  const total = Math.min(secs(0.06), out.length - start);
  for (let i = 0; i < total; i++) out[start + i] += hp.run(rand() * 2 - 1) * Math.exp(-i / SR / 0.012) * gain;
}

/** Small stereo Schroeder reverb (4 combs + 2 allpasses per side). Returns wet only. */
export function reverb(dry: Float32Array, { size = 1, damp = 0.4, fb = 0.8 } = {}): Stereo {
  const make = (offset: number) => {
    const combs = [1557, 1617, 1491, 1422].map((d) => ({ buf: new Float32Array(Math.round((d + offset) * size)), i: 0, lp: 0 }));
    const aps = [556, 441].map((d) => ({ buf: new Float32Array(Math.round((d + offset) * size)), i: 0 }));
    const out = new Float32Array(dry.length);
    for (let n = 0; n < dry.length; n++) {
      const x = dry[n] * 0.015;
      let s = 0;
      for (const c of combs) {
        const y = c.buf[c.i]; c.lp = y * (1 - damp) + c.lp * damp;
        c.buf[c.i] = x + c.lp * fb; c.i = (c.i + 1) % c.buf.length; s += y;
      }
      for (const a of aps) { const b = a.buf[a.i]; const y = -s + b; a.buf[a.i] = s + b * 0.5; a.i = (a.i + 1) % a.buf.length; s = y; }
      out[n] = s;
    }
    return out;
  };
  return { l: make(0), r: make(23) };
}

/** Fold everything past `loopLen` back onto the start, so tails (reverb, release) wrap and the loop is seamless. */
export function foldLoop(buf: Float32Array, loopLen: number): Float32Array {
  const out = buf.slice(0, loopLen);
  for (let i = loopLen; i < buf.length; i++) out[(i - loopLen) % loopLen] += buf[i];
  return out;
}

export function peak(...chs: Float32Array[]) { let p = 0; for (const c of chs) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > p) p = a; } return p; }
export function scale(g: number, ...chs: Float32Array[]) { for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= g; }

/** Soft limiter: transparent below `ceilDb`, smooth knee above (tanh). Keeps sample peaks under the ceiling. */
export function softLimit(ceilDb: number, ...chs: Float32Array[]) {
  const c = dbToGain(ceilDb), knee = c * 0.8;
  for (const ch of chs) for (let i = 0; i < ch.length; i++) {
    const x = ch[i], a = Math.abs(x);
    if (a > knee) ch[i] = Math.sign(x) * (knee + (c - knee) * Math.tanh((a - knee) / (c - knee)));
  }
}
