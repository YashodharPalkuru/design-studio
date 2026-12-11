// Regression tests for the Monodot audit fixes (December 2026). Runs in Chromium, Firefox and WebKit.
import { test, expect, mount } from './helpers.mjs';

// ₹ in the display face: Space Grotesk's own ₹ touched the next digit at display tracking. The self-hosted font has a
// wider ₹ advance (tools/fonts/patch-rupee.py). Draw "₹" then "1" the way the browser lays them out (advance + tracking)
// and measure the empty columns between their ink.
test('Display face: ₹ does not touch the next digit at display sizes', async ({ page }) => {
  await mount(page, `return h('div', null, ['display-xl', 'display-l', 'display-m'].map((v) => h(M.Text, { key: v, variant: v }, '₹1')))`);
  await page.evaluate(() => document.fonts.load('600 72px "Space Grotesk"', '₹1'));
  const gaps = await page.evaluate(() => [...document.querySelectorAll('.md-text')].map((el) => {
    const s = getComputedStyle(el), size = parseFloat(s.fontSize), track = parseFloat(s.letterSpacing) || 0;
    const c = document.createElement('canvas'); c.width = size * 3; c.height = size * 2;
    const x = c.getContext('2d', { willReadFrequently: true }); x.font = `${s.fontWeight} ${size}px ${s.fontFamily}`; x.textBaseline = 'middle';
    x.fillText('₹', 0, size); const adv = x.measureText('₹').width + track; x.fillText('1', adv, size);
    const d = x.getImageData(0, 0, c.width, c.height).data, inked = (col) => { for (let r = 0; r < c.height; r++) if (d[(r * c.width + col) * 4 + 3] > 40) return true; return false; };
    let col = 0; while (col < c.width && !inked(col)) col++;      // start of ₹
    while (col < c.width && inked(col)) col++;                    // end of ₹ (its strokes are joined)
    let gap = 0; while (col < c.width && !inked(col)) { gap++; col++; }
    return { size, gap: gap / size };
  }));
  for (const g of gaps) expect(g.gap, `gap at ${g.size}px, in em`).toBeGreaterThanOrEqual(0.03);
});

// NavBar with 5 items on a 320px phone: fits the screen and keeps 44px targets (items shrink from 56px).
test('NavBar: 5 items fit a 320px screen with 44px targets', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mount(page, `return h('div', { style: { padding: 16 } }, h(M.NavBar, { items: ['home', 'search', 'bell', 'sliders', 'user'].map((i) => ({ id: i, icon: i, label: i })) }))`);
  const widths = await page.locator('.md-nav-item').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  for (const w of widths) expect(w).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

/* ---- Audit round 1 (core components): one regression test per fixed finding id ---- */
const coarse = (page) => page.evaluate(() => matchMedia('(pointer: coarse)').matches);

test('S5/D10: Input uses the forms Field pattern: label, hint, error (icon + hidden "Error: "), control; hint stays', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Input, { id: 'pan', label: 'PAN', hint: 'As on your card', error: 'Enter your PAN' }),
    h(M.AmountInput, { id: 'amt', label: 'Amount', hint: 'In rupees', error: 'Enter an amount' }), h(M.Textarea, { label: 'Note', maxLength: 70 }))`);
  const order = (id) => page.evaluate((i) => [...document.getElementById(i).closest('.md-field').children].map((c) => c.className.split(' ')[0] || c.tagName), id);
  expect(await order('pan')).toEqual(['md-field-label', 'md-field-hint', 'md-field-error', 'md-input']);
  expect((await order('amt')).slice(0, 3)).toEqual(['md-field-label', 'md-field-hint', 'md-field-error']); // same as AmountInput
  const input = page.locator('#pan');
  await expect(input).toHaveAttribute('aria-describedby', 'pan-error pan-hint');
  await expect(input).toHaveAccessibleDescription('Error: Enter your PAN As on your card');
  await expect(page.locator('#pan-hint')).toBeVisible();
  await expect(page.locator('#pan-error .md-icon')).toBeVisible();
  await expect(page.locator('.md-field-count')).toHaveText('0/70');
});

test('A3/A25: Pagination Next/Previous keep focus at the ends (aria-disabled); gap is ink-2 and names the skipped pages', async ({ page }) => {
  await mount(page, `return h(M.Pagination, { pageCount: 3, defaultPage: 2 })`);
  const next = page.getByRole('button', { name: 'Next page' });
  await next.focus(); await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page');
  await expect(next).toHaveAttribute('aria-disabled', 'true'); await expect(next).toBeFocused(); // was: focus fell to <body>
  await page.keyboard.press('Enter'); await expect(page.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page');
  expect(await next.evaluate((e) => getComputedStyle(e).opacity)).toBe('0.4');
  await mount(page, `return h(M.Pagination, { pageCount: 20, defaultPage: 1 })`);
  const gap = page.locator('.md-pager-gap');
  await expect(gap).toContainText('Pages 6 to 19 skipped');
  expect(await gap.evaluate((e) => getComputedStyle(e).color)).toBe(await page.evaluate(() => { const d = document.createElement('i'); d.style.color = 'var(--ink-2)'; document.body.append(d); return getComputedStyle(d).color; }));
});

test('A4: FileUpload Remove moves focus to the next file, then the previous, then Choose files', async ({ page }) => {
  await mount(page, `return h(M.FileUpload, { label: 'Documents', multiple: true })`);
  await page.locator('input[type=file]').setInputFiles(['a', 'b', 'c'].map((n) => ({ name: n + '.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') })));
  await page.getByRole('button', { name: 'Remove b.pdf' }).click();
  await expect(page.getByRole('button', { name: 'Remove c.pdf' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Remove a.pdf' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeFocused();
  await expect(page.locator('.md-drop-text')).toHaveText('Drop here or Choose files');
});

test('A6: a sticky SiteHeader never covers the focused link (scroll-padding-top)', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.SiteHeader, { brand: 'Brand', links: [{ label: 'Home', href: '#' }] }),
    Array.from({ length: 40 }, (_, i) => h('p', { key: i }, h('a', { href: '#', id: 'l' + i }, 'Link ' + i))))`);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  // WebKit does not scroll on programmatic focus(); scrollIntoView uses the same snap rules (scroll-padding) as focus navigation.
  await page.locator('#l3').focus(); await page.evaluate(() => document.getElementById('l3').scrollIntoView({ block: 'start' }));
  const r = await page.evaluate(() => ({ link: document.getElementById('l3').getBoundingClientRect().top, bar: document.querySelector('.md-site').getBoundingClientRect().bottom }));
  expect(r.link).toBeGreaterThanOrEqual(r.bar);
});

test('A9: a tooltip opened by hover closes on Escape while focus is elsewhere', async ({ page }) => {
  await mount(page, `return h('div', { className: 'md-row' }, h(M.Button, null, 'Other'), h(M.Tooltip, { content: 'Synced' }, h(M.Badge, null, 'Live')))`);
  await page.getByRole('button', { name: 'Other' }).focus();
  await page.getByText('Live').hover();
  await expect(page.locator('.md-tip')).toHaveClass(/is-open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.md-tip')).not.toHaveClass(/is-open/);
});

test('A10/A28/D32: Combobox active option has the focus ring, arrows skip disabled options, status says results', async ({ page }) => {
  await mount(page, `return h(M.Combobox, { label: 'City', options: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta', disabled: true }, { value: 'c', label: 'Gamma' }] })`);
  const box = page.getByRole('combobox', { name: 'City' });
  await box.focus(); await page.keyboard.press('ArrowDown');
  await expect(box).toHaveAttribute('aria-activedescendant', /-o-0$/);
  await page.keyboard.press('ArrowDown');
  await expect(box).toHaveAttribute('aria-activedescendant', /-o-2$/); // skipped Beta
  const opt = page.getByRole('option', { name: 'Gamma' });
  expect(await opt.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
  await expect(page.locator('.md-combo [role=status]')).toHaveText('3 results');
});

const TOAST_DIALOG = `window.__log = []; function D() { const [o, set] = React.useState(false); const t = M.useToast();
  return h('div', null, h(M.Button, { onClick: () => set(true) }, 'Open'),
    h(M.Dialog, { open: o, onClose: () => set(false), title: 'Edit' }, h(M.Button, { onClick: () => t.snackbar('Saved', { persist: true, action: { label: 'Undo', onClick: () => __log.push('undo') } }) }, 'Save'))); }
  return h(M.ToastProvider, null, h(D))`;
test('S6: a toast fired inside a modal Dialog is on top (hit-testable) and its action works', async ({ page }) => {
  await mount(page, TOAST_DIALOG);
  await page.getByRole('button', { name: 'Open' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeVisible();
  const hit = await undo.evaluate((b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b; });
  expect(hit).toBe(true);
  await undo.click();
  expect(await page.evaluate(() => window.__log)).toEqual(['undo']);
  await expect(page.getByRole('dialog', { name: 'Edit' })).toBeVisible(); // the dialog stays open
});

test('A5: Tabbing into a toast and dismissing it returns focus to where the user came from', async ({ page }) => {
  await mount(page, `function T() { const t = M.useToast(); return h(M.Button, { onClick: () => t('Saved', { persist: true }) }, 'Save'); } return h(M.ToastProvider, null, h(T))`);
  const save = page.getByRole('button', { name: 'Save' });
  await save.click();
  await save.focus(); await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Dismiss' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.md-toast')).toHaveCount(0);
  await expect(save).toBeFocused(); // was: <body>
});

test('A8: on a phone the toast stack never covers the focused control (scroll-padding-bottom)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await mount(page, `function T() { const t = M.useToast(); React.useEffect(() => { t.snackbar('Archived', { persist: true, action: { label: 'Undo', onClick() {} } }); }, []);
    return h('div', null, Array.from({ length: 30 }, (_, i) => h('p', { key: i }, h('button', { id: 'b' + i }, 'Button ' + i)))); } return h(M.ToastProvider, null, h(T))`);
  await expect(page.locator('.md-toast')).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('#b14').focus();
  const r = await page.evaluate(() => ({ b: document.getElementById('b14').getBoundingClientRect().bottom, t: document.querySelector('.md-toast').getBoundingClientRect().top }));
  expect(r.b).toBeLessThanOrEqual(r.t);
});

test('A13/S23/S16: SegmentedControl selected ring is line-strong, the track fits its options, disabled segments are dimmed', async ({ page }) => {
  await mount(page, `return h('div', { style: { display: 'flex', flexDirection: 'column', width: 600 } },
    h(M.SegmentedControl, { label: 'View', options: [{ value: 'd', label: 'Day' }, { value: 'w', label: 'Week', disabled: true }] }),
    h(M.SegmentedControl, { label: 'Fill', fill: true, options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] }))`);
  const [seg, fill] = await page.locator('.md-seg').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  expect(seg).toBeLessThan(300); expect(fill).toBe(600);
  expect(await page.locator('.md-seg-item.is-on').first().evaluate((e) => getComputedStyle(e).boxShadow)).toMatch(/inset/);
  expect(await page.locator('.md-seg-item.is-disabled').evaluate((e) => getComputedStyle(e).opacity)).toBe('0.4');
  await expect(page.getByRole('radio', { name: 'Week' })).toBeDisabled();
});

test('A14/S16: Tabs arrows follow RTL and skip disabled tabs', async ({ page }) => {
  await mount(page, `return h('div', { dir: 'rtl' }, h(M.Tabs, { label: 'S', tabs: [{ id: 'a', label: 'One', content: '1' }, { id: 'b', label: 'Two', content: '2', disabled: true }, { id: 'c', label: 'Three', content: '3' }] }))`);
  await page.getByRole('tab', { name: 'One' }).focus();
  await page.keyboard.press('ArrowLeft'); // visually left = next in RTL
  await expect(page.getByRole('tab', { name: 'Three' })).toBeFocused();
  expect(await page.getByRole('tab', { name: 'Two' }).evaluate((e) => getComputedStyle(e).opacity)).toBe('0.4');
});

test('A15: RTL mirrors direction icons and moves the select chevron to the start side', async ({ page }) => {
  await mount(page, `return h('div', { dir: 'rtl', style: { width: 300 } }, h(M.Breadcrumb, { items: [{ label: 'Home', href: '#' }, { label: 'Here' }] }), h(M.Select, { label: 'City', options: [{ value: 'a', label: 'A' }] }))`);
  expect(await page.locator('.md-crumb-sep').evaluate((e) => getComputedStyle(e).transform)).toBe('matrix(-1, 0, 0, 1, 0, 0)');
  const r = await page.evaluate(() => ({ chev: document.querySelector('.md-select-chev').getBoundingClientRect().left, sel: document.querySelector('.md-select select').getBoundingClientRect().left }));
  expect(r.chev - r.sel).toBeLessThan(40);
});

test('A20: Slider with format sets aria-valuetext', async ({ page }) => {
  await mount(page, `return h(M.Slider, { label: 'Budget', id: 'bud', min: 0, max: 50000, defaultValue: 25000, format: (v) => '₹' + v.toLocaleString('en-IN') })`);
  await expect(page.locator('#bud')).toHaveAttribute('aria-valuetext', '₹25,000');
});

test('A21/A33: Menu opens with ArrowDown/ArrowUp, Home/End and type-ahead work; aria-controls only while open', async ({ page }) => {
  await mount(page, `return h(M.Menu, { label: 'More', items: [{ label: 'Edit' }, { label: 'Copy' }, { label: 'Delete' }] })`);
  const btn = page.getByRole('button', { name: 'More' });
  expect(await btn.getAttribute('aria-controls')).toBeNull();
  await btn.focus(); await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
  expect(await btn.getAttribute('aria-controls')).toBeTruthy();
  await page.keyboard.press('Home'); await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused();
  await page.keyboard.press('End'); await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
  await page.keyboard.press('c'); await expect(page.getByRole('menuitem', { name: 'Copy' })).toBeFocused();
  await page.keyboard.press('Escape'); await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused();
});

test('A23: core Table is a named, focusable region only when it scrolls', async ({ page }) => {
  const cols = `[{ key: 'a', label: 'Alpha' }, { key: 'b', label: 'Beta' }, { key: 'c', label: 'Gamma' }]`;
  await mount(page, `return h('div', null, h('div', { style: { width: 600 } }, h(M.Table, { caption: 'Wide', columns: ${cols}, rows: [{ id: 1, a: 'x', b: 'y', c: 'z' }] })),
    h('div', { style: { width: 120 } }, h(M.Table, { caption: 'Narrow', columns: ${cols}, rows: [{ id: 1, a: 'xxxxxxxx', b: 'yyyyyyyy', c: 'zzzzzzzz' }] })))`);
  await expect(page.getByRole('region', { name: 'Narrow' })).toHaveAttribute('tabindex', '0');
  await expect(page.getByRole('region', { name: 'Wide' })).toHaveCount(0);
  expect(await page.locator('.md-table-wrap').first().getAttribute('tabindex')).toBeNull();
});

test('A24: Accordion and EmptyState take a headingLevel', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Accordion, { headingLevel: 4, items: [{ id: 'a', title: 'Shipping', content: 'x' }] }), h(M.EmptyState, { headingLevel: 3, title: 'Nothing' }))`);
  await expect(page.getByRole('heading', { level: 4, name: 'Shipping' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Nothing' })).toBeVisible();
});

test('A30: on touch screens tabs and pager buttons get a 44px hit area', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Tabs, { label: 'S', tabs: [{ id: 'a', label: 'One', content: '1' }] }), h(M.Pagination, { pageCount: 5 }))`);
  test.skip(!(await coarse(page)), 'coarse pointer only');
  expect((await page.locator('.md-tab').boundingBox()).height).toBeGreaterThanOrEqual(44);
  const [a, b] = await page.locator('.md-pager-btn').evaluateAll((els) => els.slice(0, 2).map((e) => e.getBoundingClientRect()));
  expect(b.left - a.right).toBeGreaterThanOrEqual(8); // 36px buttons + 4px hit overhang each side: no overlap
});

test('A32/S10: light control border is #7a7a7a; Skeleton uses the skeleton token', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Input, { label: 'Name' }), h(M.Skeleton, { width: 100 }))`, { theme: 'light' });
  expect(await page.locator('.md-input').evaluate((e) => getComputedStyle(e).borderTopColor)).toBe('rgb(122, 122, 122)');
  expect(await page.locator('.md-skeleton').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(222, 222, 222)');
});

test('S11/S15: a one-line toast is 48px tall, a chip 32px; toast buttons and chips show hover', async ({ page }) => {
  await mount(page, `function T() { const t = M.useToast(); React.useEffect(() => { t('Saved', { persist: true, action: { label: 'Undo', onClick() {} } }); }, []); return h(M.Chip, { label: 'Pune', onClick() {} }); }
    return h(M.ToastProvider, null, h(T))`);
  expect((await page.locator('.md-toast').boundingBox()).height).toBe(48);
  expect((await page.locator('.md-chip').boundingBox()).height).toBe(32);
  test.skip(await coarse(page), 'hover is gated to hover devices');
  for (const sel of ['.md-toast-action', '.md-toast-close', '.md-chip-main']) {
    await page.locator(sel).hover();
    expect(await page.locator(sel).evaluate((e) => getComputedStyle(e).backgroundImage), sel).toContain('gradient');
  }
});

test('S19: toast count and timing defaults come from the tokens', async ({ page }) => {
  await mount(page, `document.documentElement.style.setProperty('--component-toast-max-visible', '1');
    function T() { const t = M.useToast(); window.__t = t; return h('p', null, 'App'); } return h(M.ToastProvider, null, h(T))`);
  await page.waitForFunction(() => window.__t);
  await page.evaluate(() => { window.__t('One', { persist: true }); window.__t('Two', { persist: true }); });
  await expect(page.locator('.md-toast')).toHaveCount(1);
  await expect(page.getByText('+1 more')).toBeVisible();
});

test('S22: AppShell desktop title lines up with the content column', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await mount(page, `return h(M.AppShell, { title: 'Home', items: [{ id: 'h', icon: 'home', label: 'Home' }] }, h(M.Card, { label: 'A', value: '1' }))`);
  const t = await page.locator('.md-shell-main .md-topbar-title').boundingBox(); const c = await page.locator('.md-card').boundingBox();
  expect(Math.abs(t.x - c.x)).toBeLessThanOrEqual(1);
});

test('S27/D29: a Dialog with no control shows no UA ring; toast.update(id, { variant: "error" }) becomes an alert', async ({ page }) => {
  await mount(page, `function T() { const t = M.useToast(); window.__t = t; return h(M.Dialog, { open: true, title: 'Info' }, 'Read only'); } return h(M.ToastProvider, null, h(T))`);
  expect(await page.locator('dialog').evaluate((d) => getComputedStyle(d).outlineStyle)).toBe('none');
  await page.evaluate(() => { const id = window.__t('Uploading', { persist: true }); window.__t.update(id, { msg: 'Upload failed', variant: 'error' }); });
  await expect(page.locator('[aria-live=assertive] .md-toast.is-alert')).toContainText('Upload failed');
});

test('Card: a display value never wraps when two stat cards share a 320px row', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await mount(page, `return h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: 16 } }, h(M.Card, { label: 'Battery', value: '72%' }), h(M.Card, { label: 'Rec', value: '02:14', live: true }))`);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(100);
  for (const v of ['72%', '02:14']) {
    const m = await page.locator('.md-card-value', { hasText: v }).evaluate((e) => ({ h: e.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(e).fontSize) * 1.08, fits: e.scrollWidth <= e.clientWidth + 1 }));
    expect(m.fits, v).toBe(true); expect(m.h, v + ' is one line').toBeLessThan(m.lh * 1.5);
  }
});

test('D11: StringsProvider replaces built-in strings', async ({ page }) => {
  await mount(page, `return h(M.StringsProvider, { strings: { nextPage: 'अगला पेज', previousPage: 'पिछला पेज', page: (n) => 'पेज ' + n, pagination: 'पेज' } }, h(M.Pagination, { pageCount: 3 }))`);
  await expect(page.getByRole('navigation', { name: 'पेज' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'अगला पेज' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'पेज 2' })).toBeVisible();
});
