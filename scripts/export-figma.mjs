// Figma export: Tokens Studio for Figma (W3C DTCG format). One folder per brand in dist/figma/<brand>/.
// Sets: core, semantic-dark, semantic-light, component. Themes: Dark and Light. Every {reference} is checked to resolve.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const merge = (...o) => o.reduce((a, b) => { for (const k in b) a[k] = a[k] && typeof a[k] === 'object' && typeof b[k] === 'object' && !('$value' in b[k]) ? merge(a[k], b[k]) : b[k]; return a; }, {});
const flat = (o, p = []) => Object.entries(o).flatMap(([k, v]) => (k.startsWith('$') ? [] : v && typeof v === 'object' && !('$value' in v) ? flat(v, [...p, k]) : [[[...p, k].join('.'), v]]));
const brands = readdirSync('brands').filter((b) => !b.startsWith('_') && existsSync(`brands/${b}/brand.config.json`));
for (const b of brands) {
  const core = merge(...readdirSync('tokens/core').filter((f) => f.endsWith('.json')).map((f) => read('tokens/core/' + f)), read(`brands/${b}/primitives.json`), read(`brands/${b}/brand.json`));
  const sets = { core, 'semantic-dark': read(`brands/${b}/semantic.dark.json`), 'semantic-light': read(`brands/${b}/semantic.light.json`), component: read(`brands/${b}/component.json`) };
  // z-index and breakpoints are web-only: keep them out of Figma
  delete sets.core.z; delete sets.core.breakpoint;
  const out = `dist/figma/${b}/`; mkdirSync(out, { recursive: true });
  let refs = 0;
  for (const mode of ['dark', 'light']) {
    const known = new Set(flat(merge(sets.core, sets[`semantic-${mode}`], sets.component)).map(([k]) => k));
    for (const [name, t] of [...flat(sets.core), ...flat(sets[`semantic-${mode}`]), ...flat(sets.component)]) {
      for (const m of JSON.stringify(t.$value).matchAll(/\{([^}]+)\}/g)) { refs++; if (!known.has(m[1])) throw new Error(`${b}/${mode}: ${name} references missing {${m[1]}}`); }
    }
  }
  for (const [n, s] of Object.entries(sets)) writeFileSync(`${out}${n}.json`, JSON.stringify(s, null, 2) + '\n');
  writeFileSync(`${out}$metadata.json`, JSON.stringify({ tokenSetOrder: ['core', 'semantic-dark', 'semantic-light', 'component'] }, null, 2) + '\n');
  writeFileSync(`${out}$themes.json`, JSON.stringify([
    { id: `${b}-dark`, name: 'Dark', selectedTokenSets: { core: 'source', 'semantic-dark': 'enabled', component: 'enabled' } },
    { id: `${b}-light`, name: 'Light', selectedTokenSets: { core: 'source', 'semantic-light': 'enabled', component: 'enabled' } },
  ], null, 2) + '\n');
  writeFileSync(`${out}README.md`, `# ${b} for Figma (Tokens Studio)\n\n1. Install the Tokens Studio for Figma plugin.\n2. Settings → Token format → **W3C DTCG** (on).\n3. Sync → Add new → **Local file/folder** (or paste this folder from your repo via GitHub sync), choose this folder.\n4. Themes: **Dark** and **Light**. Apply "Styles & variables → Create variables" to turn them into Figma variables with two modes.\n\nStatus: structure and every reference are checked by \`npm run figma\`. **Not imported into Figma by us** (no Figma access here).\n\nWeb-only tokens (z-index, breakpoints, shadows with rings) are omitted or may need manual styles. Fonts: install Doto, Inter, Space Mono in Figma.\n`);
  console.log(`figma ${b}: ${Object.keys(sets).length} sets, ${refs} references resolve`);
}
