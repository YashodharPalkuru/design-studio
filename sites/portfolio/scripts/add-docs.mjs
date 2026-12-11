// Copy the Monodot docs site (repo root: npm run build && npm run artifact && npm run docs) into dist/monodot/.
// Set REQUIRE_DOCS=1 (the deploy does) to fail when it is missing; otherwise it only warns.
import { cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = fileURLToPath(new URL('../../../docs-site/', import.meta.url));
const out = fileURLToPath(new URL('../dist/monodot/', import.meta.url));
if (!existsSync(src + 'index.html')) {
  const msg = 'docs-site/ not built: /monodot/ link will 404. Run `npm run docs` at the repo root.';
  if (process.env.REQUIRE_DOCS === '1') { console.error(msg); process.exit(1); }
  console.warn('add-docs: ' + msg);
} else {
  cpSync(src, out, { recursive: true });
  console.log('add-docs: Monodot docs copied to dist/monodot/');
}
