// Build the publishable kit: src/bit/index.ts → lib/ (JS + .d.ts), fonts → assets/fonts/bit/ (+ OFL texts).
// Runs as `prepack` (tools/release/pack.mjs calls it). Needs `npm ci` in packages/video.
import { execSync } from 'node:child_process';
import { rmSync, mkdirSync, copyFileSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
rmSync(join(pkg, 'lib'), { recursive: true, force: true });
rmSync(join(pkg, 'assets'), { recursive: true, force: true });
execSync('npx tsc -p tsconfig.lib.json', { cwd: pkg, stdio: 'inherit' });

const { fontFiles } = await import(pathToFileURL(join(pkg, 'src/bit/fonts.ts')).href);
const out = join(pkg, 'assets/fonts/bit'); mkdirSync(out, { recursive: true });
const licences = new Set();
for (const f of fontFiles) {
  const src = f.from ? join(pkg, f.from) : join(pkg, 'node_modules/@fontsource', f.pkg, 'files', f.file);
  if (!existsSync(src)) throw new Error(`missing font ${src} (run npm ci in packages/video)`);
  copyFileSync(src, join(out, f.file));
  licences.add(f.from ? join(pkg, '../react/fonts') : join(pkg, 'node_modules/@fontsource', f.pkg));
}
// Monodot's patched Space Grotesk carries its own OFL text; Fontsource packages ship LICENSE.
for (const dir of licences) for (const l of readdirSync(dir).filter((n) => (dir.includes('@fontsource') ? /^LICENSE/i : /^OFL-SpaceGrotesk/i).test(n))) {
  const name = dir.includes('@fontsource') ? `OFL-${dir.split('/').pop()}.txt` : l;
  copyFileSync(join(dir, l), join(out, name));
}
writeFileSync(join(pkg, 'lib/node.mjs'), `// Node helper: copy the kit's fonts into a Remotion public/ folder (they load via staticFile('fonts/bit/...')).
import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const fontsDir = fileURLToPath(new URL('../assets/fonts/bit/', import.meta.url));
export function copyFonts(publicDir) { cpSync(fontsDir, publicDir.replace(/\\/$/, '') + '/fonts/bit', { recursive: true }); }
`);
writeFileSync(join(pkg, 'lib/node.d.mts'), 'export declare const fontsDir: string;\nexport declare function copyFonts(publicDir: string): void;\n');
console.log(`video kit: lib/ built, ${fontFiles.length} fonts + ${licences.size} licence sources in assets/fonts/bit/`);
