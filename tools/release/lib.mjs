// Shared release config and helpers. Changeset files use the Changesets format
// (https://github.com/changesets/changesets) so the real tool can replace these scripts later.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

export const REGISTRY = 'https://npm.pkg.github.com';

/** Packages this repo can release. `changelog` must match the CHANGELOG entry for the version. */
export const PACKAGES = {
  '@studio/monodot-react': {
    dir: 'packages/react',
    prepack: true, // copies dist/monodot/web/tokens.css in (packages/react/scripts/copy-tokens.mjs)
    required: ['package.json', 'README.md', 'src/monodot.js', 'src/monodot.d.ts', 'src/monodot.css', 'tokens.css', 'fonts/fonts.css'],
    smoke: true, // import every JS entry from the packed tarball
    maxKB: 900,
    changelog: (v) => new RegExp(`^## ${esc(v)} \\(`, 'm'),
  },
  '@studio/monodot-react-native': {
    dir: 'packages/react-native',
    prepack: false,
    required: ['package.json', 'README.md', 'src/index.js', 'src/index.d.ts'],
    smoke: true, // react-native and react-native-svg resolve to the test stubs (smokeImport)
    smokeImport: 'packages/react-native/test/register.mjs',
    maxKB: 600,
    changelog: (v) => new RegExp(`(React Native package|@studio/monodot-react-native) ${esc(v)}\\b`),
  },
  '@studio/video-core': {
    dir: 'packages/video/dist/video-core',
    versionFile: 'packages/video/package.json', // one source tree, one version for the three video packages // staged by the build below (one source tree, two packages)
    build: { cwd: 'packages/video', cmd: 'node scripts/build-lib.mjs' },
    peersFrom: 'packages/video', // smoke test resolves remotion/react/three from the video workspace
    required: ['package.json', 'README.md', 'lib/video-core/index.js', 'lib/video-core/index.d.ts', 'lib/video-core/styles/index.js', 'lib/node.mjs', 'assets/fonts/video-core/inter-latin-400-normal.woff2'],
    smoke: true,
    maxKB: 3700, // 0.34: + seven song styles (~110 KB) and their display fonts (Ramabhadra 137 KB, Tiro Telugu 125 KB). 0.30: + 9 scenes in maths-scope, swiss-grid and chart-story (3113 KB at 0.30.0). 0.23: + night-glow (8 scenes, ~40 KB). 0.21: + four new styles (crayon-book, shadow-puppet, sketch-note, cheriyal-scroll), ~25 KB each. 0.18: + painted, line-art, tiny-world (3D) and pixel-diorama (3D) look pass ~ +100 KB (2595 KB). 0.11.0: + style library (24 styles, 48 scenes, ~56 KB world outline) ~ +190 KB; 0.15: + drawn-hero signature scenes for all styles (~4 per style, ~60-70 KB per 4 styles); + print-scroll, history-comic, neon-sign and secret-agent signature scenes (~100 KB, these four carry drawn subjects: tube alphabet, puppets, valley print)
    // fonts are bundled; remotion, @remotion/fonts, react are peers. @remotion/gif draws <Gif>, @remotion/layout-utils measures titles for fitTitle (same pins as packages/video).
    dependencies: { '@remotion/gif': '4.0.549', '@remotion/layout-utils': '4.0.549' },
    changelog: (v) => new RegExp(`@studio/video-core\x60? ${esc(v)}\\b`),
  },
  '@studio/video-math': {
    dir: 'packages/video/dist/video-math',
    versionFile: 'packages/video/package.json', // one source tree, one version for the three video packages
    build: { cwd: 'packages/video', cmd: 'node scripts/build-lib.mjs' },
    peersFrom: 'packages/video',
    required: ['package.json', 'README.md', 'lib/index.js', 'lib/index.d.ts', 'lib/tex.js'],
    smoke: true,
    maxKB: 400,
    changelog: (v) => new RegExp(`@studio/video-math\x60? ${esc(v)}\\b`),
  },
  '@studio/video-geo': {
    dir: 'packages/video/dist/video-geo',
    versionFile: 'packages/video/package.json', // one source tree, one version for the three video packages
    build: { cwd: 'packages/video', cmd: 'node scripts/build-lib.mjs' },
    peersFrom: 'packages/video', // three, @react-three/fiber, @remotion/three, maplibre-gl are peers
    required: ['package.json', 'README.md', 'lib/index.js', 'lib/index.d.ts', 'lib/geo.js'],
    smoke: true,
    maxKB: 200,
    changelog: (v) => new RegExp(`@studio/video-geo\x60? ${esc(v)}\\b`),
  },
};
export const FORBIDDEN = [/^test\//, /(^|\/)node_modules\//, /(^|\/)\.env/, /\.DS_Store$/, /\.tgz$/, /^scripts\//, /(^|\/)\.npmrc$/];

function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
export const readJSON = (f) => JSON.parse(readFileSync(f, 'utf8'));
export const sh = (cmd, opts = {}) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();

/** GitHub Packages requires the npm scope to be the repository owner (lowercase). */
export function owner() {
  if (process.env.GITHUB_REPOSITORY_OWNER) return process.env.GITHUB_REPOSITORY_OWNER.toLowerCase();
  const url = sh('git remote get-url origin');
  return url.match(/github\.com[/:]([^/]+)\//i)[1].toLowerCase();
}
export function repoSlug() {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  return sh('git remote get-url origin').match(/github\.com[/:]([^/]+\/[^/.]+)/i)[1];
}
/** '@studio/monodot-react' → '@<owner>/monodot-react' (the name it has on GitHub Packages). */
export const publishedName = (name) => `@${owner()}/${name.split('/')[1]}`;

/** Parse .changeset/*.md: [{ file, bumps: { pkg: 'patch'|'minor'|'major' }, summary }]. */
export function readChangesets(dir = '.changeset') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => {
    const src = readFileSync(`${dir}/${f}`, 'utf8');
    const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!m) throw new Error(`${dir}/${f}: missing --- front matter`);
    const bumps = {};
    for (const line of m[1].split('\n').filter((l) => l.trim())) {
      const b = line.match(/^\s*["']?(@[^"':]+)["']?\s*:\s*(patch|minor|major)\s*$/);
      if (!b) throw new Error(`${dir}/${f}: bad line "${line}" (want "@scope/name": patch|minor|major)`);
      if (!PACKAGES[b[1]]) throw new Error(`${dir}/${f}: unknown package ${b[1]} (known: ${Object.keys(PACKAGES).join(', ')})`);
      bumps[b[1]] = b[2];
    }
    if (!m[2].trim()) throw new Error(`${dir}/${f}: empty summary`);
    return { file: `${dir}/${f}`, bumps, summary: m[2].trim() };
  });
}

const ORDER = { patch: 0, minor: 1, major: 2 };
export const maxBump = (a, b) => (!a ? b : ORDER[b] > ORDER[a] ? b : a);

/** Semver bump. Before 1.0, a breaking change is a minor bump; 'major' on 0.x needs graduate=true (→ 1.0.0). */
export function bump(version, kind, { graduate = false } = {}) {
  const [maj, min, pat] = version.split('-')[0].split('.').map(Number);
  if (kind === 'major' && maj === 0 && !graduate) throw new Error(`major bump on ${version}: before 1.0 use "minor" for breaking changes, or pass --graduate to release 1.0.0`);
  if (kind === 'major') return `${maj + 1}.0.0`;
  if (kind === 'minor') return `${maj}.${min + 1}.0`;
  return `${maj}.${min}.${pat + 1}`;
}

/** Summary line "Added: x" → section "Added". Default "Changed". */
export const SECTIONS = ['Breaking', 'Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security'];
export function sectionOf(summary) {
  const m = summary.match(/^(Breaking|Added|Changed|Deprecated|Removed|Fixed|Security):\s*/i);
  return m ? [SECTIONS.find((s) => s.toLowerCase() === m[1].toLowerCase()), summary.slice(m[0].length)] : ['Changed', summary];
}

/**
 * Insert a release entry into the CHANGELOG text. Hand-written notes under "## Unreleased" are
 * moved into the entry and the Unreleased heading is kept, empty, at the top. A changeset section
 * whose heading exactly matches one in the notes ("### Added") is merged into it, its lines first;
 * other changeset sections go above the notes.
 */
export function insertEntry(log, head, changesetBody) {
  const un = log.match(/^## Unreleased[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
  let notes = un ? un[1].trim() : '';
  const own = [];
  for (const block of changesetBody.trim().split(/\n{2,}(?=### )/).filter(Boolean)) {
    const [h, ...lines] = block.trim().split('\n');
    const at = h.startsWith('### ') ? notes.search(new RegExp(`^${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm')) : -1;
    if (at < 0) { own.push(block.trim()); continue; }
    const after = at + h.length + 1;
    notes = notes.slice(0, after) + lines.join('\n') + '\n' + notes.slice(after);
  }
  const body = [...own, notes].filter(Boolean).join('\n\n');
  const entry = `${head}\n\n${body}\n\n`;
  if (un) {
    const start = un.index; const end = start + un[0].length;
    return log.slice(0, start) + '## Unreleased\n\n' + entry + log.slice(end);
  }
  const at = log.search(/^## /m);
  return at < 0 ? log + '\n' + entry : log.slice(0, at) + entry + log.slice(at);
}
