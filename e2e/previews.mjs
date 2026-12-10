// Component names that have a showcase preview page (served at /preview/<Name> by e2e/server.mjs).
import { readdirSync, existsSync } from 'node:fs';

const dir = 'showcase/monodot/components';
export const previews = readdirSync(dir).filter((c) => existsSync(`${dir}/${c}/preview.html`));

// Showcase pages that are not a component (Cover is the gallery's cover art).
export const components = previews.filter((c) => c !== 'Cover');

// Preview pages show dark and light side by side. For layout checks, stack them so each component gets the full
// width, as it would in an app. Without this, a 320px viewport gives each pane 160px, which no app would do.
export const STACK_PANES = '.md-modes { grid-template-columns: 1fr !important; }';

export async function openPreview(page, c, { stack = false } = {}) {
  await page.goto(`/preview/${c}`);
  if (stack) await page.addStyleTag({ content: STACK_PANES });
  await page.waitForFunction(() => { const r = document.getElementById('root'); return !r || r.childElementCount > 0; });
  await page.evaluate(() => document.fonts.ready);
}
