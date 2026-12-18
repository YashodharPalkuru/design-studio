// Builds the Monodot docs site into docs-site/: static files, no server, no external requests.
// Host on any static host (see docs/hosting.md) or open docs-site/index.html from disk.
// Usage: npm run docs   (needs: npm run build && npm run artifact first)
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, existsSync, rmSync } from 'node:fs';
// DOCS_PUBLIC=1: the copy served on the public portfolio. Leaves out maintainer and internal Figma guides,
// drops "private" install wording, and shares the portfolio's theme key ('monodot-theme', following the OS).
const PUBLIC = process.env.DOCS_PUBLIC === '1';
const INTERNAL = new Set(['figma-library', 'figma-library-components', 'first-release', 'releasing', 'hosting']);
const THEME_KEY = PUBLIC ? 'monodot-theme' : 'monodot-docs-theme', THEME_FB = PUBLIC ? 'system' : 'dark';
import { createRequire } from 'node:module';
import { readComponentProps, readIconNames, controlFor } from './lib/dts-props.mjs';

const OUT = 'docs-site';
const TOOLS = 'tools/docs-site';
const require = createRequire(import.meta.url);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT + '/assets', { recursive: true });
mkdirSync(OUT + '/previews', { recursive: true });
cpSync('packages/react/fonts', OUT + '/assets/fonts', { recursive: true });
cpSync('dist/monodot/web/tokens.css', OUT + '/assets/tokens.css');
writeFileSync(OUT + '/assets/bundle.css', readFileSync('dist/artifact/bundle.css', 'utf8').replace(/^@import url\([^)]*\);\n/m, ''));
cpSync('dist/artifact/bundle.js', OUT + '/assets/bundle.js');
cpSync('packages/react/node_modules/react/umd/react.production.min.js', OUT + '/assets/react.js');
cpSync('packages/react/node_modules/react-dom/umd/react-dom.production.min.js', OUT + '/assets/react-dom.js');
for (const f of ['site.js', 'site.css', 'playground.js', 'fixtures.js']) cpSync(`${TOOLS}/${f}`, `${OUT}/assets/${f}`);
if (PUBLIC) writeFileSync(`${OUT}/assets/site.js`, readFileSync(`${OUT}/assets/site.js`, 'utf8').replace(/'monodot-docs-theme'/g, `'${THEME_KEY}'`).replace(/\|\| 'dark'/g, `|| '${THEME_FB}'`).replace(/var pref = 'dark'/, `var pref = '${THEME_FB}'`));
// axe-core (MPL-2.0) for the playground's on-demand accessibility check. Loaded only when the button is pressed.
const axeDir = require.resolve('axe-core/package.json').replace(/package\.json$/, '');
cpSync(axeDir + 'axe.min.js', OUT + '/assets/axe.min.js');
cpSync(axeDir + 'LICENSE', OUT + '/assets/axe.LICENSE.txt');

const pkg = JSON.parse(readFileSync('packages/react/package.json', 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s) => s.toLowerCase().replace(/<[^>]+>|`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ---------- Pages and navigation ---------- */
// [slug, title, markdown source]: guides. Links between .md files are rewritten to these pages.
const GUIDES = [
  ['Start here', [['getting-started', 'Getting started', 'docs/getting-started.md'], ['migration', 'Migration notes', 'docs/migration.md'], ['changelog', 'Changelog', 'CHANGELOG.md']]],
  ['Guides', [['accessibility', 'Accessibility', 'docs/accessibility.md'], ['states', 'States and edge cases', 'docs/states.md'], ['components', 'Component specs', 'docs/components.md'], ['platforms', 'Platform rules', 'docs/platforms.md'], ['typography-indian-scripts', 'Indian scripts', 'docs/typography-indian-scripts.md'], ['india-formatting', 'Indian formatting', 'docs/india-formatting.md'], ['charts', 'Chart colours', 'docs/charts.md'], ['native-libraries', 'Native libraries', 'docs/native-libraries.md'], ['advanced-components', 'Advanced components', 'docs/advanced-components.md'], ['motion', 'Motion', 'docs/motion.md'], ['content-writing', 'Writing (EN/HI)', 'docs/content-writing.md']]],
  ['Design (Figma)', [['figma', 'Figma tokens', 'docs/figma/README.md'], ['figma-component-spec', 'Component rebuild sheet', 'docs/figma/component-spec.md'], ['figma-library', 'Figma library', 'docs/figma/library.md'], ['figma-library-components', 'Figma library checklist', 'docs/figma/library-components.md']]],
  ['Maintainers', [['first-release', 'First release', 'docs/first-release.md'], ['releasing', 'Releasing', 'docs/releasing.md'], ['hosting', 'Hosting the docs', 'docs/hosting.md']]],
].map(([g, list]) => [g, list.filter(([s, , f]) => existsSync(f) && !(PUBLIC && INTERNAL.has(s)))]).filter(([, list]) => list.length);
const pageFor = {}; // source path → page url
for (const [, list] of GUIDES) for (const [s, , f] of list) pageFor[f] = s === 'changelog' ? 'changelog.html' : `g-${s}.html`;

const comps = readdirSync('showcase/monodot/components').filter((c) => existsSync(`showcase/monodot/components/${c}/preview.html`) && c !== 'Cover');
const groupOf = (n) => (readFileSync(`showcase/monodot/components/${n}/preview.html`, 'utf8').match(/group="([^"]+)"/) || [, 'Other'])[1];
const groups = {}; comps.forEach((c) => (groups[groupOf(c)] ??= []).push(c));

/* ---------- Markdown (subset used in this repo) ---------- */
function rewriteHref(href, from) {
  if (/^(https?:|#|mailto:)/.test(href)) return href;
  const [p, hash] = href.split('#');
  const dir = from.split('/').slice(0, -1);
  const parts = [...dir, ...p.split('/')].reduce((a, s) => (s === '..' ? a.slice(0, -1) : s === '.' || !s ? a : [...a, s]), []);
  const abs = parts.join('/');
  if (pageFor[abs]) return pageFor[abs] + (hash ? '#' + hash : '');
  return `https://github.com/YashodharPalkuru/design-studio/blob/main/${abs}`; // private repo: needs GitHub access
}
function md(src, from = 'docs/x.md') {
  const inline = (s) => esc(s).replace(/&lt;br&gt;/g, '<br>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, h) => `<a href="${rewriteHref(h.replace(/&amp;/g, '&'), from)}">${t}</a>`);
  const lines = src.split('\n'); const out = []; const heads = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) { const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; out.push(`<pre tabindex="0"><code>${esc(buf.join('\n'))}</code></pre>`); continue; }
    const hm = l.match(/^(#{1,4}) (.*)/);
    if (hm) { const id = slug(hm[2]); heads.push(hm[2].replace(/[`*]/g, '')); out.push(`<h${hm[1].length} id="${id}">${inline(hm[2])}</h${hm[1].length}>`); i++; continue; }
    if (/^\|/.test(l) && /^\|[\s:|-]+\|?$/.test(lines[i + 1] || '')) {
      const row = (r) => r.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
      const head = row(l); i += 2; const body = [];
      while (i < lines.length && /^\|/.test(lines[i])) body.push(row(lines[i++]));
      out.push(`<div class="tw" tabindex="0"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${c === '[ ]' ? '<input type="checkbox" disabled aria-label="to do">' : inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue;
    }
    if (/^> /.test(l)) { const buf = []; while (i < lines.length && /^> ?/.test(lines[i])) buf.push(lines[i++].replace(/^> ?/, '')); out.push(`<blockquote>${md(buf.join('\n'), from).html}</blockquote>`); continue; }
    if (/^\s*[-*] /.test(l)) { const items = []; while (i < lines.length && /^\s*[-*] |^\s{2,}\S/.test(lines[i])) { if (/^\s*[-*] /.test(lines[i])) items.push(lines[i].replace(/^\s*[-*] /, '')); else items[items.length - 1] += ' ' + lines[i].trim(); i++; } out.push(`<ul>${items.map((x) => `<li>${x.startsWith('[ ] ') ? '<input type="checkbox" disabled aria-label="to do"> ' + inline(x.slice(4)) : x.startsWith('[x] ') ? '<input type="checkbox" checked disabled aria-label="done"> ' + inline(x.slice(4)) : inline(x)}</li>`).join('')}</ul>`); continue; }
    if (/^\d+\. /.test(l)) { const items = []; while (i < lines.length && (/^\d+\. /.test(lines[i]) || /^\s{3,}\S/.test(lines[i]))) { if (/^\d+\. /.test(lines[i])) items.push(lines[i].replace(/^\d+\. /, '')); else items[items.length - 1] += ' ' + lines[i].trim(); i++; } out.push(`<ol>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</ol>`); continue; }
    if (l.trim()) { const buf = [l]; i++; while (i < lines.length && lines[i].trim() && !/^(#|\||[-*] |\d+\. |```|> )/.test(lines[i])) buf.push(lines[i++]); out.push(`<p>${inline(buf.join(' '))}</p>`); continue; }
    i++;
  }
  return { html: out.join('\n'), heads };
}
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

/* ---------- Layout ---------- */
const SEARCH = [];
const navLink = (href, label, cur) => `<a href="${href}"${cur ? ' aria-current="page"' : ''}>${esc(label)}</a>`;
function nav(cur) {
  let s = `<div class="brand"><a href="index.html">Monodot</a><span class="ver">v${pkg.version}</span></div>`
    + `<div class="search" role="search"><label for="q" class="vh">Search docs</label><input id="q" type="search" placeholder="Search  /" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="q-results" aria-autocomplete="list"><div id="q-results" role="listbox" aria-label="Search results" hidden></div></div>`
    + navLink('index.html', 'Overview', cur === 'index');
  for (const [g, list] of GUIDES.slice(0, 1)) s += `<h2>${g}</h2>` + list.map(([sl, t]) => navLink(sl === 'changelog' ? 'changelog.html' : `g-${sl}.html`, t, cur === sl)).join('');
  s += `<h2>Foundations</h2>${navLink('foundations.html', 'Colour, type, space', cur === 'foundations')}${navLink('tokens.html', 'Tokens browser', cur === 'tokens')}`;
  for (const [g, list] of Object.entries(groups)) s += `<h2>${esc(g)}</h2>` + list.map((c) => navLink(`c-${c}.html`, c, cur === c)).join('');
  for (const [g, list] of GUIDES.slice(1)) s += `<h2>${g}</h2>` + list.map(([sl, t]) => navLink(`g-${sl}.html`, t, cur === sl)).join('');
  return `<nav class="side" aria-label="Documentation">${s}</nav>`;
}
const themeBtns = `<div class="theme" role="group" aria-label="Theme">${['dark', 'light', 'system'].map((t) => `<button type="button" data-set-theme="${t}" aria-pressed="false">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>`;
function layout(cur, title, body, { scripts = '', toc = [] } = {}) {
  const tocHtml = toc.length > 2 ? `<aside class="toc" aria-label="On this page"><p>On this page</p>${toc.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</aside>` : '';
  return `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Monodot</title>
<meta name="robots" content="noindex"><link rel="stylesheet" href="assets/fonts/fonts.css"><link rel="stylesheet" href="assets/tokens.css"><link rel="stylesheet" href="assets/bundle.css"><link rel="stylesheet" href="assets/site.css">
<script>try{var p=localStorage.getItem('${THEME_KEY}')||'${THEME_FB}';document.documentElement.setAttribute('data-theme',p==='system'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):p)}catch(e){}</script></head>
<body class="md-root"><a class="skip" href="#main">Skip to content</a><header class="top"><button type="button" class="menu-btn" aria-expanded="false" aria-label="Menu">Menu</button><span class="top-title">${esc(title)}</span>${themeBtns}</header>
<div class="app">${nav(cur)}<main id="main" tabindex="-1">${body}</main>${tocHtml}</div>
<script src="assets/search-index.js"></script><script src="assets/site.js"></script>${scripts}</body></html>`;
}
function page(file, cur, title, kind, body, opts = {}) {
  writeFileSync(`${OUT}/${file}`, layout(cur, title, body, opts));
  SEARCH.push({ t: title, u: file, k: kind, h: (opts.toc || []).map(([, t]) => t).concat(opts.heads || []), x: text(body).slice(0, 5000) });
}

/* ---------- Component data ---------- */
// Every entry point with components: file → import path after '@studio/monodot-react'.
const ENTRIES = { monodot: '', charts: 'charts', forms: 'forms', dates: 'dates', command: 'command', tree: 'tree', datatable: 'data-table', motion: 'motion' };
const PROPS = readComponentProps(Object.keys(ENTRIES).map((f) => `packages/react/src/${f}.d.ts`));
const FILE_OF = {}; // component → source file name (monodot, charts, forms, …)
for (const f of Object.keys(ENTRIES)) for (const n of Object.keys(readComponentProps([`packages/react/src/${f}.d.ts`]))) FILE_OF[n] ??= f;
const ICONS = readIconNames();
const DEFAULTS = {};
for (const f of Object.keys(ENTRIES).map((e) => `packages/react/src/${e}.js`)) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/^export function ([A-Z]\w*)\(\{([^}]*)\}/gm)) {
    // Literals only: an internal name (format = defaultFormat) means nothing to a reader.
    DEFAULTS[m[1]] = Object.fromEntries([...m[2].matchAll(/(\w+) = ([^,]+)/g)].map((x) => [x[1], x[2].trim()]).filter(([, v]) => /^('[^']*'|-?\d+(\.\d+)?|true|false|null|\[\]|\{\})$/.test(v)));
  }
  // Components written as (p) or (props): defaults are `p.x || 'v'`, `p.x ?? v` or `const { x = v } = props`.
  const fns = [...src.matchAll(/^export function ([A-Z]\w*)\((p|props)\)/gm)];
  fns.forEach((m, i) => {
    const body = src.slice(m.index, fns[i + 1]?.index ?? src.indexOf('\nexport ', m.index + 10) >>> 0);
    const d = {};
    for (const x of body.matchAll(new RegExp(`\\b${m[2]}\\.(\\w+) (?:\\|\\||\\?\\?) ('[^']*'|-?\\d+(?:\\.\\d+)?|true|false)`, 'g'))) d[x[1]] ??= x[2];
    for (const x of body.matchAll(/\{ (\w+): ('[^']*'|-?\d+|true|false), \.\.\.(?:omit\()?p\b/g)) d[x[1]] ??= x[2];
    for (const x of body.matchAll(new RegExp(`const \\{([^}]*)\\} = ${m[2]}\\b`, 'g'))) for (const y of x[1].matchAll(/(\w+) = ('[^']*'|-?\d+(?:\.\d+)?|true|false)/g)) d[y[1]] ??= y[2];
    if (Object.keys(d).length) DEFAULTS[m[1]] = { ...d, ...DEFAULTS[m[1]] };
  });
}
const table = (md, re) => { // rows of the first markdown table after a heading matching `re`
  const lines = md.split('\n'); const at = lines.findIndex((l) => re.test(l)); if (at < 0) return null;
  const start = lines.findIndex((l, i) => i > at && /^\|/.test(l)); const rows = [];
  for (let i = start; i < lines.length && /^\|/.test(lines[i]); i++) rows.push(lines[i].replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  return { head: rows[0], body: rows.slice(2) };
};
const STATES = table(readFileSync('docs/states.md', 'utf8'), /^## States per component/);
const INVENTORY = table(readFileSync('docs/components.md', 'utf8'), /^## Inventory/);
const rowFor = (t, c) => t && t.body.find((r) => r[0].split(/,\s*/).map((x) => x.replace(/`/g, '')).includes(c));
const CHART_NAMES = new Set(['LineChart', 'AreaChart', 'BarChart', 'DonutChart', 'Sparkline']);
const PAGE_NAMES = {
  Toast: ['ToastProvider'], Grid: ['Grid', 'Col', 'Container', 'Stack'],
  Calendar: ['Calendar', 'DatePicker'], CommandPalette: ['CommandPalette', 'CommandButton'],
  Form: ['AmountInput', 'PhoneInput', 'Field', 'Form', 'ErrorSummary'],
  Loading: ['LoadingRegion', 'SkeletonText', 'SkeletonCard', 'PageTransition'],
};
// Keyboard behaviour implemented in packages/react/src/monodot.js (checked against its key handlers).
const KEYS = {
  // 0.6.0 (read from the source: dates.js, command.js, tree.js, datatable.js, toast in monodot.js)
  Calendar: [['← →', 'Previous / next day'], ['↑ ↓', 'Same day previous / next week'], ['Home / End', 'First / last day of the week'], ['PageUp / PageDown', 'Previous / next month'], ['Shift + PageUp / PageDown', 'Previous / next year'], ['Enter / Space', 'Choose the day (range: first press starts, second ends)'], ['Alt + ↓ (in the date field)', 'Open the calendar (DatePicker)'], ['Esc', 'Close the calendar, focus returns to the button']],
  DateRangePicker: [['Tab', 'Start field → end field → calendar button; inside the calendar, Tab stays in the dialog'], ['Arrows, Home / End, PageUp / PageDown', 'Move by day, week, month (as Calendar)'], ['Enter / Space', 'First press sets the start, second the end'], ['Esc', 'Close, focus returns to the button']],
  CommandPalette: [['⌘K / Ctrl+K', 'Open (the hotkey prop changes it; false turns it off)'], ['↓ ↑', 'Next / previous command'], ['Enter', 'Run the active command'], ['Esc', 'Close']],
  TreeView: [['↓ ↑', 'Next / previous visible item'], ['→', 'Open a closed folder, or move to its first child'], ['←', 'Close an open folder, or move to the parent'], ['Home / End', 'First / last visible item'], ['Enter', 'Select and run onAction'], ['Space', 'Toggle selection (multiple mode)'], ['*', 'Open every sibling folder'], ['Letters', 'Type-ahead to the next matching item']],
  DataTable: [['Tab', 'Enters the grid once (one tab stop), Tab again leaves'], ['Arrows', 'Move between cells'], ['Home / End', 'First / last cell in the row'], ['Ctrl + Home / End', 'First / last cell in the grid'], ['PageUp / PageDown', 'Up / down several rows'], ['Space', 'Toggle the row checkbox'], ['Enter (on a header)', 'Sort by that column']],
  Toast: [['F8', 'Move focus to the newest notification'], ['Esc', 'Dismiss it, focus returns'], ['Tab', 'Reach its action and close button']],
  Tabs: [['← →', 'Previous / next tab (wraps), selects it'], ['Home / End', 'First / last tab']],
  Menu: [['↓ ↑', 'Next / previous item (wraps)'], ['Esc, Tab', 'Close the menu']],
  Accordion: [['↓ ↑', 'Next / previous header'], ['Home / End', 'First / last header'], ['Enter / Space', 'Expand or collapse']],
  Combobox: [['↓ ↑', 'Open the list, move the active option'], ['Enter', 'Choose the active option'], ['Esc', 'Close and restore the text']],
  Popover: [['Esc', 'Close']], SiteHeader: [['Esc', 'Close the phone menu, focus returns to the menu button']], Tooltip: [['Esc', 'Hide the tooltip']],
  Dialog: [['Esc', 'Close (native <dialog>; focus stays inside while open)']], Sheet: [['Esc', 'Close']],
  Slider: [['← → ↑ ↓', 'Change by one step (native range input)'], ['Home / End', 'Minimum / maximum']],
  RadioGroup: [['← → ↑ ↓', 'Move and select (native radios)']], SegmentedControl: [['← → ↑ ↓', 'Move and select (native radios)']],
  Toggle: [['Space / Enter', 'Switch on or off']], Checkbox: [['Space', 'Check or uncheck']],
};
// Copy a code block from the docs example of the component README if it has one; otherwise a minimal one.
for (const c of comps) {
  const pv = readFileSync(`showcase/monodot/components/${c}/preview.html`, 'utf8');
  const hgt = Number((pv.match(/height=(\d+)/) || [, 240])[1]);
  const prev = pv.replace(/^<!--[^\n]*\n/, '').replace('<head>', `<head><link rel="stylesheet" href="../assets/fonts/fonts.css"><link rel="stylesheet" href="../assets/tokens.css"><link rel="stylesheet" href="../assets/bundle.css"><script src="../assets/react.js"></script><script src="../assets/react-dom.js"></script><script src="../assets/bundle.js"></script>`);
  writeFileSync(`${OUT}/previews/${c}.html`, prev);

  const readme = md(readFileSync(`showcase/monodot/components/${c}/README.md`, 'utf8'), `showcase/monodot/components/${c}/README.md`);
  // Components documented on this page; the first one with a playground fixture gets the playground.
  const names = c === 'Charts' ? [...CHART_NAMES] : PAGE_NAMES[c] || [c];
  const toc = [['overview', 'Overview']];
  let body = `<p class="eyebrow">${esc(groupOf(c))}</p>${readme.html.replace(/^<h1[^>]*>/, '<h1 id="overview">')}`;
  const inv = rowFor(INVENTORY, c);
  if (inv) body += `<dl class="facts"><div><dt>Use for</dt><dd>${esc(inv[1]).replace(/`([^`]+)`/g, '<code>$1</code>')}</dd></div><div><dt>Tokens</dt><dd>${esc(inv[3]).replace(/`([^`]+)`/g, '<code>$1</code>')}</dd></div></dl>`;

  // Playground (first name with a fixture)
  const pgName = names.find((n) => PROPS[n]);
  let scripts = '';
  if (pgName && c !== 'Grid' && c !== 'Toast') {
    const controls = PROPS[pgName].filter((p) => !p.deprecated).map((p) => { const ctl = controlFor(p, ICONS); return ctl && { name: p.name, type: p.type, required: !p.optional, ...ctl }; }).filter(Boolean);
    toc.push(['playground', 'Playground']);
    const pick = names.length > 1 ? `<p class="pg-pick">Showing <code>${pgName}</code>. ${names.filter((n) => n !== pgName).map((n) => `<code>${n}</code>`).join(', ')}: see props below.</p>` : '';
    body += `<h2 id="playground">Playground</h2>${pick}<div class="pg" id="pg">
<div class="pg-bar"><div role="group" aria-label="Canvas theme"><button type="button" data-pg-theme="dark" aria-pressed="true">Dark</button><button type="button" data-pg-theme="light" aria-pressed="false">Light</button><button type="button" data-pg-theme="both" aria-pressed="false">Both</button></div><button type="button" class="pg-reset">Reset</button></div>
<div class="pg-canvas" role="group" aria-label="Live example"></div>
<form class="pg-controls" aria-label="Props" onsubmit="return false"></form>
<div class="pg-code"><button type="button" class="pg-copy">Copy</button><pre tabindex="0" aria-label="Code"><code></code></pre></div>
<details class="pg-sem" open><summary>Semantics (what a screen reader gets)</summary><div class="tw"><table><thead><tr><th>Role</th><th>Name</th><th>State</th></tr></thead><tbody></tbody></table></div>
<p><button type="button" class="pg-axe">Run axe-core check (WCAG 2.2 AA)</button></p><div class="pg-axe-out" role="status"></div></details></div>`;
    scripts = `<script src="assets/react.js"></script><script src="assets/react-dom.js"></script><script src="assets/bundle.js"></script><script src="assets/fixtures.js"></script>
<script>window.__PG=${JSON.stringify({ name: pgName, entry: ENTRIES[FILE_OF[pgName]] || '', base: '', controls }).replace(/</g, '\\u003c')}</script><script src="assets/playground.js"></script>`;
  }
  toc.push(['examples', 'Examples']);
  body += `<h2 id="examples">Examples</h2><p class="muted">Dark and light side by side, as in the design-system page.</p><iframe title="${c} examples" src="previews/${c}.html" style="height:${hgt}px" loading="lazy"></iframe>`;

  // Props
  const propNames = names.filter((n) => PROPS[n]);
  if (propNames.length) {
    toc.push(['props', 'Props']);
    body += `<h2 id="props">Props</h2>` + propNames.map((n) => `${propNames.length > 1 || n !== c ? `<h3 id="props-${slug(n)}"><code>${n}</code></h3>` : ''}<div class="tw" tabindex="0"><table class="props"><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Notes</th></tr></thead><tbody>${PROPS[n].map((p) => `<tr><td><code>${p.name}</code>${p.optional ? '' : ' <span class="req">required</span>'}</td><td><code>${esc(p.type)}</code></td><td>${DEFAULTS[n]?.[p.name] ? `<code>${esc(DEFAULTS[n][p.name])}</code>` : ''}</td><td>${p.deprecated ? '<strong>Deprecated.</strong> ' : ''}${esc((p.doc || '').replace('@deprecated', ''))}${p.inherited ? 'Native attribute (all others pass through)' : ''}</td></tr>`).join('')}</tbody></table></div>`).join('')
      + `<p class="muted">Import from <code>@studio/monodot-react${ENTRIES[FILE_OF[propNames[0]]] ? '/' + ENTRIES[FILE_OF[propNames[0]]] : ''}</code>. Generated from <code>packages/react/src/${FILE_OF[propNames[0]]}.d.ts</code>. Defaults read from the source.</p>`;
  }

  // States + accessibility
  const st = rowFor(STATES, c);
  toc.push(['accessibility', 'Accessibility']);
  body += `<h2 id="accessibility">Accessibility</h2>`;
  if (KEYS[c]) body += `<h3 id="keyboard">Keyboard</h3><div class="tw"><table><thead><tr><th>Key</th><th>Does</th></tr></thead><tbody>${KEYS[c].map(([k, d]) => `<tr><td><kbd>${esc(k)}</kbd></td><td>${esc(d)}</td></tr>`).join('')}</tbody></table></div>`;
  else body += `<p>Native elements only: <kbd>Tab</kbd> to reach, <kbd>Enter</kbd> / <kbd>Space</kbd> to activate where it is interactive.</p>`;
  if (st) body += `<h3 id="states">States</h3><div class="tw"><table><thead><tr>${STATES.head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody><tr>${st.map((x) => `<td>${esc(x).replace(/`([^`]+)`/g, '<code>$1</code>')}</td>`).join('')}</tr></tbody></table></div><p class="muted">✓ built and tested · – not applicable · ✗ not built. Full matrix: <a href="g-states.html">States and edge cases</a>.</p>`;
  body += `<p>Baseline for every component: <a href="g-accessibility.html">WCAG 2.2 AA rules</a>. ${pgName && c !== 'Grid' && c !== 'Toast' ? 'The playground shows the roles and names this component exposes and can run axe-core on the current state.' : ''}</p>`;
  if (inv) {
    toc.push(['platforms', 'Platforms']);
    body += `<h2 id="platforms">Other platforms</h2><div class="tw"><table><thead><tr>${INVENTORY.head.slice(4).map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody><tr>${inv.slice(4).map((x) => `<td>${esc(x)}</td>`).join('')}</tr></tbody></table></div><p class="muted">Flutter, SwiftUI and Compose libraries are not compiled yet. See <a href="g-native-libraries.html">Native libraries</a>.</p>`;
  }
  page(`c-${c}.html`, c, c, 'Component', body, { scripts, toc });
}

/* ---------- Guides + changelog ---------- */
for (const [, list] of GUIDES) for (const [s, t, f] of list) {
  let src = readFileSync(f, 'utf8');
  if (PUBLIC) src = src.replace(/GitHub Packages \(private\)/g, 'GitHub Packages (access on request)').replace(/private package/g, 'package');
  const r = md(src, f);
  const toc = [...r.html.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)].map((m) => [m[1], text(m[2])]);
  page(s === 'changelog' ? 'changelog.html' : `g-${s}.html`, s, t, s === 'changelog' ? 'Changelog' : 'Guide', r.html, { toc, heads: r.heads });
}

/* ---------- Tokens browser ---------- */
const css = readFileSync('dist/monodot/web/tokens.css', 'utf8');
const block = (sel) => { const i = css.indexOf(sel + ' {'); return css.slice(css.indexOf('{', i) + 1, css.indexOf('\n}', i)); };
const parseVars = (b) => Object.fromEntries([...b.matchAll(/--([a-z0-9-]+): ([^;]+);(?: \/\*\*\s*(.*?)\s*\*\/)?/g)].map((m) => [m[1], { v: m[2].trim(), d: m[3] }]));
const darkV = parseVars(block(':root, [data-theme="dark"]')), lightV = parseVars(block('[data-theme="light"]'));
const figmaName = {}, aliasOf = {};
for (const f of ['primitives.value', 'theme.dark']) {
  const walk = (o, path) => { if (o && o.$type) { const css = (path[0] === 'color' ? path.slice(1) : path).join('-'); figmaName[css] = path.join('/'); const a = o.$extensions?.['com.figma.aliasData']; if (a) aliasOf[css] = a.targetVariableName; return; } for (const k of Object.keys(o)) if (!k.startsWith('$')) walk(o[k], [...path, k]); };
  walk(JSON.parse(readFileSync(`dist/monodot/figma/variables/${f}.tokens.json`, 'utf8')), []);
}
const groupTok = (n) => n.startsWith('component-') ? 'Component' : n.startsWith('chart-') ? 'Chart' : /^(type|font)-/.test(n) ? 'Type' : /^(space|size|breakpoint)-/.test(n) ? 'Space and size' : /^(radius)-/.test(n) ? 'Radius' : /^(duration|ease)-/.test(n) ? 'Motion' : /^(shadow|z|opacity)-/.test(n) ? 'Elevation and opacity' : /^(neutral|red|blue|orange|green)-\d/.test(n) ? 'Primitive colour' : 'Semantic colour';
const isColour = (v) => /^(#|rgba?\()/.test(v);
const tokRows = Object.keys(darkV).map((n) => {
  const d = darkV[n].v, l = (lightV[n] || darkV[n]).v, g = groupTok(n);
  const sw = (v) => isColour(v) ? `<i class="sw-dot" style="background:${esc(v)}"></i>` : '';
  const moded = d !== l;
  SEARCH.push({ t: `--${n}`, u: `tokens.html#tok-${n}`, k: 'Token', h: [], x: `${g}. ${d}${moded ? ' / ' + l : ''}. ${figmaName[n] || ''} ${darkV[n].d || ''}` });
  return `<tr id="tok-${n}" data-g="${esc(g)}"><td><button type="button" class="tok-copy" data-copy="var(--${n})" data-label="--${n}">--${n}</button>${darkV[n].d ? `<span class="tok-desc">${esc(darkV[n].d)}</span>` : ''}</td><td>${figmaName[n] ? `<code>${figmaName[n]}</code>` : '<span class="muted">code only</span>'}${aliasOf[n] ? `<span class="tok-desc">→ ${esc(aliasOf[n])}</span>` : ''}</td><td>${sw(d)}<code>${esc(d)}</code></td><td>${moded ? sw(l) + `<code>${esc(l)}</code>` : '<span class="muted">same</span>'}</td></tr>`;
});
const tokGroups = [...new Set(Object.keys(darkV).map(groupTok))];
page('tokens.html', 'tokens', 'Tokens browser', 'Page', `<h1>Tokens browser</h1><p>Every token in <code>tokens.css</code>, with its Figma variable and both modes. Click a name to copy <code>var(--name)</code>. Use semantic and component tokens in product code, never primitives.</p>
<div class="tok-tools"><label>Filter <input id="tok-q" type="search" placeholder="accent, button, 16px…"></label><label>Group <select id="tok-group"><option value="">All</option>${tokGroups.map((g) => `<option>${esc(g)}</option>`).join('')}</select></label><span id="tok-count" role="status"></span></div>
<div class="tw" tabindex="0"><table id="tok-table" class="tok"><thead><tr><th>CSS variable</th><th>Figma variable</th><th>Dark</th><th>Light</th></tr></thead><tbody>${tokRows.join('')}</tbody></table></div>
<p class="muted">Source: <code>brands/monodot/*.json</code> → Style Dictionary → <code>dist/monodot/web/tokens.css</code> and <code>dist/monodot/figma/</code>. Arrows show the alias a Figma variable points to.</p>`);

/* ---------- Foundations (visual) ---------- */
const colourNames = /^(bg|surface|surface-2|ink|ink-2|ink-3|line|line-strong|accent|on-accent|accent-text|accent-soft|inverse|on-inverse|focus)$/;
const pick = (vars, re) => Object.entries(vars).filter(([n]) => re.test(n)).map(([n, o]) => [n, o.v]);
const sw = (list) => `<div class="sw">${list.map(([n, v]) => `<div><i style="background:${v}"></i><span>${n}<br>${v}</span></div>`).join('')}</div>`;
const scale = (re) => `<div class="tw"><table><thead><tr><th>Token</th><th>Value</th></tr></thead><tbody>${pick(darkV, re).map(([n, v]) => `<tr><td><code>--${n}</code></td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>`;
const typeRows = pick(darkV, /^type-[a-z0-9-]+-font-size$/).map(([n, v]) => { const t = n.replace(/-font-size$/, ''); return `<div class="type-row"><span class="type-name">${t.replace('type-', '')}<br>${v}</span><span style="font-family:var(--${t}-font-family, var(--font-sans));font-size:${v};line-height:var(--${t}-line-height);letter-spacing:var(--${t}-letter-spacing, 0)">₹1,24,500 Monodot</span></div>`; }).join('');
page('foundations.html', 'foundations', 'Foundations', 'Page', `<h1>Foundations</h1><p>Generated from the built tokens, so it is always current. Full list: <a href="tokens.html">Tokens browser</a>.</p>
<h2 id="colour-dark">Colour, dark</h2>${sw(pick(darkV, colourNames))}<h2 id="colour-light">Colour, light</h2><div data-theme="light" class="light-box">${sw(pick(lightV, colourNames))}</div>
<h2 id="type">Type</h2><div class="type-scale">${typeRows}</div><h2 id="space">Space</h2>${scale(/^space-/)}<h2 id="radius">Radius</h2>${scale(/^radius-/)}<h2 id="motion">Motion</h2>${scale(/^(duration|ease)-/)}`, { toc: [['colour-dark', 'Colour, dark'], ['colour-light', 'Colour, light'], ['type', 'Type'], ['space', 'Space'], ['radius', 'Radius'], ['motion', 'Motion']] });

/* ---------- Overview ---------- */
const latest = (readFileSync('CHANGELOG.md', 'utf8').match(/^## (\S+) \(([^)]+)\)/m) || []);
page('index.html', 'index', 'Monodot', 'Page', `<h1>Monodot</h1><p class="lede">A minimal monochrome design system: one red signal, a Space Grotesk display face, dark and light with full parity. ${comps.length} component pages for React (charts included), with React Native, Flutter, SwiftUI and Compose libraries.</p>
<div class="cards"><a class="tile" href="g-getting-started.html"><b>Getting started</b><span>Install${PUBLIC ? '' : ' the private package'}, set up fonts, tokens and theme.</span></a><a class="tile" href="tokens.html"><b>Tokens</b><span>${Object.keys(darkV).length} tokens, both modes, Figma names.</span></a><a class="tile" href="c-Button.html"><b>Components</b><span>Live playground, props, keyboard, states.</span></a><a class="tile" href="changelog.html"><b>Changelog</b><span>Latest: ${esc(latest[1] || '')} (${esc(latest[2] || '')}).</span></a></div>
<h2 id="components">Components</h2>${Object.entries(groups).map(([g, l]) => `<h3>${esc(g)}</h3><p>${l.map((c) => `<a href="c-${c}.html">${c}</a>`).join(' · ')}</p>`).join('')}
<h2 id="about">How this site is built</h2><p>Static HTML from the repo by <code>npm run docs</code>: no server, no tracking, no external requests. Search runs in the page.${PUBLIC ? '' : ' Host it anywhere: <a href="g-hosting.html">Hosting the docs</a>.'}</p>
<p>Structure follows well-known design system sites: <a href="https://storybook.js.org/docs/essentials/controls">Storybook</a> (controls playground, a11y panel with axe-core), <a href="https://polaris-react.shopify.com/components">Shopify Polaris</a> (component page: overview, examples, props, accessibility), <a href="https://primer.style/product/components/">GitHub Primer</a> (keyboard tables per component), <a href="https://carbondesignsystem.com/elements/color/tokens/">IBM Carbon</a> (token tables per theme), <a href="https://design-system.service.gov.uk/components/">GOV.UK Design System</a> (plain language, when to use).</p>`, { toc: [['components', 'Components'], ['about', 'How this site is built']] });

writeFileSync(`${OUT}/assets/search-index.js`, `window.__SEARCH=${JSON.stringify(SEARCH).replace(/</g, '\\u003c')};`);
writeFileSync(`${OUT}/404.html`, layout('', 'Not found', '<h1>Not found</h1><p><a href="index.html">Back to the overview</a> or use search.</p>'));
console.log(`docs-site: ${comps.length} component pages, ${GUIDES.flatMap(([, l]) => l).length} guides, ${Object.keys(darkV).length} tokens, ${SEARCH.length} search entries`);
