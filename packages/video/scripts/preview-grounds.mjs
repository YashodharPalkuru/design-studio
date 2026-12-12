// Review stills for every ground (src/video-core/grounds.ts): out/showcase/grounds/<ground>.png + contact sheet.
//   node scripts/preview-grounds.mjs
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GROUND_NAMES } from '../src/video-core/grounds.ts';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/showcase/grounds'); mkdirSync(out, { recursive: true });
for (const ground of GROUND_NAMES) {
  const composition = await selectComposition({ serveUrl, id: 'ShowcaseGround', inputProps: { ground }, browserExecutable });
  await renderStill({ composition, serveUrl, inputProps: { ground }, output: join(out, `${ground}.png`), browserExecutable });
  console.log(ground);
}
