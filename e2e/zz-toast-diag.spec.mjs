// TEMPORARY diagnostic (draft PR, never merged): why WebKit sometimes shows 1 toast of 5 (v06:218) and A8 misses the padding.
import { test, mount } from './helpers.mjs';
const TOASTS = `function Demo() { const t = M.useToast(); window.__t = t; window.__undo = 0; return h('div', null,
  h('button', { onClick: () => t('Saved') }, 'Toast'),
  h('button', { onClick: () => t.snackbar('Invoice archived', { action: { label: 'Undo', onClick: () => { window.__undo++; } } }) }, 'Snack'),
  h('button', { onClick: () => t('Payment failed', { variant: 'alert' }) }, 'Alert')); }
  return h(M.ToastProvider, { duration: 1500 }, h(Demo))`;
const state = () => { const c = document.getElementById('root'); const k = Object.keys(c).find((x) => x.startsWith('__reactContainer'));
  let f = c[k]; while (f && !(f.type && f.type.name === 'ToastProvider')) f = f.child; if (!f) return 'no provider';
  const hooks = []; let st = f.memoizedState; while (st) { const v = st.memoizedState; let out; try { out = v && typeof v === 'object' && !Array.isArray(v) && ('current' in v ? 'ref' : 'create' in v ? 'effect' : null); if (!out) out = String(JSON.stringify(Array.isArray(v) ? v.map((x) => (x && x.msg ? (x.fresh ? 'F' : '.') + x.msg : x)) : v)).slice(0, 120); } catch (e) { out = 'obj'; } hooks.push(out); st = st.next; }
  const r = document.querySelector('.md-toasts'); return JSON.stringify({ hooks: hooks.slice(0, 12), region: r && { parent: r.parentNode && r.parentNode.tagName, pop: r.matches(':popover-open'), html: r.innerHTML.length, toasts: r.querySelectorAll('.md-toast').length, all: document.querySelectorAll('.md-toast').length }, maxVar: getComputedStyle(document.documentElement).getPropertyValue('--component-toast-max-visible') }); };
for (let i = 0; i < 60; i++) {
  test(`diag queue ${i}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit');
    await mount(page, TOASTS);
    for (let n = 0; n < 5; n++) await page.evaluate((n) => window.__t('Message ' + n, { duration: 60000 }), n);
    const shown = await page.locator('.md-toast').count().then(async (n0) => { try { await page.waitForFunction(() => document.querySelectorAll('.md-toast').length === 3, null, { timeout: 5000 }); return 3; } catch (e) { return page.locator('.md-toast').count(); } });
    const items = await page.evaluate(`(${state})()`);
    if (shown !== 3) throw new Error(`DIAGBAD queue shown ${shown} items ${items}`);
    console.log(`DIAGOK queue shown ${shown} items ${items}`);
  });
}
