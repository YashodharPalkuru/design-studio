// Builds the classic-script bundle used by the Monodot design-system page from packages/react.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const src = readFileSync('packages/react/src/monodot.js', 'utf8');
const names = [...src.matchAll(/^export (?:function|const) (\w+)/gm)].map((m) => m[1]);
const comps = names.filter((n) => /^[A-Z]/.test(n) && !['Container', 'Col', 'Stack'].includes(n));
let body = src
  .replace(/^import \* as React from 'react';$/m, 'var React = window.React;')
  .replace(/^import \{ createPortal \} from 'react-dom';$/m, 'var createPortal = window.ReactDOM.createPortal;')
  .replace(/^import \{ ICONS, ALIASES \} from '\.\/icons\.js';$/m, readFileSync('packages/react/src/icons.js', 'utf8').replace(/^\/\/.*$/m, ''))
  .replace(/^export (function|const) /gm, '$1 ');
if (/<\/script|<!--/i.test(body)) throw new Error('bundle contains a forbidden sequence');
const header = `/* @ds-bundle: ${JSON.stringify({ format: 4, namespace: 'Monodot', components: comps.map((name) => ({ name })) })} */`;
mkdirSync('dist/artifact', { recursive: true });
writeFileSync('dist/artifact/bundle.js', `${header}\n(function () {\n${body}\nwindow.Monodot = Object.assign(window.Monodot || {}, { ${names.join(', ')} });\n})();\n`);
const fonts = "@import url('https://fonts.googleapis.com/css2?family=Doto:wght@400..900&family=Inter:wght@400;500&family=Space+Mono:wght@400;700&display=swap');\n";
const helpers = `body { margin: 0; background: var(--bg); color: var(--ink); font-family: var(--font-sans); -webkit-font-smoothing: antialiased; }
.md-modes { display: grid; grid-template-columns: 1fr 1fr; min-height: 100%; }
.md-pane { background: var(--bg); color: var(--ink); padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-4); min-width: 0; }
.md-pane-tag { font-family: var(--font-mono); font-size: 11px; line-height: 14px; letter-spacing: .06em; text-transform: uppercase; color: var(--ink-2); }
.md-row { display: flex; flex-wrap: wrap; gap: var(--space-3); align-items: center; }
`;
const css = readFileSync('packages/react/src/monodot.css', 'utf8').replace(/^body \{[^\n]*\n/m, '');
// The page host supplies colour/space/radius tokens; component, type, z-index and state tokens come from the token build.
const tokenCss = readFileSync('dist/monodot/web/tokens.css', 'utf8');
const keep = /^\s*--(component-|type-|z-|opacity-pressed|opacity-disabled)/;
const pickBlock = (selector) => { const i = tokenCss.indexOf(selector + ' {'); const body = tokenCss.slice(tokenCss.indexOf('{', i) + 1, tokenCss.indexOf('\n}', i)); return body.split('\n').filter((l) => keep.test(l)).join('\n'); };
const tokenBlock = `/* Generated from dist/monodot/web/tokens.css */\n:root, [data-theme="dark"] {\n${pickBlock(':root, [data-theme="dark"]')}\n}\n[data-theme="light"] {\n${pickBlock('[data-theme="light"]')}\n}\n`;
writeFileSync('dist/artifact/bundle.css', fonts + tokenBlock + helpers + css);
console.log('artifact bundle:', comps.length, 'components');
