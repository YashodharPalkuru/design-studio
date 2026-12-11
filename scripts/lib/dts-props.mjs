// Reads component props from the hand-written .d.ts files of packages/react.
// Used by the docs site (props tables, playground controls) and the Figma library spec
// (variant properties), so both stay in step with the code.
import { readFileSync } from 'node:fs';

// Subset of DOM attributes worth a control or a row in the props table.
const HTML_ATTRS = {
  ButtonHTMLAttributes: [['disabled', 'boolean'], ['onClick', '() => void']],
  InputHTMLAttributes: [['placeholder', 'string'], ['disabled', 'boolean'], ['required', 'boolean'], ['defaultValue', 'string']],
  TextareaHTMLAttributes: [['placeholder', 'string'], ['disabled', 'boolean'], ['rows', 'number'], ['maxLength', 'number']],
  SelectHTMLAttributes: [['disabled', 'boolean']],
  AnchorHTMLAttributes: [['href', 'string'], ['target', 'string']],
  HTMLAttributes: [],
};

// Components whose native attributes differ from the generic list above (a checkbox has no placeholder).
const NATIVE_FOR = {
  Checkbox: [['checked', 'boolean'], ['defaultChecked', 'boolean'], ['disabled', 'boolean'], ['onChange', '(e: React.ChangeEvent<HTMLInputElement>) => void']],
};

/** Scan from `start` (an opening bracket) to its match; returns the index after it. */
function matchBracket(s, start) {
  const open = s[start], close = { '(': ')', '{': '}', '<': '>', '[': ']' }[open];
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (c === "'" || c === '"') { i = s.indexOf(c, i + 1); continue; }
    if (s.startsWith('/*', i)) { i = s.indexOf('*/', i) + 1; continue; }
    if (c === '=' && s[i + 1] === '>') { i++; continue; }
    if (c === open) depth++;
    else if (c === close && --depth === 0) return i + 1;
  }
  throw new Error('unbalanced ' + open);
}

/** Split at top-level occurrences of `sep` (outside brackets, strings and comments). */
function splitTop(s, sep) {
  const out = []; let depth = 0, last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'" || c === '"') { i = s.indexOf(c, i + 1); continue; }
    if (s.startsWith('/*', i)) { i = s.indexOf('*/', i) + 1; continue; }
    if (c === '=' && s[i + 1] === '>') { i++; continue; }
    if ('({<['.includes(c)) depth++;
    else if (')}>]'.includes(c)) depth--;
    else if (depth === 0 && c === sep) { out.push(s.slice(last, i)); last = i + 1; }
  }
  out.push(s.slice(last));
  return out.map((x) => x.trim()).filter(Boolean);
}

function aliases(src) {
  const map = {};
  for (const m of src.matchAll(/^(?:export )?type (\w+)(<[^=]*>)? = /gm)) {
    let i = m.index + m[0].length, depth = 0, j = i;
    for (; j < src.length; j++) {
      const c = src[j];
      if (c === "'") { j = src.indexOf("'", j + 1); continue; }
      if (src.startsWith('/*', j)) { j = src.indexOf('*/', j) + 1; continue; }
      if (c === '=' && src[j + 1] === '>') { j++; continue; }
      if ('({<['.includes(c)) depth++; else if (')}>]'.includes(c)) depth--;
      else if (c === ';' && depth === 0) break;
    }
    map[m[1]] = src.slice(i, j).trim();
  }
  return map;
}

function members(body) {
  return splitTop(body.slice(1, -1), ';').flatMap((raw) => {
    const doc = (raw.match(/\/\*\*\s*([\s\S]*?)\s*\*\//) || [])[1];
    const s = raw.replace(/\/\*[\s\S]*?\*\//g, '').trim();
    const m = s.match(/^(\w+)(\?)?\s*:\s*([\s\S]+)$/);
    if (!m) return [];
    const deprecated = doc && /@deprecated/.test(doc);
    return [{ name: m[1], optional: !!m[2], type: m[3].replace(/\s+/g, ' ').trim(), doc: doc?.replace(/\s*\n\s*\*?\s*/g, ' ').trim(), deprecated }];
  });
}

function resolve(expr, al, omit = []) {
  const out = [];
  for (const part of splitTop(expr, '&')) {
    let m;
    if (part.startsWith('{')) out.push(...members(part));
    else if (part.startsWith('(') && part.endsWith(')') && matchBracket(part, 0) === part.length) {
      // Union of object types, e.g. Calendar's single vs range props: list each name once. Same name in
      // several branches → types joined with " | ", optional unless required in every branch.
      const branches = splitTop(part.slice(1, -1), '|').map((b) => resolve(b, al));
      const byName = new Map();
      for (const b of branches) for (const p of b) {
        const q = byName.get(p.name);
        if (!q) byName.set(p.name, { ...p, n: 1 });
        else { q.n++; if (!q.type.split(' | ').includes(p.type)) q.type += ' | ' + p.type; q.optional ||= p.optional; q.doc ||= p.doc; }
      }
      for (const q of byName.values()) { const { n, ...p } = q; if (/^(true \| false|false \| true)$/.test(p.type)) p.type = 'boolean'; out.push({ ...p, optional: p.optional || n < branches.length }); }
    }
    else if ((m = part.match(/^Omit<([\s\S]+)>$/))) {
      const [inner, keys] = splitTop(m[1], ',');
      out.push(...resolve(inner, al, [...omit, ...[...keys.matchAll(/'(\w+)'/g)].map((k) => k[1])]));
    } else if ((m = part.match(/^React\.(\w+)</))) out.push(...(HTML_ATTRS[m[1]] || []).map(([name, type]) => ({ name, optional: true, type, inherited: true })));
    // Dom<Props, Element>: the component's own props plus ref and HTML attributes (not listed, like HTMLAttributes).
    else if ((m = part.match(/^Dom<([\s\S]+)>$/))) out.push(...resolve(splitTop(m[1], ',')[0], al));
    else if ((m = part.match(/^(\w+)(<.*>)?$/)) && al[m[1]]) out.push(...resolve(al[m[1]], al));
  }
  const seen = new Set();
  return out.filter((p) => !omit.includes(p.name) && !seen.has(p.name) && seen.add(p.name));
}

/** Map a prop type to a playground control. */
export function controlFor(p, iconNames) {
  const t = p.type;
  const lits = [...t.matchAll(/'([^']*)'/g)].map((m) => m[1]);
  if (/^('[^']*'\s*\|\s*)*'[^']*'$/.test(t)) return { kind: 'select', options: lits };
  if (/^'auto' \| boolean$/.test(t)) return { kind: 'select', options: ['auto', 'true', 'false'] };
  if (t === 'boolean') return { kind: 'boolean' };
  if (t === 'string' || t === 'React.ReactNode') return { kind: 'text' };
  if (t === 'number' || t === 'Span' || /^number \| string$/.test(t)) return { kind: 'number' };
  if (/^\d+(\s*\|\s*\d+)+$/.test(t)) return { kind: 'select', options: t.split('|').map((x) => x.trim()) };
  if ((t === 'IconSource' || t === 'IconName') && iconNames) return { kind: 'select', options: ['', ...iconNames] };
  return null;
}

/** { Button: [{ name, optional, type, doc, inherited, deprecated }], ... } for every exported component. */
export function readComponentProps(files = ['packages/react/src/monodot.d.ts', 'packages/react/src/charts.d.ts']) {
  const result = {};
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const al = aliases(src);
    for (const m of src.matchAll(/^export declare function ([A-Z]\w*)(<[^(]*>)?\(/gm)) {
      const start = m.index + m[0].length - 1;
      const params = src.slice(start + 1, matchBracket(src, start) - 1).replace(/^p:\s*/, '');
      result[m[1]] = resolve(params, al);
      if (NATIVE_FOR[m[1]]) result[m[1]] = [...result[m[1]].filter((p) => !p.inherited), ...NATIVE_FOR[m[1]].map(([name, type]) => ({ name, optional: true, type, inherited: true }))];
    }
  }
  return result;
}

export function readIconNames(file = 'packages/react/src/monodot.d.ts') {
  const line = readFileSync(file, 'utf8').match(/^export type IconName = (.*);$/m)[1];
  return [...line.matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((n) => !/^(home|sliders|battery|more|alert|trash|edit|logout|linkedin|github)$/.test(n));
}
