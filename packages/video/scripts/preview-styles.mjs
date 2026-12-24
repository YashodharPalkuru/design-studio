// Style library previews: out/showcase/styles/<style>--<scene>-<n>.png (stills) and, with --video, a 5 s mp4 per scene.
//   node scripts/preview-styles.mjs [style ...] [--video] [--frames 30,75,130]
//   --props words.json: {"<style>/<scene>": {title, sub, items...}}, e.g. a video's own words
//   --tall: 1080x1920 (styles that lay out for Shorts); files end in -tall
//   node scripts/preview-styles.mjs style ... --demo   -> out/showcase/styles/<style>--demo.mp4 (every scene of the style, joined)
import { bundle } from './bundle.mjs';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const args = process.argv.slice(2);
const pi = args.indexOf('--props'), props = pi >= 0 ? JSON.parse(readFileSync(args[pi + 1], 'utf8')) : {};
const video = args.includes('--video'), tall = args.includes('--tall'), end = tall ? '-tall' : '';
const fi = args.indexOf('--frames');
const frames = fi >= 0 ? args[fi + 1].split(',').map(Number) : [24, 70, 130];
const want = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--frames' && args[i - 1] !== '--props');
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const { SCENE_CATALOG: STYLE_SCENES } = await import(pathToFileURL(join(pkg, 'src/video-core/styles/catalog.ts')).href);
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/showcase/styles'); mkdirSync(out, { recursive: true });
const chromiumOptions = { gl: process.env.REMOTION_GL || 'swangle' };
if (args.includes('--demo')) {
  for (const style of want) {
    const inputProps = { style };
    const composition = await selectComposition({ serveUrl, id: 'ShowcaseStyleDemo', inputProps, browserExecutable });
    const file = join(out, `${style}--demo.mp4`);
    await renderMedia({ composition, serveUrl, inputProps, codec: 'h264', crf: 22, outputLocation: file, browserExecutable, chromiumOptions, muted: true });
    console.log(file);
  }
  process.exit(0);
}
for (const s of STYLE_SCENES) {
  if (want.length && !want.includes(s.style) && !want.includes(`${s.style}/${s.id}`)) continue;
  const demo = `${s.style}/${s.id}`, inputProps = { demo, tall, ...(props[demo] ? { props: props[demo] } : {}) };
  const composition = await selectComposition({ serveUrl, id: 'ShowcaseStyle', inputProps, browserExecutable });
  if (video) {
    const n = Math.round(Math.min(5, s.seconds + 0.5) * 30);
    const file = join(out, `${s.style}--${s.id}${end}.mp4`);
    await renderMedia({ composition: { ...composition, durationInFrames: n }, serveUrl, inputProps, codec: 'h264', crf: 22, outputLocation: file, browserExecutable, chromiumOptions, muted: true });
    if (!existsSync(file)) throw new Error(`no output: ${file}`);
  } else {
    for (const frame of frames) await renderStill({ composition, serveUrl, inputProps, frame, output: join(out, `${s.style}--${s.id}-${String(frame).padStart(3, '0')}${end}.png`), browserExecutable, chromiumOptions });
  }
  console.log(demo);
}
