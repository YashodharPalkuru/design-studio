// Visual regression: every component preview (dark and light side by side) at desktop and phone widths.
import { readdirSync, existsSync } from 'node:fs';
import { test, expect } from './helpers.mjs';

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
