// Real-browser interaction tests for Monodot components (Chromium).
import AxeBuilder from '@axe-core/playwright';
import { test, expect, mount } from './helpers.mjs';

test('fonts are self-hosted and load', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Card, { label: 'Battery', value: '72%' }), h(M.Button, null, 'Save'), h('p', null, '₹1,20,000'))`);
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(async () => {
    const want = ['400 16px Inter', '500 16px Inter', '400 12px "Space Mono"', '700 12px "Space Mono"', '700 48px Doto'];
    await Promise.all(want.map((f) => document.fonts.load(f, 'A₹')));
    return want.map((f) => [f, document.fonts.check(f, 'A₹')]);
  });
  for (const [f, loaded] of ok) expect(loaded, f).toBe(true);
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
  await expect(input).toHaveAccessibleDescription('Required');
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
  await expect(page.getByRole('status')).toContainText('Saved');
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.getByRole('status')).not.toContainText('Saved');
});

test('Tooltip shows on keyboard focus and hides on Escape', async ({ page }) => {
  await mount(page, `return h(M.Tooltip, { content: 'Add item' }, h(M.IconButton, { icon: 'plus', label: 'Add' }))`);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Add' })).toBeFocused();
  await expect(page.getByRole('tooltip')).toHaveClass(/is-open/);
  await expect(page.getByRole('tooltip')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', { name: 'Add' })).toHaveAccessibleDescription('Add item');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).not.toHaveClass(/is-open/);
  await expect(page.getByRole('tooltip')).toHaveCSS('opacity', '0');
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
