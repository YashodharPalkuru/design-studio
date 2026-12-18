// Measures the average advance per grapheme (em) of the caption fonts in Chromium, on the demo narration.
// Feeds ADVANCE in src/video-core/captions/style.ts. Run: node scripts/caption-measure.mjs  (needs Playwright's Chromium)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Playwright is not a dependency of this package: use a local one if present, else the global install.
const req = createRequire(import.meta.url);
const { chromium } = (() => { try { return req('playwright'); } catch { return req(join(execSync('npm root -g').toString().trim(), 'playwright')); } })();
const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { fontFiles } = await import(pathToFileURL(join(pkg, 'src/video-core/fonts.ts')).href);
const { speakable } = await import(pathToFileURL(join(pkg, 'src/showcase/storyboard/schema.ts')).href);
const story = JSON.parse(readFileSync(join(pkg, 'src/showcase/stories/demo.json'), 'utf8'));
const faces = fontFiles.filter((f) => /Inter|Noto/.test(f.family)).map((f) => {
  const b64 = readFileSync(join(pkg, 'node_modules/@fontsource', f.pkg, 'files', f.file)).toString('base64');
  return `@font-face{font-family:'${f.family}';font-weight:${f.weight};${f.style ? `font-style:${f.style};` : ''}src:url(data:font/woff2;base64,${b64}) format('woff2');unicode-range:${f.unicodeRange}}`;
}).join('\n');
const stack = { en: "'Inter', sans-serif", hi: "'Inter', 'Noto Sans Devanagari', sans-serif", te: "'Inter', 'Noto Sans Telugu', sans-serif" };
const browser = await chromium.launch(); const page = await browser.newPage();
await page.setContent(`<style>${faces}</style><body></body>`); 
const out = {};
for (const lang of ['en', 'hi', 'te']) {
  const text = story.scenes.map((s) => speakable(s.narration[lang])).join(' ');
  for (const weight of [600, 700]) {
    const r = await page.evaluate(async ({ text, font, weight }) => {
      await document.fonts.load(`${weight} 100px ${font}`, text); await document.fonts.ready;
      const span = document.createElement('span'); span.style.cssText = `font:${weight} 100px ${font};white-space:pre`; span.textContent = text; document.body.append(span);
      const w = span.getBoundingClientRect().width; span.remove();
      const g = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].length;
      return { em: w / 100 / g, graphemes: g };
    }, { text, font: stack[lang], weight });
    out[`${lang}@${weight}`] = r;
  }
}
console.table(out); await browser.close();
