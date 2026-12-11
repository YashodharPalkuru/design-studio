// Shared helpers: block every external request so a missing self-hosted font or CDN dependency fails the test.
import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    const external = [];
    await page.route(/^https?:\/\/(?!localhost:4173)/, (route) => { external.push(route.request().url()); route.abort(); });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // Firefox's font sanitizer drops the variable font's STAT table with a console error. The font still loads and renders; not a product defect.
    // A font request that a navigation cancels (status NS_BINDING_ABORTED, 2152398850) is also logged as an error: the next mount()
    // reloads the page while a lazily used weight is still downloading. A missing file logs a different status.
    const benign = /downloadable font: (Table discarded|STAT: Invalid nameID|download failed .*status=2152398850 )/;
    page.on('console', (m) => { if (m.type() === 'error' && !benign.test(m.text())) errors.push(m.text()); });
    await use(page);
    expect(external, 'external requests').toEqual([]);
    expect(errors, 'console/page errors').toEqual([]);
  },
});
export { expect };

// Mount a tree on /harness. `code` is a function body run in the page with M (Monodot), h, React; it returns an element.
export async function mount(page, code, { theme = 'dark' } = {}) {
  await page.goto('/harness');
  await page.evaluate(([src, t]) => {
    document.documentElement.dataset.theme = t;
    const M = window.Monodot, h = React.createElement;
    const el = new Function('M', 'h', 'React', src)(M, h, React);
    window.__root = ReactDOM.createRoot(document.getElementById('root'));
    window.__root.render(el);
  }, [code, theme]);
  await page.waitForFunction(() => document.getElementById('root').childElementCount > 0);
}
