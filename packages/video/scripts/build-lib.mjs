// Build the two publishable packages from this one source tree:
//   dist/video-core  ← src/video-core (+ src/core helpers it uses), fonts in assets/fonts/bit/ (+ OFL texts)
//   dist/video-math  ← src/video-math, imports of the core rewritten to the package name '@studio/video-core'
// Runs as `prepack` (tools/release/pack.mjs stages dist/<name>). Needs `npm ci` in packages/video.
// Why one source tree: a single node_modules keeps one React/Remotion instance for the studio, tests and demos.
import { execSync } from 'node:child_process';
import { rmSync, mkdirSync, copyFileSync, cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoPkg = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
const dep = (n) => { const v = repoPkg.dependencies[n]; if (!v) throw new Error(`packages/video/package.json has no ${n}`); return v; };
const PEERS = { remotion: dep('remotion'), '@remotion/fonts': dep('@remotion/fonts'), react: '^18.3.0 || ^19.0.0' };
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

for (const d of ['lib', 'assets', 'dist']) rmSync(join(pkg, d), { recursive: true, force: true });
execSync('npx tsc -p tsconfig.lib.json', { cwd: pkg, stdio: 'inherit' });

// Fonts + licence texts (core only).
const { fontFiles } = await import(pathToFileURL(join(pkg, 'src/video-core/fonts.ts')).href);
const fontsOut = join(pkg, 'assets/fonts/bit'); mkdirSync(fontsOut, { recursive: true });
const licences = new Set();
for (const f of fontFiles) {
  const src = f.from ? join(pkg, f.from) : join(pkg, 'node_modules/@fontsource', f.pkg, 'files', f.file);
  if (!existsSync(src)) throw new Error(`missing font ${src} (run npm ci in packages/video)`);
  copyFileSync(src, join(fontsOut, f.file));
  licences.add(f.from ? join(pkg, '../react/fonts') : join(pkg, 'node_modules/@fontsource', f.pkg));
}
// Monodot's patched Space Grotesk carries its own OFL text; Fontsource packages ship LICENSE.
for (const dir of licences) for (const l of readdirSync(dir).filter((n) => (dir.includes('@fontsource') ? /^LICENSE/i : /^OFL-SpaceGrotesk/i).test(n))) {
  copyFileSync(join(dir, l), join(fontsOut, dir.includes('@fontsource') ? `OFL-${dir.split('/').pop()}.txt` : l));
}

const base = (name, description, extra) => ({
  name, version: repoPkg.version, private: true, type: 'module', description,
  ...extra, sideEffects: false,
});

// ---- video-core
const core = join(pkg, 'dist/video-core');
mkdirSync(join(core, 'lib'), { recursive: true });
cpSync(join(pkg, 'lib/video-core'), join(core, 'lib/video-core'), { recursive: true });
cpSync(join(pkg, 'lib/core'), join(core, 'lib/core'), { recursive: true });
cpSync(join(pkg, 'assets'), join(core, 'assets'), { recursive: true });
writeFileSync(join(core, 'lib/node.mjs'), `// Node helper: copy the kit's fonts into a Remotion public/ folder (they load via staticFile('fonts/bit/...')).
import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const fontsDir = fileURLToPath(new URL('../assets/fonts/bit/', import.meta.url));
export function copyFonts(publicDir) { cpSync(fontsDir, publicDir.replace(/\\/$/, '') + '/fonts/bit', { recursive: true }); }
`);
writeFileSync(join(core, 'lib/node.d.mts'), 'export declare const fontsDir: string;\nexport declare function copyFonts(publicDir: string): void;\n');
writeFileSync(join(core, 'package.json'), JSON.stringify(base('@studio/video-core', 'Channel-agnostic Remotion video kit: tokens, theme, fonts, components, motion, icons, diagrams, numbers, maps, captions.', {
  main: 'lib/video-core/index.js', types: 'lib/video-core/index.d.ts',
  exports: { '.': { types: './lib/video-core/index.d.ts', default: './lib/video-core/index.js' }, './node': { types: './lib/node.d.mts', default: './lib/node.mjs' }, './fonts/*': './assets/fonts/bit/*' },
  files: ['lib', 'assets', 'README.md'], peerDependencies: PEERS,
}), null, 2) + '\n');
copyFileSync(join(pkg, 'README.video-core.md'), join(core, 'README.md'));

// ---- video-math
const math = join(pkg, 'dist/video-math');
mkdirSync(join(math, 'lib'), { recursive: true });
cpSync(join(pkg, 'lib/video-math'), join(math, 'lib'), { recursive: true });
let rewrites = 0;
for (const f of walk(join(math, 'lib')).filter((f) => /\.(js|d\.ts)$/.test(f))) {
  const s = readFileSync(f, 'utf8');
  const out = s.replace(/(['"])\.\.\/video-core\/index\.(?:js|ts)\1/g, () => { rewrites++; return "'@studio/video-core'"; });
  if (/\.\.\/(video-core|core|bit)\//.test(out)) throw new Error(`${f}: video-math may import the core only through its index`);
  writeFileSync(f, out);
}
if (!rewrites) throw new Error('video-math: no core imports rewritten (layout changed?)');
writeFileSync(join(math, 'package.json'), JSON.stringify(base('@studio/video-math', 'Maths animation for @studio/video-core: equations (MathJax), graphs, morphs, vectors, geometry marks.', {
  main: 'lib/index.js', types: 'lib/index.d.ts',
  exports: { '.': { types: './lib/index.d.ts', default: './lib/index.js' } },
  files: ['lib', 'README.md'],
  peerDependencies: { '@studio/video-core': repoPkg.version, ...PEERS },
  dependencies: Object.fromEntries(['@mathjax/src', '@mathjax/mathjax-fira-font', '@mathjax/mathjax-newcm-font', '@remotion/paths', 'mathjs'].map((n) => [n, dep(n)])),
}), null, 2) + '\n');
copyFileSync(join(pkg, 'README.video-math.md'), join(math, 'README.md'));

console.log(`video kit: dist/video-core (${fontFiles.length} fonts, ${licences.size} licence sources), dist/video-math (${rewrites} core imports → @studio/video-core)`);
