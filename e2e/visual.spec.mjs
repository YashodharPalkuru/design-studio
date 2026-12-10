// Visual regression: every component preview (dark and light side by side) at desktop and phone widths.
import { readdirSync, existsSync } from 'node:fs';
import { test, expect } from './helpers.mjs';

// Baselines are rendered on the GitHub Actions Ubuntu runner; text anti-aliasing differs on other machines,
// so these run in CI only. Locally: VISUAL=1 npm run test:e2e (expect small font diffs).
test.skip(!process.env.CI && !process.env.VISUAL, 'visual baselines are CI-only');

const dir = 'showcase/monodot/components';
const comps = readdirSync(dir).filter((c) => existsSync(`${dir}/${c}/preview.html`));

for (const c of comps) {
  for (const [label, width] of [['desktop', 960], ['phone', 390]]) {
    test(`${c} ${label}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto(`/preview/${c}`);
      await page.waitForFunction(() => { const r = document.getElementById('root'); return !r || r.childElementCount > 0; });
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${c}-${label}.png`, { fullPage: true });
    });
  }
}
