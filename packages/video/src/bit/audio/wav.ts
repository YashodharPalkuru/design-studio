// 16-bit PCM WAV writer/reader (little-endian). TPDF dither on write, seeded so output is reproducible.
import { rng } from './dsp.ts';

export function encodeWav(channels: Float32Array[], sr = 48000, seed = 1): Uint8Array {
  const nc = channels.length, n = channels[0].length, bytes = n * nc * 2;
  const buf = new ArrayBuffer(44 + bytes), v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nc, true); v.setUint32(24, sr, true);
  v.setUint32(28, sr * nc * 2, true); v.setUint16(32, nc * 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, bytes, true);
  const r = rng(seed);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) {
    const d = (r() - r()) / 32768; // TPDF, 1 LSB
    const s = Math.max(-1, Math.min(1, channels[c][i] + d));
    v.setInt16(o, Math.round(s * 32767), true); o += 2;
  }
  return new Uint8Array(buf);
}

export function decodeWav(data: Uint8Array): { sr: number; channels: Float32Array[] } {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const nc = v.getUint16(22, true), sr = v.getUint32(24, true), bytes = v.getUint32(40, true), n = bytes / 2 / nc;
  const channels = Array.from({ length: nc }, () => new Float32Array(n));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) { channels[c][i] = v.getInt16(o, true) / 32767; o += 2; }
  return { sr, channels };
}
