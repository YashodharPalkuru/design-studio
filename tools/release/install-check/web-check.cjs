const { chromium } = require('playwright');
const { AxeBuilder } = require(process.env.AXE);
(async () => {
  const [url, shot] = process.argv.slice(2);
  const b = await chromium.launch(); const out = {};
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await b.newContext({ viewport: vp }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto(url); await p.waitForSelector('h1');
    const r = { h1: await p.textContent('h1') };
    await p.getByRole('button', { name: 'Save' }).click(); r.toast = await p.getByText('Saved').first().isVisible();
    await p.keyboard.press('Control+k'); r.palette = await p.getByRole('dialog').first().isVisible().catch(() => false); await p.keyboard.press('Escape');
    await p.getByRole('button', { name: 'Theme' }).click(); r.theme = await p.evaluate(() => document.documentElement.dataset.theme);
    await p.getByLabel('Amount').fill('1234567'); r.amount = await p.getByLabel('Amount').inputValue();
    r.overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    r.fonts = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).filter((v, i, a) => a.indexOf(v) === i).join(','); });
    const ax = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    r.axe = ax.violations.map((v) => `${v.id}(${v.nodes.length})`).join(' ') || 'none';
    r.errors = errs; out[vp.width] = r;
    await p.screenshot({ path: `${shot}-${vp.width}.png`, fullPage: false });
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
