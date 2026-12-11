// 0.6.0: DataTable, date pickers, CommandPalette, TreeView, toast queue + snackbar, forms, motion. Interaction + axe (dark and light).
import AxeBuilder from '@axe-core/playwright';
import { test, expect, mount } from './helpers.mjs';

// Desktop layout by default, also in the mobile projects (they keep touch and the phone user agent).
// Phone layouts are tested explicitly below with setViewportSize(390).
test.use({ viewport: { width: 960, height: 640 } });

const mod = (browserName) => (process.platform === 'darwin' ? 'Meta' : 'Control');
const TABLE = `
  const rows = Array.from({ length: 23 }, (_, i) => ({ id: i + 1, name: 'Invoice ' + (i + 1), city: ['Pune', 'Delhi', 'Chennai'][i % 3], amt: (i * 7919) % 50000 }));
  const columns = [{ key: 'name', label: 'Invoice', sortable: true }, { key: 'city', label: 'City', sortable: true, filter: 'select' }, { key: 'amt', label: 'Amount', numeric: true, sortable: true, render: (r) => M.india.formatINR(r.amt, { fractionDigits: 0 }) }];
  function Demo() { const [sel, setSel] = React.useState([]); window.__sel = sel;
    return h(M.DataTable, { caption: 'Invoices', columns, rows, selectable: true, selected: sel, onSelectedChange: setSel, rowLabel: (r) => r.name, maxHeight: 320,
      bulkActions: (rs) => h(M.Button, { size: 'sm', onClick: () => { window.__bulk = rs.length; } }, 'Export') }); }`;

test('DataTable: sort, search, column filter, hide column, pages', async ({ page }) => {
  await mount(page, TABLE + 'return h(Demo)');
  const amount = page.getByRole('columnheader', { name: /Amount/ });
  await expect(amount).toHaveAttribute('aria-sort', 'none');
  await amount.getByRole('button').click();
  await expect(amount).toHaveAttribute('aria-sort', 'descending'); // numbers sort largest first
  await amount.getByRole('button').click();
  await expect(amount).toHaveAttribute('aria-sort', 'ascending');
  await expect(page.getByText('1–10 of 23')).toBeVisible();
  await page.getByRole('navigation', { name: 'Invoices pages' }).getByRole('button', { name: 'Page 3' }).click();
  await expect(page.getByText('21–23 of 23')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Filter rows' }).fill('invoice 2');
  await expect(page.getByRole('status').filter({ hasText: 'rows found' })).toHaveText('5 rows found'); // 2, 20-23
  await page.getByRole('searchbox', { name: 'Filter rows' }).fill('');
  await page.getByRole('combobox', { name: 'Filter by City' }).selectOption('Delhi');
  await expect(page.getByText('1–8 of 8')).toBeVisible();
  await page.getByRole('combobox', { name: 'Filter by City' }).selectOption('');
  await page.getByRole('searchbox', { name: 'Filter rows' }).fill('zzz');
  await expect(page.getByText('No matching rows')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('button', { name: 'Columns' }).click();
  await page.getByRole('checkbox', { name: 'City' }).uncheck();
  await expect(page.getByRole('columnheader', { name: /City/ })).toHaveCount(0);
});

test('DataTable: selection with indeterminate header and bulk actions', async ({ page }) => {
  await mount(page, TABLE + 'return h(Demo)');
  const all = page.getByRole('checkbox', { name: 'Select all rows' });
  await all.check();
  await expect(page.getByText('23 selected')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Select row Invoice 1', exact: true }).uncheck();
  expect(await all.evaluate((el) => el.indeterminate)).toBe(true);
  await page.getByRole('button', { name: 'Export' }).click();
  expect(await page.evaluate(() => window.__bulk)).toBe(22);
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect(page.getByText(/selected$/)).toHaveCount(0);
});

test('DataTable: keyboard grid navigation with one tab stop (APG)', async ({ page }) => {
  await mount(page, TABLE + 'return h(Demo)');
  await page.getByRole('button', { name: 'Columns' }).focus();
  await page.keyboard.press('Tab'); // into the grid: header select-all checkbox
  await expect(page.getByRole('checkbox', { name: 'Select all rows' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('columnheader', { name: /Invoice/ }).getByRole('button')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('rowheader', { name: 'Invoice 1', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.locator('[data-cell="1-3"]')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(page.getByRole('checkbox', { name: 'Select row Invoice 1', exact: true })).toBeFocused();
  await page.keyboard.press('Space');
  expect(await page.evaluate(() => window.__sel)).toEqual([1]);
  await page.keyboard.press('Control+End');
  await expect(page.locator('[data-cell="10-3"]')).toBeFocused();
  await page.keyboard.press('Tab'); // leaves the grid in one step
  await expect(page.locator('.md-dt-table')).not.toContainText(await page.evaluate(() => document.activeElement.textContent || '#none#'));
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.md-dt-table thead th')).position)).toBe('sticky');
});

test('DataTable: cards on a phone, error with retry', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await mount(page, TABLE + 'return h(Demo)');
  await expect(page.locator('.md-dt-cards > li')).toHaveCount(10);
  await expect(page.getByRole('table')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  // The search box controls the card list (aria-controls must point at an element that exists).
  const ax = await new AxeBuilder({ page }).include('.md-dt').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(ax.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  await mount(page, `window.__retry = 0; return h(M.DataTable, { caption: 'X', columns: [{ key: 'a', label: 'A' }], rows: [], error: 'Could not load invoices.', onRetry: () => { window.__retry++; } })`);
  await expect(page.getByRole('alert')).toContainText('Could not load invoices.');
  await page.getByRole('button', { name: 'Try again' }).click();
  expect(await page.evaluate(() => window.__retry)).toBe(1);
});

const RANGE = (locale = 'en') => `function Demo() { const [v, setV] = React.useState({ start: null, end: null }); window.__v = v;
  return h('div', { style: { padding: 16 } }, h(M.DateRangePicker, { label: 'Statement period', value: v, onChange: setV, today: '2026-12-10', locale: '${locale}' }), h('button', null, 'After')); } return h(Demo)`;

test('DateRangePicker: keyboard range selection in the calendar, Escape returns focus', async ({ page }) => {
  await mount(page, RANGE());
  const btn = page.getByRole('button', { name: 'Choose dates' });
  await btn.click();
  const dlg = page.getByRole('dialog', { name: /Statement period/ });
  await expect(dlg).toBeVisible();
  await expect(page.getByRole('button', { name: 'Thursday, 10 December 2026, Today' })).toBeFocused();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); // 8 Dec
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown'); // 15 Dec
  await page.keyboard.press('Enter');
  await expect(dlg).toBeHidden();
  expect(await page.evaluate(() => window.__v)).toEqual({ start: '2026-12-08', end: '2026-12-15' });
  await expect(page.getByRole('textbox', { name: 'Start date' })).toHaveValue('08/12/2026');
  await expect(btn).toBeFocused();
  await btn.click(); await expect(dlg).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tuesday, 8 December 2026' })).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect(page.getByRole('button', { name: 'Friday, 8 January 2027' })).toBeFocused(); // opens on the range start (8 Dec)
  await expect(dlg.locator('.md-cal-title')).toHaveText(['December 2026', 'January 2027']);
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden(); await expect(btn).toBeFocused();
});

test('DateRangePicker: presets, typed dates, validation, Hindi', async ({ page }) => {
  await mount(page, RANGE());
  await page.getByRole('button', { name: 'Choose dates' }).click();
  await page.getByRole('button', { name: /Last financial year/ }).click();
  expect(await page.evaluate(() => window.__v)).toEqual({ start: '2025-04-01', end: '2026-03-31' });
  const start = page.getByRole('textbox', { name: 'Start date' });
  await start.fill('31/02/2026'); await start.press('Tab');
  await expect(page.getByText('Enter a real date, like 31/03/2027')).toBeVisible();
  await expect(start).toHaveAttribute('aria-invalid', 'true');
  await start.fill('1/4/26'); await start.press('Tab');
  await expect(start).toHaveValue('01/04/2026');
  await mount(page, RANGE('hi'));
  await page.getByRole('button', { name: 'तारीख़ें चुनें' }).click();
  await expect(page.getByRole('button', { name: 'पिछले 7 दिन' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'पिछला महीना' })).toBeVisible();
  await expect(page.getByText('दिसंबर 2026')).toBeVisible();
});

test('DateRangePicker on a phone: one month in a bottom sheet, no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await mount(page, RANGE());
  await page.getByRole('button', { name: 'Choose dates' }).click();
  await expect(page.locator('.md-cal-month')).toHaveCount(1);
  expect(await page.locator('.md-date-pop').evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('DatePicker: Today button, min date disabled', async ({ page }) => {
  await mount(page, `function Demo() { const [v, setV] = React.useState(null); window.__d = v; return h(M.DatePicker, { label: 'Due date', value: v, onChange: setV, today: '2026-12-10', min: '2026-12-05' }); } return h(Demo)`);
  await page.getByRole('button', { name: 'Choose date' }).click();
  await expect(page.getByRole('button', { name: 'Friday, 4 December 2026' })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('button', { name: 'Friday, 4 December 2026' }).click({ force: true });
  expect(await page.evaluate(() => window.__d)).toBe(null);
  await page.locator('.md-date-foot').getByRole('button', { name: 'Today' }).click();
  expect(await page.evaluate(() => window.__d)).toBe('2026-12-10');
});

const CMD = `window.__ran = null; const cmds = [
  { label: 'Dashboard', group: 'Go to', icon: 'home', onSelect: () => { window.__ran = 'dash'; } },
  { label: 'Invoices', group: 'Go to', keywords: ['bills'], onSelect: () => { window.__ran = 'inv'; } },
  { label: 'New invoice', group: 'Actions', shortcut: 'mod+i', icon: 'plus', onSelect: () => { window.__ran = 'new'; } },
  { label: 'Delete account', group: 'Actions', disabled: true },
  { label: 'Switch theme', group: 'Actions', icon: 'moon', onSelect: () => { window.__ran = 'theme'; } }];
  return h('div', null, h('button', { id: 'opener' }, 'Opener'), h(M.CommandPalette, { commands: cmds }))`;

test('CommandPalette: Ctrl/Cmd+K, filter, arrows skip disabled, Enter runs, focus returns', async ({ page }) => {
  await mount(page, CMD);
  await page.locator('#opener').focus();
  await page.keyboard.press(`${mod()}+k`);
  const input = page.getByRole('combobox', { name: 'Command palette' });
  await expect(input).toBeFocused();
  await expect(page.getByRole('option')).toHaveCount(5);
  await input.fill('bills');
  await expect(page.getByRole('option')).toHaveCount(1);
  await expect(page.getByRole('status').filter({ hasText: 'result' })).toHaveText('1 result');
  await input.fill('');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { name: /Switch theme/ })).toHaveAttribute('aria-selected', 'true'); // skipped the disabled one
  await page.keyboard.press('Enter');
  await expect(input).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ran)).toBe('theme');
  await expect(page.locator('#opener')).toBeFocused();
  await page.keyboard.press(`${mod()}+k`);
  await input.fill('nwi');
  await expect(page.getByRole('option', { name: /New invoice/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(input).toBeHidden();
});

const TREE = `window.__act = null; const items = [
  { id: 'src', label: 'src', children: [{ id: 'app', label: 'app.js' }, { id: 'lib', label: 'lib', children: [{ id: 'util', label: 'util.js' }] }] },
  { id: 'docs', label: 'docs', children: [{ id: 'guide', label: 'guide.md' }] }, { id: 'readme', label: 'README.md' }];
  return h(M.TreeView, { items, label: 'Files', onAction: (n) => { window.__act = n.id; } })`;

test('TreeView: APG keys, type-ahead, * expands siblings', async ({ page }) => {
  await mount(page, TREE);
  const item = (n) => page.getByRole('treeitem', { name: n, exact: true });
  await page.keyboard.press('Tab');
  await expect(item('src')).toBeFocused();
  await page.keyboard.press('ArrowRight'); await expect(item('src')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowRight'); await expect(item('app.js')).toBeFocused();
  await page.keyboard.press('ArrowDown'); await expect(page.locator('[data-id="lib"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft'); await expect(page.locator('[data-id="src"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft'); await expect(page.locator('[data-id="src"]')).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('r'); await expect(item('README.md')).toBeFocused();
  await page.keyboard.press('Enter'); expect(await page.evaluate(() => window.__act)).toBe('readme');
  await expect(item('README.md')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home'); await page.keyboard.press('*');
  await expect(page.locator('[data-id="src"]')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('[data-id="docs"]')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('End'); await expect(item('README.md')).toBeFocused();
});

const TOASTS = `function Demo() { const t = M.useToast(); window.__t = t; window.__undo = 0; return h('div', null,
  h('button', { onClick: () => t('Saved') }, 'Toast'),
  h('button', { onClick: () => t.snackbar('Invoice archived', { action: { label: 'Undo', onClick: () => { window.__undo++; } } }) }, 'Snack'),
  h('button', { onClick: () => t('Payment failed', { variant: 'alert' }) }, 'Alert')); }
  return h(M.ToastProvider, { duration: 1500 }, h(Demo))`;

test('Toasts queue (3 visible), pause on hover, F8 and Escape', async ({ page }) => {
  await mount(page, TOASTS);
  for (let i = 0; i < 5; i++) await page.evaluate((n) => window.__t('Message ' + n, { duration: 60000 }), i);
  await expect(page.locator('.md-toast')).toHaveCount(3);
  await expect(page.getByText('+2 more')).toBeVisible();
  await page.locator('.md-toast').first().getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.locator('.md-toast')).toHaveCount(3);
  await expect(page.getByText('+1 more')).toBeVisible();
  await page.evaluate(() => window.__t.clear());
  await page.getByRole('button', { name: 'Toast' }).click();
  await page.locator('.md-toast').first().hover();
  await page.waitForTimeout(2000);
  await expect(page.getByText('Saved')).toBeVisible(); // paused while hovered
  await page.mouse.move(0, 0);
  await expect(page.getByText('Saved')).toBeHidden({ timeout: 4000 });
  await page.getByRole('button', { name: 'Alert' }).click();
  await expect(page.locator('[aria-live=assertive] .md-toast')).toContainText('Payment failed');
  await page.getByRole('button', { name: 'Alert' }).focus();
  await page.keyboard.press('F8');
  await expect(page.locator('.md-toast').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Payment failed')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Alert' })).toBeFocused();
});

test('Snackbar: one at a time, action runs and dismisses', async ({ page }) => {
  await mount(page, TOASTS);
  await page.getByRole('button', { name: 'Snack' }).click();
  await page.getByRole('button', { name: 'Snack' }).click();
  await expect(page.locator('.md-snackbar')).toHaveCount(1);
  await page.locator('.md-snackbar').getByRole('button', { name: 'Undo' }).click();
  expect(await page.evaluate(() => window.__undo)).toBe(1);
  await expect(page.locator('.md-snackbar')).toHaveCount(1); // the queued second one
  await page.locator('.md-snackbar').getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.locator('.md-snackbar')).toHaveCount(0);
});

const FORM = `window.__sent = null; function Demo() {
  const f = M.useForm({ initialValues: { name: '', amount: '', mobile: '' }, idPrefix: 'pay',
    validate: (v) => ({ name: !v.name.trim() && 'Enter the payee name', amount: !v.amount ? 'Enter an amount' : Number(v.amount) > 200000 && 'Amount must be ₹2,00,000 or less', mobile: v.mobile && !M.isMobileIN(v.mobile) && 'Enter a 10-digit mobile number, like 98765 43210' }) });
  return h(M.Form, { form: f, onSubmit: async (v) => { window.__sent = v; } },
    h(M.Input, { label: 'Payee name', ...f.field('name') }),
    h(M.AmountInput, { label: 'Amount', ...f.field('amount') }),
    h(M.PhoneInput, { label: 'Mobile', optional: true, hint: 'We send the receipt here', ...f.field('mobile') }),
    h(M.Button, { type: 'submit', variant: 'primary' }, 'Pay')); }
  return h(Demo)`;

test('Form: error summary takes focus, links move to fields, masks format as you type', async ({ page }) => {
  await mount(page, FORM);
  await page.getByRole('button', { name: 'Pay' }).click();
  const summary = page.getByRole('alert').filter({ hasText: 'There is a problem' });
  await expect(summary).toBeFocused();
  await expect(summary.getByRole('link')).toHaveText(['Enter the payee name', 'Enter an amount']);
  await summary.getByRole('link', { name: 'Enter an amount' }).click();
  const amount = page.getByRole('textbox', { name: /Amount/ });
  await expect(amount).toBeFocused();
  await expect(amount).toHaveAttribute('aria-invalid', 'true');
  await page.keyboard.type('250000');
  await expect(amount).toHaveValue('2,50,000');
  await expect(page.getByText('Amount must be ₹2,00,000 or less').first()).toBeVisible();
  // Caret stays next to the digit typed even when commas move
  await amount.fill('');
  await page.keyboard.type('15000'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('0');
  await expect(amount).toHaveValue('1,50,000');
  expect(await amount.evaluate((el) => el.selectionStart)).toBe(4); // 1,50|,000: right after the typed 0
  const mobile = page.getByRole('textbox', { name: /Mobile/ });
  await mobile.fill('+91 98765 43210');
  await expect(mobile).toHaveValue('98765 43210');
  await page.getByRole('textbox', { name: 'Payee name' }).fill('Asha');
  await amount.fill('1500.5');
  await page.getByRole('button', { name: 'Pay' }).click();
  await expect.poll(() => page.evaluate(() => window.__sent)).toEqual({ name: 'Asha', amount: '1500.5', mobile: '9876543210' });
});

test('PageTransition animates and focuses the new page; reduced motion turns movement off', async ({ page }) => {
  const code = `function Demo() { const [p, setP] = React.useState('a'); return h('div', null, h('button', { onClick: () => setP(p === 'a' ? 'b' : 'a') }, 'Go'),
    h(M.PageTransition, { transitionKey: p }, h('h1', null, 'Page ' + p))); } return h(Demo)`;
  await mount(page, code.replace('return h(Demo)', 'return h(React.StrictMode, null, h(Demo))'));
  await expect(page.locator('.md-page')).not.toHaveClass(/is-entering/); // no animation or focus jump on first render, even in StrictMode
  await expect(page.getByRole('button', { name: 'Go' })).not.toBeFocused();
  await page.getByRole('button', { name: 'Go' }).click();
  await expect(page.getByRole('heading', { name: 'Page b' })).toBeFocused();
  expect(await page.locator('.md-page').evaluate((el) => getComputedStyle(el).animationName)).toBe('md-page-in');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, code);
  await page.getByRole('button', { name: 'Go' }).click();
  expect(await page.locator('.md-page').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  expect(await page.locator('.md-skeleton').count()).toBe(0);
});

test('LoadingRegion: no skeleton flash for fast loads, skeleton for slow ones', async ({ page }) => {
  await mount(page, `function Demo() { const [l, setL] = React.useState(false); window.__setL = setL; return h(M.LoadingRegion, { loading: l, label: 'invoices' }, h('p', null, 'Loaded')); } return h(Demo)`);
  await page.evaluate(() => { window.__setL(true); setTimeout(() => window.__setL(false), 100); });
  await page.waitForTimeout(400);
  expect(await page.locator('.md-skeleton').count()).toBe(0);
  await page.evaluate(() => window.__setL(true));
  await expect(page.locator('.md-skeleton').first()).toBeVisible();
  await expect(page.locator('.md-loading-region')).toHaveAttribute('aria-busy', 'true');
});

for (const theme of ['dark', 'light']) {
  test(`axe: 0.6.0 components (${theme})`, async ({ page }) => {
    await mount(page, TABLE + `
      const items = [{ id: 'src', label: 'src', children: [{ id: 'app', label: 'app.js' }] }, { id: 'r', label: 'README.md' }];
      function All() { const f = M.useForm({ initialValues: { amount: '' }, validate: (v) => ({ amount: !v.amount && 'Enter an amount' }) });
        return h('main', { style: { padding: 16, display: 'grid', gap: 24 } }, h('h1', null, 'Test'), h(Demo),
          h(M.DateRangePicker, { label: 'Statement period', today: '2026-12-10', defaultValue: { start: '2026-12-01', end: '2026-12-10' } }),
          h(M.DatePicker, { label: 'Due date', today: '2026-12-10' }),
          h(M.Calendar, { range: true, today: '2026-12-10', defaultValue: { start: '2026-12-08', end: '2026-12-12' }, months: 2 }),
          h(M.TreeView, { items, label: 'Files', defaultExpanded: ['src'], defaultSelected: ['app'] }),
          h(M.Form, { form: f }, h(M.AmountInput, { label: 'Amount', ...f.field('amount') }), h(M.PhoneInput, { label: 'Mobile', optional: true }), h(M.Button, { type: 'submit' }, 'Save')),
          h(M.CommandButton, null), h(M.SkeletonCard), h(M.ErrorSummary, { errors: [{ id: 'x', message: 'Enter an amount' }], focusOnMount: false })); }
      return h(M.ToastProvider, null, h(All))`, { theme });
    await page.getByRole('button', { name: 'Save' }).click();
    await page.getByRole('button', { name: /Choose dates/ }).click();
    await page.getByRole('checkbox', { name: 'Select row Invoice 2', exact: true }).check();
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  });
  test(`axe: CommandPalette open and toasts (${theme})`, async ({ page }) => {
    await mount(page, CMD.replace("h(M.CommandPalette, { commands: cmds })", "h(M.CommandPalette, { commands: cmds, open: true })").replace("return h('div', null,", "return h(M.ToastProvider, null, h(T), h('div', null,").replace(/\)$/, '))') .replace('window.__ran = null;', "window.__ran = null; function T() { const t = M.useToast(); React.useEffect(() => { t('Saved', { persist: true }); t.snackbar('Archived', { persist: true, action: { label: 'Undo', onClick() {} } }); }, []); return null; }"), { theme });
    await expect(page.locator('.md-snackbar')).toBeVisible();
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  });
}

// ---- Audit round 1: dates, tree, command palette, motion ----
test('Calendar: month buttons at min/max keep focus (aria-disabled), Escape still closes; RTL arrows', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.DatePicker, { label: 'Due date', today: '2026-12-10', min: '2026-12-05', max: '2027-01-20' }))`);
  const btn = page.getByRole('button', { name: 'Choose date' });
  await btn.click();
  const prev = page.getByRole('button', { name: 'Previous month' });
  await expect(prev).toHaveAttribute('aria-disabled', 'true');
  await prev.focus(); await page.keyboard.press('Enter');
  await expect(prev).toBeFocused(); await expect(page.locator('.md-cal-title')).toHaveText('December 2026');
  const next = page.getByRole('button', { name: 'Next month' });
  await next.focus(); await page.keyboard.press('Enter'); // to January (max month)
  await expect(next).toHaveAttribute('aria-disabled', 'true'); await expect(next).toBeFocused(); // was: focus fell to <body>
  await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('[role=dialog]'))).toBe(true); // trap holds
  await page.locator('.md-date-pop').click({ position: { x: 6, y: 48 } }); // left padding, clear of the rounded corner (Firefox hit-tests the radius)
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden(); await expect(btn).toBeFocused();
  await mount(page, `return h('div', { dir: 'rtl' }, h(M.Calendar, { today: '2026-12-10', defaultValue: '2026-12-10', label: 'Day' }))`);
  await page.getByRole('button', { name: /10 December 2026/ }).focus(); await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('button', { name: /11 December 2026/ })).toBeFocused(); // left = forward in RTL
});

test('DatePicker: JSX label names the dialog, format hint stays next to the error', async ({ page }) => {
  await mount(page, `return h(M.DatePicker, { label: h('span', null, 'Due ', h('b', null, 'date')), today: '2026-12-10' })`);
  await page.getByRole('button', { name: 'Choose date' }).click();
  await expect(page.getByRole('dialog', { name: 'Choose date: Due date' })).toBeVisible();
  await page.keyboard.press('Escape');
  const input = page.getByRole('textbox', { name: 'Due date' });
  await input.fill('31/02/2026'); await input.press('Tab');
  await expect(page.locator('.md-field-hint')).toHaveText('DD/MM/YYYY');
  await expect(page.locator('.md-field-error')).toHaveText('Error: Enter a real date, like 31/03/2027');
  await expect(page.locator('.md-field-error .md-icon')).toHaveCount(1);
  const ids = (await input.getAttribute('aria-describedby')).split(' ');
  expect(ids).toHaveLength(2);
});

test('DateRangePicker at 320px: dates are not clipped; phone sheet has scrim and handle; range band shows', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await mount(page, `return h('div', { style: { padding: 16 } }, h(M.DateRangePicker, { label: 'Statement period', today: '2026-12-10', defaultValue: { start: '2026-12-01', end: '2026-12-10' } }))`);
  for (const el of await page.locator('.md-daterange input').all()) expect(await el.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  const btn = page.getByRole('button', { name: /Choose dates/ });
  await btn.click();
  await expect(page.locator('.md-date-scrim')).toBeVisible(); await expect(page.locator('.md-date-handle')).toBeVisible();
  expect(await page.locator('td.is-range:not(.is-lo):not(.is-hi)').first().evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none');
  await page.mouse.click(160, 20); // scrim
  await expect(page.getByRole('dialog')).toBeHidden(); await expect(btn).toBeFocused();
});

test('Calendar fits a narrow container (cells follow the container, not the viewport)', async ({ page }) => {
  await mount(page, `return h('div', { style: { width: 240 } }, h(M.Calendar, { today: '2026-12-10', label: 'Day' }))`);
  const r = await page.locator('.md-cal-grid').evaluate((e) => e.getBoundingClientRect().right - e.parentElement.closest('div[style]').getBoundingClientRect().right);
  expect(r).toBeLessThanOrEqual(0.5);
});

test('TreeView: selected bar, Enter toggles parents when selectionMode none, RTL arrows, long labels wrap', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.TreeView, { label: 'Nav', selectionMode: 'none', items: [{ id: 'a', label: 'Accounts', children: [{ id: 'b', label: 'Bank' }] }] }),
    h('div', { dir: 'rtl' }, h(M.TreeView, { label: 'RTL', items: [{ id: 'x', label: 'Folder', children: [{ id: 'y', label: 'File' }] }] })),
    h('div', { style: { width: 200 } }, h(M.TreeView, { label: 'Sel', defaultSelected: ['l'], items: [{ id: 'l', label: 'A very long file name that will not fit on one line.pdf' }] })))`);
  await page.locator('[data-id="a"]').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('[data-id="a"]')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Enter'); await expect(page.locator('[data-id="a"]')).toHaveAttribute('aria-expanded', 'false');
  await page.locator('[data-id="x"]').focus(); await page.keyboard.press('ArrowLeft');
  await expect(page.locator('[data-id="x"]')).toHaveAttribute('aria-expanded', 'true');
  const row = page.locator('[data-id="l"] > .md-tree-row');
  await expect(row).toHaveClass(/md-is-selected/);
  expect(await row.evaluate((e) => getComputedStyle(e, '::before').width)).not.toBe('auto');
  expect(await page.locator('[data-id="l"] .md-tree-label').evaluate((e) => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().height > 24)).toBe(true);
});

test('CommandPalette: active option has a focus ring, IME Enter does not run, footer keys fit', async ({ page }) => {
  await mount(page, CMD.replace('h(M.CommandPalette, { commands: cmds })', 'h(M.CommandPalette, { commands: cmds, open: true })'));
  const opt = page.getByRole('option', { name: /Dashboard/ });
  await expect(opt).toHaveClass(/md-is-active-desc/);
  expect(await opt.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
  await page.getByRole('combobox').dispatchEvent('keydown', { key: 'Enter', isComposing: true, keyCode: 229, bubbles: true });
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => window.__ran)).toBe(null);
  const foot = await page.locator('.md-cmd-foot').boundingBox();
  for (const k of await page.locator('.md-cmd-foot .md-kbd').all()) { const b = await k.boundingBox(); expect(b.y).toBeGreaterThanOrEqual(foot.y); expect(b.y + b.height).toBeLessThanOrEqual(foot.y + foot.height); expect(b.x - foot.x).toBeGreaterThanOrEqual(20); }
});

test('Reduced motion stops indeterminate Progress and the Button spinner; LoadingRegion says when it is done', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, `return h('div', null, h(M.Progress, { label: 'Uploading' }), h(M.Button, { loading: true }, 'Save'))`);
  expect(await page.locator('.md-progress > span').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
  expect(await page.locator('.md-spinner i').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mount(page, `function Demo() { const [l, setL] = React.useState(false); window.__setL = setL; return h(M.LoadingRegion, { loading: l, label: 'invoices' }, h('p', null, 'Ready')); } return h(Demo)`);
  const status = page.locator('.md-loading-region [role=status]');
  await expect(status).toHaveText('');
  await page.evaluate(() => window.__setL(true)); await expect(status).toHaveText('Loading invoices');
  await page.evaluate(() => window.__setL(false)); await expect(status).toHaveText('Invoices loaded');
});

// Audit round 1 fixes (DataTable).
test('DataTable cards: Sort by and Select all stay available; sort is announced', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await mount(page, TABLE + 'return h(Demo)');
  await expect(page.locator('.md-dt-cards')).toHaveAttribute('id', /-t$/);
  expect(await page.getByRole('searchbox', { name: 'Filter rows' }).getAttribute('aria-controls')).toBe(await page.locator('.md-dt-cards').getAttribute('id'));
  await page.getByRole('combobox', { name: 'Sort by' }).selectOption({ label: 'Amount, high to low' });
  await expect(page.getByRole('status')).toHaveText('Sorted by Amount, descending');
  const amts = await page.locator('.md-dt-card').evaluateAll((els) => els.map((e) => Number(e.querySelector('dd.is-num').textContent.replace(/[^\d]/g, ''))));
  expect(amts).toEqual([...amts].sort((a, b) => b - a));
  const all = page.getByRole('checkbox', { name: 'Select all (23)' });
  await all.check();
  await expect(page.getByText('23 selected')).toBeVisible();
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect(all).toBeFocused(); // focus is not dropped to <body>
  await expect(all).not.toBeChecked();
});

test('DataTable: focus after Clear selection / Clear filters; sort announced; aria-rowcount when paged', async ({ page }) => {
  await mount(page, TABLE + 'return h(Demo)');
  const grid = page.getByRole('grid', { name: 'Invoices' });
  await expect(grid).toHaveAttribute('aria-rowcount', '24');
  await expect(grid.locator('tbody tr').first()).toHaveAttribute('aria-rowindex', '2');
  await page.getByRole('navigation', { name: 'Invoices pages' }).getByRole('button', { name: 'Page 2' }).click();
  await expect(grid.locator('tbody tr').first()).toHaveAttribute('aria-rowindex', '12');
  await page.getByRole('columnheader', { name: /Invoice/ }).getByRole('button').click();
  await expect(page.getByRole('status')).toHaveText('Sorted by Invoice, ascending');
  await page.getByRole('checkbox', { name: 'Select row Invoice 1', exact: true }).check();
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect(page.getByRole('checkbox', { name: 'Select all rows' })).toBeFocused();
  await page.getByRole('searchbox', { name: 'Filter rows' }).fill('zzz');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('searchbox', { name: 'Filter rows' })).toBeFocused();
  await expect(page.getByRole('searchbox', { name: 'Filter rows' })).toHaveValue('');
});

test('DataTable: sticky header never covers the focused cell', async ({ page }) => {
  await mount(page, TABLE + 'return h(Demo)');
  await page.getByRole('combobox', { name: 'Rows per page' }).selectOption('25');
  await page.getByRole('rowheader', { name: 'Invoice 1', exact: true }).focus();
  for (let i = 0; i < 15; i++) await page.keyboard.press('ArrowDown');
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('ArrowUp');
    const gap = await page.evaluate(() => { const a = document.activeElement.closest('[data-cell]').getBoundingClientRect(); const t = document.querySelector('.md-dt-table thead').getBoundingClientRect(); return a.top - t.bottom; });
    expect(gap).toBeGreaterThanOrEqual(-0.5);
  }
});

test('DataTable header: labels share one baseline; select column shrinks to its checkbox', async ({ page }) => {
  await mount(page, TABLE + 'return h(Demo)');
  const tops = await page.locator('.md-dt-table thead th').evaluateAll((ths) => ths.slice(1).map((th) => { const w = document.createTreeWalker(th, NodeFilter.SHOW_TEXT); const n = w.nextNode(); const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().top; }));
  for (const t of tops) expect(Math.abs(t - tops[0])).toBeLessThanOrEqual(0.5);
  const w = await page.locator('.md-dt-table thead th.md-dt-sel').evaluate((el) => el.getBoundingClientRect().width);
  expect(w).toBeLessThanOrEqual(64); // 44px hit target + cell padding, not a stretched column
});

test('DataTable: RTL arrows follow the visual direction', async ({ page }) => {
  await mount(page, TABLE + `return h('div', { dir: 'rtl' }, h(Demo))`);
  await page.getByRole('rowheader', { name: 'Invoice 1', exact: true }).focus(); // cell 1-1
  await page.keyboard.press('ArrowLeft'); // visually left = next column (City) in RTL
  await expect(page.locator('[data-cell="1-2"]')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('rowheader', { name: 'Invoice 1', exact: true })).toBeFocused();
});

test('DataTable without row ids: keys are stable across pages and bulk actions; custom error node is kept', async ({ page }) => {
  await mount(page, `const rows = Array.from({ length: 12 }, (_, i) => ({ name: 'Item ' + (i + 1) }));
    function Demo() { const [sel, setSel] = React.useState([]); window.__sel = sel;
      return h(M.DataTable, { caption: 'Items', columns: [{ key: 'name', label: 'Name' }], rows, selectable: true, selected: sel, onSelectedChange: setSel, rowLabel: (r) => r.name, pageSizes: [5],
        bulkActions: (rs) => h('span', { id: 'bulk' }, rs.map((r) => r.name).join(',')) }); } return h(Demo)`);
  await page.getByRole('navigation', { name: 'Items pages' }).getByRole('button', { name: 'Page 2' }).click();
  await page.getByRole('checkbox', { name: 'Select row Item 6', exact: true }).check();
  await expect(page.locator('#bulk')).toHaveText('Item 6');
  await page.getByRole('navigation', { name: 'Items pages' }).getByRole('button', { name: 'Page 1' }).click();
  await expect(page.getByRole('checkbox', { name: 'Select row Item 1', exact: true })).not.toBeChecked();
  await mount(page, `return h(M.DataTable, { caption: 'X', columns: [{ key: 'a', label: 'A' }], error: h('span', { id: 'err' }, 'Bank feed is down.') })`);
  await expect(page.locator('#err')).toHaveText('Bank feed is down.');
});
