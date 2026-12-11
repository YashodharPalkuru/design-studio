// Breakpoint drift gate. CSS media and container queries cannot read var(--breakpoint-*), so monodot.css and the JS
// matchMedia calls repeat the numbers. This fails when one of them no longer matches the breakpoint tokens
// (min-width: <bp>px, max-width: <bp - 0.02>px). Component-sized container queries are listed in LOCAL.
import { readFileSync, readdirSync } from 'node:fs';
const tokens = readFileSync('dist/monodot/web/tokens.css', 'utf8');
const bps = [...tokens.matchAll(/--breakpoint-(\w+):\s*([\d.]+)px/g)].map((m) => ({ name: m[1], px: Number(m[2]) }));
const LOCAL = { 260: 'TreeView hides meta in narrow panels', 320: 'DonutChart legend in narrow charts' };
const ok = new Set(bps.flatMap((b) => [`min-width: ${b.px}px`, `max-width: ${(b.px - 0.02).toFixed(2)}px`]));
let bad = 0;
for (const f of readdirSync('packages/react/src').filter((x) => /\.(css|js)$/.test(x))) {
  const src = readFileSync('packages/react/src/' + f, 'utf8');
  const queries = [...src.matchAll(/(?:@media|@container|matchMedia\()[^{)]*?\(((?:min|max)-width:\s*[\d.]+px)\)/g)].map((m) => m[1].replace(/\s+/g, ' '));
  for (const q of queries) { const px = Number(q.match(/[\d.]+/)[0]); if (ok.has(q) || LOCAL[px]) continue; bad++; console.log(`FAIL ${f}: (${q}) matches no breakpoint token (${bps.map((b) => `${b.name} ${b.px}`).join(', ')})`); }
}
console.log(bad ? `breakpoints: ${bad} fail` : `breakpoints: ok (${bps.map((b) => `${b.name} ${b.px}`).join(', ')})`);
process.exit(bad ? 1 : 0);
