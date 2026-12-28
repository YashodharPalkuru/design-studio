// Scene lint: render each style-library scene at three moments and measure its text in the browser (TextLint), so
// faults a person used to catch by eye are caught by a script: text cut by the frame edge, labels on top of each other,
// type under 40 px, a glow filter on a flat line, which draws nothing, Indic set with letter spacing, and (with --stress) a typed line that
// stops mid-word. A fault counts when it holds in two of the three frames or in the last one (the held end state).
//   node scripts/lint-scenes.mjs [style | style/scene ...] [--stress latin|telugu] [--props shot.json] [--json] [--strict]
//   --props: lint with a real shot's props (a JSON object: title, sub, images as data: URLs...), e.g. a video's own text
//   node scripts/lint-scenes.mjs --files <changed .tsx ...> --strict   (CI: every scene a changed style file registers)
// Writes out/lint/<mode>/report.json (or out/lint/$LINT_OUT/) and a still per frame. Exit 1 with --strict when a cut or an overlap is found.
import { bundle } from './bundle.mjs';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const si = args.indexOf('--stress'), stress = si >= 0 ? args[si + 1] : null;
const pi = args.indexOf('--props'), given = pi >= 0 ? JSON.parse(readFileSync(args[pi + 1], 'utf8')) : null;
const fi = args.indexOf('--files');
const loose = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--stress' && args[i - 1] !== '--props');
// --files: the scenes each changed file registers ('style/scene': Component); a run with files but no scenes lints nothing.
const want = fi < 0 ? loose : loose.flatMap((f) => existsSync(f) ? [...readFileSync(f, 'utf8').matchAll(/^\s*'([a-z0-9-]+\/[a-z0-9-]+)':\s/gm)].map((m) => m[1]) : []);
if (fi >= 0 && !want.length) { console.log('no style scenes in the changed files'); process.exit(0); }
/** Hard but ordinary inputs a script writer gives: a long title and sub, a long label. Items stay the scene's own (their format differs per scene). */
const STRESS = {
  latin: { title: 'The longest bridge over open sea in all of India', sub: 'and the nine years it took the people who built it', label: 'CHAPTER SEVENTEEN' },
  telugu: { title: 'భారతదేశంలో సముద్రంపై అతి పొడవైన వంతెన', sub: 'దాన్ని కట్టడానికి పట్టిన తొమ్మిదేళ్లు', label: 'అధ్యాయం పదిహేడు' },
};
execFileSync('node', [join(pkg, 'scripts/sync-brands.mjs')], { stdio: 'inherit' });
const { SCENE_CATALOG } = await import(pathToFileURL(join(pkg, 'src/video-core/styles/catalog.ts')).href);
const scenes = SCENE_CATALOG.filter((s) => !want.length || want.includes(s.style) || want.includes(`${s.style}/${s.id}`));
const serveUrl = await bundle({ entryPoint: join(pkg, 'src/index.jsx'), publicDir: join(pkg, 'public') });
const out = join(pkg, 'out/lint', process.env.LINT_OUT ?? stress ?? 'default'); mkdirSync(out, { recursive: true });
const chromiumOptions = { gl: process.env.REMOTION_GL || 'swangle' };
// A machine without Remotion's own browser download (a locked-down container) points REMOTION_BROWSER at a local Chromium.
const browserExecutable = process.env.REMOTION_BROWSER || null;

const W = 1920, H = 1080, INDIC = /[\u0900-\u0DFF]/;
const area = (b) => Math.max(0, b.w) * Math.max(0, b.h);
const inter = (a, b) => area({ w: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h: Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) });
// Text under 20 px is texture (board silkscreen, map ticks), not words meant to be read; a single glyph is a sound
// effect or a letter in motion. A word box includes the font's line gap, so full-bleed type reads 85-95% in frame: a
// cut counts under 85%. Overlaps count only where they are on screen.
const faults = (all) => {
  const f = [], boxes = all.filter((b) => b.size >= 20 && b.group !== 'flat');
  for (const b of all.filter((b) => b.group === 'flat')) f.push(`invisible: a ${b.text} glow on a flat shape draws nothing (curve it, or give the filter filterUnits="userSpaceOnUse")`);
  const frame = { x: 0, y: 0, w: W, h: H };
  for (const b of boxes) {
    const inside = inter(b, { x: 0, y: 0, w: W, h: H }) / (area(b) || 1);
    if (inside > 0.3 && inside < 0.85 && b.text.length > 1) f.push(`cut: "${b.text}" (${Math.round(inside * 100)}% in frame)`);
    // cut by its own card or panel (a clip-path), not the frame: a box mostly inside its clip that still loses an end
    else if (inside >= 0.85 && (b.clip ?? 1) > 0.3 && (b.clip ?? 1) < 0.85 && b.text.length > 1) f.push(`cut: "${b.text}" (${Math.round(b.clip * 100)}% inside its clip)`);
    if (inside >= 0.97 && b.size > 0 && b.size < 39.5) f.push(`small: "${b.text}" ${Math.round(b.size)} px`);
    // Letter spacing pulls a Telugu or Devanagari vowel sign away from the letter it belongs to: Indic is set solid.
    if (inside > 0.3 && INDIC.test(b.text) && (b.track ?? 0) > 0.02) f.push(`tracked: "${b.text}" (Indic with letter spacing; set it solid)`);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.text === b.text || a.text.length < 2 || b.text.length < 2) continue; // a shadow layer of the same words; sound-effect letters
    const clip = (q) => ({ x: Math.max(0, q.x), y: Math.max(0, q.y), w: Math.min(W, q.x + q.w) - Math.max(0, q.x), h: Math.min(H, q.y + q.h) - Math.max(0, q.y) });
    // A text box is the font's full line (ascent to descent); the ink sits in its middle 70%.
    // A turned line's box is taller than its type by about its width times the sine of the turn: take that off first.
    const ink = (q) => { const h = Math.max(q.h * 0.3, q.h - q.w * Math.abs(Math.sin(q.rot ?? 0))) * 0.7; return clip({ x: q.x, y: q.y + (q.h - h) / 2, w: q.w, h }); };
    const o = inter(ink(a), ink(b)) / Math.min(area(ink(a)) || 1, area(ink(b)) || 1);
    if (inter(a, frame) <= 0 || inter(b, frame) <= 0) continue;
    if (o > 0.25) f.push(`overlap: "${a.text}" / "${b.text}"`);
  }
  return [...new Set(f)];
};

const report = [];
for (const s of scenes) {
  const demo = `${s.style}/${s.id}`, frames = [0.3, 0.6, 0.92].map((u) => Math.min(239, Math.round(s.seconds * 30 * u)));
  const inputProps = { demo, lint: true, ...(stress || given ? { props: { ...(stress ? STRESS[stress] : {}), ...(given ?? {}) } } : {}) };
  const per = []; let lastBoxes = [];
  try {
    const composition = await selectComposition({ serveUrl, id: 'ShowcaseStyle', inputProps, chromiumOptions, browserExecutable });
    for (const frame of frames) {
      let boxes = [];
      await renderStill({ composition, serveUrl, inputProps, frame, scale: 0.5, chromiumOptions, browserExecutable, output: join(out, `${s.style}--${s.id}-${frame}.png`),
        onBrowserLog: (l) => { if (l.text.startsWith('TEXTLINT ')) boxes = JSON.parse(l.text.slice(9)); } });
      per.push(faults(boxes)); lastBoxes = boxes;
    }
  } catch (e) { report.push({ scene: demo, error: String(e.message).split('\n')[0] }); console.log(`${demo}  ERROR ${String(e.message).split('\n')[0]}`); continue; }
  // The held end state should show the script's whole line: a box that is a start of a stress string, stopping inside a
  // word whose rest is nowhere on screen, is a typewriter (or a reveal) that runs out of scene before the line does.
  if (stress && lastBoxes.length) for (const want of [STRESS[stress].title, STRESS[stress].sub]) {
    const seen = lastBoxes.map((b) => (b.full ?? b.text).trim()), joined = seen.join(' ');
    for (const s2 of seen) {
      if (s2.length < 4 || s2.length >= want.length || !want.startsWith(s2) || want[s2.length] === ' ') continue;
      const rest = want.slice(s2.length).split(' ')[0], word = (s2.split(' ').pop() ?? '') + rest;
      if (!joined.includes(word)) per[per.length - 1].push(`unfinished: "${s2.slice(-24)}" stops mid-word at the end of the scene`);
    }
  }
  const all = [...new Set(per.flat())];
  const held = all.filter((f) => per.filter((p) => p.includes(f)).length >= 2 || per[per.length - 1].includes(f));
  report.push({ scene: demo, faults: held });
  console.log(`${demo}  ${held.length ? held.join('; ') : 'ok'}`);
}
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
const bad = report.filter((r) => r.faults?.some((f) => !f.startsWith('small')));
console.log(`\n${report.length} scenes, ${report.filter((r) => r.faults?.length).length} with faults (${bad.length} cut or overlap), ${report.filter((r) => r.error).length} errors -> ${join(out, 'report.json')}`);
if (args.includes('--strict') && bad.length) process.exit(1);
