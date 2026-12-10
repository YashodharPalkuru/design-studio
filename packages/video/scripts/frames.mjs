// Contact sheet: render chosen moments of a composition as PNG stills (fast review without a full render).
// Usage: node scripts/frames.mjs --id SampleVideo --brand monodot --at 1200,4000,8000 [--mode light] [--guides] [--out out/sheet.png]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const roots = process.argv.flatMap((a, i, all) => (a === '--root' ? ['--root', all[i + 1]] : []));
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs'), ...roots], { stdio: 'inherit' });
const id = arg('id', 'SampleVideo'), brand = arg('brand', 'monodot'), mode = arg('mode');
const at = arg('at', '1500').split(',').map(Number);
const inputProps = { brand, ...(mode ? { mode } : {}), ...(process.argv.includes('--guides') ? { guides: true } : {}) };
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable });
const dir = join(pkg, 'out', 'frames', `${brand}${mode ? '-' + mode : ''}`); mkdirSync(dir, { recursive: true });
for (const ms of at) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round((ms / 1000) * composition.fps));
  await renderStill({ composition, serveUrl, inputProps, frame, output: join(dir, `${id}-${ms}.png`), browserExecutable, scale: Number(arg('scale', 0.5)) });
  console.log(join(dir, `${id}-${ms}.png`));
}
