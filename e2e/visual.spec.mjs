// Visual regression: every component preview (dark and light side by side) at desktop and phone widths.
import { test, expect } from './helpers.mjs';
import { previews as comps } from './previews.mjs';

// Baselines are rendered on the GitHub Actions Ubuntu runner; text anti-aliasing differs on other machines,
// so these run in CI only. Locally: VISUAL=1 npm run test:e2e (expect small font diffs).
test.skip(!process.env.CI && !process.env.VISUAL, 'visual baselines are CI-only');

for (const c of comps) {
  for (const [label, width] of [['desktop', 960], ['phone', 390]]) {
    test(`${c} ${label}`, async ({ page }, info) => {
      // Mobile projects keep their device viewport and only take the phone shot.
      const mobile = info.project.name.startsWith('mobile');
      test.skip(mobile && label === 'desktop', 'desktop width is not a phone');
      if (!mobile) await page.setViewportSize({ width, height: 640 });
      await page.goto(`/preview/${c}`);
      await page.waitForFunction(() => { const r = document.getElementById('root'); return !r || r.childElementCount > 0; });
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${c}-${label}.png`, { fullPage: true });
    });
  }
}
