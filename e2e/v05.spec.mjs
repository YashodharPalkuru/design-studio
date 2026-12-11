// 0.5.0: container-query Grid, AppShell brand, tooltip overflow, SiteHeader, link buttons, charts, Timeline. Plus axe.
import AxeBuilder from '@axe-core/playwright';
import { test, expect, mount } from './helpers.mjs';

const cols = (page, sel) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
const shell = (inner) => `return h(M.AppShell, { title: 'Home', brand: h('b', { 'data-brand': 1 }, 'YP'), items: [{ id: 'a', icon: 'home', label: 'Home' }, { id: 'b', icon: 'user', label: 'About' }] }, ${inner})`;
const grid = `h(M.Grid, null, h(M.Col, { span: 4, lg: 12 }, h(M.Card, { label: 'Net worth', value: '₹1.27 Cr' })))`;

test('Grid inside AppShell follows content width, standalone follows window', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await mount(page, shell(grid));
  expect(await cols(page, '.md-grid')).toBe(8); // sidebar narrows content below 905px
  await page.setViewportSize({ width: 1440, height: 700 });
  expect(await cols(page, '.md-grid')).toBe(12);
  await page.setViewportSize({ width: 390, height: 700 });
  expect(await cols(page, '.md-grid')).toBe(4);
  await page.setViewportSize({ width: 1024, height: 700 });
  await mount(page, `return h(M.Container, null, ${grid})`);
  expect(await cols(page, '.md-grid')).toBe(12);
});

test('AppShell brand: in the top bar on phones, in the sidebar on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await mount(page, shell(`h('p', null, 'Body')`));
  await expect(page.locator('.md-topbar [data-brand]')).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 700 });
  await expect(page.locator('.md-topbar [data-brand]')).toBeHidden();
  await expect(page.locator('.md-sidebar [data-brand]')).toBeVisible();
});

test('Hidden tooltip near the right edge does not widen the page; badge is focusable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await mount(page, `return h('div', { style: { display: 'flex', justifyContent: 'flex-end' } }, h(M.Tooltip, { content: 'A rather long tooltip text here' }, h(M.Badge, null, 'Beta')))`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('tooltip')).toBeVisible();
  await expect(page.locator('.md-tip-target')).toBeFocused();
});

test('SiteHeader: inline links on desktop; menu on phone opens, closes on Escape and returns focus', async ({ page }) => {
  const code = `return h(M.SiteHeader, { brand: h('a', { href: '#' }, 'Yash'), links: [{ label: 'Work', href: '#work', current: true }, { label: 'About', href: '#about' }], actions: h(M.IconButton, { icon: 'moon', label: 'Theme', variant: 'ghost' }) })`;
  await page.setViewportSize({ width: 1280, height: 600 });
  await mount(page, code);
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
  await page.setViewportSize({ width: 390, height: 600 });
  const btn = page.getByRole('button', { name: 'Menu' });
  await expect(btn).toBeVisible(); await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await btn.click(); await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.md-site-panel').getByRole('link', { name: 'About' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(btn).toHaveAttribute('aria-expanded', 'false'); await expect(btn).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('Button with href navigates as a link; external opens a new tab safely', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Button, { href: '#work', variant: 'primary' }, 'See work'), h(M.Button, { href: 'https://github.com/', icon: 'brand-github' }, 'GitHub'))`);
  const ext = page.getByRole('link', { name: /GitHub/ });
  await expect(ext).toHaveAttribute('target', '_blank'); await expect(ext).toHaveAttribute('rel', 'noopener noreferrer');
  await page.getByRole('link', { name: 'See work' }).click();
  await expect(page).toHaveURL(/#work$/);
});

const data = `[{ m: 'Jul', income: 185000, spend: 120500 }, { m: 'Aug', income: 185000, spend: 98000 }, { m: 'Sep', income: 190000, spend: 143000 }, { m: 'Oct', income: 190000, spend: 101000 }]`;
test('Charts fill their container, resize, and switch to a table', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await mount(page, `return h('div', { id: 'box', style: { width: '500px' } }, h(M.LineChart, { title: 'Cash flow', data: ${data}, x: 'm', series: [{ key: 'income', label: 'Income' }, { key: 'spend', label: 'Spend' }], format: M.india.formatCompactINR }))`);
  const svg = page.getByRole('img', { name: /^Line chart/ });
  await expect(svg).toHaveAttribute('width', '500');
  await page.evaluate(() => { document.getElementById('box').style.width = '320px'; });
  await expect(svg).toHaveAttribute('width', '320');
  await page.getByRole('button', { name: /Table/ }).click();
  const table = page.getByRole('table');
  await expect(table.getByRole('row')).toHaveCount(5);
  await expect(table.getByRole('cell', { name: '₹1.85 L' }).first()).toBeVisible();
  await page.getByRole('button', { name: /Table/ }).click(); // same toggle; aria-pressed back to false
  await expect(page.getByRole('img', { name: /^Line chart/ })).toBeVisible();
});

for (const theme of ['dark', 'light']) {
  test(`axe: 0.5.0 components (${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await mount(page, `return h('div', null,
      h(M.SiteHeader, { brand: h('a', { href: '#' }, 'Yash'), links: [{ label: 'Work', href: '#work', current: true }, { label: 'About', href: '#about' }] }),
      h('main', null, h(M.Text, { variant: 'headline-l' }, 'Builds teams and software'), h(M.Text, { variant: 'headline-m' }, 'Work'),
        h('div', { className: 'md-row' }, h(M.Button, { href: '#work', variant: 'primary' }, 'See work'), h(M.IconButton, { href: 'https://github.com/', icon: 'brand-github', label: 'GitHub' }),
          h(M.IconButton, { href: 'https://www.linkedin.com/', icon: 'brand-linkedin', label: 'LinkedIn' }), h(M.IconButton, { href: 'https://x.com/', icon: 'brand-x', label: 'X' }),
          h(M.Tooltip, { content: 'In beta' }, h(M.Badge, null, 'Beta')), h(M.Sparkline, { data: [3, 5, 4, 8, 7], label: 'Net worth trend' })),
        h(M.Timeline, { label: 'Experience', items: [{ title: 'Lead engineer', meta: '2024 – now', subtitle: 'Acme', current: true }, { title: 'Engineer', meta: '2019 – 2024', subtitle: 'Beta' }] }),
        h(M.LineChart, { title: 'Cash flow', data: ${data}, x: 'm', series: [{ key: 'income', label: 'Income' }, { key: 'spend', label: 'Spend' }], highlight: 'spend' }),
        h(M.AreaChart, { title: 'Income', data: ${data}, x: 'm', series: [{ key: 'income', label: 'Income' }] }),
        h(M.BarChart, { title: 'Spend by month', data: ${data}, x: 'm', series: [{ key: 'spend', label: 'Spend' }], highlight: 'Sep' }),
        h(M.BarChart, { title: 'Both', data: ${data}, x: 'm', series: [{ key: 'income', label: 'Income' }, { key: 'spend', label: 'Spend' }], orientation: 'horizontal' }),
        h(M.DonutChart, { title: 'Assets', data: [{ label: 'Mutual funds', value: 48 }, { label: 'EPF', value: 31 }, { label: 'Stocks', value: 22 }, { label: 'FD', value: 25 }] })))`, { theme });
    await page.evaluate(() => document.fonts.ready);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target}`)).toEqual([]);
    const toTable = page.getByRole('button', { name: /^Table/, pressed: false });
    while (await toTable.count()) await toTable.first().click();
    await expect(page.getByRole('table')).toHaveCount(5);
    const r2 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r2.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target}`)).toEqual([]);
  });
}

// Audit round 1 fixes (charts).
test('Chart toggle keeps its name; aria-pressed carries the state', async ({ page }) => {
  await mount(page, `return h(M.BarChart, { title: 'Spend', data: ${data}, x: 'm', series: [{ key: 'spend', label: 'Spend' }] })`);
  const btn = page.getByRole('button', { name: 'Table view of bar chart' });
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
  await btn.click();
  await expect(page.getByRole('button', { name: 'Table view of bar chart' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('table')).toBeVisible();
});

test('Donut: grey ramp by default, largest first, smallest fold into a hatched Other; categorical is opt-in', async ({ page }) => {
  const d = `[{ label: 'FD', value: 5 }, { label: 'Gold', value: 2 }, { label: 'MF', value: 40 }, { label: 'EPF', value: 30 }, { label: 'Cash', value: 1 }, { label: 'Stocks', value: 20 }, { label: 'Bonds', value: 3 }]`;
  await mount(page, `return h('div', null, h(M.DonutChart, { title: 'Assets', data: ${d} }), h(M.DonutChart, { title: 'Cat', palette: 'categorical', data: ${d}.slice(0, 3) }))`);
  const first = page.locator('.md-chart').first();
  await expect(first.locator('.md-donut-name')).toHaveText(['MF', 'EPF', 'Stocks', 'FD', 'Bonds', 'Other']);
  const fills = await first.locator('.md-donut-svg > path').evaluateAll((ps) => ps.map((p) => p.getAttribute('fill')));
  expect(fills.slice(0, 5)).toEqual([7, 6, 5, 4, 3].map((k) => `var(--chart-seq-${k})`));
  expect(fills[5]).toMatch(/^url\(#/);
  expect(fills.join()).not.toMatch(/chart-cat/);
  expect(await first.locator('.md-donut-svg > path').first().getAttribute('stroke')).toBe('var(--surface)');
  expect(await page.locator('.md-chart').nth(1).locator('.md-donut-svg > path').first().getAttribute('fill')).toBe('var(--chart-cat-1)');
  const [other, mono3] = await page.evaluate(() => ['--chart-other', '--chart-mono-3'].map((v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim().toLowerCase()));
  expect(other).not.toBe(mono3);
});

test('Axis ticks use one unit (₹0.5 L … ₹2 L) with formatCompactINR', async ({ page }) => {
  await mount(page, `return h(M.LineChart, { title: 'Cash flow', data: ${data}, x: 'm', series: [{ key: 'income', label: 'Income' }], format: M.india.formatCompactINR, zero: true })`);
  const ticks = await page.locator('.md-chart-svg text[dy="0.32em"][text-anchor="end"]').allTextContents();
  expect(ticks).toEqual(['₹0', '₹0.5 L', '₹1 L', '₹1.5 L', '₹2 L']);
});

test('Charts at 200% text size: labels stay inside the figure, donut centre does not overlap', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1200 });
  await page.goto('/harness');
  await page.addStyleTag({ content: 'html { font-size: 32px !important }' });
  await page.evaluate(([d]) => {
    const M = window.Monodot, h = React.createElement; const data = new Function('return ' + d)();
    ReactDOM.createRoot(document.getElementById('root')).render(h('div', { style: { width: 720 } },
      h(M.LineChart, { title: 'Region', data: data.map((r) => ({ ...r, other: r.spend / 2 })), x: 'm', series: [{ key: 'income', label: 'North region' }, { key: 'spend', label: 'South' }], format: (v) => M.india.formatINR(v, { fractionDigits: 0 }) }),
      h(M.BarChart, { title: 'Cities', data: [{ c: 'Pune', v: 4 }, { c: 'Delhi', v: 7 }], x: 'c', series: [{ key: 'v', label: 'V' }], orientation: 'horizontal' }),
      h(M.DonutChart, { title: 'Assets', data: [{ label: 'A', value: 3 }, { label: 'B', value: 1 }], format: M.india.formatCompactINR })));
  }, [data]);
  await page.waitForSelector('.md-donut-svg');
  await page.evaluate(() => document.fonts.ready);
  const out = await page.evaluate(() => [...document.querySelectorAll('.md-chart-svg:not(.md-donut-svg)')].flatMap((svg) => { const b = svg.getBoundingClientRect();
    return [...svg.querySelectorAll('text')].filter((t) => { const r = t.getBoundingClientRect(); return r.left < b.left - 1 || r.right > b.right + 1; }).map((t) => t.textContent); }));
  expect(out).toEqual([]);
  // Glyph extents from baseline and font size: label descenders (0.25em) stay above the value's cap height (0.75em).
  const [l, v] = await page.locator('.md-donut-svg text').evaluateAll((ts) => ts.map((t) => ({ y: Number(t.getAttribute('y')), f: parseFloat(getComputedStyle(t).fontSize) })));
  expect(l.y + 0.25 * l.f).toBeLessThanOrEqual(v.y - 0.75 * v.f);
});
