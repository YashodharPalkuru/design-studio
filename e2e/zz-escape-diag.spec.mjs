// TEMPORARY diagnostic (draft PR, never merged): why Escape sometimes leaves the Dialog open in WebKit.
import { test, mount } from './helpers.mjs';
const code = `window.__calls = []; function D() { const [o, set] = React.useState(true);
  return h('div', null, h(M.Dialog, { open: o, title: 'T', onClose: () => window.__calls.push('close'), onOpenChange: (v) => { window.__calls.push(v); set(v); } }, h(M.Button, null, 'Ok'))); } return h(D)`;
for (const mode of ['now', 'modal', 'click']) {
  test(`diag ${mode}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit');
    const rows = [];
    for (let i = 0; i < 25; i++) {
      await mount(page, code);
      if (mode !== 'now') await page.waitForFunction(() => document.querySelector('dialog').matches(':modal'));
      if (mode === 'click') await page.locator('.md-dialog-title').click();
      const pre = await page.evaluate(() => { const d = document.querySelector('dialog'); window.__ev = [];
        document.addEventListener('keydown', (e) => window.__ev.push('kd:' + (e.target.tagName || '?') + (e.defaultPrevented ? ':dp' : '')), true);
        d.addEventListener('cancel', (e) => window.__ev.push('cancel:' + e.cancelable), true);
        d.addEventListener('close', () => window.__ev.push('close'), true);
        return { open: d.open, modal: d.matches(':modal'), active: document.activeElement && document.activeElement.tagName, focus: document.hasFocus(), act: navigator.userActivation ? navigator.userActivation.hasBeenActive : null }; });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      const post = await page.evaluate(() => ({ ev: window.__ev.join(','), calls: JSON.stringify(window.__calls), open: document.querySelector('dialog').open }));
      rows.push(JSON.stringify({ i, ...pre, ...post }));
    }
    const bad = rows.filter((r) => r.includes('"open":true}'));
    throw new Error(`DIAG ${mode}: still open ${bad.length}/25\nBAD ${bad.slice(0, 4).join('\nBAD ')}\nOK ${rows.filter((r) => !bad.includes(r)).slice(0, 2).join('\nOK ')}`);
  });
}
