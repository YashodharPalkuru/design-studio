// Maths board sample: stills or the whole film.
//   node scripts/preview-maths-board.mjs --at 5,18,46     -> out/showcase/maths-board/<seconds>.png
//   node scripts/preview-maths-board.mjs                  -> out/showcase/maths-board/lesson.mp4
// Add --look night-glow|muggu|poster for the maths short instead (out/showcase/maths-short/<look>/).
import { bundle } from './bundle.mjs';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const i = process.argv.indexOf('--at');
const k = process.argv.indexOf('--look'), look = k > 0 ? process.argv[k + 1] : null;
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, look ? `out/showcase/maths-short/${look}` : 'out/showcase/maths-board'); mkdirSync(out, { recursive: true });
const inputProps = look ? { look } : { voice: true };
const composition = await selectComposition({ serveUrl, id: look ? 'ShowcaseMathsShort' : 'ShowcaseMathsBoard', inputProps, browserExecutable });
if (i > 0) {
  await Promise.all(process.argv[i + 1].split(',').map((s) => renderStill({ composition, serveUrl, inputProps, frame: Math.round(Number(s) * composition.fps), output: join(out, `${s.padStart(5, '0')}.png`), browserExecutable })));
} else await renderMedia({ composition, serveUrl, inputProps, codec: 'h264', crf: 25, concurrency: Number(process.env.CONCURRENCY) || '100%', outputLocation: join(out, 'lesson.mp4'), browserExecutable });
console.log(out);
