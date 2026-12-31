// Deep review (December 2026): behaviour that needs a real browser. The harness runs React 18 (the oldest supported),
// where refs only work through forwardRef. Runs in Chromium, Firefox and WebKit.
import { test, expect, mount } from './helpers.mjs';

test('refs reach the main element on React 18', async ({ page }) => {
  await mount(page, `window.__refs = {}; const r = (k) => (el) => { window.__refs[k] = el ? el.tagName + (el.type ? ':' + el.type : '') : null; };
    const opts = [{ value: 'a', label: 'A' }];
    return h('div', null, h(M.Button, { ref: r('Button') }, 'Go'), h(M.IconButton, { ref: r('IconButton'), icon: 'x', label: 'X' }), h(M.Input, { ref: r('Input'), label: 'I' }),
      h(M.Textarea, { ref: r('Textarea'), label: 'T' }), h(M.Select, { ref: r('Select'), label: 'S', options: opts }), h(M.Checkbox, { ref: r('Checkbox'), label: 'C' }),
      h(M.Toggle, { ref: r('Toggle'), label: 'W' }), h(M.Slider, { ref: r('Slider'), label: 'Sl' }), h(M.Combobox, { ref: r('Combobox'), label: 'Cb', options: opts }),
      h(M.AmountInput, { ref: r('AmountInput'), label: 'A' }), h(M.DatePicker, { ref: r('DatePicker'), label: 'D', today: '2026-12-11' }),
      h(M.Dialog, { ref: r('Dialog'), open: false, title: 'D' }), h(M.Menu, { ref: r('Menu'), label: 'More', items: [] }), h(M.Card, { ref: r('Card'), label: 'L', value: '1' }),
      h(M.Link, { ref: r('Link'), href: '/a' }, 'a'), h(M.DataTable, { ref: r('DataTable'), caption: 'T', columns: [{ key: 'a', label: 'A' }], rows: [{ id: 1, a: 'x' }] }))`);
  expect(await page.evaluate(() => window.__refs)).toEqual({
    Button: 'BUTTON:button', IconButton: 'BUTTON:button', Input: 'INPUT:text', Textarea: 'TEXTAREA:textarea', Select: 'SELECT:select-one', Checkbox: 'INPUT:checkbox',
    Toggle: 'BUTTON:button', Slider: 'INPUT:range', Combobox: 'INPUT:text', AmountInput: 'INPUT:text', DatePicker: 'INPUT:text', Dialog: 'DIALOG', Menu: 'BUTTON:button',
    Card: 'SECTION', Link: 'A', DataTable: 'DIV' });
});

test('server-rendered external links hydrate without a mismatch', async ({ page }) => {
  await mount(page, `return h('div', null, 'x')`);
  await page.addScriptTag({ url: '/packages/react/node_modules/react-dom/umd/react-dom-server-legacy.browser.production.min.js' });
  const errors = await page.evaluate(async () => {
    const M = window.Monodot, h = React.createElement, errs = [];
    const tree = () => h('div', null, h(M.Link, { href: 'https://github.com' }, 'GitHub'), h(M.Button, { href: 'https://example.com' }, 'Docs'), h(M.IconButton, { href: 'https://x.com', icon: 'x', label: 'X' }), h(M.Link, { href: location.origin + '/same' }, 'Same'));
    const box = document.createElement('div'); box.innerHTML = ReactDOMServer.renderToString(tree()); document.body.appendChild(box);
    ReactDOM.hydrateRoot(box, tree(), { onRecoverableError: (e) => errs.push(e.message) });
    await new Promise((r) => setTimeout(r, 100));
    return { errs, same: box.querySelectorAll('a')[3].getAttribute('target'), ext: box.querySelector('a').getAttribute('target') };
  });
  expect(errors.errs).toEqual([]);
  expect(errors.ext).toBe('_blank');
  expect(errors.same).toBeNull(); // same-origin absolute URL becomes a normal link after mount
});

test('Textarea counter resets with a controlled value', async ({ page }) => {
  await mount(page, `function T() { const [v, set] = React.useState('hello'); return h('div', null, h(M.Textarea, { label: 'Bio', maxLength: 100, value: v, onChange: (e) => set(e.target.value) }), h('button', { id: 'reset', onClick: () => set('') }, 'Reset')); } return h(T)`);
  await expect(page.locator('.md-field-count')).toHaveText('5/100');
  await page.click('#reset');
  await expect(page.locator('.md-field-count')).toHaveText('0/100');
});

test('Toggle: a visible label names and toggles it; with name it submits like a checkbox', async ({ page }) => {
  await mount(page, `return h('form', { id: 'f' }, h('label', { htmlFor: 'wifi' }, 'Wi-Fi'), h(M.Toggle, { id: 'wifi', name: 'wifi' }))`);
  const sw = page.getByRole('switch', { name: 'Wi-Fi' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  expect(await page.evaluate(() => [...new FormData(document.getElementById('f')).keys()])).toEqual([]);
  await page.getByText('Wi-Fi').click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => Object.fromEntries(new FormData(document.getElementById('f'))))).toEqual({ wifi: 'on' });
});

test('color-scheme follows the theme (native scrollbars, selects, autofill)', async ({ page }) => {
  await mount(page, `return h('div', null, h('div', { 'data-theme': 'light', id: 'inner' }, 'x'))`);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('dark');
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('inner')).colorScheme)).toBe('light');
  await mount(page, `return h('div', null, 'x')`, { theme: 'light' });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('light');
});

test('Dialog: Escape fires onClose and onOpenChange(false); Accordion is controllable', async ({ page }) => {
  await mount(page, `window.__calls = []; function D() { const [o, set] = React.useState(true); const [acc, setAcc] = React.useState(['a']);
    return h('div', null, h(M.Dialog, { open: o, title: 'T', onClose: () => window.__calls.push('close'), onOpenChange: (v) => { window.__calls.push(v); set(v); } }, h(M.Button, null, 'Ok')),
      h(M.Accordion, { open: acc, onOpenChange: setAcc, items: [{ id: 'a', title: 'A', content: 'x' }, { id: 'b', title: 'B', content: 'y' }] })); } return h(D)`);
  // Dialog calls showModal() in an effect, which React may run a frame after mount() sees the first commit. An Escape
  // before then reaches <body> with no modal dialog and does nothing (seen on WebKit in CI). A person can't be that fast.
  await page.waitForFunction(() => document.querySelector('dialog').matches(':modal'));
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => window.__calls)).toEqual(['close', false]);
  await page.getByRole('button', { name: 'B' }).click();
  await expect(page.getByRole('button', { name: 'B' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: 'A' })).toHaveAttribute('aria-expanded', 'false');
});

test('Danger button: outlined in the error colour, never filled like primary', async ({ page }) => {
  for (const theme of ['dark', 'light']) {
    await mount(page, `return h('div', { style: { padding: 16 } }, h(M.Button, { variant: 'danger' }, 'Delete'), h(M.Button, { variant: 'primary' }, 'Save'))`, { theme });
    const [d, p] = await page.locator('.md-btn').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return { bg: s.backgroundColor, border: s.borderTopColor, color: s.color }; }));
    expect(d.bg).toBe('rgba(0, 0, 0, 0)'); expect(d.border).not.toBe(d.bg); expect(d.bg).not.toBe(p.bg);
  }
});

test('IconButton inside Tooltip: one tooltip (no native title), label not read twice', async ({ page }) => {
  await mount(page, `return h('div', { style: { padding: 48 } }, h(M.Tooltip, { content: 'Close' }, h(M.IconButton, { icon: 'x', label: 'Close' })), h(M.Tooltip, { content: 'Delete forever' }, h(M.IconButton, { icon: 'trash', label: 'Delete' })))`);
  const [a, b] = await page.locator('.md-iconbtn').evaluateAll((els) => els.map((e) => ({ title: e.getAttribute('title'), desc: e.getAttribute('aria-describedby') })));
  expect(a).toEqual({ title: null, desc: null });
  expect(b.title).toBeNull(); expect(b.desc).toBeTruthy();
});
