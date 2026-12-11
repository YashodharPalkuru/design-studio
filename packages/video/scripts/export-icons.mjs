// Export the video-core icon library as standalone SVG files + one sprite (Figma, docs, other tools).
//   node scripts/export-icons.mjs [--out out/showcase/icons] [--ink #000000]
// Ink defaults to currentColor so the SVGs recolour with CSS; the red part stays Monodot red.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICONS, iconSvg } from '../src/video-core/icons/library.ts';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const out = resolve(arg('out', join(pkg, 'out/showcase/icons'))); const ink = arg('ink', 'currentColor');
mkdirSync(out, { recursive: true });
const symbols = [];
for (const [name, def] of Object.entries(ICONS)) {
  const svg = iconSvg(name, { ink });
  mkdirSync(join(out, def.cat), { recursive: true });
  writeFileSync(join(out, def.cat, `${name}.svg`), svg + '\n');
  symbols.push(svg.replace('<svg xmlns="http://www.w3.org/2000/svg"', `<symbol id="${name}"`).replace(/ width="\d+" height="\d+"/, '').replace('</svg>', '</symbol>'));
}
writeFileSync(join(out, 'sprite.svg'), `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">${symbols.join('')}</svg>\n`);
console.log(`${symbols.length} icons → ${out}`);
