// Maths board sample: stills or the whole film.
//   node scripts/preview-maths-board.mjs --at 5,18,46     -> out/showcase/maths-board/<seconds>.png
//   node scripts/preview-maths-board.mjs                  -> out/showcase/maths-board/lesson.mp4
import { bundle } from './bundle.mjs';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const i = process.argv.indexOf('--at');
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/showcase/maths-board'); mkdirSync(out, { recursive: true });
const composition = await selectComposition({ serveUrl, id: 'ShowcaseMathsBoard', inputProps: { voice: true }, browserExecutable });
if (i > 0) {
  await Promise.all(process.argv[i + 1].split(',').map((s) => renderStill({ composition, serveUrl, frame: Math.round(Number(s) * composition.fps), output: join(out, `${s.padStart(5, '0')}.png`), browserExecutable })));
} else await renderMedia({ composition, serveUrl, codec: 'h264', crf: 25, concurrency: '100%', outputLocation: join(out, 'lesson.mp4'), browserExecutable });
console.log(out);
