// prepack: put the built Monodot tokens inside the package as ./tokens.css.
// Source of truth stays dist/monodot/web/tokens.css (run `npm run build` at the repo root first).
import { copyFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = fileURLToPath(new URL('../../../dist/monodot/web/tokens.css', import.meta.url));
if (!existsSync(src)) { console.error('Missing dist/monodot/web/tokens.css. Run `npm run build` at the repo root.'); process.exit(1); }
copyFileSync(src, fileURLToPath(new URL('../tokens.css', import.meta.url)));
