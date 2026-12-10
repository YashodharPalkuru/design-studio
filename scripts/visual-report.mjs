// Builds the visual-diff report for a pull request from Playwright's JSON results (reports/results.json).
// Writes:
//   visual-diffs/<project>/<test>-{expected,actual,diff}.png  for every changed or new screenshot
//   visual-diffs/summary.md                                    the PR comment body (also the job summary)
// Never fails the build itself: the test step already did that. Run: node scripts/visual-report.mjs
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const IN = 'reports/results.json';
const OUT = 'visual-diffs';
export const MARKER = '<!-- monodot-visual-diff -->';

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

if (!existsSync(IN)) {
  writeFileSync(join(OUT, 'summary.md'), `${MARKER}\n### Visual diff\n\nNo test results were produced, so screenshots were not compared. Check the CI log.\n`);
  process.exit(0);
}

const report = JSON.parse(readFileSync(IN, 'utf8'));
const rows = []; // { project, title, state, detail }
let otherFailures = 0;

function walk(suite, file) {
  const f = suite.file || file;
  for (const s of suite.suites || []) walk(s, f);
  for (const spec of suite.specs || []) {
    for (const t of spec.tests || []) {
      const last = t.results[t.results.length - 1];
      if (!last) continue;
      const visual = /visual\.spec/.test(f);
      const failed = t.status === 'unexpected';
      if (!visual) { if (failed) otherFailures++; continue; }
      if (last.status === 'skipped') continue;
      const msg = (last.errors || []).map((e) => e.message || '').join('\n').replace(/\u001b\[[0-9;]*m/g, '');
      let state = 'same';
      if (t.status === 'flaky') state = 'flaky';
      if (failed) state = /snapshot doesn't exist|missing/i.test(msg) ? 'new' : /different|diff/i.test(msg) ? 'changed' : 'error';
      const m = msg.match(/(\d[\d,]*) pixels \(ratio ([\d.]+)/);
      const detail = m ? `${m[1]} px (ratio ${m[2]})` : state === 'error' ? msg.split('\n')[0].slice(0, 120) : '';
      rows.push({ project: t.projectName, title: spec.title, state, detail });
      if (state === 'changed' || state === 'new') {
        const dir = join(OUT, t.projectName);
        mkdirSync(dir, { recursive: true });
        for (const a of last.attachments || []) {
          // Playwright names them <shot>-expected.png, <shot>-actual.png and <shot>-diff.png.
          const kind = (a.name || '').match(/-(expected|actual|diff)\.png$/);
          if (kind && a.path && existsSync(a.path)) copyFileSync(a.path, join(dir, `${spec.title.replace(/\s+/g, '-')}-${kind[1]}.png`));
        }
      }
    }
  }
}
for (const s of report.suites || []) walk(s, s.file);

const projects = [...new Set(rows.map((r) => r.project))].sort();
const count = (p, st) => rows.filter((r) => r.project === p && r.state === st).length;
const changed = rows.filter((r) => r.state !== 'same');
// On a PR, GITHUB_SHA is the temporary merge commit; REPORT_SHA (set in ci.yml) is the PR's head commit.
const sha = (process.env.REPORT_SHA || process.env.GITHUB_SHA || '').slice(0, 7);

let md = `${MARKER}\n### Visual diff ${changed.filter((r) => r.state !== 'flaky').length ? '— changes found' : '— no changes'}\n\n`;
if (!rows.length) md += 'No screenshots were compared in this run.\n';
else {
  md += '| Project | Compared | Same | Changed | New | Flaky | Error |\n|---|---:|---:|---:|---:|---:|---:|\n';
  for (const p of projects) md += `| ${p} | ${rows.filter((r) => r.project === p).length} | ${count(p, 'same')} | ${count(p, 'changed')} | ${count(p, 'new')} | ${count(p, 'flaky')} | ${count(p, 'error')} |\n`;
}
if (changed.length) {
  md += '\n<details><summary>What changed</summary>\n\n| Project | Screenshot | State | Pixels different |\n|---|---|---|---|\n';
  for (const r of changed) md += `| ${r.project} | ${r.title} | ${r.state} | ${r.detail} |\n`;
  md += '\n</details>\n';
  md += '\n**Review:** download the `visual-diffs` artifact (link below). Each change has `expected`, `actual` and `diff` images. The `playwright-report` artifact has a side-by-side slider: unzip it and run `npx playwright show-report playwright-report`.\n';
  md += '\n**If the change is intended:** add the `update-snapshots` label to this PR. A bot regenerates the baselines on the CI runner, commits them to this branch and re-runs CI. Review the committed images before merging.\n';
}
if (otherFailures) md += `\n${otherFailures} non-visual test(s) also failed. See the CI log.\n`;
md += `\n<sub>Commit ${sha || 'local'}. Baselines live in \`e2e/__screenshots__/<project>/\`. Rules: docs/testing/README.md.</sub>\n`;

writeFileSync(join(OUT, 'summary.md'), md);
console.log(md);
