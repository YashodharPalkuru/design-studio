// Review stills for the number + map pieces: one frame near the end of every scene (after counts and zooms land).
//   node scripts/preview-numbers.mjs [--lang en,hi,te] [--ground light,ink] [--story ...] [--at 0.3] [--only map-india]
// --at: a fraction of each scene instead of its end (to check motion mid-way); --only: comma list of scene ids.
// Writes out/showcase/numbers/<lang>-<ground>-<scene>.png. Durations come from voice timing if present, else the estimate.
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const story = JSON.parse(readFileSync(resolve(arg('story', join(pkg, 'src/showcase/stories/numbers-maps.json'))), 'utf8'));
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/showcase/numbers'); mkdirSync(out, { recursive: true });
for (const lang of arg('lang', 'en,te').split(',')) for (const ground of arg('ground', 'light').split(',')) {
  const composition = await selectComposition({ serveUrl, id: 'ShowcaseDemo', inputProps: { story, lang, ground, voice: 'auto' }, browserExecutable });
  const at = arg('at'); const only = arg('only')?.split(',');
  for (const s of composition.props.plan.scenes) {
    if (only && !only.includes(s.id)) continue;
    const frame = s.from + (at ? Math.round(s.duration * Number(at)) : Math.max(0, s.duration - Math.round(0.4 * composition.fps) - 3)); // end: before the 400 ms fade-out
    await renderStill({ composition, serveUrl, inputProps: composition.props, frame, output: join(out, `${lang}-${ground}-${s.id}${at ? '-at' + at : ''}.png`), browserExecutable });
  }
  console.log(`${lang} ${ground}: ${composition.props.plan.scenes.length} stills, ${(composition.durationInFrames / composition.fps).toFixed(1)}s`);
}
