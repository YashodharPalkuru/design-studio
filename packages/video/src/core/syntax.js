// Small, dependency-free highlighter for on-screen code. Not a parser: good enough for 5-20 line
// teaching snippets in JS/TS, Python, Java, SQL and shell. Token types map to theme.color.syntax.
const KW = {
  js: 'const let var function return if else for while do switch case break continue new class extends import from export default async await try catch finally throw typeof instanceof in of this null undefined true false yield static get set type interface enum implements as',
  py: 'def return if elif else for while in not and or is import from as class try except finally raise with lambda yield pass break continue None True False async await global nonlocal self',
  java: 'public private protected static final void class interface extends implements return if else for while do switch case break continue new try catch finally throw throws import package this super null true false var record enum abstract synchronized',
  sql: 'select from where join left right inner outer on group by order having limit offset insert into values update set delete create table index view as and or not null is in between like distinct union all case when then else end with returning primary key references',
  sh: 'if then else fi for do done while in case esac function return export local echo cd sudo npm npx git node python pip curl',
};
KW.ts = KW.js; KW.jsx = KW.js; KW.tsx = KW.js; KW.python = KW.py; KW.bash = KW.sh; KW.shell = KW.sh;
const TYPES = /^(?:[A-Z][A-Za-z0-9_]*|string|number|boolean|int|long|double|float|char|byte|short|str|dict|list|tuple|bool|varchar|integer|text|bigint|timestamp)$/;
const COMMENT = { js: [/^\/\/.*/, /^\/\*[\s\S]*?\*\//], py: [/^#.*/], java: [/^\/\/.*/, /^\/\*[\s\S]*?\*\//], sql: [/^--.*/], sh: [/^#.*/] };

const norm = (lang) => ({ ts: 'js', jsx: 'js', tsx: 'js', javascript: 'js', typescript: 'js', python: 'py', bash: 'sh', shell: 'sh', zsh: 'sh' }[lang] || lang || 'js');

/** Returns an array of lines; each line is an array of {text, type}. */
export function highlight(code, lang = 'js') {
  const l = norm(lang);
  const kw = new Set((KW[l] || KW.js).split(' '));
  const ci = l === 'sql';
  const comments = COMMENT[l] || COMMENT.js;
  const out = []; let line = []; let s = String(code).replace(/\t/g, '  ');
  const push = (text, type) => {
    const parts = text.split('\n');
    parts.forEach((p, i) => { if (i > 0) { out.push(line); line = []; } if (p) { const last = line[line.length - 1]; if (last && last.type === type) last.text += p; else line.push({ text: p, type }); } });
  };
  while (s.length) {
    let m;
    const c = comments.map((r) => s.match(r)).find(Boolean);
    if (c) { push(c[0], 'comment'); s = s.slice(c[0].length); continue; }
    if ((m = s.match(/^(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)/))) { push(m[0], 'string'); s = s.slice(m[0].length); continue; }
    if ((m = s.match(/^(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)\b/i))) { push(m[0], 'number'); s = s.slice(m[0].length); continue; }
    if ((m = s.match(/^[A-Za-z_$][\w$]*/))) {
      const w = m[0]; const rest = s.slice(w.length);
      const type = kw.has(ci ? w.toLowerCase() : w) ? 'keyword' : /^\s*\(/.test(rest) ? 'function' : TYPES.test(w) ? 'type' : 'plain';
      push(w, type); s = rest; continue;
    }
    if ((m = s.match(/^\s+/))) { push(m[0], 'plain'); s = s.slice(m[0].length); continue; }
    push(s[0], /[{}()[\];,.:=<>+\-*/%!&|?^~@]/.test(s[0]) ? 'punct' : 'plain'); s = s.slice(1);
  }
  out.push(line);
  return out;
}

/** Characters visible after n chars of type-on, as the same line/token structure. */
export function sliceLines(lines, n) {
  let left = n; const res = [];
  for (const line of lines) {
    if (left <= 0) break;
    const row = [];
    for (const tok of line) { if (left <= 0) break; const t = tok.text.slice(0, left); left -= t.length; row.push({ ...tok, text: t }); }
    res.push(row); left -= 1; // newline counts as one char
  }
  return res;
}
export const charCount = (lines) => lines.reduce((a, l) => a + l.reduce((b, t) => b + t.text.length, 0) + 1, 0);
