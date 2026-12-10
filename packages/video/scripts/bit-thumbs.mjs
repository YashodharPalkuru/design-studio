// Render thumbnails: every entry in a thumbs file x variant (A, B) x language, 3840 x 2160 PNG (YouTube recommended).
//   node scripts/bit-thumbs.mjs [--file src/bit/stories/thumbs.json] [--lang en,hi,te] [--variant A,B] [--only id] [--guides] [--scale 2]
// --guides draws a fake duration badge so you can check nothing important sits under it. Never upload a --guides render.
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const file = JSON.parse(readFileSync(resolve(arg('file', join(pkg, 'src/bit/stories/thumbs.json'))), 'utf8'));
const langs = arg('lang', 'en,hi,te').split(','); const variants = arg('variant', 'A,B').split(',');
const only = arg('only'); const guides = process.argv.includes('--guides'); const scale = Number(arg('scale', '2'));
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/bit/thumbs'); mkdirSync(out, { recursive: true });
for (const thumb of file.thumbs.filter((t) => !only || t.id === only)) {
  for (const lang of langs) for (const variant of variants) {
    const inputProps = { thumb, lang, variant, guides };
    const composition = await selectComposition({ serveUrl, id: 'BitThumb', inputProps, browserExecutable });
    const name = `${thumb.id}-${lang}-${variant}${guides ? '-guides' : ''}.png`;
    await renderStill({ composition, serveUrl, inputProps, frame: composition.durationInFrames - 1, scale, output: join(out, name), browserExecutable });
    console.log(name);
  }
}
