// Builds a static documentation site (Storybook-style catalogue) into docs-site/. No external requests.
// Usage: npm run docs   (needs: npm run build && npm run artifact first)
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, existsSync, rmSync } from 'node:fs';
const OUT = 'docs-site';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT + '/assets', { recursive: true });
cpSync('packages/react/fonts', OUT + '/assets/fonts', { recursive: true });
cpSync('dist/monodot/web/tokens.css', OUT + '/assets/tokens.css');
writeFileSync(OUT + '/assets/bundle.css', readFileSync('dist/artifact/bundle.css', 'utf8').replace(/^@import url\([^)]*\);\n/m, ''));
cpSync('dist/artifact/bundle.js', OUT + '/assets/bundle.js');
cpSync('packages/react/node_modules/react/umd/react.production.min.js', OUT + '/assets/react.js');
cpSync('packages/react/node_modules/react-dom/umd/react-dom.production.min.js', OUT + '/assets/react-dom.js');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
function md(src) {
  const lines = src.split('\n'); const out = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) { const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue; }
    const hm = l.match(/^(#{1,4}) (.*)/); if (hm) { out.push(`<h${hm[1].length}>${inline(hm[2])}</h${hm[1].length}>`); i++; continue; }
    if (/^\|/.test(l) && /^\|[\s:|-]+\|?$/.test(lines[i + 1] || '')) {
      const row = (r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = row(l); i += 2; const body = [];
      while (i < lines.length && /^\|/.test(lines[i])) body.push(row(lines[i++]));
      out.push(`<div class="tw"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue;
    }
    if (/^[-*] /.test(l)) { const items = []; while (i < lines.length && /^[-*] /.test(lines[i])) items.push(lines[i++].slice(2)); out.push(`<ul>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`); continue; }
    if (/^\d+\. /.test(l)) { const items = []; while (i < lines.length && /^\d+\. /.test(lines[i])) items.push(lines[i++].replace(/^\d+\. /, '')); out.push(`<ol>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</ol>`); continue; }
    if (l.trim()) { const buf = [l]; i++; while (i < lines.length && lines[i].trim() && !/^(#|\||[-*] |\d+\. |```)/.test(lines[i])) buf.push(lines[i++]); out.push(`<p>${inline(buf.join(' '))}</p>`); continue; }
    i++;
  }
  return out.join('\n');
}

const comps = readdirSync('showcase/monodot/components').filter((c) => existsSync(`showcase/monodot/components/${c}/preview.html`) && c !== 'Cover');
const groupOf = (n) => (readFileSync(`showcase/monodot/components/${n}/preview.html`, 'utf8').match(/group="([^"]+)"/) || [, 'Other'])[1];
const groups = {}; comps.forEach((c) => (groups[groupOf(c)] ??= []).push(c));
const guides = [['accessibility', 'Accessibility'], ['platforms', 'Platform rules'], ['typography-indian-scripts', 'Indian scripts'], ['states', 'States and edge cases'], ['components', 'Component specs'], ['india-formatting', 'Indian formatting'], ['charts', 'Chart colours'], ['figma', 'Figma tokens'], ['native-libraries', 'Native libraries'], ['advanced-components', 'Advanced components'], ['motion', 'Motion'], ['content-writing', 'Writing (EN/HI)']].filter(([f]) => existsSync(`docs/${f}.md`));

const head = '<link rel="stylesheet" href="assets/fonts/fonts.css"><link rel="stylesheet" href="assets/tokens.css"><link rel="stylesheet" href="assets/bundle.css">';
const pageCss = `
*{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--font-sans);line-height:1.6;-webkit-font-smoothing:antialiased}
.app{display:grid;grid-template-columns:260px minmax(0,1fr);min-height:100vh} nav.side{position:sticky;top:0;height:100vh;overflow:auto;padding:var(--space-5) var(--space-4);border-right:1px solid var(--line)}
nav.side h2{font:var(--type-caption-font-size)/1 var(--font-mono);letter-spacing:var(--type-caption-letter-spacing);text-transform:uppercase;color:var(--ink-2);margin:var(--space-5) 0 var(--space-2)}
nav.side a{display:block;padding:6px var(--space-2);border-radius:var(--radius-sm);color:var(--ink-2);text-decoration:none;font-size:14px} nav.side a:hover,nav.side a[aria-current]{color:var(--ink);background:var(--surface-2)}
main{max-width:920px;padding:var(--space-6) var(--space-6) var(--space-9)} main h1{font:400 var(--type-title-font-size)/1.2 var(--font-sans);letter-spacing:var(--type-title-letter-spacing)} main h2{margin-top:var(--space-6);font-weight:500}
code{font-family:var(--font-mono);font-size:.9em;background:var(--surface-2);padding:1px 5px;border-radius:4px} pre{background:var(--surface);padding:var(--space-4);border-radius:var(--radius-md);overflow:auto} pre code{background:none;padding:0}
a{color:var(--ink)} .tw{overflow-x:auto} table{border-collapse:collapse;font-size:14px;min-width:100%} th,td{text-align:left;padding:8px 12px;border-bottom:1px solid var(--line);vertical-align:top} th{font:var(--type-caption-font-size)/1.2 var(--font-mono);text-transform:uppercase;color:var(--ink-2)}
iframe{width:100%;border:1px solid var(--line);border-radius:var(--radius-md);background:var(--bg);display:block;margin:var(--space-4) 0}
.sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:var(--space-3)} .sw div{border:1px solid var(--line-strong);border-radius:var(--radius-md);overflow:hidden;font-size:12px} .sw i{display:block;height:56px} .sw span{display:block;padding:6px 8px;font-family:var(--font-mono)}
@media(max-width:800px){.app{grid-template-columns:1fr} nav.side{position:static;height:auto}}`;
const nav = (cur) => `<nav class="side" aria-label="Documentation"><a href="index.html" ${cur === 'index' ? 'aria-current="page"' : ''}>Overview</a><a href="foundations.html" ${cur === 'foundations' ? 'aria-current="page"' : ''}>Foundations</a>`
  + Object.entries(groups).map(([g, list]) => `<h2>${g}</h2>` + list.map((c) => `<a href="c-${c}.html" ${cur === c ? 'aria-current="page"' : ''}>${c}</a>`).join('')).join('')
  + `<h2>Guides</h2>` + guides.map(([f, t]) => `<a href="g-${f}.html" ${cur === f ? 'aria-current="page"' : ''}>${t}</a>`).join('') + `<a href="changelog.html" ${cur === 'changelog' ? 'aria-current="page"' : ''}>Changelog</a></nav>`;
const layout = (cur, title, body) => `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Monodot</title>${head}<style>${pageCss}</style></head><body><div class="app">${nav(cur)}<main>${body}</main></div></body></html>`;

// Component pages: README + live previews (iframes; dark and light side by side)
for (const c of comps) {
  const pv = readFileSync(`showcase/monodot/components/${c}/preview.html`, 'utf8');
  const h = Number((pv.match(/height=(\d+)/) || [, 240])[1]);
  const prev = pv.replace(/^<!--[^\n]*\n/, '').replace('<head>', `<head><link rel="stylesheet" href="assets/fonts/fonts.css"><link rel="stylesheet" href="assets/tokens.css"><link rel="stylesheet" href="assets/bundle.css"><script src="assets/react.js"></script><script src="assets/react-dom.js"></script><script src="assets/bundle.js"></script>`);
  mkdirSync(OUT + '/previews', { recursive: true }); writeFileSync(`${OUT}/previews/${c}.html`, prev.replace(/href="assets\//g, 'href="../assets/').replace(/src="assets\//g, 'src="../assets/'));
  const readme = readFileSync(`showcase/monodot/components/${c}/README.md`, 'utf8');
  writeFileSync(`${OUT}/c-${c}.html`, layout(c, c, md(readme) + `<h2>Live preview</h2><iframe title="${c} preview" src="previews/${c}.html" style="height:${h}px"></iframe>`));
}
// Guides + changelog
for (const [f, t] of guides) writeFileSync(`${OUT}/g-${f}.html`, layout(f, t, md(readFileSync(`docs/${f}.md`, 'utf8'))));
writeFileSync(`${OUT}/changelog.html`, layout('changelog', 'Changelog', md(readFileSync('CHANGELOG.md', 'utf8'))));

// Foundations: swatches and scales from the built tokens
const css = readFileSync('dist/monodot/web/tokens.css', 'utf8');
const block = (sel) => { const i = css.indexOf(sel + ' {'); return css.slice(css.indexOf('{', i) + 1, css.indexOf('\n}', i)); };
const vars = (b, re) => [...b.matchAll(/--([a-z0-9-]+): ([^;]+);/g)].filter((m) => re.test(m[1])).map((m) => [m[1], m[2].trim()]);
const colourNames = /^(bg|surface|surface-2|ink|ink-2|ink-3|line|line-strong|accent|on-accent|accent-text|accent-soft|inverse|on-inverse|focus)$/;
const dark = vars(block(':root, [data-theme="dark"]'), colourNames), light = vars(block('[data-theme="light"]'), colourNames);
const sw = (list) => `<div class="sw">${list.map(([n, v]) => `<div><i style="background:${v}"></i><span>${n}<br>${v}</span></div>`).join('')}</div>`;
const scale = (re, label) => `<div class="tw"><table><thead><tr><th>Token</th><th>${label}</th></tr></thead><tbody>${vars(block(':root, [data-theme="dark"]'), re).map(([n, v]) => `<tr><td><code>--${n}</code></td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>`;
writeFileSync(`${OUT}/foundations.html`, layout('foundations', 'Foundations', `<h1>Foundations</h1><p>Generated from the built tokens, so it is always current.</p><h2>Colour, dark</h2>${sw(dark)}<h2>Colour, light</h2><div data-theme="light" style="background:var(--bg);padding:var(--space-4);border-radius:var(--radius-md)">${sw(light)}</div><h2>Type</h2>${scale(/^type-[a-z-]+-(font-size|line-height)$/, 'Value')}<h2>Space</h2>${scale(/^space-/, 'Value')}<h2>Radius</h2>${scale(/^radius-/, 'Value')}<h2>Motion</h2>${scale(/^(duration|ease)-/, 'Value')}`));
writeFileSync(`${OUT}/index.html`, layout('index', 'Monodot', `<h1>Monodot</h1><p>A minimal monochrome design system: one red signal, a dot-matrix display face, dark and light with full parity. ${comps.length} components for React, with specs for React Native, Flutter, SwiftUI and Compose.</p><h2>Start</h2><ul><li><a href="foundations.html">Foundations</a>: colour, type, space, motion</li><li><a href="g-states.html">States and edge cases</a>: what is built and what is not</li><li><a href="g-accessibility.html">Accessibility</a></li><li><a href="changelog.html">Changelog</a></li></ul><h2>Components</h2>${Object.entries(groups).map(([g, l]) => `<h3>${g}</h3><p>${l.map((c) => `<a href="c-${c}.html">${c}</a>`).join(' · ')}</p>`).join('')}`));
console.log('docs-site:', comps.length, 'component pages,', guides.length, 'guides');
