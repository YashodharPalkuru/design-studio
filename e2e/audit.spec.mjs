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
