// Privacy + build smoke test for the portfolio. Run after `npm run build`.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = ['src/content.js', 'src/App.jsx', 'index.html'].map((f) => readFileSync(f, 'utf8')).join('\n');
// No phone number, personal email or street address until Yash confirms them.
for (const re of [/\+91/, /\b\d{10}\b/, /@gmail\.com/i, /mailto:/i, /tel:/i, /\b\d{6}\b/]) assert.ok(!re.test(src), `private detail matched ${re}`);
// Accent comes from tokens only.
const css = readFileSync('src/site.css', 'utf8');
assert.ok(!/#[0-9a-f]{3,8}\b/i.test(css.replace(/#000/g, '')), 'site.css must not hardcode colours');
// Build output exists and holds the name.
assert.ok(existsSync('dist/index.html'), 'run npm run build first');
const js = readdirSync('dist/assets').filter((f) => f.endsWith('.js')).map((f) => readFileSync('dist/assets/' + f, 'utf8')).join('');
assert.ok(js.includes('Yashodhar Palkuru'), 'content missing from bundle');
console.log('portfolio smoke: ok');
