// npm run check (part 2): chart colour gate for every brand x mode that ships chart tokens. Exits 1 on FAIL.
// Method: OKLab/OKLCH; CVD = Machado 2009 severity 1.0; dE = OKLab distance x100. Rules: docs/charts.md.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { oklch, deltaE, contrast } from './lib/color.mjs';

const T = { band: { dark: [0.48, 0.72], light: [0.43, 0.78] }, chroma: 0.1, cvd: 8, normal: 15, mark: 3, dL: 0.06 };
const cvd = (a, b) => Math.min(deltaE(a, b, 'protan'), deltaE(a, b, 'deutan'));
let fails = 0, warns = 0;
const report = (state, id, msg) => { if (state === 'FAIL') fails++; if (state === 'WARN') warns++; console.log(`${state.padEnd(4)} ${id} ${msg}`); };
const gate = (ok, id, msg, soft = false) => report(ok ? 'ok' : soft ? 'WARN' : 'FAIL', id, msg);
const f = (n) => n.toFixed(2);

const readVars = (file) => Object.fromEntries([...readFileSync(file, 'utf8').matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map(([, k, v]) => [k, v]));

for (const brand of readdirSync('brands').filter((b) => !b.startsWith('_') && existsSync(`dist/${b}`))) {
  const cfg = JSON.parse(readFileSync(`brands/${brand}/brand.config.json`, 'utf8'));
  let base = {};
  const catHues = {};
  for (const mode of [cfg.defaultMode, ...cfg.modes.filter((m) => m !== cfg.defaultMode)]) {
    if (!existsSync(`brands/${brand}/chart.${mode}.json`)) continue;
    const vars = { ...base, ...readVars(`dist/${brand}/web/tokens.${mode}.css`) };
    if (mode === cfg.defaultMode) base = vars;
    const id = `${brand}/${mode}`;
    const list = (prefix) => Object.keys(vars).filter((k) => new RegExp(`^chart-${prefix}-\\d+$`).test(k)).sort((a, b) => +a.split('-').pop() - +b.split('-').pop()).map((k) => vars[k]);
    const surfaces = [['surface', vars.surface], ['bg', vars.bg]];
    const markContrast = (name, hex, soft) => { for (const [sn, s] of surfaces) gate(contrast(hex, s) >= T.mark, id, `${name} ${hex} on ${sn}: ${f(contrast(hex, s))} (min ${T.mark})`, soft); };
    const band = T.band[mode] ?? T.band.dark;

    // Categorical: identity. Adjacent pairs for bars/lines/stacks; slots 1-3 all-pairs for scatter/maps.
    const cat = list('cat');
    catHues[mode] = cat.map((c) => oklch(c)[2]);
    cat.forEach((c, i) => {
      const [L, C] = oklch(c);
      gate(L >= band[0] && L <= band[1], id, `cat-${i + 1} ${c} lightness ${f(L)} in ${band.join('-')}`);
      gate(C >= T.chroma, id, `cat-${i + 1} ${c} chroma ${f(C)} (min ${T.chroma})`);
      markContrast(`cat-${i + 1}`, c, true); // sub-3:1 = relief rule: direct labels or table view
      gate(deltaE(c, vars['chart-highlight']) >= T.normal, id, `cat-${i + 1} vs highlight dE ${deltaE(c, vars['chart-highlight']).toFixed(1)} (min ${T.normal})`);
    });
    const pairs = (idx) => idx.map(([i, j]) => [i, j, cvd(cat[i], cat[j]), deltaE(cat[i], cat[j])]);
    const worst = (ps, k) => ps.reduce((w, p) => (p[k] < w[k] ? p : w));
    const adj = pairs(cat.slice(1).map((_, i) => [i, i + 1]));
    const all3 = pairs([[0, 1], [0, 2], [1, 2]]);
    for (const [name, ps] of [['adjacent', adj], ['slots 1-3 all-pairs', all3]]) {
      const c = worst(ps, 2), n = worst(ps, 3);
      gate(c[2] >= T.cvd, id, `cat ${name} worst CVD dE ${c[2].toFixed(1)} (cat-${c[0] + 1}/cat-${c[1] + 1}, min ${T.cvd})`);
      gate(n[3] >= T.normal, id, `cat ${name} worst normal dE ${n[3].toFixed(1)} (cat-${n[0] + 1}/cat-${n[1] + 1}, min ${T.normal})`);
    }
    markContrast('other', vars['chart-other']);

    // Monochrome + one signal.
    const mono = list('mono');
    mono.forEach((c, i) => markContrast(`mono-${i + 1}`, c));
    mono.slice(1).forEach((c, i) => gate(deltaE(mono[i], c) >= T.normal, id, `mono-${i + 1}/mono-${i + 2} dE ${deltaE(mono[i], c).toFixed(1)} (min ${T.normal})`));
    markContrast('highlight', vars['chart-highlight']);
    mono.forEach((c, i) => gate(cvd(c, vars['chart-highlight']) >= T.cvd, id, `highlight vs mono-${i + 1} CVD dE ${cvd(c, vars['chart-highlight']).toFixed(1)} (min ${T.cvd})`));

    // Sequential: one hue, lightness moves away from the surface step by step.
    const seq = list('seq');
    const dir = oklch(vars.surface)[0] < 0.5 ? 1 : -1; // dark surface: lighter = more
    const steps = (arr, name) => arr.slice(1).forEach((c, i) => { const d = (oklch(c)[0] - oklch(arr[i])[0]) * dir; gate(d >= T.dL, id, `${name} step ${i + 1}->${i + 2} dL ${f(d)} (min ${T.dL}, away from surface)`); });
    steps(seq, 'seq');
    markContrast('seq top', seq[seq.length - 1]);

    // Diverging: grey midpoint, each arm moves away from the surface, mirror steps tell apart under CVD.
    const neg = ['neg-1', 'neg-2', 'neg-3'].map((k) => vars[`chart-div-${k}`]);
    const pos = ['pos-1', 'pos-2', 'pos-3'].map((k) => vars[`chart-div-${k}`]);
    const mid = vars['chart-div-mid'];
    gate(oklch(mid)[1] < 0.02, id, `div mid ${mid} is grey (chroma ${f(oklch(mid)[1])})`);
    steps([mid, ...neg], 'div neg'); steps([mid, ...pos], 'div pos');
    neg.forEach((c, i) => gate(cvd(c, pos[i]) >= T.cvd, id, `div neg-${i + 1}/pos-${i + 1} CVD dE ${cvd(c, pos[i]).toFixed(1)} (min ${T.cvd})`));
    markContrast('div neg-3', neg[2]); markContrast('div pos-3', pos[2]);
  }
  // Colour follows the entity: slot n keeps its hue in every mode.
  const modes = Object.keys(catHues);
  for (let i = 0; i < (catHues[modes[0]]?.length ?? 0); i++) {
    const hs = modes.map((m) => catHues[m][i]); let d = Math.max(...hs) - Math.min(...hs); if (d > 180) d = 360 - d;
    gate(d <= 15, brand, `cat-${i + 1} hue drift across modes ${d.toFixed(0)}deg (max 15)`);
  }
}
console.log(`chart check: ${fails} fail, ${warns} warn (warn = relief rule: label the marks or offer a table)`);
process.exit(fails ? 1 : 0);
