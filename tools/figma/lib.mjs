// Shared helpers for the Figma export: load a brand's DTCG sources, flatten, resolve references.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

// Source files grouped into the sets used by both exports.
export function loadBrand(brand) {
  const cfg = readJson(`brands/${brand}/brand.config.json`);
  const core = readdirSync('tokens/core').filter((f) => f.endsWith('.json')).sort().map((f) => readJson(`tokens/core/${f}`));
  const sets = {
    core: core.reduce((a, d) => deepMerge(a, d), {}),
    primitives: readJson(`brands/${brand}/primitives.json`),
    brand: readJson(`brands/${brand}/brand.json`),
    // Same fallback as build.mjs: component tokens a brand does not define come from the template.
    component: brand === '_template' ? readJson(`brands/${brand}/component.json`) : deepMerge(readJson('brands/_template/component.json'), readJson(`brands/${brand}/component.json`)),
  };
  // Chart colours live in their own file per mode; they belong to the same themed set.
  for (const mode of cfg.modes) {
    const chart = `brands/${brand}/chart.${mode}.json`;
    sets[`semantic/${mode}`] = deepMerge(readJson(`brands/${brand}/semantic.${mode}.json`), existsSync(chart) ? readJson(chart) : {});
  }
  return { cfg, sets };
}

function deepMerge(a, b) {
  for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] ? deepMerge(a[k], v) : v;
  return a;
}

// Flatten DTCG: inherits group $type. Returns [{ path:[..], type, value, description, set }].
export function flatten(obj, set, path = [], inherited) {
  const out = [];
  const type = obj.$type ?? inherited;
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('$') || !v || typeof v !== 'object') continue;
    if ('$value' in v) out.push({ path: [...path, k], type: v.$type ?? type, value: v.$value, description: v.$description, set });
    else out.push(...flatten(v, set, [...path, k], type));
  }
  return out;
}

export const REF = /^\{([^{}]+)\}$/;
export const id = (path) => path.join('.');

// Token index for one mode: core + primitives + brand + semantic/<mode> + component.
export function indexFor(sets, mode) {
  const names = ['core', 'primitives', 'brand', `semantic/${mode}`, 'component'];
  const map = new Map();
  for (const s of names) for (const t of flatten(sets[s], s)) map.set(id(t.path), t);
  return map;
}

export function resolve(map, value, seen = []) {
  if (typeof value !== 'string') return value;
  const m = value.match(REF);
  if (!m) return value;
  if (seen.includes(m[1])) throw new Error(`Circular reference: ${[...seen, m[1]].join(' -> ')}`);
  const t = map.get(m[1]);
  if (!t) throw new Error(`Unresolved reference {${m[1]}}`);
  return resolve(map, t.value, [...seen, m[1]]);
}

// The token a reference chain ends on (for its type).
export function target(map, value) {
  let t; let v = value;
  for (let m; typeof v === 'string' && (m = v.match(REF)); v = t.value) t = map.get(m[1]);
  return t;
}

// '#RGB', '#RRGGBB', '#RRGGBBAA', 'rgba(r,g,b,a)' -> { r,g,b (0-255), a (0-1) }
export function parseColor(s) {
  s = String(s).trim();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = [...h].map((c) => c + c).join('');
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? Math.round((n(6) / 255) * 1000) / 1000 : 1 };
  }
  m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  throw new Error(`Unsupported colour: ${s}`);
}
const hx = (n) => n.toString(16).padStart(2, '0').toUpperCase();
export const toHex6 = ({ r, g, b }) => `#${hx(r)}${hx(g)}${hx(b)}`;
export const toHex8 = (c) => (c.a === 1 ? toHex6(c) : toHex6(c) + hx(Math.round(c.a * 255)));

export const px = (v) => { const m = String(v).match(/^(-?[\d.]+)px$/); if (!m) throw new Error(`Expected px dimension, got ${v}`); return +m[1]; };
export const ms = (v) => { const m = String(v).match(/^([\d.]+)(ms|s)$/); if (!m) throw new Error(`Expected duration, got ${v}`); return m[2] === 's' ? +m[1] * 1000 : +m[1]; };
export const firstFamily = (v) => (Array.isArray(v) ? v[0] : String(v).split(',')[0].replace(/["']/g, '').trim());

// CSS box-shadow string -> list of { x, y, blur, spread, color(hex8), inset }
export function parseShadow(s) {
  if (s === 'none') return [];
  return s.split(/,(?![^(]*\))/).map((part) => {
    const inset = /\binset\b/.test(part);
    const color = part.match(/(#[0-9a-f]{3,8}|rgba?\([^)]*\))/i)[0];
    const nums = part.replace(color, '').replace('inset', '').trim().split(/\s+/).map((n) => (n === '0' ? 0 : px(n)));
    const [x, y, blur = 0, spread = 0] = nums;
    return { x, y, blur, spread, color: toHex8(parseColor(color)), inset };
  });
}

export const brands = (only) => readdirSync('brands').filter((b) => !b.startsWith('_') && (!only || b === only));
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
