// Review stills for media treatments on three grounds: out/showcase/media/<ground>.png.
//   node scripts/preview-media.mjs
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
const out = join(pkg, 'out/showcase/media'); mkdirSync(out, { recursive: true });
for (const ground of ['paper', 'ink', 'accent']) {
  const composition = await selectComposition({ serveUrl, id: 'ShowcaseMedia', inputProps: { ground }, browserExecutable });
  await renderStill({ composition, serveUrl, inputProps: { ground }, output: join(out, `${ground}.png`), browserExecutable });
  console.log(ground);
}
