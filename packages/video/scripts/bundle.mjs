// Remotion's bundle(), in a temp folder that goes when this process ends. Each bundle is a copy of public/ (about
// 100 MB) that Remotion leaves in the temp folder for good: 132 of them, 12 GB, in one day of style previews.
// The name vpr-<process id> is the one video-platform uses (cli/render-tmp.ts), so what a killed run leaves is cleared
// by its next render.
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle as remotionBundle } from '@remotion/bundler';

let own;
const ownTmp = () => {
  if (own) return;
  own = join(tmpdir(), `vpr-${process.pid}`);
  mkdirSync(own, { recursive: true });
  for (const k of ['TMPDIR', 'TMP', 'TEMP']) process.env[k] = own; // the browser's profile and the frames go there too
  process.once('exit', () => {
    // One by one, the bundle included: after a failure the browser is still closing and writes its profile again, which stops a removal of the whole folder.
    for (const p of [...readdirSync(own).map((f) => join(own, f)), own]) try { rmSync(p, { recursive: true, force: true }); } catch { /* about 1 MB, cleared by the next vp render */ }
  });
  for (const [sig, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) process.once(sig, () => process.exit(code));
};

export const bundle = (options) => { ownTmp(); return remotionBundle(options); };
