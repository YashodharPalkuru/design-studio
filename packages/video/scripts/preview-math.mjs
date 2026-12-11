// Review renders for the maths animation prototype.
//   node scripts/preview-math.mjs [--stills-only]
// Out: out/showcase/math/ (math-demo-dark.mp4 + key-frame stills, light and dark).
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(pkg, 'out/showcase/math'); mkdirSync(out, { recursive: true });
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const id = 'ShowcaseMath';
const frames = (process.env.FRAMES || '30,45,95,105,150,190,205,240,290,340,400,470,510,540,599').split(',').map(Number);
for (const mode of ['dark', 'light']) {
  const composition = await selectComposition({ serveUrl, id, inputProps: { mode }, browserExecutable });
  for (const f of mode === 'dark' ? frames : [150, 290, 599]) await renderStill({ composition, serveUrl, inputProps: { mode }, frame: f, output: join(out, `math-${mode}-${String(f).padStart(3, '0')}.png`), browserExecutable });
}
if (!process.argv.includes('--stills-only')) {
  const composition = await selectComposition({ serveUrl, id, inputProps: { mode: 'dark' }, browserExecutable });
  await renderMedia({ composition, serveUrl, inputProps: { mode: 'dark' }, codec: 'h264', crf: 18, outputLocation: join(out, 'math-demo-dark.mp4'), browserExecutable, concurrency: Number(process.env.CONCURRENCY || 4) });
}
console.log('out:', out);
