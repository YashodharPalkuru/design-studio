// Render the Bit Explorer demo: video per language + review stills (one per scene) + avatar sheet.
//   node scripts/bit-render.mjs [--lang en,te] [--mode light|dark] [--stills-only] [--no-avatars] [--story src/bit/stories/demo.json]
// Files for a story other than the demo get its id as a prefix (templates-solar-en-hook.png).
// Voice timing is read from public/bit/voice/<story>.<lang>.json (make it with scripts/bit-voice.mjs); without it, durations are estimated.
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const langs = arg('lang', 'en,te').split(',');
const mode = arg('mode');
const stillsOnly = process.argv.includes('--stills-only');
const story = JSON.parse(readFileSync(resolve(arg('story', join(pkg, 'src/bit/stories/demo.json'))), 'utf8'));
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
execFileSync('node', [join(pkg, 'scripts/bit-audio.mjs')], { stdio: 'inherit' }); // sound pack (skips existing files)
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/bit'); mkdirSync(out, { recursive: true });

const pre = story.id === 'demo-transistors' ? '' : `${story.id}-`;
if (!process.argv.includes('--no-avatars')) for (const m of mode ? [mode] : ['light', 'dark']) {
  for (const sheet of ['poses', 'expressions', 'outfits']) {
    const composition = await selectComposition({ serveUrl, id: 'BitAvatars', inputProps: { mode: m, sheet }, browserExecutable });
    await renderStill({ composition, serveUrl, inputProps: { mode: m, sheet }, output: join(out, `avatars-${sheet}-${m}.png`), browserExecutable });
  }
}
for (const lang of langs) {
  const inputProps = { story, lang, voice: 'auto', ...(mode ? { mode } : {}) };
  const composition = await selectComposition({ serveUrl, id: 'BitDemo', inputProps, browserExecutable });
  const plan = composition.props.plan;
  console.log(`${lang}: ${(composition.durationInFrames / composition.fps).toFixed(1)}s, voice ${plan.source}`);
  for (const s of plan.scenes) {
    await renderStill({ composition, serveUrl, inputProps: composition.props, frame: s.from + Math.round(s.duration * 0.82), output: join(out, `${pre}${lang}${mode ? '-' + mode : ''}-${s.id}.png`), browserExecutable });
  }
  if (!stillsOnly) {
    const t0 = Date.now();
    await renderMedia({ composition, serveUrl, inputProps: composition.props, codec: 'h264', crf: 18, outputLocation: join(out, pre ? `${pre}${lang}${mode ? '-' + mode : ''}.mp4` : `bit-demo-${lang}${mode ? '-' + mode : ''}.mp4`), browserExecutable, concurrency: Number(process.env.CONCURRENCY || 4) });
    console.log(`${lang} video ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
}
