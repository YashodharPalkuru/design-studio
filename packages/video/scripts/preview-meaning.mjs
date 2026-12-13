// Meaning-driven motion prototype: stills or full clips of ShowcaseMeaning into out/showcase/meaning/.
//   node scripts/preview-meaning.mjs stills [wall|lock] [seconds ...]
//   node scripts/preview-meaning.mjs video [wall|lock]
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const [mode = 'stills', run = 'wall', ...secs] = process.argv.slice(2);
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/showcase/meaning'); mkdirSync(out, { recursive: true });
const inputProps = { run, voice: true };
const composition = await selectComposition({ serveUrl, id: 'ShowcaseMeaning', inputProps, browserExecutable });
if (mode === 'video') {
  await renderMedia({ composition, serveUrl, inputProps, codec: 'h264', outputLocation: join(out, `${run}.mp4`), browserExecutable, concurrency: Number(process.env.CONCURRENCY || 2) });
  console.log(join(out, `${run}.mp4`));
} else {
  const want = secs.length ? secs.map(Number) : Array.from({ length: Math.floor(composition.durationInFrames / composition.fps) }, (_, i) => i + 0.5);
  for (const s of want) {
    const frame = Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps));
    await renderStill({ composition, serveUrl, inputProps, frame, output: join(out, `${run}-${String(frame).padStart(4, '0')}.png`), browserExecutable });
  }
  console.log(`${want.length} stills -> ${out}`);
}
