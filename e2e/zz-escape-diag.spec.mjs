// TEMPORARY diagnostic (draft PR, never merged): why Escape sometimes leaves the Dialog open in WebKit.
// One fresh page per sample, like the real test. A sample fails only when the dialog stays open, and prints what it saw.
import { test, mount } from './helpers.mjs';
const dlg = `h(M.Dialog, { open: o, title: 'T', onClose: () => window.__calls.push('close'), onOpenChange: (v) => { window.__calls.push(v); set(v); } }, h(M.Button, null, 'Ok'))`;
const acc = `h(M.Accordion, { open: acc, onOpenChange: setAcc, items: [{ id: 'a', title: 'A', content: 'x' }, { id: 'b', title: 'B', content: 'y' }] })`;
const codes = {
  real: `window.__calls = []; function D() { const [o, set] = React.useState(true); const [acc, setAcc] = React.useState(['a']); return h('div', null, ${dlg}, ${acc}); } return h(D)`,
  fixed: null,
  noacc: `window.__calls = []; function D() { const [o, set] = React.useState(true); return h('div', null, ${dlg}); } return h(D)`,
};
for (const v of ['real', 'fixed']) for (let i = 0; i < 40; i++) {
  test(`diag ${v} ${i}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit');
    await page.addInitScript(() => { window.__ev = []; const t = () => Math.round(performance.now());
      document.addEventListener('keydown', (e) => window.__ev.push(`kd:${e.target.tagName}@${t()}`), true);
      document.addEventListener('cancel', (e) => window.__ev.push(`cancel:${e.cancelable}@${t()}`), true);
      document.addEventListener('close', () => window.__ev.push(`close@${t()}`), true);
      document.addEventListener('focusin', (e) => window.__ev.push(`focus:${e.target.tagName}@${t()}`), true);
      const sm = HTMLDialogElement.prototype.showModal; HTMLDialogElement.prototype.showModal = function () { window.__ev.push(`showModal@${t()}`); return sm.call(this); }; });
    await mount(page, codes[v === 'fixed' ? 'real' : v]);
    if (v === 'fixed') await page.waitForFunction(() => document.querySelector('dialog').matches(':modal'));
    const pre = await page.evaluate(() => { const d = document.querySelector('dialog'); window.__ev.push(`ESC@${Math.round(performance.now())}`);
      return { open: d.open, modal: d.matches(':modal'), active: document.activeElement && document.activeElement.tagName, focus: document.hasFocus() }; });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    const post = await page.evaluate(() => ({ ev: window.__ev.join(' '), calls: JSON.stringify(window.__calls), open: document.querySelector('dialog').open }));
    if (post.open) throw new Error('DIAGBAD ' + v + ' ' + JSON.stringify({ ...pre, ...post }));
    console.log('DIAGOK ' + v + ' ' + JSON.stringify({ ...pre, ...post }));
  });
}
