// Builds the classic-script bundle used by the Monodot design-system page from packages/react.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
// Tiny module wrapper: each source file becomes a function scope; imports read from earlier modules.
const ORDER = ['icons', 'theme', 'india', 'chart', 'chart-geom', 'react-util', 'monodot', 'charts', 'mask', 'date-core', 'forms', 'dates', 'command', 'tree', 'datatable', 'motion'];
const exportsOf = {};
const destructure = (list) => '{ ' + list.split(',').map((x) => x.trim()).filter(Boolean).map((x) => x.replace(/^(\w+)\s+as\s+(\w+)$/, '$1: $2')).join(', ') + ' }';
const wrapped = ORDER.map((m) => {
  const names = [];
  let code = readFileSync(`packages/react/src/${m}.js`, 'utf8')
    .replace(/^import \* as React from 'react';$/m, 'var React = window.React;')
    .replace(/^import \{ createPortal \} from 'react-dom';$/m, 'var createPortal = window.ReactDOM.createPortal;')
    .replace(/^export \{([^}]*)\} from '\.\/([\w-]+)\.js';$/gm, (_, list, f) => { list.split(',').forEach((x) => names.push(x.trim().split(/\s+as\s+/).pop())); return `var ${destructure(list)} = __m['${f}'];`; })
    .replace(/^import \{([^}]*)\} from '\.\/([\w-]+)\.js';$/gm, (_, list, f) => `var ${destructure(list)} = __m['${f}'];`)
    .replace(/^export \{([^}]*)\};$/gm, (_, list) => { list.split(',').forEach((x) => names.push(x.trim())); return ''; })
    .replace(/^export (function|const|let|class) (\w+)/gm, (_, kw, n) => { names.push(n); return `${kw} ${n}`; });
  if (/^\s*(import|export)\b/m.test(code)) throw new Error(`unhandled import/export in ${m}.js`);
  exportsOf[m] = names;
  return `__m['${m}'] = (function () {\n${code}\nreturn { ${names.join(', ')} };\n})();`;
});
const LAYOUT = ['Container', 'Col', 'Stack'];
const NEW = ['forms', 'dates', 'command', 'tree', 'datatable', 'motion'];
const comps = [...exportsOf.monodot, ...exportsOf.charts, ...NEW.flatMap((m) => exportsOf[m])].filter((n, i, a) => /^[A-Z]/.test(n) && !LAYOUT.includes(n) && a.indexOf(n) === i);
// The page lists the header's components as rows; an export with no preview folder shows an empty "No preview yet" row.
// So the header names the preview folders: exports first (in export order), then group previews (Charts, Form, Loading, Toast).
// Every export is still on window.Monodot and is documented in its group's README.
const PREVIEWS = 'showcase/monodot/components';
const previewDirs = readdirSync(PREVIEWS).filter((d) => d !== 'Cover' && existsSync(`${PREVIEWS}/${d}/preview.html`));
const listed = [...comps.filter((n) => previewDirs.includes(n)), ...previewDirs.filter((d) => !comps.includes(d))];
const body = `var __m = {};\n${wrapped.join('\n')}`;
if (/<\/script|<!--/i.test(body)) throw new Error('bundle contains a forbidden sequence');
const header = `/* @ds-bundle: ${JSON.stringify({ format: 4, namespace: 'Monodot', components: listed.map((name) => ({ name })) })} */`;
mkdirSync('dist/artifact', { recursive: true });
writeFileSync('dist/artifact/bundle.js', `${header}\n(function () {\n${body}\nwindow.Monodot = Object.assign(window.Monodot || {}, __m.monodot, __m.charts, ${NEW.map((m) => `__m['${m}']`).join(', ')}, { india: __m.india });\n})();\n`);
// Fonts: the page loads the self-hosted files listed in showcase/monodot/tokens.json type.fonts (packages/react/fonts),
// so the page uses the same files as apps, including the widened ₹ in Space Grotesk. No Google Fonts request.
const fonts = '';
const helpers = `body { margin: 0; background: var(--bg); color: var(--ink); font-family: var(--font-sans); -webkit-font-smoothing: antialiased; }
.md-modes { display: grid; grid-template-columns: 1fr 1fr; min-height: 100%; }
.md-pane { background: var(--bg); color: var(--ink); padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-4); min-width: 0; }
.md-pane-tag { font-family: var(--font-mono); font-size: 11px; line-height: 14px; letter-spacing: .06em; text-transform: uppercase; color: var(--ink-2); }
.md-row { display: flex; flex-wrap: wrap; gap: var(--space-3); align-items: center; }
`;
const css = readFileSync('packages/react/src/monodot.css', 'utf8').replace(/^body \{[^\n]*\n/m, '');
// The page host supplies colour/space/radius tokens; component, type, z-index and state tokens come from the token build.
const tokenCss = readFileSync('dist/monodot/web/tokens.css', 'utf8');
// size-, motion- and ease-enter are not page token families either (icon sizes, touch target, motion distances).
const keep = /^\s*--(component-|type-|z-|opacity-pressed|opacity-disabled|size-|motion-|ease-enter)/;
const pickBlock = (selector) => { const i = tokenCss.indexOf(selector + ' {'); const body = tokenCss.slice(tokenCss.indexOf('{', i) + 1, tokenCss.indexOf('\n}', i)); return body.split('\n').filter((l) => keep.test(l)).join('\n'); };
const tokenBlock = `/* Generated from dist/monodot/web/tokens.css */\n:root, [data-theme="dark"] {\n${pickBlock(':root, [data-theme="dark"]')}\n}\n[data-theme="light"] {\n${pickBlock('[data-theme="light"]')}\n}\n`;
writeFileSync('dist/artifact/bundle.css', fonts + tokenBlock + helpers + css);
// Every var() the page CSS reads must be defined: by bundle.css, by the page's tokens.json (the page turns each token into --<name>),
// or inline by a component (style={{ '--x': ... }}). An undefined one silently breaks a calc() on the page only (apps load all of tokens.css).
// --font-dot is only ever the fallback inside var(--font-display, ...), which the page defines.
{
  const out = fonts + tokenBlock + helpers + css, js = readFileSync('dist/artifact/bundle.js', 'utf8');
  const page = JSON.parse(readFileSync('showcase/monodot/tokens.json', 'utf8'));
  const defined = new Set([...out.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  for (const fam of Object.values(page)) for (const t of fam?.tokens || []) defined.add(`--${t.name}`);
  for (const k of Object.keys(page.type?.families || {})) defined.add(`--font-${k}`);
  for (const [, n] of js.matchAll(/['"](--[\w-]+)['"]/g)) defined.add(n);
  const missing = [...new Set([...out.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((m) => m[1]))].filter((n) => !defined.has(n) && n !== '--font-dot');
  if (missing.length) throw new Error(`page CSS reads undefined custom properties: ${missing.join(', ')}`);
}
console.log('artifact bundle:', comps.length, 'components,', listed.length, 'page rows');

// components/index.d.ts for the page (types as docs): the package's .d.ts files in one file, one React import.
// File-private type names that two files share (e.g. Common) get the file name as a suffix in the later file.
{
  const files = ['monodot', 'theme', 'chart', 'charts', 'forms', 'dates', 'datatable', 'command', 'tree', 'motion'];
  const seen = new Set();
  const parts = files.map((f) => {
    let t = readFileSync(`packages/react/src/${f}.d.ts`, 'utf8').split('\n')
      .filter((l) => !/^import type .* from '(react|\.\/[\w.-]+)';$/.test(l) && !/^export (\*|\{[^}]*\}) from '\.\/[\w.-]+';$/.test(l)).join('\n').trim();
    for (const [, n] of t.matchAll(/^type (\w+)\b/gm)) {
      if (seen.has(n)) t = t.replace(new RegExp(`\\b${n}\\b`, 'g'), `${n}_${f.replace(/\W/g, '')}`); else seen.add(n);
    }
    return `/* ---- ${f}.d.ts ---- */\n${t}`;
  });
  writeFileSync('dist/artifact/index.d.ts', `// Generated by scripts/build-artifact.mjs from packages/react/src/*.d.ts. Do not edit.\nimport type * as React from 'react';\n${parts.join('\n\n')}\n`);
}

// The page's tokens.json is hand-kept (the page needs list-shaped tokens with usage notes). Fail when one of its colour or
// other token values drifts from the token build, so a token change cannot leave the page showing old values.
{
  const vars = (f) => Object.fromEntries([...readFileSync(f, 'utf8').matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
  const theme = { dark: vars('dist/monodot/web/tokens.dark.css'), light: vars('dist/monodot/web/tokens.light.css') };
  const norm = (v) => String(v).toLowerCase().replace(/\s+/g, '').replace(/(\.\d*?)0+\)/, '$1)').replace(/\.\)/, ')');
  const page = JSON.parse(readFileSync('showcase/monodot/tokens.json', 'utf8'));
  const drift = [];
  for (const [fam, v] of Object.entries(page)) for (const t of v?.tokens || []) {
    const values = typeof t.value === 'object' ? t.value : { dark: t.value };
    for (const [th, val] of Object.entries(values)) {
      const built = (theme[th] || theme.dark)[t.name] ?? theme.dark[t.name];
      if (built !== undefined && norm(val) !== norm(built)) drift.push(`${fam}.${t.name} (${th}): page ${val}, build ${built}`);
    }
  }
  if (drift.length) throw new Error(`showcase/monodot/tokens.json differs from the token build:\n  ${drift.join('\n  ')}`);
}
