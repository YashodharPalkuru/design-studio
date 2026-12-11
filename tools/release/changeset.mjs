process.on('uncaughtException', (e) => { console.error('Error: ' + e.message); process.exit(1); });
// Add a changeset: one file per change, merged with the PR that makes the change.
// Usage: npm run changeset -- <package|react|rn|video> <patch|minor|major> "Added: Sparkline gets a `max` prop"
// Several packages: npm run changeset -- react,rn minor "Fixed: ..."
import { writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { PACKAGES } from './lib.mjs';

const ALIAS = { react: '@studio/monodot-react', rn: '@studio/monodot-react-native', 'react-native': '@studio/monodot-react-native', video: '@studio/video-core', 'video-core': '@studio/video-core', math: '@studio/video-math', 'video-math': '@studio/video-math', geo: '@studio/video-geo', 'video-geo': '@studio/video-geo' };
const [pkgArg, kind, ...words] = process.argv.slice(2);
const summary = words.join(' ').trim();
if (!pkgArg || !/^(patch|minor|major)$/.test(kind || '') || !summary) {
  console.error('Usage: npm run changeset -- <react|rn|video|math|@studio/name>[,more] <patch|minor|major> "Section: summary"\n'
    + 'Sections: Breaking, Added, Changed, Deprecated, Removed, Fixed, Security (default Changed).\n'
    + 'Before 1.0: breaking changes are "minor". See docs/releasing.md.');
  process.exit(1);
}
const pkgs = pkgArg.split(',').map((p) => ALIAS[p] || p);
for (const p of pkgs) if (!PACKAGES[p]) { console.error(`Unknown package ${p}. Known: ${Object.keys(PACKAGES).join(', ')}`); process.exit(1); }
const words3 = summary.replace(/^\w+:\s*/, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).slice(0, 4).join('-');
const file = `.changeset/${words3 || 'change'}-${randomBytes(2).toString('hex')}.md`;
mkdirSync('.changeset', { recursive: true });
writeFileSync(file, `---\n${pkgs.map((p) => `"${p}": ${kind}`).join('\n')}\n---\n\n${summary}\n`);
console.log(`wrote ${file}`);
