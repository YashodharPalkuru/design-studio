// Validates dist/<brand>/figma/ against the documented formats and checks that every
// exported value equals what Style Dictionary resolves from the source tokens.
// Run from the repo root: npm run figma:check   (needs: npm ci --prefix tools/figma)
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import StyleDictionary from 'style-dictionary';
import { register, permutateThemes, transformFontWeight } from '@tokens-studio/sd-transforms';
import { TokenTypes, TokenSetStatus } from '@tokens-studio/types';
import { loadBrand, flatten, id, REF, parseColor, toHex6, toHex8, px, ms, firstFamily, parseShadow, brands } from './lib.mjs';

const require = createRequire(import.meta.url);
register(StyleDictionary);
const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

// Figma VariableScope union, read from Figma's own typings.
const typings = readFileSync(require.resolve('@figma/plugin-typings/plugin-api.d.ts'), 'utf8');
const SCOPES = new Set([...typings.match(/type VariableScope =([\s\S]*?)\n(?!\s*\|)/)[1].matchAll(/'([A-Z_]+)'/g)].map((m) => m[1]));
if (SCOPES.size < 10) throw new Error('Could not read VariableScope from @figma/plugin-typings');

// Figma help "Modes for variables" import table: DTCG type -> Figma type.
const FIGMA_TYPES = new Set(['color', 'dimension', 'fontFamily', 'duration', 'number', 'string']);
const NAME_OK = (k) => !k.startsWith('$') && !/[{}.]/.test(k); // DTCG 2025.10 §5 / §6

// Expected values: Style Dictionary resolving the original sources for one mode.
async function expected(brand, mode) {
  const sd = new StyleDictionary({ log: { verbosity: 'silent', warnings: 'disabled' }, include: brand === '_template' ? [] : ['brands/_template/component.json'],
    source: ['tokens/core/*.json', `brands/${brand}/primitives.json`, `brands/${brand}/brand.json`, `brands/${brand}/semantic.${mode}.json`, `brands/${brand}/chart.${mode}.json`, `brands/${brand}/component.json`],
    platforms: { x: { transforms: [] } } });
  return flatMap(await sd.exportPlatform('x'));
}
// Tokens Studio: SD + @tokens-studio/sd-transforms preprocessor, on the sets a theme selects.
async function viaTokensStudio(ts, sets) {
  const tokens = {};
  for (const s of sets) merge(tokens, structuredClone(ts[s]));
  const sd = new StyleDictionary({ log: { verbosity: 'silent', warnings: 'disabled' }, tokens, preprocessors: ['tokens-studio'], platforms: { x: { transforms: [] } } });
  return flatMap(await sd.exportPlatform('x'));
}
function merge(a, b) { for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' ? merge(a[k], v) : v; return a; }
function flatMap(obj, path = [], out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    if (!v || typeof v !== 'object' || k.startsWith('$')) continue;
    if ('$value' in v || ('value' in v && 'type' in v)) out.set([...path, k].join('.'), { value: v.$value ?? v.value, type: v.$type ?? v.type });
    else flatMap(v, [...path, k], out);
  }
  return out;
}

const same = (type, got, want) => {
  switch (type) {
    case 'color': return toHex8(parseColor(got)) === toHex8(parseColor(want));
    case 'dimension': return px(got) === px(want);
    case 'duration': return ms(got) === ms(want);
    case 'fontFamily': return firstFamily(got) === firstFamily(want);
    case 'fontWeight': return Number(transformFontWeight({ value: got, type: 'fontWeights' })) === Number(want);
    case 'number': return Number(got) === Number(want);
    case 'cubicBezier': return got === `cubic-bezier(${want.join(', ')})`;
    case 'shadow': {
      // the tokens-studio preprocessor renames x/y to DTCG offsetX/offsetY
      const g = (Array.isArray(got) ? got : [got]).map((s) => ({ ...s, x: s.x ?? s.offsetX, y: s.y ?? s.offsetY, color: toHex8(parseColor(s.color)) }));
      const w = parseShadow(want);
      const norm = (l) => JSON.stringify(l.filter((s) => s.color !== '#00000000').map(({ x, y, blur, spread, color }) => [x, y, blur, spread, color]));
      return norm(g) === norm(w);
    }
    default: return JSON.stringify(got) === JSON.stringify(want);
  }
};

// ---------- Figma native ----------
function walkFigma(doc, where, path = [], out = new Map()) {
  for (const [k, v] of Object.entries(doc)) {
    if (!NAME_OK(k)) fail(where, `invalid name "${k}" at ${path.join('.')}`);
    if (v && typeof v === 'object' && '$value' in v) out.set([...path, k].join('.'), v);
    else if (v && typeof v === 'object') walkFigma(v, where, [...path, k], out);
    else fail(where, `stray value at ${[...path, k].join('.')}`);
  }
  return out;
}
function checkFigmaLeaf(where, name, t) {
  if (!FIGMA_TYPES.has(t.$type)) return fail(where, `${name}: $type ${t.$type} not importable`);
  const extra = Object.keys(t).filter((k) => !['$type', '$value', '$description', '$extensions'].includes(k));
  if (extra.length) fail(where, `${name}: unknown keys ${extra}`);
  const v = t.$value;
  if (typeof v === 'string' && REF.test(v)) return;
  switch (t.$type) {
    case 'color': {
      const ok = v && v.colorSpace === 'srgb' && Array.isArray(v.components) && v.components.length === 3 && v.components.every((c) => c >= 0 && c <= 1)
        && (v.alpha === undefined || (v.alpha >= 0 && v.alpha <= 1)) && /^#[0-9A-F]{6}$/i.test(v.hex ?? '#000000');
      if (!ok) return fail(where, `${name}: bad colour ${JSON.stringify(v)}`);
      const h = toHex6({ r: Math.round(v.components[0] * 255), g: Math.round(v.components[1] * 255), b: Math.round(v.components[2] * 255) });
      if (v.hex && h !== v.hex.toUpperCase()) fail(where, `${name}: hex ${v.hex} != components ${h}`);
      break;
    }
    case 'dimension': if (!(v && typeof v.value === 'number' && v.unit === 'px' && Object.keys(v).length === 2)) fail(where, `${name}: dimension must be {value, unit:"px"}`); break;
    case 'duration': if (!(v && typeof v.value === 'number' && v.unit === 's' && Object.keys(v).length === 2)) fail(where, `${name}: duration must be {value, unit:"s"}`); break;
    case 'fontFamily': case 'string': if (typeof v !== 'string') fail(where, `${name}: must be one string (Figma: arrays unsupported)`); break;
    case 'number': if (typeof v !== 'number' || !Number.isFinite(v)) fail(where, `${name}: not a number`); break;
  }
  const sc = t.$extensions?.['com.figma.scopes'];
  if (sc) for (const s of sc) if (!SCOPES.has(s)) fail(where, `${name}: unknown scope ${s}`);
}
// Resolve a Figma leaf to a comparable plain value.
function figmaPlain(t, fileMap, where, seen = []) {
  const v = t.$value;
  const m = typeof v === 'string' && v.match(REF);
  if (m) {
    const tgt = fileMap.get(m[1]);
    if (!tgt) { fail(where, `unresolved {${m[1]}}`); return undefined; }
    if (tgt.$type !== t.$type) fail(where, `{${m[1]}} type ${tgt.$type} != ${t.$type}`);
    if (seen.includes(m[1])) { fail(where, `circular ${seen}`); return undefined; }
    return figmaPlain(tgt, fileMap, where, [...seen, m[1]]);
  }
  switch (t.$type) {
    case 'color': return toHex8({ r: Math.round(v.components[0] * 255), g: Math.round(v.components[1] * 255), b: Math.round(v.components[2] * 255), a: v.alpha ?? 1 });
    case 'dimension': return `${v.value}px`;
    case 'duration': return `${Math.round(v.value * 1000)}ms`;
    default: return v;
  }
}

async function checkBrand(brand) {
  const { cfg, sets } = loadBrand(brand);
  const dir = `dist/${brand}/figma/`;
  if (!existsSync(dir)) return fail(dir, 'missing: run npm run figma');
  const prim = `${cfg.name} Primitives`, theme = `${cfg.name} Theme`;
  const files = { [prim]: { value: readJson(`${dir}variables/primitives.value.tokens.json`) }, [theme]: {} };
  for (const mode of cfg.modes) files[theme][mode] = readJson(`${dir}variables/theme.${mode}.tokens.json`);
  const maps = {};
  for (const [coll, modes] of Object.entries(files)) {
    maps[coll] = {};
    for (const [mode, doc] of Object.entries(modes)) {
      const where = `${coll}/${mode}`;
      const map = (maps[coll][mode] = walkFigma(doc, where));
      const seen = new Set();
      for (const [name, t] of map) {
        checkFigmaLeaf(where, name, t);
        const slash = name.replace(/\./g, '/').toLowerCase();
        if (seen.has(slash)) fail(where, `duplicate variable name ${slash}`); seen.add(slash);
      }
    }
    // Figma creates a variable only if it is in every mode file with the same $type.
    const [first, ...rest] = Object.values(maps[coll]);
    for (const other of rest) {
      for (const [n, t] of first) if (other.get(n)?.$type !== t.$type) fail(coll, `${n} missing or retyped in another mode`);
      if (other.size !== first.size) fail(coll, 'mode files differ in size');
    }
  }
  const aliasMode = (coll, mode) => maps[coll][mode] ?? maps[coll].value;
  for (const mode of cfg.modes) {
    const want = await expected(brand, mode);
    const exported = new Set();
    for (const coll of [prim, theme]) {
      const map = aliasMode(coll, mode); const where = `${coll}/${mode}`;
      for (const [name, t] of map) {
        exported.add(name);
        const ad = t.$extensions?.['com.figma.aliasData'];
        if (ad) {
          if (!maps[ad.targetVariableSetName]) fail(where, `${name}: alias to unknown collection ${ad.targetVariableSetName}`);
          else if (ad.targetVariableSetName === coll) fail(where, `${name}: same-collection alias should use {curly} syntax`);
          else {
            const tgt = aliasMode(ad.targetVariableSetName, mode).get(ad.targetVariableName.replace(/\//g, '.'));
            if (!tgt) fail(where, `${name}: alias target ${ad.targetVariableName} not found`);
            else if (tgt.$type !== t.$type) fail(where, `${name}: alias target type ${tgt.$type} != ${t.$type}`);
            else if (JSON.stringify(figmaPlain(tgt, aliasMode(ad.targetVariableSetName, mode), where)) !== JSON.stringify(figmaPlain(t, map, where)))
              fail(where, `${name}: value differs from alias target ${ad.targetVariableName}`);
          }
        }
        const w = want.get(name);
        if (!w) { fail(where, `${name}: not in sources`); continue; }
        const got = figmaPlain(t, map, where);
        if (got !== undefined && !same(w.type, got, w.value)) fail(where, `${name}: ${JSON.stringify(got)} != source ${JSON.stringify(w.value)}`);
      }
    }
    for (const [name, w] of want) if (!['shadow', 'cubicBezier'].includes(w.type) && !exported.has(name)) fail(`figma/${mode}`, `${name} not exported`);
  }

  // ---------- Tokens Studio ----------
  const ts = readJson(`${dir}tokens-studio.json`);
  const where = 'tokens-studio.json';
  const setNames = Object.keys(ts).filter((k) => !k.startsWith('$'));
  const order = ts.$metadata?.tokenSetOrder;
  if (JSON.stringify(order) !== JSON.stringify(setNames)) fail(where, '$metadata.tokenSetOrder must list every set in file order');
  const types = new Set(Object.values(TokenTypes));
  for (const s of setNames) for (const [n, t] of flatMap(ts[s])) {
    if (!types.has(t.type)) fail(where, `${s}:${n} type ${t.type} not a Tokens Studio type`);
  }
  if (!Array.isArray(ts.$themes) || !ts.$themes.length) fail(where, '$themes missing');
  const statuses = new Set(Object.values(TokenSetStatus));
  const ids = new Set();
  for (const th of ts.$themes ?? []) {
    if (typeof th.id !== 'string' || typeof th.name !== 'string' || (th.group !== undefined && typeof th.group !== 'string')) fail(where, `theme ${th.name}: id/name/group must be strings`);
    if (ids.has(th.id)) fail(where, `theme id ${th.id} repeated`); ids.add(th.id);
    for (const [s, st] of Object.entries(th.selectedTokenSets ?? {})) {
      if (!setNames.includes(s)) fail(where, `theme ${th.name}: unknown set ${s}`);
      if (!statuses.has(st)) fail(where, `theme ${th.name}: bad status ${st}`);
    }
  }
  // Official helper: every theme combination, then resolve with Style Dictionary.
  const perms = permutateThemes(ts.$themes);
  for (const mode of cfg.modes) {
    const combo = Object.entries(perms).find(([k]) => k.toLowerCase().split('-').includes(mode));
    if (!combo) { fail(where, `no theme combination for ${mode}`); continue; }
    let got;
    try { got = await viaTokensStudio(ts, combo[1]); } catch (e) { fail(where, `${combo[0]}: ${e.message}`); continue; }
    const want = await expected(brand, mode);
    for (const [name, w] of want) {
      const g = got.get(name);
      if (!g) fail(where, `${combo[0]}: ${name} missing`);
      else if (!same(w.type, g.value, w.value)) fail(where, `${combo[0]}: ${name} ${JSON.stringify(g.value)} != source ${JSON.stringify(w.value)}`);
    }
    for (const [name, g] of got) if (name.startsWith('typography.') && g.type !== 'typography') fail(where, `${name} not typography`);
  }
  console.log(`figma:check ${brand}: ${[...Object.values(maps[prim])][0].size + [...Object.values(maps[theme])][0].size} variables x modes, ${setNames.length} Tokens Studio sets, ${ts.$themes.length} themes`);
}

for (const b of brands(process.argv[2])) await checkBrand(b);
if (errors.length) { console.error(errors.map((e) => `✗ ${e}`).join('\n')); console.error(`${errors.length} problem(s)`); process.exit(1); }
console.log('figma:check ok');
