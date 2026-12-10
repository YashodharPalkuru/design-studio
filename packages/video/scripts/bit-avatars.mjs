// Avatar review stills (+ optional motion reel), without rendering the whole demo.
//   node scripts/bit-avatars.mjs [--sheets poses,expressions,outfits,looks,hands] [--mode light,dark] [--look yash] [--reel]
// Output: out/bit/sheets/<sheet>-<mode>.png, out/bit/avatar-reel-<mode>.mp4
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const sheets = arg('sheets', 'poses,expressions,outfits,looks,hands').split(',');
const modes = arg('mode', 'light,dark').split(',');
const look = arg('look', 'yash');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/bit/sheets'); mkdirSync(out, { recursive: true });
for (const sheet of sheets) for (const mode of modes) {
  const inputProps = { mode, sheet, look };
  const composition = await selectComposition({ serveUrl, id: 'BitAvatars', inputProps, browserExecutable });
  const output = join(out, `${sheet}-${mode}.png`);
  await renderStill({ composition, serveUrl, inputProps, output, browserExecutable });
  console.log(output);
}
if (process.argv.includes('--reel')) for (const mode of modes) {
  const inputProps = { mode, look, outfit: arg('outfit', 'casual') };
  const composition = await selectComposition({ serveUrl, id: 'BitAvatarReel', inputProps, browserExecutable });
  const outputLocation = join(pkg, 'out/bit', `avatar-reel-${mode}.mp4`);
  await renderMedia({ composition, serveUrl, inputProps, codec: 'h264', crf: 20, outputLocation, browserExecutable, concurrency: Number(process.env.CONCURRENCY || 4) });
  console.log(outputLocation);
}
