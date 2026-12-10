// Static test server for Playwright. Serves component previews with self-hosted fonts and no external requests.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const root = process.cwd();
const port = Number(process.env.PORT || 4173);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
const head = `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/packages/react/fonts/fonts.css">
<link rel="stylesheet" href="/dist/monodot/web/tokens.css">
<link rel="stylesheet" href="/bundle.css">
<script src="/packages/react/node_modules/react/umd/react.production.min.js"></script>
<script src="/packages/react/node_modules/react-dom/umd/react-dom.production.min.js"></script>
<script src="/dist/artifact/bundle.js"></script>`;

function send(res, code, type, body) { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); }

createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);
  // Bundle CSS without the Google Fonts @import: tests must prove the self-hosted fonts work.
  if (p === '/bundle.css') return send(res, 200, 'text/css', readFileSync('dist/artifact/bundle.css', 'utf8').replace(/^@import url\([^)]*fonts\.googleapis[^)]*\);\n/m, ''));
  // Blank harness for interaction tests.
  if (p === '/harness') return send(res, 200, 'text/html', `<!doctype html><html lang="en"><head><title>Monodot test harness</title>${head}</head><body><div id="root"></div></body></html>`);
  // /preview/<Component>: the showcase preview page with the shared head injected.
  const m = p.match(/^\/preview\/([A-Za-z]+)$/);
  if (m) {
    const file = join('showcase/monodot/components', m[1], 'preview.html');
    if (!existsSync(file)) return send(res, 404, 'text/plain', 'no preview');
    const html = readFileSync(file, 'utf8').replace(/^<!-- @dsCard[^\n]*\n/, '').replace(/<head>/, `<head>${head}`);
    return send(res, 200, 'text/html', html);
  }
  const file = normalize(join(root, p));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) return send(res, 404, 'text/plain', 'not found');
  send(res, 200, types[extname(file)] || 'application/octet-stream', readFileSync(file));
}).listen(port, () => console.log(`test server http://localhost:${port}`));
