// Real-browser interaction tests for Monodot components (Chromium).
import AxeBuilder from '@axe-core/playwright';
import { test, expect, mount } from './helpers.mjs';

test('fonts are self-hosted and load', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Card, { label: 'Battery', value: '72%' }), h(M.Button, null, 'Save'), h('p', null, '₹1,20,000'))`);
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(async () => {
    const want = ['400 16px Inter', '500 16px Inter', '400 12px "Space Mono"', '700 12px "Space Mono"', '600 48px "Space Grotesk"', '700 48px "Space Grotesk"'];
    await Promise.all(want.map((f) => document.fonts.load(f, 'A₹')));
    return want.map((f) => [f, document.fonts.check(f, 'A₹')]);
  });
  for (const [f, loaded] of ok) expect(loaded, f).toBe(true);
  const v = await page.locator('.md-card-value').evaluate((el) => { const cs = getComputedStyle(el); return { family: cs.fontFamily, weight: cs.fontWeight, ls: cs.letterSpacing, ff: cs.fontFeatureSettings, size: cs.fontSize }; });
  expect(v.family).toMatch(/^"?Space Grotesk"?,/);
  expect(v.weight).toBe('600');
  expect(v.ff).toContain('"tnum"');
  expect(parseFloat(v.ls) / parseFloat(v.size)).toBeCloseTo(-0.02, 3);
});

test('Toggle switches by click and keyboard', async ({ page }) => {
  await mount(page, `return h(M.Toggle, { label: 'Wi-Fi' })`);
  const sw = page.getByRole('switch', { name: 'Wi-Fi' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await sw.focus(); await page.keyboard.press('Space');
  await expect(sw).toHaveAttribute('aria-checked', 'false');
});

test('Checkbox toggles from its label', async ({ page }) => {
  await mount(page, `return h(M.Checkbox, { label: 'Agree' })`);
  await page.getByText('Agree').click();
  await expect(page.getByRole('checkbox', { name: 'Agree' })).toBeChecked();
});

test('Tabs: arrow keys, Home and End move selection and focus', async ({ page }) => {
  await mount(page, `return h(M.Tabs, { label: 'Sections', tabs: [{ id: 'a', label: 'One', content: 'Panel one' }, { id: 'b', label: 'Two', content: 'Panel two' }, { id: 'c', label: 'Three', content: 'Panel three' }] })`);
  await page.getByRole('tab', { name: 'One' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Two' })).toBeFocused();
  await expect(page.getByRole('tabpanel')).toHaveText('Panel two');
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Three' })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true');
});

test('SegmentedControl and RadioGroup select one option', async ({ page }) => {
  await mount(page, `return h('div', null,
    h(M.SegmentedControl, { label: 'View', options: [{ value: 'd', label: 'Day' }, { value: 'w', label: 'Week' }] }),
    h(M.RadioGroup, { label: 'Plan', options: [{ value: 'a', label: 'Basic' }, { value: 'b', label: 'Pro' }], defaultValue: 'a' }))`);
  await page.getByText('Week').click();
  await expect(page.getByRole('radio', { name: 'Week' })).toBeChecked();
  await expect(page.locator('.md-seg-item.is-on')).toHaveText('Week');
  await page.getByText('Pro').click();
  await expect(page.getByRole('radio', { name: 'Pro' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Basic' })).not.toBeChecked();
});

test('Slider responds to keyboard and shows value', async ({ page }) => {
  await mount(page, `return h(M.Slider, { label: 'Volume', defaultValue: 40 })`);
  const s = page.getByRole('slider', { name: 'Volume' });
  await s.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  await expect(page.locator('output')).toHaveText('42');
  await page.keyboard.press('End');
  await expect(page.locator('output')).toHaveText('100');
});

test('Select and Input: value, error wiring', async ({ page }) => {
  await mount(page, `return h('div', null,
    h(M.Select, { label: 'City', placeholder: 'Choose', options: [{ value: 'hyd', label: 'Hyderabad' }, { value: 'blr', label: 'Bengaluru' }] }),
    h(M.Input, { label: 'Name', error: 'Required' }))`);
  await page.getByLabel('City').selectOption('blr');
  await expect(page.getByLabel('City')).toHaveValue('blr');
  const input = page.getByLabel('Name');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription('Error: Required'); // one Field pattern: hidden "Error: " prefix
  await input.fill('Yash');
  await expect(input).toHaveValue('Yash');
});

test('Dialog: opens modal, Escape and backdrop close it', async ({ page }) => {
  await mount(page, `function D() { const [o, set] = React.useState(false);
    return h('div', null, h(M.Button, { onClick: () => set(true) }, 'Open'),
      h(M.Dialog, { open: o, onClose: () => set(false), title: 'Delete file?', actions: h(M.Button, { onClick: () => set(false) }, 'Cancel') }, 'This cannot be undone.')); }
    return h(D)`);
  await page.getByRole('button', { name: 'Open' }).click();
  const dlg = page.getByRole('dialog', { name: 'Delete file?' });
  await expect(dlg).toBeVisible();
  expect(await dlg.evaluate((d) => d.matches(':modal'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(page.getByRole('button', { name: 'Open' })).toBeFocused();
  await page.getByRole('button', { name: 'Open' }).click();
  await page.mouse.click(5, 5);
  await expect(dlg).toBeHidden();
});

test('Sheet closes from its close button', async ({ page }) => {
  await mount(page, `function S() { const [o, set] = React.useState(true);
    return h(M.Sheet, { open: o, onClose: () => set(false), title: 'Filters' }, 'Body'); } return h(S)`);
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeHidden();
});

test('Menu: keyboard navigation, select, Escape returns focus', async ({ page }) => {
  await mount(page, `window.__log = [];
    return h(M.Menu, { label: 'More', items: [{ label: 'Edit', icon: 'edit', onSelect: () => __log.push('edit') }, { label: 'Share', onSelect: () => __log.push('share') }, { separator: true }, { label: 'Delete', danger: true, onSelect: () => __log.push('delete') }] })`);
  const btn = page.getByRole('button', { name: 'More' });
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Share' })).toBeFocused();
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(btn).toBeFocused();
  await btn.click();
  await page.getByRole('menuitem', { name: 'Share' }).click();
  expect(await page.evaluate(() => window.__log)).toEqual(['share']);
  await btn.click();
  await page.mouse.click(5, 600);
  await expect(page.getByRole('menu')).toHaveCount(0);
});

test('Toast appears in a live region and can be dismissed', async ({ page }) => {
  await mount(page, `function T() { const toast = M.useToast(); return h(M.Button, { onClick: () => toast('Saved', { persist: true }) }, 'Save'); }
    return h(M.ToastProvider, null, h(T))`);
  await page.getByRole('button', { name: 'Save' }).click();
  // Live region: aria-live on the list (role=status is not allowed on <ol>, axe aria-allowed-role).
  const live = page.locator('ol[aria-live="polite"]');
  await expect(live).toContainText('Saved');
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(live).not.toContainText('Saved');
});

test('Tooltip shows on keyboard focus and hides on Escape', async ({ page }) => {
  await mount(page, `return h(M.Tooltip, { content: 'Add item' }, h(M.IconButton, { icon: 'plus', label: 'Add' }))`);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Add' })).toBeFocused();
  await expect(page.getByRole('tooltip')).toHaveClass(/is-open/);
  await expect(page.getByRole('tooltip')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', { name: 'Add' })).toHaveAccessibleDescription('Add item');
  await page.keyboard.press('Escape');
  // Closed bubble is display:none (0.5.0), so it leaves the accessibility tree and takes no space.
  await expect(page.locator('.md-tip')).not.toHaveClass(/is-open/);
  await expect(page.locator('.md-tip')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Add' })).toHaveAccessibleDescription('Add item');
});

test('Keyboard focus ring is visible on controls', async ({ page }) => {
  await mount(page, `return h('div', { className: 'md-row' }, h(M.Button, { variant: 'primary' }, 'Primary'), h(M.Button, null, 'Second'), h(M.Toggle, { label: 'T' }))`);
  for (const name of ['Primary', 'Second', 'T']) {
    await page.keyboard.press('Tab');
    const el = page.getByRole(name === 'T' ? 'switch' : 'button', { name });
    await expect(el).toBeFocused();
    const o = await el.evaluate((e) => { const s = getComputedStyle(e); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }; });
    expect(o.style, name).not.toBe('none');
    expect(o.width, name).toBeGreaterThanOrEqual(2);
  }
});

test('AppShell: bottom nav on phone, sidebar on desktop', async ({ page }) => {
  const code = `return h(M.AppShell, { title: 'Home', items: [{ id: 'h', icon: 'home', label: 'Home' }, { id: 's', icon: 'settings', label: 'Settings' }] }, h('p', null, 'Content'))`;
  await page.setViewportSize({ width: 390, height: 800 });
  await mount(page, code);
  await expect(page.locator('.md-nav')).toBeVisible();
  await expect(page.locator('.md-sidebar')).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('.md-sidebar')).toBeVisible();
  await expect(page.locator('.md-nav')).toBeHidden();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
});

// 1ms (not 0) on purpose: transitionend events still fire, so JS that waits for them does not hang.
test('Reduced motion removes transitions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, `return h(M.Toggle, { label: 'T' })`);
  const d = await page.getByRole('switch').evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(d.split(',').every((x) => parseFloat(x) <= 0.001)).toBe(true);
});

test('Forced colours keep control borders visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await mount(page, `return h('div', { className: 'md-row' }, h(M.Button, { variant: 'primary' }, 'Go'), h(M.Toggle, { label: 'T' }))`);
  for (const loc of [page.getByRole('button', { name: 'Go' }), page.getByRole('switch')]) {
    const b = await loc.evaluate((e) => { const s = getComputedStyle(e); return [s.borderTopStyle, parseFloat(s.borderTopWidth)]; });
    expect(b[0]).not.toBe('none'); expect(b[1]).toBeGreaterThan(0);
  }
});

test('Indian scripts: labels drop uppercase and tracking under lang="hi"', async ({ page }) => {
  await mount(page, `return h('div', { lang: 'hi' }, h(M.Button, null, 'सहेजें'))`);
  const s = await page.getByRole('button').evaluate((e) => { const c = getComputedStyle(e); return [c.textTransform, c.letterSpacing]; });
  expect(s[0]).toBe('none');
  expect(['normal', '0px']).toContain(s[1]);
});

for (const theme of ['dark', 'light']) {
  test(`axe: no WCAG A/AA violations (${theme})`, async ({ page }) => {
    await mount(page, `return h('main', null, h('h1', null, 'Gallery'),
      h('div', { className: 'md-row' }, h(M.Button, { variant: 'primary' }, 'Save'), h(M.Button, null, 'Cancel'), h(M.Button, { variant: 'ghost' }, 'Skip'), h(M.IconButton, { icon: 'plus', label: 'Add' })),
      h(M.Input, { label: 'Name', hint: 'As on PAN' }), h(M.Input, { label: 'Email', error: 'Required' }), h(M.Textarea, { label: 'Note', maxLength: 70 }),
      h(M.Select, { label: 'City', placeholder: 'Choose', options: [{ value: 'hyd', label: 'Hyderabad' }] }), h(M.DateField, { label: 'Date' }),
      h(M.Checkbox, { label: 'Agree' }), h(M.RadioGroup, { label: 'Plan', options: [{ value: 'a', label: 'Basic' }, { value: 'b', label: 'Pro' }], defaultValue: 'a' }),
      h(M.Toggle, { label: 'Wi-Fi', defaultChecked: true }), h(M.Slider, { label: 'Volume', defaultValue: 40 }),
      h(M.SegmentedControl, { label: 'View', options: [{ value: 'd', label: 'Day' }, { value: 'w', label: 'Week' }] }),
      h(M.Tabs, { label: 'Sections', tabs: [{ id: 'a', label: 'One', content: 'x' }, { id: 'b', label: 'Two', content: 'y' }] }),
      h(M.Card, { label: 'Battery', value: '72%', live: true }), h(M.List, { label: 'Settings' }, h(M.ListItem, { title: 'Wi-Fi', meta: 'On', onClick: () => {} })),
      h(M.Badge, { variant: 'accent', dot: true }, 'Live'), h(M.Avatar, { name: 'Yash P' }),
      h(M.Table, { caption: 'Usage', columns: [{ key: 'a', label: 'App' }, { key: 'n', label: 'MB', numeric: true }], rows: [{ id: 1, a: 'Maps', n: 120 }] }),
      h(M.Progress, { value: 40, label: 'Upload' }), h(M.Progress, { value: 3, max: 10, variant: 'dots', label: 'Steps' }),
      h(M.EmptyState, { title: 'Nothing here', body: 'Add an item to start.' }),
      h(M.NavBar, { items: [{ id: 'h', icon: 'home', label: 'Home' }, { id: 's', icon: 'settings', label: 'Settings' }] }))`, { theme });
    await page.evaluate(() => document.fonts.ready);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target}`)).toEqual([]);
  });
}

/* ---- Audit fixes: layout, states, red budget, hit areas, aliases ---- */

test('Card values scale inside narrow columns and never clip (phone)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await mount(page, `return h(M.Container, null, h(M.Grid, null,
    h(M.Col, { span: 2 }, h(M.Card, { label: 'Rec', value: '02:14' })),
    h(M.Col, { span: 2 }, h(M.Card, { label: 'Steps', value: '8.4K' })),
    h(M.Col, { span: 4 }, h(M.Card, { label: 'Long', value: '12:34:56' }))))`);
  await page.evaluate(() => document.fonts.ready);
  for (const v of ['02:14', '8.4K', '12:34:56']) {
    const el = page.locator('.md-card-value', { hasText: v });
    const fits = await el.evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= e.closest('.md-card').getBoundingClientRect().right);
    expect(fits, v).toBe(true);
  }
});

test('Red budget: toggle-on, active nav and tabs are ink, not red', async ({ page }) => {
  for (const theme of ['dark', 'light']) {
    await mount(page, `return h('div', null, h(M.Toggle, { label: 'T', defaultChecked: true }),
      h(M.NavBar, { items: [{ id: 'h', icon: 'home', label: 'Home' }, { id: 's', icon: 'settings', label: 'S' }] }),
      h(M.Tabs, { label: 'x', tabs: [{ id: 'a', label: 'A', content: 'a' }, { id: 'b', label: 'B', content: 'b' }] }),
      h(M.Sidebar, { items: [{ id: 'h', icon: 'home', label: 'Home' }] }))`, { theme });
    const c = await page.evaluate(() => {
      const g = (sel, prop, pseudo) => getComputedStyle(document.querySelector(sel), pseudo)[prop];
      return { toggle: g('.md-toggle', 'backgroundColor'), thumb: g('.md-toggle', 'backgroundColor', '::after'), dot: g('[aria-current="page"] .md-nav-dot', 'backgroundColor'),
        tab: g('.md-tab[aria-selected="true"]', 'backgroundColor', '::after'), side: g('.md-sidebar-item .md-icon', 'color'), ink: getComputedStyle(document.body).getPropertyValue('--ink').trim() };
    });
    const red = /^rgb\((208, 42, 6|255, 84, 56)\)$/; // #d02a06 / #ff5438
    for (const k of ["toggle", "dot", "tab", "side"]) expect(c[k], `${theme} ${k}`).not.toMatch(/^rgb\((208, 42, 6|255, 84, 56)\)/);
    expect(red.test('rgb(208, 42, 6)')).toBe(true);
    expect(c.thumb, `${theme} thumb`).not.toBe(c.toggle);
  }
});

test('Pressed state shows on press and hover is gated to hover devices', async ({ page }) => {
  await mount(page, `return h('div', { className: 'md-row' }, h(M.Button, null, 'Press'), h(M.Button, { variant: 'primary' }, 'Go'))`);
  const btn = page.getByRole('button', { name: 'Press' });
  await btn.hover(); await page.mouse.down();
  expect(await btn.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('linear-gradient');
  await page.mouse.up();
  expect(await btn.evaluate((e) => getComputedStyle(e).backgroundImage)).toBe('none');
  const gated = await page.evaluate(() => [...document.styleSheets].flatMap((s) => [...s.cssRules]).filter((r) => r.selectorText && r.selectorText.includes(':hover')).length);
  expect(gated, 'ungated :hover rules at top level').toBe(0);
});

test('Small controls have a 44px hit area', async ({ page }) => {
  await mount(page, `return h('div', { className: 'md-row' }, h(M.Button, { size: 'sm' }, 'Small'), h(M.IconButton, { icon: 'plus', label: 'Add', size: 'sm' }), h(M.Toggle, { label: 'T' }))`);
  for (const [role, name] of [['button', 'Small'], ['button', 'Add'], ['switch', 'T']]) {
    const box = await page.getByRole(role, { name }).boundingBox();
    const hit = await page.getByRole(role, { name }).evaluate((e) => { const out = []; for (const ps of ['::before', '::after']) { const s = getComputedStyle(e, ps); if (s.content !== 'none') out.push([parseFloat(s.width), parseFloat(s.height)]); } return out; });
    const ok = hit.some(([w, hh]) => w >= 44 && hh >= 44) || (box.width >= 44 && box.height >= 44);
    expect(ok, name).toBe(true);
  }
});

test('Deprecated aliases still work: Toast tone, Menu onSelect; icon accepts a component', async ({ page }) => {
  await mount(page, `window.__log = [];
    const Star = (p) => h('svg', { ...p, viewBox: '0 0 24 24', 'data-star': '1' }, h('path', { d: 'M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z' }));
    function T() { const toast = M.useToast(); return h(M.Button, { onClick: () => toast('Failed', { tone: 'alert', persist: true }), icon: Star }, 'Go'); }
    return h(M.ToastProvider, null, h(T), h(M.Menu, { label: 'More', items: [{ label: 'Old', onSelect: () => __log.push('old') }, { label: 'New', onClick: () => __log.push('new') }] }))`);
  await expect(page.locator('[data-star]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Go' }).click();
  await expect(page.locator('.md-toast.is-alert')).toBeVisible();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Old' }).click();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'New' }).click();
  expect(await page.evaluate(() => window.__log)).toEqual(['old', 'new']);
});

/* ---- Phase 2 components ---- */
test('Chip toggles, removes, and has accessible names', async ({ page }) => {
  await mount(page, `window.__log = []; function C() { const [on, set] = React.useState(false);
    return h('div', { className: 'md-row' }, h(M.Chip, { label: 'Hyderabad', selected: on, onClick: () => set(!on) }), h(M.Chip, { label: 'Pune', onRemove: () => __log.push('rm') })); } return h(C)`);
  const chip = page.getByRole('button', { name: 'Hyderabad' });
  await expect(chip).toHaveAttribute('aria-pressed', 'false');
  await chip.click(); await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Remove Pune' }).click();
  expect(await page.evaluate(() => window.__log)).toEqual(['rm']);
});

test('Accordion: single-open, keyboard, aria-expanded', async ({ page }) => {
  await mount(page, `return h(M.Accordion, { items: [{ id: 'a', title: 'Shipping', content: 'Ships in 2 days' }, { id: 'b', title: 'Returns', content: 'Return in 7 days' }] })`);
  const a = page.getByRole('button', { name: 'Shipping' }), b = page.getByRole('button', { name: 'Returns' });
  await a.click(); await expect(a).toHaveAttribute('aria-expanded', 'true'); await expect(page.getByRole('region', { name: 'Shipping' })).toBeVisible();
  await page.keyboard.press('ArrowDown'); await expect(b).toBeFocused();
  await page.keyboard.press('Enter'); await expect(b).toHaveAttribute('aria-expanded', 'true'); await expect(a).toHaveAttribute('aria-expanded', 'false');
});

test('Pagination: next, prev, ellipsis, disabled ends', async ({ page }) => {
  await mount(page, `return h(M.Pagination, { pageCount: 20, defaultPage: 1 })`);
  await expect(page.getByRole('button', { name: 'Previous page' })).toBeDisabled();
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByRole('button', { name: 'Page 2', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Page 20' }).click();
  await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();
  await expect(page.locator('.md-pager-gap').first()).toBeVisible();
});

test('Popover opens, closes with Escape and returns focus', async ({ page }) => {
  await mount(page, `return h(M.Popover, { label: 'Filters' }, h('p', null, 'Panel body'))`);
  const b = page.getByRole('button', { name: 'Filters' });
  await b.click(); await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible(); await expect(b).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); await expect(b).toBeFocused();
});

test('Combobox: filter, arrows, Enter, Escape, empty state', async ({ page }) => {
  await mount(page, `window.__log = []; return h(M.Combobox, { label: 'City', options: [{ value: 'hyd', label: 'Hyderabad' }, { value: 'blr', label: 'Bengaluru' }, { value: 'bom', label: 'Mumbai' }], onChange: (v) => __log.push(v) })`);
  const box = page.getByRole('combobox', { name: 'City' });
  await box.click(); await box.fill('u');
  await expect(page.getByRole('option')).toHaveCount(2);
  await expect(box).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(box).toHaveAttribute('aria-activedescendant', /-o-1$/);
  await page.keyboard.press('Enter');
  await expect(box).toHaveValue('Mumbai'); await expect(page.getByRole('listbox')).toHaveCount(0);
  expect(await page.evaluate(() => window.__log)).toEqual(['bom']);
  await box.fill('zzz'); await expect(page.locator('.md-combo-empty')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(box).toHaveValue('Mumbai');
  await box.click(); await page.getByRole('option', { name: 'Bengaluru' }).click();
  await expect(box).toHaveValue('Bengaluru');
});

test('FileUpload: accepts valid, rejects wrong type and too large, removes', async ({ page }) => {
  await mount(page, `window.__n = 0; return h(M.FileUpload, { label: 'Documents', accept: '.pdf', maxSize: 1024, multiple: true, hint: 'PDF up to 1 KB', onChange: (f) => { window.__n = f.length; } })`);
  const input = page.locator('input[type=file]');
  await input.setInputFiles([{ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }, { name: 'b.png', mimeType: 'image/png', buffer: Buffer.from('x') }, { name: 'big.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(2048) }]);
  await expect(page.getByRole('list', { name: 'Selected files' })).toContainText('a.pdf');
  await expect(page.getByRole('alert')).toContainText('Choose a PDF file (b.png is not)'); // errors say how to fix it
  await expect(page.getByRole('alert')).toContainText('Choose a file smaller than 1 KB (big.pdf is 2 KB)');
  await page.getByRole('button', { name: 'Remove a.pdf' }).click();
  await expect(page.getByRole('list', { name: 'Selected files' })).toHaveCount(0);
});

test('Link opens external in new tab safely; Breadcrumb marks current page', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Link, { href: 'https://example.com/docs', external: true }, 'Docs'), h(M.Breadcrumb, { items: [{ label: 'Home', href: '/' }, { label: 'Settings', href: '/s' }, { label: 'Profile' }] }))`);
  const l = page.getByRole('link', { name: /Docs/ });
  await expect(l).toHaveAttribute('target', '_blank'); await expect(l).toHaveAttribute('rel', /noopener/);
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByText('Profile')).toHaveAttribute('aria-current', 'page');
});

test('Alert roles: error is assertive, info is polite; Divider labelled', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Alert, { variant: 'error', title: 'Payment failed' }, 'Card declined'), h(M.Alert, { title: 'Saved' }), h(M.Divider, { label: 'or' }))`);
  await expect(page.getByRole('alert')).toContainText('Payment failed');
  await expect(page.getByRole('status')).toContainText('Saved');
  await expect(page.getByRole('separator')).toBeVisible();
});

for (const theme of ['dark', 'light']) {
  test(`axe: Phase 2 components (${theme})`, async ({ page }) => {
    await mount(page, `return h('main', null, h('h1', null, 'More'),
      h(M.Text, { variant: 'heading', as: 'h2' }, 'Heading'), h(M.Link, { href: '/x' }, 'A link'), h(M.Divider, { label: 'or' }),
      h('div', { className: 'md-row' }, h(M.Chip, { label: 'Hyderabad', selected: true, onClick: () => {} }), h(M.Chip, { label: 'Pune', onRemove: () => {} })),
      h(M.Alert, { variant: 'error', title: 'Payment failed' }, 'Card declined'), h(M.Alert, { title: 'Saved' }, 'All changes saved'),
      h(M.Accordion, { items: [{ id: 'a', title: 'Shipping', content: 'Ships in 2 days' }], defaultOpen: 'a' }),
      h(M.Breadcrumb, { items: [{ label: 'Home', href: '/' }, { label: 'Profile' }] }), h(M.Pagination, { pageCount: 20, defaultPage: 10 }),
      h(M.Combobox, { label: 'City', options: [{ value: 'h', label: 'Hyderabad' }] }), h(M.FileUpload, { label: 'Documents', accept: '.pdf', hint: 'PDF up to 5 MB' }))`, { theme });
    await page.evaluate(() => document.fonts.ready);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target}`)).toEqual([]);
  });
}
