// Build the publishable packages from this one source tree:
//   dist/video-core  ← src/video-core (+ src/core helpers it uses), fonts in assets/fonts/video-core/ (+ OFL texts)
//   dist/video-math  ← src/video-math, imports of the core rewritten to the package name '@studio/video-core'
//   dist/video-geo   ← src/video-geo (devices, MapLibre maps, three.js space), same rewrite
// Runs as `prepack` (tools/release/pack.mjs stages dist/<name>). Needs `npm ci` in packages/video.
// Why one source tree: a single node_modules keeps one React/Remotion instance for the studio, tests and demos.
import { execSync } from 'node:child_process';
import { rmSync, mkdirSync, copyFileSync, cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoPkg = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
const dep = (n) => { const v = repoPkg.dependencies[n]; if (!v) throw new Error(`packages/video/package.json has no ${n}`); return v; };
const PEERS = { remotion: dep('remotion'), '@remotion/fonts': dep('@remotion/fonts'), react: '^18.3.0 || ^19.0.0' };
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

for (const d of ['lib', 'assets', 'dist']) rmSync(join(pkg, d), { recursive: true, force: true });
execSync('npx tsc -p tsconfig.lib.json', { cwd: pkg, stdio: 'inherit' });

// Fonts + licence texts (core only).
const { fontFiles } = await import(pathToFileURL(join(pkg, 'src/video-core/fonts.ts')).href);
const fontsOut = join(pkg, 'assets/fonts/video-core'); mkdirSync(fontsOut, { recursive: true });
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
writeFileSync(join(core, 'lib/node.mjs'), `// Node helper: copy the kit's fonts into a Remotion public/ folder (they load via staticFile('fonts/video-core/...')).
// copyFonts(publicDir, dir) copies to <publicDir>/<dir>; pass the same dir to loadFonts({ dir }).
import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const fontsDir = fileURLToPath(new URL('../assets/fonts/video-core/', import.meta.url));
export function copyFonts(publicDir, dir = 'fonts/video-core') { cpSync(fontsDir, publicDir.replace(/\\/$/, '') + '/' + dir, { recursive: true }); }
`);
writeFileSync(join(core, 'lib/node.d.mts'), 'export declare const fontsDir: string;\nexport declare function copyFonts(publicDir: string, dir?: string): void;\n');
writeFileSync(join(core, 'package.json'), JSON.stringify(base('@studio/video-core', 'Channel-agnostic Remotion video kit: tokens, theme, fonts, components, motion, icons, diagrams, numbers, maps, captions.', {
  main: 'lib/video-core/index.js', types: 'lib/video-core/index.d.ts',
  exports: { '.': { types: './lib/video-core/index.d.ts', default: './lib/video-core/index.js' }, './styles': { types: './lib/video-core/styles/index.d.ts', default: './lib/video-core/styles/index.js' }, './node': { types: './lib/node.d.mts', default: './lib/node.mjs' }, './fonts/*': './assets/fonts/video-core/*' },
  files: ['lib', 'assets', 'README.md'],
  // The 3D library scenes (tiny-world, diorama) draw with three.js: one instance in the channel's bundle, so peers.
  peerDependencies: { ...PEERS, ...Object.fromEntries(['three', '@react-three/fiber', '@remotion/three'].map((d) => [d, dep(d)])) },
  dependencies: Object.fromEntries(['@remotion/gif', '@remotion/layout-utils'].map((d) => [d, dep(d)])),
}), null, 2) + '\n');
copyFileSync(join(pkg, 'README.video-core.md'), join(core, 'README.md'));

// ---- packages that sit on the core (video-math, video-geo): imports of the core rewritten to '@studio/video-core'
const onCore = (dir, name, description, deps, peers = {}) => {
  const out = join(pkg, 'dist', dir);
  mkdirSync(join(out, 'lib'), { recursive: true });
  cpSync(join(pkg, 'lib', dir), join(out, 'lib'), { recursive: true });
  let n = 0;
  for (const f of walk(join(out, 'lib')).filter((f) => /\.(js|d\.ts)$/.test(f))) {
    const s = readFileSync(f, 'utf8');
    const o = s.replace(/(['"])\.\.\/video-core\/index\.(?:js|ts)\1/g, () => { n++; return "'@studio/video-core'"; });
    if (/\.\.\/(video-core|core|bit)\//.test(o)) throw new Error(`${f}: ${dir} may import the core only through its index`);
    writeFileSync(f, o);
  }
  if (!n) throw new Error(`${dir}: no core imports rewritten (layout changed?)`);
  writeFileSync(join(out, 'package.json'), JSON.stringify(base(name, description, {
    main: 'lib/index.js', types: 'lib/index.d.ts',
    exports: { '.': { types: './lib/index.d.ts', default: './lib/index.js' } },
    files: ['lib', 'README.md'],
    peerDependencies: { '@studio/video-core': repoPkg.version, ...PEERS, ...peers },
    dependencies: Object.fromEntries(deps.map((d) => [d, dep(d)])),
  }), null, 2) + '\n');
  copyFileSync(join(pkg, `README.${dir}.md`), join(out, 'README.md'));
  return n;
};
const rewrites = onCore('video-math', '@studio/video-math', 'Maths animation for @studio/video-core: equations (MathJax), graphs, morphs, vectors, geometry marks.',
  ['@mathjax/src', '@mathjax/mathjax-fira-font', '@mathjax/mathjax-newcm-font', '@remotion/paths', 'mathjs']);
// three, @react-three/fiber and @remotion/three must be single instances in the channel's bundle: peers, not deps.
const geoRewrites = onCore('video-geo', '@studio/video-geo', 'Devices, maps (MapLibre, OpenStreetMap) and space building blocks (three.js globe, maths surfaces, Rapier physics) for @studio/video-core.',
  ['@dimforge/rapier3d-deterministic-compat'], Object.fromEntries(['three', '@react-three/fiber', '@remotion/three', 'maplibre-gl'].map((d) => [d, dep(d)])));

console.log(`video kit: dist/video-core (${fontFiles.length} fonts, ${licences.size} licence sources), dist/video-math (${rewrites} core imports), dist/video-geo (${geoRewrites} core imports) → @studio/video-core`);

// Every npm package the built code imports must be in its package.json, or a fresh install cannot bundle it.
for (const name of readdirSync(join(pkg, 'dist'))) {
  const out = join(pkg, 'dist', name);
  const { dependencies, peerDependencies } = JSON.parse(readFileSync(join(out, 'package.json'), 'utf8'));
  const declared = new Set([`@studio/${name}`, ...Object.keys({ ...dependencies, ...peerDependencies })]);
  const used = walk(join(out, 'lib')).filter((f) => /\.m?js$/.test(f))
    .flatMap((f) => ts.preProcessFile(readFileSync(f, 'utf8'), true, true).importedFiles.map((i) => i.fileName))
    .filter((s) => !/^(\.|node:)/.test(s)).map((s) => s.split('/').slice(0, s.startsWith('@') ? 2 : 1).join('/'));
  const missing = [...new Set(used)].filter((d) => !declared.has(d));
  if (missing.length) throw new Error(`@studio/${name} imports ${missing.join(', ')} but its package.json does not declare it (add it in build-lib.mjs)`);
}
