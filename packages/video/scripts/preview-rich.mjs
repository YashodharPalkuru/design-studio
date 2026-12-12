// Review stills for the hand-made layer: out/showcase/rich/<demo>-<frame>.png.
//   node scripts/preview-rich.mjs [demo ...]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/showcase/rich'); mkdirSync(out, { recursive: true });
const FRAMES = { object3d: [5, 80], poses: [10], outfits: [10], presenter: [20, 60], parallax: [0, 89], line: [30, 85], picto: [10, 85], notes: [30, 85], puppets: [12, 24, 85], headline: [14, 60], 'grade-sepia': [10], 'grade-cool': [10], whip: [16, 18, 21, 23], push: [17, 24], tear: [10, 15, 27, 32] };
const want = process.argv.slice(2);
for (const [demo, frames] of Object.entries(FRAMES)) {
  if (want.length && !want.includes(demo)) continue;
  const composition = await selectComposition({ serveUrl, id: 'ShowcaseRich', inputProps: { demo }, browserExecutable });
  for (const frame of frames) await renderStill({ composition, serveUrl, inputProps: { demo }, frame, output: join(out, `${demo}-${String(frame).padStart(2, '0')}.png`), browserExecutable, chromiumOptions: { gl: process.env.REMOTION_GL || 'swangle' } });
  console.log(demo);
}
