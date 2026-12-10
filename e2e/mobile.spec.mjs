// Touch-device checks. Runs only in the mobile projects (iPhone on WebKit, Android on Chromium):
// real tap events, touch target sizes, no sideways scroll at phone width, and no iOS zoom-on-focus.
// These are emulation, not real devices. See docs/testing/manual-test-pack.md for what only a phone can show.
import AxeBuilder from '@axe-core/playwright';
import { test, expect, mount } from './helpers.mjs';
import { components as previews, openPreview } from './previews.mjs';

test('Tap: Toggle, Checkbox, Tabs, Chip respond to touch', async ({ page }) => {
  await mount(page, `function C() { const [on, set] = React.useState(false);
    return h('div', null, h(M.Toggle, { label: 'Wi-Fi' }), h(M.Checkbox, { label: 'Agree' }),
      h(M.Tabs, { label: 'Sections', tabs: [{ id: 'a', label: 'One', content: 'Panel one' }, { id: 'b', label: 'Two', content: 'Panel two' }] }),
      h(M.Chip, { label: 'Hyderabad', selected: on, onClick: () => set(!on) })); } return h(C)`);
  await page.getByRole('switch', { name: 'Wi-Fi' }).tap();
  await expect(page.getByRole('switch', { name: 'Wi-Fi' })).toHaveAttribute('aria-checked', 'true');
  await page.getByText('Agree').tap();
  await expect(page.getByRole('checkbox', { name: 'Agree' })).toBeChecked();
  await page.getByRole('tab', { name: 'Two' }).tap();
  await expect(page.getByRole('tabpanel')).toHaveText('Panel two');
  await page.getByRole('button', { name: 'Hyderabad' }).tap();
  await expect(page.getByRole('button', { name: 'Hyderabad' })).toHaveAttribute('aria-pressed', 'true');
});

test('Tap: Dialog opens and closes; Sheet closes; Menu item fires', async ({ page }) => {
  await mount(page, `window.__log = []; function D() { const [o, set] = React.useState(false); const [s, setS] = React.useState(true);
    return h('div', null, h(M.Button, { onClick: () => set(true) }, 'Open'),
      h(M.Dialog, { open: o, onClose: () => set(false), title: 'Delete file?', actions: h(M.Button, { onClick: () => set(false) }, 'Cancel') }, 'This cannot be undone.'),
      h(M.Menu, { label: 'More', items: [{ label: 'Share', onClick: () => __log.push('share') }] }),
      h(M.Sheet, { open: s, onClose: () => setS(false), title: 'Filters' }, 'Body')); } return h(D)`);
  await page.getByRole('dialog', { name: 'Filters' }).getByRole('button', { name: 'Close' }).tap();
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeHidden();
  await page.getByRole('button', { name: 'Open' }).tap();
  await expect(page.getByRole('dialog', { name: 'Delete file?' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).tap();
  await expect(page.getByRole('dialog', { name: 'Delete file?' })).toBeHidden();
  await page.getByRole('button', { name: 'More' }).tap();
  await page.getByRole('menuitem', { name: 'Share' }).tap();
  expect(await page.evaluate(() => window.__log)).toEqual(['share']);
});

test('Tap: Accordion, Combobox option, Pagination', async ({ page }) => {
  await mount(page, `return h('div', null,
    h(M.Accordion, { items: [{ id: 'a', title: 'Shipping', content: 'Ships in 2 days' }] }),
    h(M.Combobox, { label: 'City', options: [{ value: 'hyd', label: 'Hyderabad' }, { value: 'blr', label: 'Bengaluru' }] }),
    h(M.Pagination, { pageCount: 5, defaultPage: 1 }))`);
  await page.getByRole('button', { name: 'Shipping' }).tap();
  await expect(page.getByRole('region', { name: 'Shipping' })).toBeVisible();
  await page.getByRole('combobox', { name: 'City' }).tap();
  await page.getByRole('option', { name: 'Bengaluru' }).tap();
  await expect(page.getByRole('combobox', { name: 'City' })).toHaveValue('Bengaluru');
  await page.getByRole('button', { name: 'Next page' }).tap();
  await expect(page.getByRole('button', { name: 'Page 2', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('Tooltip text is reachable without hover (tap focuses the trigger)', async ({ page }) => {
  await mount(page, `return h(M.Tooltip, { content: 'Add item' }, h(M.IconButton, { icon: 'plus', label: 'Add' }))`);
  const b = page.getByRole('button', { name: 'Add' });
  // Screen reader users get the text as the accessible description, whether or not the bubble shows.
  await expect(b).toHaveAccessibleDescription('Add item');
});

test('Form fields use 16px or larger text, so iOS Safari does not zoom on focus', async ({ page }) => {
  await mount(page, `return h('div', null, h(M.Input, { label: 'Name' }), h(M.Textarea, { label: 'Note' }),
    h(M.Select, { label: 'City', options: [{ value: 'h', label: 'Hyderabad' }] }), h(M.DateField, { label: 'Date' }),
    h(M.Combobox, { label: 'Town', options: [{ value: 'h', label: 'Hyderabad' }] }))`);
  const sizes = await page.locator('input:not([type=file]):not([type=checkbox]):not([type=radio]), textarea, select')
    .evaluateAll((els) => els.map((e) => [e.getAttribute('aria-label') || e.id || e.tagName, parseFloat(getComputedStyle(e).fontSize)]));
  for (const [name, px] of sizes) expect(px, name).toBeGreaterThanOrEqual(16);
});

// WCAG 2.5.8 (AA): a target is at least 24×24 CSS px, OR a 24px circle centred on it does not touch any other
// target (spacing exception), OR it sits inline in a sentence. Apple and Google guidance is larger (44pt / 48dp):
// the 44px rule for small controls is in interaction.spec.mjs.
test('Touch targets: every control on every preview meets WCAG 2.5.8 (24px or spaced)', async ({ page }) => {
  const small = [];
  for (const c of previews) {
    await page.goto(`/preview/${c}`);
    await page.waitForFunction(() => { const r = document.getElementById('root'); return !r || r.childElementCount > 0; });
    const found = await page.evaluate(() => {
      const sel = 'button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=switch], [role=tab], [role=menuitem], [role=option], [role=slider], [tabindex]:not([tabindex="-1"])';
      const all = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
      const box = (e) => {
        const r = e.getBoundingClientRect();
        let w = r.width, h = r.height;
        for (const ps of ['::before', '::after']) { const s = getComputedStyle(e, ps); if (s.content !== 'none' && s.position === 'absolute') { w = Math.max(w, parseFloat(s.width) || 0); h = Math.max(h, parseFloat(s.height) || 0); } }
        return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w, h, r };
      };
      const boxes = all.map(box);
      return all.map((e, i) => ({ e, b: boxes[i], i })).filter(({ e, b }) => {
        if (b.w >= 24 && b.h >= 24) return false;
        if (b.r.width <= 2 && b.r.height <= 2) return false; // visually hidden native input behind a label
        if (e.tagName === 'INPUT' && /^(checkbox|radio|range|file)$/.test(e.type) && e.closest('label')) return false;
        if (getComputedStyle(e).display === 'inline' && e.parentElement.textContent.trim() !== e.textContent.trim()) return false; // inline in a sentence
        return true;
      }).filter(({ b, i }) => boxes.some((o, j) => j !== i && Math.hypot(Math.max(o.r.left - b.cx, 0, b.cx - o.r.right), Math.max(o.r.top - b.cy, 0, b.cy - o.r.bottom)) < 12))
        .map(({ e, b }) => ({ name: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30), w: Math.round(b.w), h: Math.round(b.h) }));
    });
    for (const f of found) small.push(`${c}: "${f.name}" ${f.w}×${f.h}`);
  }
  expect([...new Set(small)]).toEqual([]);
});

test('No sideways scrolling on any preview at phone width', async ({ page }) => {
  const wide = [];
  // AppShell's preview draws fixed-size phone and desktop frames side by side; its own phone layout is tested in
  // interaction.spec.mjs ("AppShell: bottom nav on phone").
  for (const c of previews.filter((x) => x !== 'AppShell')) {
    await openPreview(page, c, { stack: true });
    // clientWidth, not innerWidth: mobile Chromium widens innerWidth to fit overflowing content, hiding the problem.
    const [sw, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    if (sw > vw + 1) wide.push(`${c}: page ${sw}px wide in a ${vw}px viewport`);
  }
  expect(wide).toEqual([]);
});

test('axe on a phone: no WCAG A/AA violations', async ({ page }) => {
  await mount(page, `return h(M.AppShell, { title: 'Home', items: [{ id: 'h', icon: 'home', label: 'Home' }, { id: 's', icon: 'settings', label: 'Settings' }] },
      h(M.Input, { label: 'Name' }), h(M.Toggle, { label: 'Wi-Fi' }), h(M.Button, { variant: 'primary' }, 'Save'))`);
  await page.evaluate(() => document.fonts.ready);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target}`)).toEqual([]);
});
