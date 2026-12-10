// ITU-R BS.1770-4 integrated loudness (LUFS) with EBU R128 gating, for 48 kHz audio.
// Used to level the generated beds; the final master is levelled by ffmpeg loudnorm (scripts/bit-loudnorm.mjs).

const K1 = { b: [1.53512485958697, -2.69169618940638, 1.19839281085285], a: [-1.69065929318241, 0.73248077421585] }; // high shelf
const K2 = { b: [1, -2, 1], a: [-1.99004745483398, 0.99007225036621] }; // RLB high-pass

function kWeight(x: Float32Array): Float64Array {
  const out = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, z1 = 0, z2 = 0;
  for (let n = 0; n < x.length; n++) {
    const s = x[n];
    const y = K1.b[0] * s + K1.b[1] * x1 + K1.b[2] * x2 - K1.a[0] * y1 - K1.a[1] * y2;
    x2 = x1; x1 = s; y2 = y1; y1 = y;
    const z = K2.b[0] * y + K2.b[1] * u1 + K2.b[2] * u2 - K2.a[0] * z1 - K2.a[1] * z2;
    u2 = u1; u1 = y; z2 = z1; z1 = z;
    out[n] = z;
  }
  return out;
}

/** Integrated loudness in LUFS of mono or stereo 48 kHz float audio. -Infinity for silence. */
export function integratedLoudness(channels: Float32Array[], sr = 48000): number {
  const w = channels.map(kWeight);
  const block = Math.round(0.4 * sr), hop = Math.round(0.1 * sr), n = channels[0].length;
  const z: number[] = [];
  for (let s = 0; s + block <= n; s += hop) {
    let sum = 0;
    for (const ch of w) { let e = 0; for (let i = s; i < s + block; i++) e += ch[i] * ch[i]; sum += e / block; }
    z.push(sum);
  }
  const L = (e: number) => -0.691 + 10 * Math.log10(e);
  const abs = z.filter((e) => e > 0 && L(e) > -70);
  if (!abs.length) return -Infinity;
  const mean = (a: number[]) => a.reduce((p, c) => p + c, 0) / a.length;
  const rel = L(mean(abs)) - 10;
  const gated = abs.filter((e) => L(e) > rel);
  return L(mean(gated));
}
