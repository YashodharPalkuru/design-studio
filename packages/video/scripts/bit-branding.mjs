// Render @BitExplorer channel art to out/bit/branding/ (light + dark, with and without safe-area guides).
//   node scripts/bit-branding.mjs [--mode light|dark] [--video] [--concepts]   --concepts renders only the profile concepts   --video also renders the 20 s end screen mp4
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const modes = arg('mode') ? [arg('mode')] : ['light', 'dark'];
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const { BANNER, PROFILE, WATERMARK, SERIES, PROFILE_CONCEPTS } = await import(pathToFileURL(join(pkg, 'src/bit/branding/specs.ts')).href);
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/bit/branding'); mkdirSync(out, { recursive: true });

const still = async (id, props, file, frame = 0) => {
  const composition = await selectComposition({ serveUrl, id, inputProps: props, browserExecutable });
  const output = join(out, file);
  await renderStill({ composition, serveUrl, inputProps: props, output, frame, browserExecutable, imageFormat: 'png' });
  console.log(`${file}  ${(statSync(output).size / 1024).toFixed(0)} KB`);
  return output;
};

const onlyConcepts = process.argv.includes('--concepts');
for (const mode of onlyConcepts ? [] : modes) {
  const b = await still('BitBanner', { mode }, `banner-${mode}.png`);
  if (statSync(b).size > BANNER.maxBytes) throw new Error(`banner over ${BANNER.maxBytes} bytes`);
  await still('BitBanner', { mode, guides: true }, `banner-${mode}-guides.png`);
  await still('BitEndScreen', { mode }, `endscreen-${mode}.png`, 120);
  await still('BitEndScreen', { mode, guides: true }, `endscreen-${mode}-guides.png`, 120);
  for (const s of SERIES) await still('BitPlaylistCover', { mode, ...s }, `playlist-${s.id}-${mode}.png`);
  await still('BitShortsCover', { mode }, `shorts-cover-${mode}.png`);
  await still('BitShortsCover', { mode, guides: true }, `shorts-cover-${mode}-guides.png`);
}
for (const variant of onlyConcepts ? [] : ['light', 'red', 'dark']) {
  const p = await still('BitProfile', { variant }, `profile-${variant}.png`);
  if (statSync(p).size > PROFILE.maxBytes) throw new Error('profile too big');
  await still('BitWatermark', { variant, circle: true }, `watermark-${variant}.png`);
}
for (const c of PROFILE_CONCEPTS) await still('BitProfileConcept', { concept: c.id }, `profile-concept-${c.id}.png`);
if (!onlyConcepts && statSync(join(out, 'watermark-light.png')).size > WATERMARK.maxBytes) throw new Error('watermark over 1 MB');
if (process.argv.includes('--video')) {
  for (const mode of modes) {
    const composition = await selectComposition({ serveUrl, id: 'BitEndScreen', inputProps: { mode }, browserExecutable });
    await renderMedia({ composition, serveUrl, inputProps: { mode }, codec: 'h264', crf: 18, outputLocation: join(out, `endscreen-${mode}.mp4`), browserExecutable });
    console.log(`endscreen-${mode}.mp4`);
  }
}
