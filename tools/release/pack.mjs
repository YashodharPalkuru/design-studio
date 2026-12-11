// Release dry run: stage each package as it will be published, npm pack it, check the tarball.
// Writes .release/<name>-<version>.tgz, .release/manifest.json, .release/SHA256SUMS.
// Usage: npm run release:check                       (all packages)
//        npm run release:check -- @studio/monodot-react
// Needs: npm run build (tokens) and npm ci --prefix packages/react (React, for the import smoke test).
// Publishes nothing. The Release workflow publishes these exact tarballs.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, symlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PACKAGES, FORBIDDEN, REGISTRY, readJSON, sh, owner, repoSlug, publishedName } from './lib.mjs';

const OUT = '.release';
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const names = only.length ? only : Object.keys(PACKAGES);
for (const n of names) if (!PACKAGES[n]) { console.error(`Unknown package ${n}`); process.exit(1); }
rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/stage`, { recursive: true });

const commit = (() => { try { return sh('git rev-parse HEAD'); } catch { return 'unknown'; } })();
const changelog = readFileSync('CHANGELOG.md', 'utf8');
const results = []; let failed = false;

const built = new Set(); // a build step that stages several packages runs once
for (const name of names) {
  const cfg = PACKAGES[name]; const checks = [];
  const ok = (label, pass, detail = '') => { checks.push({ label, pass, detail }); if (!pass) failed = true; };
  if (cfg.build && !built.has(cfg.build.cwd + cfg.build.cmd)) { sh(cfg.build.cmd, { cwd: cfg.build.cwd }); built.add(cfg.build.cwd + cfg.build.cmd); }
  const src = readJSON(`${cfg.dir}/package.json`);

  // 1. Stage: copy the package (no node_modules), rewrite package.json for GitHub Packages.
  if (cfg.prepack) sh('npm run prepack', { cwd: cfg.dir });
  const stage = `${OUT}/stage/${name.split('/')[1]}`;
  cpSync(cfg.dir, stage, { recursive: true, filter: (p) => !/node_modules|\.tgz$/.test(p) });
  const pub = { ...src, name: publishedName(name) };
  delete pub.private; delete pub.devDependencies; delete pub.scripts;
  if (cfg.dependencies) { pub.dependencies = cfg.dependencies; if (!Object.keys(pub.dependencies).length) delete pub.dependencies; }
  pub.publishConfig = { registry: REGISTRY };
  pub.repository = { type: 'git', url: `git+https://github.com/${repoSlug()}.git`, directory: cfg.dir };
  writeFileSync(`${stage}/package.json`, JSON.stringify(pub, null, 2) + '\n');

  // 2. Pack (scripts already ran above; the staged copy is packed as is).
  const info = JSON.parse(sh(`npm pack --json --ignore-scripts --pack-destination ${resolve(OUT)}`, { cwd: stage }))[0];
  const files = info.files.map((f) => f.path);
  const tgz = join(OUT, info.filename);
  const sha256 = createHash('sha256').update(readFileSync(tgz)).digest('hex');

  // 3. Checks
  ok('Name is scoped to the repo owner', pub.name.startsWith(`@${owner()}/`), pub.name);
  ok('Not marked private; registry is GitHub Packages', !pub.private && pub.publishConfig.registry === REGISTRY);
  ok('Version is semver', /^\d+\.\d+\.\d+(-[\w.]+)?$/.test(pub.version), pub.version);
  ok('CHANGELOG has an entry for this version', cfg.changelog(pub.version).test(changelog), pub.version);
  const missing = cfg.required.filter((f) => !files.includes(f));
  ok('Required files present', !missing.length, missing.join(', '));
  const bad = files.filter((f) => FORBIDDEN.some((re) => re.test(f)));
  ok('No tests, scripts, secrets or junk', !bad.length, bad.slice(0, 5).join(', ') + (bad.length > 5 ? ` (+${bad.length - 5})` : ''));
  const targets = [pub.main, pub.types, ...Object.values(pub.exports || {}).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v)))].filter(Boolean);
  const dangling = targets.map((t) => t.replace(/^\.\//, '')).filter((t) => (t.includes('*') ? !files.some((f) => f.startsWith(t.split('*')[0])) : !files.includes(t)));
  ok('Every main/types/exports target is in the tarball', !dangling.length, dangling.join(', '));
  ok(`Unpacked size under ${cfg.maxKB} KB`, info.unpackedSize / 1024 <= cfg.maxKB, `${Math.round(info.unpackedSize / 1024)} KB`);
  const lic = files.some((f) => /^fonts\/.*(OFL|LICENSE)/i.test(f)) || !files.some((f) => f.startsWith('fonts/'));
  ok('Font licences shipped with fonts', lic);

  // 4. Smoke test: install the tarball into a temp app and import every JS entry.
  if (cfg.smoke) {
    const app = resolve(`${OUT}/smoke-${name.split('/')[1]}`);
    const dest = join(app, 'node_modules', ...pub.name.split('/'));
    mkdirSync(dest, { recursive: true });
    sh(`tar -xzf ${resolve(tgz)} -C ${dest} --strip-components=1`);
    for (const dep of [...Object.keys(pub.peerDependencies || {}), ...Object.keys(pub.dependencies || {})]) {
      // A peer or dependency that is another package of this repo resolves to its staged build; others to the workspace's node_modules.
      const from = PACKAGES[dep]?.dir ? resolve(PACKAGES[dep].dir) : resolve(cfg.peersFrom || cfg.dir, 'node_modules', dep);
      const to = join(app, 'node_modules', dep);
      if (existsSync(from)) { mkdirSync(join(to, '..'), { recursive: true }); symlinkSync(from, to, 'dir'); }
    }
    const entries = Object.entries(pub.exports || {}).filter(([k, v]) => !k.includes('*') && /\.js$/.test(typeof v === 'string' ? v : v.default)).map(([k]) => (k === '.' ? pub.name : `${pub.name}/${k.slice(2)}`));
    const code = `const r = []; for (const e of ${JSON.stringify(entries)}) { const m = await import(e); r.push(e + ':' + Object.keys(m).length); } console.log(r.join(' '));`;
    writeFileSync(join(app, 'smoke.mjs'), code);
    const pre = cfg.smokeImport ? `--import ${JSON.stringify(pathToFileURL(resolve(cfg.smokeImport)).href)} ` : '';
    try { const out = sh(`node ${pre}smoke.mjs`, { cwd: app }); ok(`Imports work from the tarball (${entries.length} entries)`, true, out); }
    catch (e) { ok('Imports work from the tarball', false, String(e.stderr || e.message).split('\n').slice(0, 3).join(' ')); }
  }

  results.push({ name, published: pub.name, version: pub.version, file: info.filename, size: info.size, unpackedSize: info.unpackedSize, files: files.length, shasum: info.shasum, integrity: info.integrity, sha256, checks });
}

writeFileSync(`${OUT}/manifest.json`, JSON.stringify({ repository: repoSlug(), commit, created: new Date().toISOString(), run: process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : 'local', packages: results }, null, 2) + '\n');
writeFileSync(`${OUT}/SHA256SUMS`, results.map((r) => `${r.sha256}  ${r.file}`).join('\n') + '\n');

// Report (also used as the GitHub job summary)
let md = `## Release dry run\n\nCommit \`${commit.slice(0, 7)}\`. Nothing was published.\n\n| Package | Publishes as | Version | Tarball | Files | Result |\n|---|---|---|---|---|---|\n`;
for (const r of results) md += `| ${r.name} | ${r.published} | ${r.version} | ${(r.size / 1024).toFixed(0)} KB (${(r.unpackedSize / 1024).toFixed(0)} KB unpacked) | ${r.files} | ${r.checks.every((c) => c.pass) ? 'pass' : '**FAIL**'} |\n`;
for (const r of results) md += `\n### ${r.name}\n\n| Check | Result | Detail |\n|---|---|---|\n${r.checks.map((c) => `| ${c.label} | ${c.pass ? 'pass' : '**FAIL**'} | ${String(c.detail).replace(/\|/g, '/')} |`).join('\n')}\n\nsha256 \`${r.sha256}\`\n`;
writeFileSync(`${OUT}/report.md`, md);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, md, { flag: 'a' });
console.log(md);
if (failed) { console.error('Release dry run FAILED.'); process.exit(1); }
