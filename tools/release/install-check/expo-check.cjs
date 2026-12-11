const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto('http://localhost:4200/'); await p.getByText('₹1,24,500').waitFor({ timeout: 20000 });
await p.getByText('Save').click(); const toast = await p.getByText('Saved').first().isVisible().catch(() => false);
const ff = await p.getByText('₹1,24,500').evaluate((e) => getComputedStyle(e).fontFamily);
await p.screenshot({ path: 'expo-390.png' });
console.log(JSON.stringify({ toast, ff, errs })); await b.close(); })();
