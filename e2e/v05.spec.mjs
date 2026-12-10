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
  await page.getByRole('button', { name: /Chart/ }).click();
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
    const toTable = page.getByRole('button', { name: /^Table/ });
    while (await toTable.count()) await toTable.first().click();
    await expect(page.getByRole('table')).toHaveCount(5);
    const r2 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r2.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target}`)).toEqual([]);
  });
}
