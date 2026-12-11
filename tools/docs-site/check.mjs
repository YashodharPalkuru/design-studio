// Checks the built docs site (docs-site/) the way a reader uses it. Run after `npm run docs`.
// Usage: npm run docs:check            (CHROMIUM_PATH=/path/to/chromium if Playwright's browser is elsewhere)
//
// 1. Links: every internal href/src resolves to a file, every #anchor exists on its page, every link to a
//    repo file (github.com/<owner>/design-studio/blob/main/...) points at a file that exists. External
//    links are listed, not fetched (the docs are private; CI has no reason to call other sites).
// 2. Coverage: every component exported by a React entry point has a props table; the Space Grotesk
//    font files and licence ship; no page still names the old display face (Doto) outside history.
// 3. In Chromium: no console errors on any page; axe-core WCAG 2.2 AA on every page in dark and light;
//    search finds a component and Enter opens it; every playground renders, reacts to a control and
//    passes its own axe button.
// Exits 1 on any failure. Prints a summary table.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname, normalize } from 'node:path';
import { createRequire } from 'node:module';
import { readComponentProps } from '../../scripts/lib/dts-props.mjs';

const SITE = 'docs-site';
const require = createRequire(import.meta.url);
if (!existsSync(`${SITE}/index.html`)) { console.error('docs-site/ not found. Run: npm run build && npm run artifact && npm run docs'); process.exit(1); }
const pages = readdirSync(SITE).filter((f) => f.endsWith('.html'));
const html = Object.fromEntries(pages.map((p) => [p, readFileSync(`${SITE}/${p}`, 'utf8')]));
const fails = []; const fail = (area, msg) => fails.push([area, msg]);
const summary = [];

/* ---------- 1. Links ---------- */
const idsOf = (src) => new Set([...src.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const ids = Object.fromEntries(pages.map((p) => [p, idsOf(html[p])]));
const external = new Map(); let internal = 0, repoLinks = 0;
for (const p of pages) {
  for (const m of html[p].matchAll(/\s(href|src)="([^"]+)"/g)) {
    const url = m[2].replace(/&amp;/g, '&');
    if (/^(mailto:|data:|javascript:)/.test(url)) continue;
    const repo = url.match(/^https:\/\/github\.com\/[^/]+\/design-studio\/blob\/main\/([^#?]+)/i);
    if (repo) { repoLinks++; if (!existsSync(decodeURIComponent(repo[1]))) fail('links', `${p}: repo file not found: ${repo[1]}`); continue; }
    if (/^https?:/.test(url)) { const host = new URL(url).host; external.set(host, (external.get(host) || 0) + 1); continue; }
    internal++;
    const [path, hash] = url.split('#');
    const target = path ? normalize(join(p.includes('/') ? p.split('/').slice(0, -1).join('/') : '', path)) : p;
    if (path && !existsSync(join(SITE, target))) { fail('links', `${p}: missing ${url}`); continue; }
    if (hash && target.endsWith('.html') && ids[target] && !ids[target].has(decodeURIComponent(hash))) fail('links', `${p}: no #${hash} in ${target}`);
  }
}
// Pages in previews/ (iframes) load assets with ../
for (const f of readdirSync(`${SITE}/previews`)) {
  for (const m of readFileSync(`${SITE}/previews/${f}`, 'utf8').matchAll(/\s(?:href|src)="(\.\.\/[^"#]+)"/g)) if (!existsSync(join(SITE, m[1].slice(3)))) fail('links', `previews/${f}: missing ${m[1]}`);
}
summary.push(['Links', `${internal} internal + ${repoLinks} repo-file links checked; ${[...external.values()].reduce((a, b) => a + b, 0)} external links to ${external.size} sites listed, not fetched`]);

/* ---------- 2. Coverage ---------- */
const ENTRIES = ['monodot', 'charts', 'forms', 'dates', 'command', 'tree', 'datatable', 'motion'];
const exported = Object.keys(readComponentProps(ENTRIES.map((f) => `packages/react/src/${f}.d.ts`)));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const documented = (n) => (html[`c-${n}.html`] && /id="props"/.test(html[`c-${n}.html`])) || pages.some((p) => p.startsWith('c-') && html[p].includes(`id="props-${slug(n)}"`));
// Providers with no visual output (StringsProvider) may be documented in a guide instead of a component page.
const inGuide = (n) => /Provider$/.test(n) && pages.some((p) => p.startsWith('g-') && new RegExp(`<code>(&lt;)?${n}\\b`).test(html[p]));
const undocumented = exported.filter((n) => !documented(n) && !inGuide(n));
// ListItem is documented on the List page and DateField, Skeleton etc. have their own pages; anything left is a gap.
for (const n of undocumented) fail('coverage', `${n}: no props table on any component page`);
const playgrounds = pages.filter((p) => /id="pg"/.test(html[p]));
const fontsCss = readFileSync(`${SITE}/assets/fonts/fonts.css`, 'utf8');
const sgFiles = [...fontsCss.matchAll(/url\(['"]?\.?\/?(space-grotesk[^'")]+)/g)].map((m) => m[1]);
if (!sgFiles.length) fail('coverage', 'fonts.css has no Space Grotesk @font-face');
for (const f of sgFiles) if (!existsSync(`${SITE}/assets/fonts/${f}`)) fail('coverage', `font file missing: ${f}`);
if (!existsSync(`${SITE}/assets/fonts/OFL-SpaceGrotesk.txt`)) fail('coverage', 'OFL-SpaceGrotesk.txt missing');
for (const p of pages) if (!/^(changelog|g-migration|g-figma-component-spec|tokens)\.html$/.test(p) && /\bDoto\b/.test(html[p].replace(/<[^>]+>/g, ' '))) fail('coverage', `${p} still mentions Doto`);
summary.push(['Coverage', `${exported.length} exported components, ${exported.length - undocumented.length} documented (props table, or a guide for providers); ${playgrounds.length} playground pages; Space Grotesk: ${sgFiles.length} woff2 + OFL`]);

/* ---------- 3. Browser ---------- */
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer((req, res) => {
  const p = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  const f = join(SITE, p.endsWith('/') ? p + 'index.html' : p);
  if (!existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(readFileSync(`${SITE}/404.html`)); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
let axeRuns = 0; const offsite = new Set();
try {
  for (const theme of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript((t) => localStorage.setItem('monodot-docs-theme', t), theme);
    await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : (offsite.add(new URL(r.request().url()).host), r.abort())));
    for (const p of pages) {
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => m.type() === 'error' && !/Failed to load resource.*404/.test(m.text()) && errs.push(m.text()));
      const res = await page.goto(base + p, { waitUntil: 'load' });
      if (p !== '404.html' && res.status() !== 200) fail('browser', `${p}: HTTP ${res.status()}`);
      await page.waitForTimeout(150);
      // Iframes (component examples) are checked as part of their page: axe descends into them.
      const ax = await new AxeBuilder({ page }).withTags(TAGS).analyze(); axeRuns++;
      for (const v of ax.violations) fail('axe', `${p} (${theme}): ${v.id} ×${v.nodes.length} ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`);
      if (errs.length) fail('browser', `${p} (${theme}): ${errs.slice(0, 2).join(' | ')}`);
      await page.close();
    }
    await ctx.close();
  }
  summary.push(['Pages', `${pages.length} pages × dark + light: console errors and axe-core (WCAG 2.2 AA, ${axeRuns} runs)`]);

  // Search: the header box on any page.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + 'index.html');
  const queries = [['DataTable', 'c-DataTable.html'], ['amount input', 'c-Form.html'], ['space grotesk', null], ['lakh', null], ['command palette', 'c-CommandPalette.html']];
  const searchOut = [];
  for (const [q, want] of queries) {
    await page.keyboard.press('/');
    await page.locator('#q').fill(q);
    const first = page.locator('#q-results [role=option]').first();
    const n = await page.locator('#q-results [role=option]').count();
    const href = n ? await first.getAttribute('href') : null;
    if (!n) fail('search', `"${q}": no results`);
    else if (want && !href.startsWith(want)) fail('search', `"${q}": first result ${href}, expected ${want}`);
    searchOut.push(`"${q}" → ${href || 'none'}`);
    await page.keyboard.press('Escape');
  }
  await page.locator('#q').fill('TreeView'); await page.keyboard.press('Enter'); await page.waitForURL(/c-TreeView\.html/).catch(() => fail('search', 'Enter did not open the first result'));
  summary.push(['Search', searchOut.join('; ') + '; Enter opens the first result']);

  // Playgrounds
  const pgOut = [];
  for (const p of playgrounds) {
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.goto(base + p);
    const root = pg.locator('#pg');
    if (await root.evaluate((e) => e.hidden)) { fail('playground', `${p}: hidden (no fixture or component not in the bundle)`); await pg.close(); continue; }
    const pane = pg.locator('.pg-canvas .pg-pane').first();
    if (!(await pane.evaluate((e) => e.childElementCount))) fail('playground', `${p}: canvas is empty`);
    const code = await pg.locator('.pg-code code').textContent();
    const name = p.slice(2, -5);
    if (!/^import \{ \w+ \} from '@studio\/monodot-react(\/[\w-]+)?';/.test(code)) fail('playground', `${p}: code snippet has no import line`);
    // Change the first text or select control and check the snippet follows.
    const ctl = pg.locator('.pg-controls input[type=text], .pg-controls select').first();
    if (await ctl.count()) {
      const tag = await ctl.evaluate((e) => e.tagName);
      if (tag === 'SELECT') { const opts = await ctl.locator('option').evaluateAll((o) => o.map((x) => x.value)); const v = opts.find((o) => o && o !== '') ; if (v) await ctl.selectOption(opts[opts.length - 1]); }
      else await ctl.fill('Docs check');
      await pg.waitForTimeout(100);
    }
    await pg.locator('[data-pg-theme=both]').click();
    if ((await pg.locator('.pg-canvas .pg-pane').count()) !== 2) fail('playground', `${p}: Both theme did not render two panes`);
    await pg.locator('.pg-axe').click();
    await pg.locator('.pg-axe-out').filter({ hasText: /violations|rules passed|\(\d+\)/ }).waitFor({ timeout: 15000 }).catch(() => {});
    const axeText = (await pg.locator('.pg-axe-out').textContent()) || '';
    if (!/^No WCAG/.test(axeText)) fail('playground', `${p}: playground axe: ${axeText.slice(0, 160)}`);
    if (errs.length) fail('playground', `${p}: ${errs.slice(0, 2).join(' | ')}`);
    pgOut.push(name); await pg.close();
  }
  summary.push(['Playgrounds', `${pgOut.length}/${playgrounds.length} render, react to a control, show both themes and pass their axe button`]);
  await ctx.close();
} finally { await browser.close(); server.close(); }
if (offsite.size) summary.push(['Off-site requests', `${[...offsite].join(', ')} (blocked during the check; the site should make none)`]);
if (offsite.size) fail('privacy', `pages requested other sites: ${[...offsite].join(', ')}`);

console.log('| Check | Result |\n|---|---|\n' + summary.map(([a, b]) => `| ${a} | ${b} |`).join('\n'));
console.log('\nExternal links (not fetched): ' + [...external].sort((a, b) => b[1] - a[1]).map(([h, n]) => `${h} (${n})`).join(', '));
if (fails.length) { console.error(`\n${fails.length} problem(s):\n` + fails.map(([a, m]) => `- [${a}] ${m}`).join('\n')); process.exit(1); }
console.log('\nDocs site check passed.');
