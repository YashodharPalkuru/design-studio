// TEMPORARY diagnostic (draft PR, never merged): why WebKit sometimes shows 1 toast of 5 (v06:218) and A8 misses the padding.
import { test, mount } from './helpers.mjs';
const TOASTS = `function Demo() { const t = M.useToast(); window.__t = t; return h('div', null, 'x'); } return h(M.ToastProvider, { duration: 1500 }, h(Demo))`;
const state = () => { const c = document.getElementById('root'); const k = Object.keys(c).find((x) => x.startsWith('__reactContainer'));
  let f = c[k]; while (f && !(f.type && f.type.name === 'ToastProvider')) f = f.child; if (!f) return 'no provider';
  return JSON.stringify(f.memoizedState.memoizedState.map((x) => (x.fresh ? 'F' : '.') + x.msg)); };
for (let i = 0; i < 40; i++) {
  test(`diag queue ${i}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit');
    await mount(page, TOASTS);
    for (let n = 0; n < 5; n++) await page.evaluate((n) => window.__t('Message ' + n, { duration: 60000 }), n);
    await page.waitForTimeout(1500);
    const shown = await page.locator('.md-toast').count();
    const items = await page.evaluate(`(${state})()`);
    if (shown !== 3) throw new Error(`DIAGBAD queue shown ${shown} items ${items}`);
    console.log(`DIAGOK queue shown ${shown} items ${items}`);
  });
  test(`diag a8 ${i}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit');
    await page.setViewportSize({ width: 390, height: 600 });
    await mount(page, `function T() { const t = M.useToast(); React.useEffect(() => { t.snackbar('Archived', { persist: true, action: { label: 'Undo', onClick() {} } }); }, []);
      return h('div', null, Array.from({ length: 30 }, (_, i) => h('p', { key: i }, h('button', { id: 'b' + i }, 'Button ' + i)))); } return h(M.ToastProvider, null, h(T))`);
    await page.locator('.md-toast').waitFor();
    const m = () => { const r = document.documentElement; const cs = getComputedStyle(r); return { y: scrollY, pad: cs.scrollPaddingBottom, stack: r.style.getPropertyValue('--md-toast-stack'), behav: cs.scrollBehavior,
      top: Math.round(document.querySelector('.md-toast').getBoundingClientRect().top), b: Math.round(document.getElementById('b14').getBoundingClientRect().bottom), h: innerHeight, sh: r.scrollHeight }; };
    const a = await page.evaluate(m);
    await page.evaluate(() => window.scrollTo(0, 0));
    const b = await page.evaluate(m);
    await page.locator('#b14').focus();
    const c = await page.evaluate(m);
    await page.waitForTimeout(300);
    const d = await page.evaluate(m);
    const row = JSON.stringify({ a, b, c, d });
    if (c.b > c.top) throw new Error('DIAGBAD a8 ' + row);
    console.log('DIAGOK a8 ' + row);
  });
}
