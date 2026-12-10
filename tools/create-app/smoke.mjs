#!/usr/bin/env node
// End-to-end check of the starter templates:
//   generate each into a temp folder (installs the packed Monodot), lint, type check, build;
//   web templates: serve the production build and check it in Chromium at phone and desktop
//   widths, in dark and light (console errors, axe WCAG 2.2 AA, horizontal overflow, layout, theme persistence);
//   expo: lint, type check, bundle JS for Android and iOS (no simulator).
// Usage: npm run test:templates -- [web] [next] [expo] [--out <dir>]
// Needs the repo's devDependencies (npm ci) and a Playwright Chromium (npx playwright install chromium).
// CHROMIUM_PATH=/path/to/chrome uses a specific browser binary.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const OUT = outIdx >= 0 ? resolve(args[outIdx + 1]) : mkdtempSync(join(tmpdir(), 'monodot-templates-'));
const picked = args.filter((a, i) => !a.startsWith('--') && i !== outIdx + 1);
const TEMPLATES = picked.length ? picked : ['web', 'next', 'expo'];
const VIEWPORTS = { phone: { width: 390, height: 844 }, desktop: { width: 1280, height: 800 } };
const results = [];

const run = (cmd, cwd) => execFileSync(npm, ['run', cmd], { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });

function step(t, name, fn) {
  const t0 = Date.now();
  try { const note = fn(); results.push({ t, name, ok: true, note: note || '', s: (Date.now() - t0) / 1000 }); return true; }
  catch (e) { results.push({ t, name, ok: false, note: String(e.stdout || e.message).split('\n').filter(Boolean).slice(-6).join(' | '), s: (Date.now() - t0) / 1000 }); return false; }
}

async function waitFor(url, ms = 60000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 300)); }
  throw new Error(`server at ${url} did not start`);
}

async function browserCheck(t, app, port) {
  const cmd = t === 'web' ? ['run', 'preview', '--', '--port', String(port), '--strictPort'] : ['run', 'start', '--', '-p', String(port)];
  const server = spawn(npm, cmd, { cwd: app, stdio: 'ignore', detached: true });
  const url = `http://localhost:${port}/`;
  const shots = join(OUT, 'screenshots');
  mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    await waitFor(url);
    for (const [vp, size] of Object.entries(VIEWPORTS)) {
      for (const theme of ['dark', 'light']) {
        const name = `browser ${vp} ${theme}`;
        const t0 = Date.now();
        const ctx = await browser.newContext({ viewport: size, colorScheme: theme });
        const page = await ctx.newPage();
        const errors = [];
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('pageerror', (e) => errors.push(e.message));
        try {
          if (theme === 'light') await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('monodot-theme', 'light'); sessionStorage.setItem('seeded', '1'); } });
          await page.goto(url, { waitUntil: 'networkidle' });
          const problems = [];
          // Theme applied before first paint: the inline script must have set data-theme by DOMContentLoaded.
          const attr = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
          if (theme === 'light' && attr !== 'light') problems.push(`data-theme=${attr} on load`);
          const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          if (over > 0) problems.push(`horizontal overflow ${over}px`);
          const sideVisible = await page.locator('.md-shell-side').isVisible();
          const barVisible = await page.locator('.md-shell-bottom').isVisible();
          if (vp === 'desktop' && (!sideVisible || barVisible)) problems.push('desktop: expected sidebar, no bottom bar');
          if (vp === 'phone' && (sideVisible || !barVisible)) problems.push('phone: expected bottom bar, no sidebar');
          if (!(await page.locator('figure svg[role="img"]').isVisible())) problems.push('chart not visible');
          if (!(await page.getByText('₹').first().isVisible())) problems.push('no ₹ value visible');
          const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
          for (const v of axe.violations) problems.push(`axe ${v.id} (${v.nodes.length})`);
          await page.screenshot({ path: join(shots, `${t}-${vp}-${theme}.png`), fullPage: true });
          if (vp === 'desktop' && theme === 'dark') {
            // Toggle to light, reload: preference persists and applies before paint.
            await page.getByRole('button', { name: 'Switch to light theme' }).click();
            await page.reload({ waitUntil: 'domcontentloaded' });
            const after = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
            if (after !== 'light') problems.push(`toggle+reload gave data-theme=${after}`);
            // Navigation works.
            await page.getByRole('button', { name: 'Orders' }).first().click().catch(() => page.getByText('Orders').first().click());
            if (!(await page.getByText('Orders is empty').isVisible())) problems.push('nav to Orders failed');
          }
          problems.push(...errors.map((e) => `console: ${e.slice(0, 120)}`));
          results.push({ t, name, ok: problems.length === 0, note: problems.join('; ') || `axe 0 violations`, s: (Date.now() - t0) / 1000 });
        } catch (e) {
          results.push({ t, name, ok: false, note: e.message.split('\n')[0], s: (Date.now() - t0) / 1000 });
        } finally { await ctx.close(); }
      }
    }
  } finally {
    await browser.close();
    try { process.kill(-server.pid); } catch { /* already gone */ }
  }
}

let port = 4700;
for (const t of TEMPLATES) {
  const app = join(OUT, `smoke-${t}`);
  rmSync(app, { recursive: true, force: true });
  if (!step(t, 'create-app + npm install', () => { execFileSync(process.execPath, [join(ROOT, 'tools/create-app/create-app.mjs'), t, `smoke-${t}`, app], { stdio: ['ignore', 'pipe', 'pipe'] }); })) continue;
  step(t, t === 'expo' ? 'lint (expo rules)' : 'lint (incl. jsx-a11y)', () => { run('lint', app); });
  step(t, 'type check', () => { run('typecheck', app); });
  if (t === 'expo') { step(t, 'bundle android + ios', () => { run('bundle', app); }); continue; }
  if (!step(t, 'production build', () => { run('build', app); })) continue;
  await browserCheck(t, app, port++);
}

const w = (s, n) => String(s).padEnd(n);
console.log(`\n${w('Template', 9)}${w('Step', 28)}${w('Result', 8)}${w('Time', 7)}Note`);
for (const r of results) console.log(`${w(r.t, 9)}${w(r.name, 28)}${w(r.ok ? 'pass' : 'FAIL', 8)}${w(r.s.toFixed(1) + 's', 7)}${r.note}`);
console.log(`\nApps and screenshots: ${OUT}`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
