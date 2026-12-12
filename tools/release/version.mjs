// Apply pending changesets: bump package versions, write the CHANGELOG entry, delete the changesets.
// Usage: npm run release:version            (writes)
//        npm run release:version -- --dry   (prints the plan only)
//        add --graduate to allow 0.x → 1.0.0 on a "major" changeset
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { PACKAGES, readChangesets, readJSON, maxBump, bump, sectionOf, SECTIONS, insertEntry } from './lib.mjs';
process.on('uncaughtException', (e) => { console.error('Error: ' + e.message); process.exit(1); });

const dry = process.argv.includes('--dry');
const graduate = process.argv.includes('--graduate');
const sets = readChangesets();
if (!sets.length) { console.log('No changesets in .changeset/. Nothing to release.'); process.exit(0); }

const plan = {};
for (const s of sets) for (const [p, k] of Object.entries(s.bumps)) plan[p] = maxBump(plan[p], k);
const pending = /^## Unreleased[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readFileSync('CHANGELOG.md', 'utf8'))?.[1].trim();
// Packages built from one source tree share a version file (the three video packages): a bump to one bumps them all,
// by the largest bump asked for. The version is read from the source package.json, never from a build output
// (dist/ does not exist before a build, and is not committed).
const fileOf = (p) => PACKAGES[p].versionFile ?? `${PACKAGES[p].dir}/package.json`;
for (const [p, k] of Object.entries({ ...plan })) {
  for (const q of Object.keys(PACKAGES)) if (fileOf(q) === fileOf(p)) plan[q] = maxBump(plan[q], k);
}
const rows = Object.entries(plan).map(([p, k]) => {
  const file = fileOf(p); const j = readJSON(file);
  return { p, k, file, from: j.version, to: bump(j.version, k, { graduate }) };
});
console.log('Package | Bump | From | To');
for (const r of rows) console.log(`${r.p} | ${r.k} | ${r.from} | ${r.to}`);
if (pending) console.log(`\nCHANGELOG "Unreleased" notes (${pending.split('\n').filter((l) => l.startsWith('- ')).length} lines) will move into this entry.`);
if (dry) process.exit(0);

// CHANGELOG: one dated entry headed by the React package version (the primary package), or by
// the first bumped package when React is not part of this release.
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD in IST
const lead = rows.find((r) => r.p === '@studio/monodot-react') || rows[0];
const others = rows.filter((r) => r !== lead).map((r) => `${r.p} ${r.to}`);
const bySection = {};
for (const s of sets) {
  const [sec, text] = sectionOf(s.summary);
  const tag = Object.keys(s.bumps).length === Object.keys(PACKAGES).length || (Object.keys(s.bumps).length === 1 && s.bumps[lead.p]) ? '' : `(${Object.keys(s.bumps).map((p) => p.split('/')[1]).join(', ')}) `;
  (bySection[sec] ??= []).push(`- ${tag}${text.replace(/\n+/g, ' ')}`);
}
let body = '';
if (lead.p !== '@studio/monodot-react') body += `${lead.p} ${lead.to}.\n\n`;
if (others.length) body += `Also released: ${others.join(', ')}.\n\n`;
for (const sec of SECTIONS) if (bySection[sec]) body += `### ${sec === 'Breaking' ? 'Changed (breaking)' : sec}\n${bySection[sec].join('\n')}\n\n`;
// Notes written by hand under "## Unreleased" become part of this entry (see insertEntry).
writeFileSync('CHANGELOG.md', insertEntry(readFileSync('CHANGELOG.md', 'utf8'), `## ${PACKAGES[lead.p].versionFile ? 'video ' : ''}${lead.to} (${today})`, body));

for (const r of rows.filter((r, i) => rows.findIndex((x) => x.file === r.file) === i)) {
  const src = readFileSync(r.file, 'utf8');
  writeFileSync(r.file, src.replace(/"version":\s*"[^"]+"/, `"version": "${r.to}"`));
  const lockFile = r.file.replace('package.json', 'package-lock.json');
  if (existsSync(lockFile)) {
    const lock = readJSON(lockFile); lock.version = r.to; if (lock.packages?.['']) lock.packages[''].version = r.to;
    writeFileSync(lockFile, JSON.stringify(lock, null, 2) + '\n');
  }
}
for (const s of sets) rmSync(s.file);
console.log(`\nUpdated CHANGELOG.md and ${new Set(rows.map((r) => r.file)).size} package.json. Removed ${sets.length} changeset(s).\nNext: review the diff, commit "Release ${lead.to}", merge, then run the Release workflow.`);
