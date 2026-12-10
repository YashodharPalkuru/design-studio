// Zoom, reflow and text spacing (WCAG 2.2 AA 1.4.4, 1.4.10, 1.4.12) on every component preview.
// Runs in desktop Chromium and WebKit. Each finding names the component and what failed.
//
// - 200% page zoom (1.4.4): a 1280px window at 200% has a 640px CSS viewport. No sideways scrolling, no clipped text.
// - 400% page zoom (1.4.10 Reflow): 320 x 256 CSS px. Same rule. Data tables may scroll inside their own box.
// - Text spacing (1.4.12): line height 1.5, letter 0.12em, word 0.16em, paragraph 2em. No text may be cut off.
// - Default font size (best practice, not a WCAG failure): a user who raises the browser's default font size
//   (Chrome Settings > Appearance > Font size) gets bigger text only where sizes are in rem/em.
import { test, expect } from './helpers.mjs';
import { components, openPreview } from './previews.mjs';

// AppShell's preview draws fixed-size phone and desktop frames side by side, so the page itself cannot reflow.
// AppShell's own responsive switch is covered in interaction.spec.mjs.
const previews = components.filter((c) => c !== 'AppShell');

const open = (page, c) => openPreview(page, c, { stack: true });

// Known defects, owned by packages/react. Listed here so CI stays green for everything else and still catches
// new problems. Each is shown as an annotation in the report. If a known defect is fixed, the test fails until
// its line is removed, so this list cannot go stale. Log each one in docs/testing/README.md, "Known failures".
const KNOWN = {};

// Elements whose text is cut off: they hide overflow and their content is bigger than their box.
// Ignores scroll containers (overflow auto/scroll), which the user can scroll, and visually-hidden text.
const clippedText = () => [...document.querySelectorAll('body *')].filter((e) => {
  if (!e.textContent.trim() || !e.getClientRects().length) return false;
  const s = getComputedStyle(e);
  const hides = (v) => v === 'hidden' || v === 'clip';
  if (!hides(s.overflowX) && !hides(s.overflowY)) return false;
  if (e.clientWidth <= 2 && e.clientHeight <= 2) return false; // sr-only pattern
  const over = (hides(s.overflowX) && e.scrollWidth > e.clientWidth + 1) || (hides(s.overflowY) && e.scrollHeight > e.clientHeight + 1) || (s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1);
  return over;
}).map((e) => `${e.className || e.tagName} "${e.textContent.trim().slice(0, 24)}"`);

const sideways = () => {
  const vw = document.documentElement.clientWidth; // not innerWidth, which can grow to fit overflowing content
  if (document.documentElement.scrollWidth <= vw + 1) return null;
  // Name the widest element that sticks out, ignoring content inside its own scroll box (tables, carousels).
  const out = [...document.querySelectorAll('body *')].filter((e) => {
    if (e.getBoundingClientRect().right <= vw + 1) return false;
    for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return false; }
    return true;
  });
  if (!out.length) return null;
  const e = out[0];
  return `${document.documentElement.scrollWidth}px wide in ${vw}px (first: ${e.className || e.tagName})`;
};

for (const [label, size] of [['200% zoom (640px)', { width: 640, height: 400 }], ['400% zoom / reflow (320px)', { width: 320, height: 256 }]]) {
  test(`Reflow at ${label}: no sideways scrolling, no clipped text`, async ({ page }, info) => {
    await page.setViewportSize(size);
    const problems = [], knownSeen = new Set();
    for (const c of previews) {
      await open(page, c);
      const found = [];
      const w = await page.evaluate(sideways);
      if (w) found.push(w);
      for (const t of await page.evaluate(clippedText)) found.push(`clipped ${t}`);
      const key = `${c}@${size.width}`;
      if (KNOWN[key] && found.length) { knownSeen.add(key); info.annotations.push({ type: 'known failure', description: `${c}: ${found[0]} (${KNOWN[key]})` }); continue; }
      problems.push(...found.map((f) => `${c}: ${f}`));
    }
    const fixed = Object.keys(KNOWN).filter((k) => k.endsWith(`@${size.width}`) && !knownSeen.has(k));
    expect(fixed, 'known failures that now pass: remove them from KNOWN').toEqual([]);
    expect([...new Set(problems)]).toEqual([]);
  });
}

test('Text spacing override (1.4.12): no text is cut off', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  const problems = [];
  for (const c of previews) {
    await open(page, c);
    const before = new Set(await page.evaluate(clippedText));
    await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }' });
    for (const t of await page.evaluate(clippedText)) if (!before.has(t)) problems.push(`${c}: ${t}`);
  }
  expect([...new Set(problems)]).toEqual([]);
});

// Type tokens are rem on the web (build.mjs size/textRem), so the browser's default font size setting enlarges Monodot text.
test('Default font size 200%: text grows with the root font size (rem)', async ({ page }) => {
  await page.goto('/harness');
  await page.evaluate(() => {
    const M = window.Monodot, h = React.createElement;
    ReactDOM.createRoot(document.getElementById('root')).render(h('div', null, h(M.Text, null, 'Body text'), h(M.Button, null, 'Save'), h(M.Input, { label: 'Name' })));
  });
  await page.waitForFunction(() => document.getElementById('root').childElementCount > 0);
  const size = () => page.evaluate(() => [...document.querySelectorAll('#root p, #root button, #root input, #root label')].map((e) => parseFloat(getComputedStyle(e).fontSize)));
  const base = await size();
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  const zoomed = await size();
  base.forEach((b, i) => expect(zoomed[i], `element ${i}`).toBeGreaterThanOrEqual(b * 1.9));
});

// Controls must grow with their text: at a 200% default font size no button, field, chip or badge may be shorter
// than one line of its own text (fixed heights would make the text spill out of the control).
test('Default font size 200%: controls grow with their text', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  const problems = [];
  for (const c of previews) {
    await open(page, c);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    const found = await page.evaluate(() => [...document.querySelectorAll('.md-btn, .md-input, .md-chip, .md-badge, .md-menu-item, .md-pager-btn, .md-seg-item, .md-sidebar-item, .md-tab, .md-li')]
      .filter((e) => e.getClientRects().length && e.textContent.trim() && !e.closest('.md-visually-hidden'))
      .filter((e) => { const lh = parseFloat(getComputedStyle(e).lineHeight); return Number.isFinite(lh) && e.getBoundingClientRect().height + 0.5 < lh; })
      .map((e) => `${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 16)}" ${Math.round(e.getBoundingClientRect().height)}px < line ${getComputedStyle(e).lineHeight}`));
    problems.push(...found.map((f) => `${c}: ${f}`));
  }
  expect([...new Set(problems)]).toEqual([]);
});
