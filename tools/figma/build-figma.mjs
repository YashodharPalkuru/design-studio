// Figma export: every brand -> dist/<brand>/figma/
//   variables/*.tokens.json   Figma native variable import (DTCG 2025.10, one file per mode)
//   tokens-studio.json        Tokens Studio for Figma (single file, sets + $themes + $metadata)
//   REFERENCE.md              Text styles, effect styles and component tokens with resolved values
// Usage: npm run figma            (all brands)
//        npm run figma -- monodot (one brand)
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadBrand, flatten, indexFor, resolve, target, id, REF, parseColor, toHex6, toHex8, px, ms, firstFamily, parseShadow, brands, cap } from './lib.mjs';

const FIGMA_SKIP = new Set(['shadow', 'cubicBezier']); // no Figma variable type
const WEIGHT_NAMES = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };
const last = (t) => t.path[t.path.length - 1];
const r6 = (n) => Math.round(n * 1e6) / 1e6;

// ---------- Figma native (DTCG 2025.10 + com.figma extensions) ----------
function figmaColor(v) {
  const c = parseColor(v);
  return { colorSpace: 'srgb', components: [c.r, c.g, c.b].map((n) => r6(n / 255)), alpha: c.a, hex: toHex6(c) };
}
function figmaType(t) { return t.type === 'fontWeight' ? 'number' : t.type; }
function figmaValue(t, raw) {
  switch (t.type) {
    case 'color': return figmaColor(raw);
    case 'dimension': return { value: px(raw), unit: 'px' };
    case 'duration': return { value: ms(raw) / 1000, unit: 's' };
    case 'fontFamily': return firstFamily(raw);
    case 'fontWeight': case 'number': return Number(raw);
    default: throw new Error(`No Figma mapping for ${t.type} (${id(t.path)})`);
  }
}
// Where the variable shows up in Figma's pickers. Colours keep the default (all scopes).
function figmaScopes(t) {
  const p = id(t.path); const l = last(t);
  if (t.type === 'fontFamily') return ['FONT_FAMILY'];
  if (t.type === 'fontWeight') return ['FONT_WEIGHT'];
  if (t.type === 'duration' || ['breakpoint', 'z'].includes(t.path[0])) return []; // code-only: hidden from pickers
  if (t.type === 'number') return t.path[0] === 'opacity' ? ['OPACITY'] : undefined;
  if (t.type !== 'dimension') return undefined;
  if (l.startsWith('font-size')) return ['FONT_SIZE'];
  if (l.startsWith('line-height')) return ['LINE_HEIGHT'];
  if (l === 'letter-spacing') return ['LETTER_SPACING'];
  if (p.startsWith('radius.') || l.includes('radius')) return ['CORNER_RADIUS'];
  if (p === 'component.focus-ring.width') return ['STROKE_FLOAT'];
  if (t.path[0] === 'space' || /padding|gap|offset/.test(l)) return ['GAP'];
  return ['WIDTH_HEIGHT'];
}
function setPath(obj, path, leaf) {
  let o = obj;
  path.slice(0, -1).forEach((k) => (o = o[k] ??= {}));
  o[path[path.length - 1]] = leaf;
}

function figmaFiles(brand, cfg, sets) {
  const prim = `${cfg.name} Primitives`, theme = `${cfg.name} Theme`;
  const collectionOf = (set) => (['core', 'primitives', 'brand'].includes(set) ? prim : theme);
  const skipped = [];
  const build = (setNames, map, coll) => {
    const doc = {};
    for (const s of setNames) for (const t of flatten(sets[s], s)) {
      if (FIGMA_SKIP.has(t.type)) { skipped.push(`${id(t.path)} (${t.type})`); continue; }
      const leaf = { $type: figmaType(t) };
      const m = typeof t.value === 'string' && t.value.match(REF);
      const ext = {};
      if (m) {
        const tgt = map.get(m[1]);
        if (collectionOf(tgt.set) === coll) leaf.$value = t.value; // same collection: DTCG alias
        else {
          leaf.$value = figmaValue(t, resolve(map, t.value));
          ext['com.figma.aliasData'] = { targetVariableSetName: collectionOf(tgt.set), targetVariableName: m[1].replace(/\./g, '/') };
        }
      } else leaf.$value = figmaValue(t, t.value);
      const sc = figmaScopes(t);
      if (sc) ext['com.figma.scopes'] = sc;
      if (t.description) leaf.$description = t.description;
      if (t.type === 'fontFamily' && Array.isArray(t.value)) leaf.$description = `${t.description ? t.description + ' ' : ''}Stack: ${t.value.join(', ')}.`;
      if (Object.keys(ext).length) leaf.$extensions = ext;
      setPath(doc, t.path, leaf);
    }
    return doc;
  };
  const files = {};
  const anyMode = cfg.modes[0];
  files[`primitives.value.tokens.json`] = build(['core', 'primitives', 'brand'], indexFor(sets, anyMode), prim);
  for (const mode of cfg.modes) files[`theme.${mode}.tokens.json`] = build([`semantic/${mode}`, 'component'], indexFor(sets, mode), theme);
  return { files, collections: { primitives: prim, theme }, skipped: [...new Set(skipped)] };
}

// ---------- Tokens Studio (legacy value/type format, single file) ----------
function tsType(t) {
  const l = last(t); const p = id(t.path);
  switch (t.type) {
    case 'color': return 'color';
    case 'fontFamily': return 'fontFamilies';
    case 'fontWeight': return 'fontWeights';
    case 'shadow': return 'boxShadow';
    case 'cubicBezier': case 'duration': return 'other';
    case 'number': return t.path[0] === 'opacity' ? 'opacity' : 'number';
    case 'dimension':
      if (l.startsWith('font-size')) return 'fontSizes';
      if (l.startsWith('line-height')) return 'lineHeights';
      if (l === 'letter-spacing') return 'letterSpacing';
      if (p.startsWith('radius.') || l.includes('radius')) return 'borderRadius';
      if (p === 'component.focus-ring.width') return 'borderWidth';
      if (t.path[0] === 'space' || /padding|gap|offset/.test(l)) return 'spacing';
      return 'sizing';
    default: throw new Error(`No Tokens Studio type for ${t.type}`);
  }
}
function tsValue(t) {
  const v = t.value;
  if (typeof v === 'string' && REF.test(v)) return v;
  switch (t.type) {
    case 'fontFamily': return firstFamily(v);
    case 'fontWeight': return WEIGHT_NAMES[v] ?? String(v);
    case 'cubicBezier': return `cubic-bezier(${v.join(', ')})`;
    case 'shadow': {
      const list = parseShadow(v);
      const items = (list.length ? list : [{ x: 0, y: 0, blur: 0, spread: 0, color: '#00000000', inset: false }])
        .map(({ inset, ...s }) => ({ ...s, type: inset ? 'innerShadow' : 'dropShadow' }));
      return items.length === 1 ? items[0] : items;
    }
    default: return v;
  }
}
function tokensStudio(brand, cfg, sets, collections) {
  const out = {};
  for (const [name, src] of Object.entries(sets)) {
    const doc = {};
    for (const t of flatten(src, name)) {
      const leaf = { value: tsValue(t), type: tsType(t) };
      let d = t.description;
      if (t.type === 'fontFamily' && Array.isArray(t.value)) d = `${d ? d + ' ' : ''}Stack: ${t.value.join(', ')}.`;
      if (d) leaf.description = d;
      setPath(doc, t.path, leaf);
    }
    out[name] = doc;
  }
  // Typography composites -> Figma text styles
  out.typography = { typography: {} };
  for (const [style, g] of Object.entries(sets.brand.type ?? {})) {
    const comp = (suffix) => ({
      type: 'typography',
      value: { fontFamily: `{type.${style}.font-family}`, fontWeight: `{type.${style}.font-weight}`, fontSize: `{type.${style}.font-size${suffix}}`,
        lineHeight: `{type.${style}.line-height${suffix}}`, letterSpacing: `{type.${style}.letter-spacing}` },
    });
    out.typography.typography[style] = comp('');
    if (g['font-size-compact']) out.typography.typography[`${style}-compact`] = { ...comp('-compact'), description: 'Below 600px / phones.' };
  }
  const order = ['core', 'primitives', 'brand', 'typography', ...cfg.modes.map((m) => `semantic/${m}`), 'component'];
  const base = { core: 'enabled', primitives: 'enabled', brand: 'enabled', typography: 'enabled' };
  out.$themes = [
    { id: `${brand}-primitives-value`, name: 'Value', group: collections.primitives, selectedTokenSets: base },
    ...cfg.modes.map((mode) => ({
      id: `${brand}-theme-${mode}`, name: cap(mode), group: collections.theme,
      selectedTokenSets: { core: 'source', primitives: 'source', brand: 'source', [`semantic/${mode}`]: 'enabled', component: 'enabled' },
    })),
  ];
  out.$metadata = { tokenSetOrder: order };
  // keep key order = tokenSetOrder
  return Object.fromEntries([...order.map((k) => [k, out[k]]), ['$themes', out.$themes], ['$metadata', out.$metadata]]);
}

// ---------- Reference sheet ----------
function reference(brand, cfg, sets, collections, skipped) {
  const maps = Object.fromEntries(cfg.modes.map((m) => [m, indexFor(sets, m)]));
  const m0 = maps[cfg.modes[0]];
  const fmt = (t, v) => (t.type === 'color' ? toHex8(parseColor(v)) : Array.isArray(v) ? v.join(', ') : String(v));
  const L = [];
  L.push(`# ${cfg.name}: Figma reference`, '', `Generated by \`npm run figma\`. Do not edit. Guide: [docs/figma/README.md](../../../docs/figma/README.md).`, '');
  L.push('## Collections', '', '| Collection | Modes | Sets | File(s) |', '|---|---|---|---|');
  L.push(`| ${collections.primitives} | Value | core, primitives, brand | \`variables/primitives.value.tokens.json\` |`);
  L.push(`| ${collections.theme} | ${cfg.modes.map(cap).join(', ')} | semantic, component | ${cfg.modes.map((m) => `\`variables/theme.${m}.tokens.json\``).join(', ')} |`, '');
  L.push('## Text styles', '', 'Figma native import cannot create text styles. Create these by hand and bind each field to the variable in brackets (Tokens Studio creates them for you).', '');
  L.push('| Style | Family | Weight | Size / line | Tracking | Compact size / line |', '|---|---|---|---|---|---|');
  for (const [s, g] of Object.entries(sets.brand.type ?? {})) {
    const r = (k) => resolve(m0, g[k]?.$value);
    const compact = g['font-size-compact'] ? `${r('font-size-compact')} / ${r('line-height-compact')}` : '—';
    L.push(`| ${s} | ${firstFamily(r('font-family'))} | ${r('font-weight')} (${WEIGHT_NAMES[r('font-weight')]}) | ${r('font-size')} / ${r('line-height')} | ${r('letter-spacing')} | ${compact} |`);
  }
  L.push('', 'Labels and captions (Space Mono) are UPPERCASE in code: set Text case = Upper in the style.', '');
  L.push('## Effect styles (shadows)', '', 'Not a Figma variable type. Create effect styles with these names (one set per mode, e.g. `Dark/shadow/1`), or let Tokens Studio create them.', '');
  L.push(`| Token | ${cfg.modes.map(cap).join(' | ')} |`, `|---|${cfg.modes.map(() => '---').join('|')}|`);
  for (const t of flatten(sets[`semantic/${cfg.modes[0]}`], 's').filter((t) => t.type === 'shadow'))
    L.push(`| ${t.path.join('/')} | ${cfg.modes.map((m) => '`' + maps[m].get(id(t.path)).value + '`').join(' | ')} |`);
  L.push('', '## Semantic colours', '', `| Variable | ${cfg.modes.map((m) => `${cap(m)} (alias → value)`).join(' | ')} |`, `|---|${cfg.modes.map(() => '---').join('|')}|`);
  for (const t of flatten(sets[`semantic/${cfg.modes[0]}`], 's').filter((t) => t.type === 'color'))
    L.push(`| ${t.path.join('/')} | ${cfg.modes.map((m) => { const v = maps[m].get(id(t.path)).value; return `${REF.test(v) ? v.slice(1, -1).replace(/\./g, '/') + ' → ' : ''}${fmt(t, resolve(maps[m], v))}`; }).join(' | ')} |`);
  L.push('', '## Component tokens', '', `| Variable | Alias | ${cfg.modes.map(cap).join(' | ')} |`, `|---|---|${cfg.modes.map(() => '---').join('|')}|`);
  for (const t of flatten(sets.component, 'component')) {
    const tt = REF.test(t.value) ? target(m0, t.value) : t;
    L.push(`| ${t.path.join('/')} | ${REF.test(t.value) ? t.value.slice(1, -1).replace(/\./g, '/') : '—'} | ${cfg.modes.map((m) => fmt(tt, resolve(maps[m], t.value))).join(' | ')} |`);
  }
  L.push('', '## Not exported as variables', '', ...(skipped.length ? skipped.map((s) => `- ${s}`) : ['- none']), '');
  return L.join('\n');
}

const only = process.argv[2];
for (const brand of brands(only)) {
  const { cfg, sets } = loadBrand(brand);
  const out = `dist/${brand}/figma/`;
  mkdirSync(out + 'variables', { recursive: true });
  const { files, collections, skipped } = figmaFiles(brand, cfg, sets);
  for (const [name, doc] of Object.entries(files)) writeFileSync(out + 'variables/' + name, JSON.stringify(doc, null, 2) + '\n');
  writeFileSync(out + 'tokens-studio.json', JSON.stringify(tokensStudio(brand, cfg, sets, collections), null, 2) + '\n');
  writeFileSync(out + 'REFERENCE.md', reference(brand, cfg, sets, collections, skipped));
  console.log(`figma ${brand}: ${Object.keys(files).length} variable files, tokens-studio.json, REFERENCE.md`);
}
