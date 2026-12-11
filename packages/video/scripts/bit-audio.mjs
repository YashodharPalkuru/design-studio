// Generate the Bit Explorer sound pack into public/bit/audio/ (sfx/*.wav, beds/*.wav). Deterministic; skips files that exist.
//   node scripts/bit-audio.mjs [--force] [--preview]   --preview also writes out/bit/audio/sound-pack-preview.m4a (needs ffmpeg)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(join(pkg, p)).href);
const { SFX_IDS, BED_IDS, makeSfx, makeBed, soundFile, bedSeconds } = await imp('src/bit/audio/sounds.ts');
const { encodeWav } = await imp('src/bit/audio/wav.ts');
const { integratedLoudness } = await imp('src/bit/audio/loudness.ts');
const { peak, gainToDb } = await imp('src/bit/audio/dsp.ts');
const force = process.argv.includes('--force');

for (const id of [...SFX_IDS, ...BED_IDS]) {
  const file = join(pkg, 'public', soundFile(id));
  if (existsSync(file) && !force) { console.log(`ok   ${soundFile(id)}`); continue; }
  mkdirSync(dirname(file), { recursive: true });
  const t0 = Date.now();
  const chs = SFX_IDS.includes(id) ? makeSfx(id) : makeBed(id);
  writeFileSync(file, encodeWav(chs));
  const info = BED_IDS.includes(id) ? `${bedSeconds(id).toFixed(1)}s loop, ${integratedLoudness(chs).toFixed(1)} LUFS` : `${(chs[0].length / 48).toFixed(0)} ms`;
  console.log(`made ${soundFile(id)}  ${chs.length}ch  ${info}  peak ${gainToDb(peak(...chs)).toFixed(1)} dBFS  (${Date.now() - t0} ms)`);
}

if (process.argv.includes('--preview')) {
  // One file to audition everything: each SFX x3 with gaps, then 12 s of each bed.
  const out = join(pkg, 'out/bit/audio'); mkdirSync(out, { recursive: true });
  const inputs = [], parts = [];
  let k = 0;
  for (const id of SFX_IDS) for (let i = 0; i < 3; i++) { inputs.push('-i', join(pkg, 'public', soundFile(id))); parts.push(`[${k}]aformat=sample_rates=48000:channel_layouts=stereo,apad=pad_dur=${i === 2 ? 1 : 0.45}[a${k}]`); k++; }
  for (const id of BED_IDS) { inputs.push('-i', join(pkg, 'public', soundFile(id))); parts.push(`[${k}]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:12,afade=t=out:st=10.5:d=1.5,apad=pad_dur=0.8[a${k}]`); k++; }
  const filter = parts.join(';') + ';' + Array.from({ length: k }, (_, i) => `[a${i}]`).join('') + `concat=n=${k}:v=0:a=1[o]`;
  const file = join(out, 'sound-pack-preview.m4a');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[o]', '-c:a', 'aac', '-b:a', '192k', file]);
  console.log(`preview ${file}`);
}
