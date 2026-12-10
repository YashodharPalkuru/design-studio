// Render sample videos and thumbnails for one or more brands into out/<brand>/.
// Usage: node scripts/render.mjs [--brands monodot,inkfold] [--only ThumbWords,SampleShort] [--mode dark] [--scale 3] [--root <other checkout>]
// Uses the Chromium from PLAYWRIGHT/REMOTION_BROWSER if set; otherwise Remotion downloads its own headless shell.
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const roots = process.argv.flatMap((a, i, all) => (a === '--root' ? ['--root', all[i + 1]] : []));
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs'), ...roots], { stdio: 'inherit' });
const { brands } = await import(join(pkg, 'src/generated/brands.js') + `?t=${Date.now()}`);
const list = (arg('brands') || Object.keys(brands).join(',')).split(',');
const only = arg('only')?.split(',');
const mode = arg('mode');
const scale = Number(arg('scale', 1));
const guides = process.argv.includes('--guides');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;

// Caption files for upload (YouTube Studio > Subtitles), from the same cues as the samples.
const { toSrt, toVtt, checkCues } = await import(join(pkg, 'src/core/captions.js'));
const cues = await import(join(pkg, 'src/compositions/cues.js'));
const { videoTokens } = await import(join(pkg, 'src/generated/video-tokens.js') + `?t=${Date.now()}`);
mkdirSync(join(pkg, 'out'), { recursive: true });
for (const [name, list] of [['SampleVideo.en', cues.EN], ['SampleShort.hi', cues.HI]]) {
  writeFileSync(join(pkg, 'out', `${name}.srt`), toSrt(list)); writeFileSync(join(pkg, 'out', `${name}.vtt`), toVtt(list));
  const issues = checkCues(list, videoTokens.caption); if (issues.length) console.warn(name, issues);
}
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const stills = ['ThumbWords', 'ThumbNumber', 'ThumbCode', 'Safe-landscape-1080', 'Safe-vertical', 'Safe-square', 'Safe-thumbnail'];
const videos = ['SampleVideo', 'SampleShort', 'SampleSquare'];
for (const brand of list) {
  const out = join(pkg, 'out', brand + (mode ? `-${mode}` : '')); mkdirSync(out, { recursive: true });
  for (const id of [...stills, ...videos, 'SampleVideo4K', 'SampleVideo24'].filter((x) => (only ? only.includes(x) : !x.startsWith('SampleVideo') || x === 'SampleVideo'))) {
    const inputProps = { brand, ...(mode ? { mode } : {}), ...(guides ? { guides } : {}) };
    const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable });
    const t0 = Date.now();
    if (stills.includes(id)) {
      await renderStill({ composition, serveUrl, inputProps, output: join(out, `${id}.png`), scale: id.startsWith('Thumb') ? scale : 1, browserExecutable });
    } else {
      await renderMedia({ composition, serveUrl, inputProps, codec: 'h264', crf: 18, outputLocation: join(out, `${id}.mp4`), browserExecutable, concurrency: Number(process.env.CONCURRENCY || 4) });
    }
    console.log(`${brand} ${id} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
}
