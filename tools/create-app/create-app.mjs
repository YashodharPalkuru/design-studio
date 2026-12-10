#!/usr/bin/env node
// Create an app from a Monodot starter template.
//   npm run create-app -- <web|next|expo> <name> [dir] [--no-install]
// Copies templates/<template> (+ templates/_shared), fills in the app name, packs the local
// Monodot package(s) into <dir>/vendor/, points package.json at them, and runs npm install.
// No dependencies: Node 22+ only.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const TEMPLATES = {
  web: { dir: 'web-vite', label: 'Vite + React + TypeScript web app', shared: ['common', 'web'], packages: ['react'] },
  next: { dir: 'web-next', label: 'Next.js (App Router) web app', shared: ['common', 'web'], packages: ['react'] },
  // The web package can't be installed in a React Native app (it peers on react-dom), so the
  // dependency-free India helpers are copied in instead.
  expo: { dir: 'mobile-expo', label: 'Expo (React Native) app for Android and iOS', shared: ['common'], packages: ['react-native'],
    copy: [['packages/react/src/india.js', 'src/lib/india.js'], ['packages/react/src/india.d.ts', 'src/lib/india.d.ts']] },
};
const PKG_PLACEHOLDER = { react: '__MONODOT_REACT__', 'react-native': '__MONODOT_REACT_NATIVE__' };
const TEXT_EXT = /\.(json|ts|tsx|js|mjs|cjs|html|md|yml|yaml|css)$/;
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function usage(code = 0) {
  const rows = Object.entries(TEMPLATES).map(([k, t]) => `  ${k.padEnd(6)} ${t.label}`).join('\n');
  console.log(`Usage: npm run create-app -- <template> <name> [dir] [--no-install]\n\nTemplates:\n${rows}\n\n` +
    `name  npm package name: lowercase letters, digits, "-" (e.g. my-app)\n` +
    `dir   where to create it (default: next to this repo, ../<name>)\n`);
  process.exit(code);
}

function fail(msg) { console.error(`create-app: ${msg}`); process.exit(1); }

function parseArgs(argv) {
  const flags = new Set(argv.filter((a) => a.startsWith('--')));
  const pos = argv.filter((a) => !a.startsWith('--'));
  if (flags.has('--help') || pos.length === 0) usage(0);
  for (const f of flags) if (!['--no-install', '--help'].includes(f)) fail(`unknown option ${f}`);
  const [template, name, dir] = pos;
  if (!TEMPLATES[template]) fail(`unknown template "${template}". Use one of: ${Object.keys(TEMPLATES).join(', ')}`);
  if (!name) fail('missing app name');
  if (!/^[a-z0-9][a-z0-9-]{0,213}$/.test(name)) fail(`"${name}" is not a valid name. Use lowercase letters, digits and "-".`);
  const base = process.env.INIT_CWD || process.cwd(); // INIT_CWD: where `npm run` was called
  return { template, name, dir: dir ? resolve(base, dir) : resolve(ROOT, '..', name), install: !flags.has('--no-install') };
}

const titleCase = (s) => s.split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

function themeScript() {
  // The library's pre-paint theme snippet, read from source so the app always matches the packed version.
  const src = readFileSync(join(ROOT, 'packages/react/src/monodot.js'), 'utf8');
  const m = src.match(/export const themeScript = ("(?:[^"\\]|\\.)*");/);
  if (!m) fail('could not find themeScript in packages/react/src/monodot.js');
  return JSON.parse(m[1]);
}

function ensureTokens() {
  if (existsSync(join(ROOT, 'dist/monodot/web/tokens.css'))) return;
  console.log('Building tokens (dist/monodot/web/tokens.css is missing)...');
  if (!existsSync(join(ROOT, 'node_modules'))) fail('run `npm ci` in the design-studio repo first');
  execFileSync(npm, ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
}

function pack(pkg, dest) {
  const out = execFileSync(npm, ['pack', '--json', '--pack-destination', dest], { cwd: join(ROOT, 'packages', pkg), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const json = JSON.parse(out.slice(out.indexOf('[')));
  return { file: json[0].filename, version: json[0].version };
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
}

function main() {
  const { template, name, dir, install } = parseArgs(process.argv.slice(2));
  const t = TEMPLATES[template];
  if (existsSync(dir) && readdirSync(dir).length) fail(`${dir} exists and is not empty`);
  if ((dir + sep).startsWith(ROOT + sep)) console.warn(`Note: ${relative(ROOT, dir)} is inside the design-studio repo. Commit or ignore it on purpose.`);

  mkdirSync(dir, { recursive: true });
  for (const s of t.shared) cpSync(join(ROOT, 'templates/_shared', s), dir, { recursive: true });
  cpSync(join(ROOT, 'templates', t.dir), dir, { recursive: true, filter: (p) => !/[\\/](node_modules|dist|\.next|\.expo)$/.test(p) });
  if (existsSync(join(dir, '_gitignore'))) renameSync(join(dir, '_gitignore'), join(dir, '.gitignore')); // npm strips .gitignore from packages; same trick as create-vite

  ensureTokens();
  const vendor = join(dir, 'vendor');
  mkdirSync(vendor, { recursive: true });
  const packed = {};
  for (const p of t.packages) { packed[p] = pack(p, vendor); console.log(`Packed ${packed[p].file}`); }

  for (const [from, to] of t.copy ?? []) {
    mkdirSync(dirname(join(dir, to)), { recursive: true });
    writeFileSync(join(dir, to), `// Copied from design-studio/${from} by create-app. Do not edit; re-copy to update.\n` + readFileSync(join(ROOT, from), 'utf8'));
  }

  const monodotVersion = JSON.parse(readFileSync(join(ROOT, 'packages/react/package.json'), 'utf8')).version;
  const script = themeScript();
  const values = { __APP_NAME__: name, __APP_TITLE__: titleCase(name) };
  for (const p of t.packages) values[PKG_PLACEHOLDER[p]] = `file:vendor/${packed[p].file}`;
  for (const file of walk(dir)) {
    if (!TEXT_EXT.test(file) || file.startsWith(vendor)) continue;
    let s = readFileSync(file, 'utf8');
    const before = s;
    // In TS/JS the snippet goes in as a string literal; in HTML as raw script text.
    s = s.replaceAll('"__MONODOT_THEME_SCRIPT__"', JSON.stringify(script)).replaceAll('__MONODOT_THEME_SCRIPT__', script);
    for (const [k, v] of Object.entries(values)) s = s.replaceAll(k, v);
    s = s.replaceAll('__MONODOT_VERSION__', monodotVersion);
    if (s !== before) writeFileSync(file, s);
  }
  const left = walk(dir).filter((f) => TEXT_EXT.test(f) && !f.startsWith(vendor) && /__[A-Z_]+__/.test(readFileSync(f, 'utf8')));
  if (left.length) fail(`placeholders left in: ${left.map((f) => relative(dir, f)).join(', ')}`);

  if (install) {
    console.log('Installing dependencies...');
    execFileSync(npm, ['install', '--no-audit', '--no-fund'], { cwd: dir, stdio: 'inherit' });
  }
  const run = template === 'expo' ? 'npm start' : 'npm run dev';
  const rel = relative(process.env.INIT_CWD || process.cwd(), dir);
  console.log(`\nCreated ${basename(dir)} (${t.label}) with Monodot ${monodotVersion} at ${dir}\n\n  cd ${!rel ? '.' : rel.startsWith('..' + sep + '..') ? dir : rel}\n${install ? '' : '  npm install\n'}  ${run}\n`);
}

main();
