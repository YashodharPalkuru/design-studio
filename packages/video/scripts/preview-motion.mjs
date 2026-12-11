// Review renders for video-core motion presets + caption styles, and .srt/.vtt from the storyboard voice timing.
//   node scripts/preview-motion.mjs [--stills-only] [--lang en,hi,te]
// Out: out/showcase/motion/ (reel mp4, transition stills light+dark, caption stills per style x lang, Shorts mp4s, srt/vtt).
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const langs = arg('lang', 'en,hi,te').split(',');
const stillsOnly = process.argv.includes('--stills-only');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const story = JSON.parse(readFileSync(join(pkg, 'src/showcase/stories/demo.json'), 'utf8'));
const out = join(pkg, 'out/showcase/motion'); mkdirSync(out, { recursive: true });
const imp = (p) => import(pathToFileURL(join(pkg, p)).href);

// 1. Subtitles from the same plan the video uses (voice file if present, else estimate).
const { Story } = await imp('src/showcase/storyboard/schema.ts');
const { estimate } = await imp('src/showcase/storyboard/voice.ts');
const { buildPlan } = await imp('src/showcase/storyboard/plan.ts');
const { planCues, checkCaptionCues } = await imp('src/video-core/captions/paginate.ts');
const { toSrt, toVtt } = await imp('src/core/captions.js');
const parsed = Story.parse(story);
for (const lang of langs) {
  let timing; try { timing = JSON.parse(readFileSync(join(pkg, 'public', parsed.voice[lang] ?? `showcase/voice/${parsed.id}.${lang}.json`), 'utf8')); } catch { timing = estimate(parsed, lang); }
  const plan = buildPlan(parsed, lang, timing); const cues = planCues(plan, 'standard', parsed.format);
  writeFileSync(join(out, `${parsed.id}.${lang}.srt`), toSrt(cues)); writeFileSync(join(out, `${parsed.id}.${lang}.vtt`), toVtt(cues));
  const issues = checkCaptionCues(cues, lang);
  console.log(`${lang}: ${cues.length} cues (${timing.source})${issues.length ? `, ${issues.length} warnings: ` + issues.map((x) => `#${x.i + 1} ${x.issue}`).join('; ') : ''}`);
}

execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const still = async (id, inputProps, frame, file) => {
  const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable });
  await renderStill({ composition, serveUrl, inputProps: composition.props, frame, output: join(out, file), browserExecutable });
  return composition;
};

// 2. Motion reel: a still in the middle of each transition (out half and in half) + mid-scene.
const F = 75;
for (const mode of ['light', 'dark']) {
  const names = ['dotWipe', 'iris', 'lineWipe', 'pan', 'zoomThrough'];
  for (let i = 0; i < names.length; i++) {
    await still('ShowcaseMotion', { mode }, (i + 1) * F - 7, `reel-${mode}-${i + 1}-${names[i]}-out.png`);
    await still('ShowcaseMotion', { mode }, (i + 1) * F + 4, `reel-${mode}-${i + 1}-${names[i]}-in.png`);
  }
  for (let i = 0; i < 6; i++) await still('ShowcaseMotion', { mode }, i * F + 50, `reel-${mode}-scene${i + 1}.png`);
}
if (!stillsOnly) {
  const composition = await selectComposition({ serveUrl, id: 'ShowcaseMotion', inputProps: { mode: 'light' }, browserExecutable });
  await renderMedia({ composition, serveUrl, inputProps: composition.props, codec: 'h264', crf: 18, outputLocation: join(out, 'motion-reel-light.mp4'), browserExecutable, concurrency: Number(process.env.CONCURRENCY || 4) });
}

// 3. Captions: each style x language, a frame mid-way through the first page that has a word lit.
for (const lang of langs) for (const [id, style] of [['ShowcaseCaptionsShort', 'karaoke'], ['ShowcaseCaptionsShort', 'build'], ['ShowcaseCaptionsLandscape', 'standard']]) {
  for (const mode of ['light', 'dark']) {
    const props = { story, lang, style, mode, scenes: 2, guides: id === 'ShowcaseCaptionsShort' };
    const c = await selectComposition({ serveUrl, id, inputProps: props, browserExecutable });
    const s = c.props.plan.scenes[1]; const w = s.words[Math.min(3, s.words.length - 1)];
    await still(id, props, s.from + Math.round(((w.start + w.end) / 2) * 30), `captions-${style}-${lang}-${mode}.png`);
  }
}
if (!stillsOnly) for (const lang of langs.filter((l) => l !== 'hi')) {
  const props = { story, lang, style: 'karaoke', mode: 'light', scenes: 3, guides: false };
  const composition = await selectComposition({ serveUrl, id: 'ShowcaseCaptionsShort', inputProps: props, browserExecutable });
  await renderMedia({ composition, serveUrl, inputProps: composition.props, codec: 'h264', crf: 18, outputLocation: join(out, `captions-karaoke-${lang}.mp4`), browserExecutable, concurrency: Number(process.env.CONCURRENCY || 4) });
}
console.log(`done: ${out}`);
