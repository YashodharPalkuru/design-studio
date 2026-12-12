// Review stills for the eight media layouts: out/showcase/layouts/<layout>.png.
//   node scripts/preview-layouts.mjs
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
const out = join(pkg, 'out/showcase/layouts'); mkdirSync(out, { recursive: true });
for (const layout of ['split', 'bleed', 'quote', 'callouts', 'compare', 'cards', 'timeline', 'pins']) {
  const composition = await selectComposition({ serveUrl, id: 'ShowcaseLayout', inputProps: { layout }, browserExecutable });
  await renderStill({ composition, serveUrl, inputProps: { layout }, output: join(out, `${layout}.png`), browserExecutable });
  console.log(layout);
}
