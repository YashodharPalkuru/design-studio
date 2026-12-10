# Releasing

Private packages on **GitHub Packages** (npm registry). Nothing is published until the repo owner runs the Release workflow by hand.

| Package in this repo | Published as | Registry |
|---|---|---|
| `@studio/monodot-react` | `@yashodharpalkuru/monodot-react` | `https://npm.pkg.github.com` |
| `@studio/monodot-react-native` | `@yashodharpalkuru/monodot-react-native` | same |

Why the name changes: GitHub Packages only accepts a scope equal to the repo owner. The source keeps `@studio/…`, so apps install with an npm alias and their imports stay `@studio/monodot-react` (see [Consume the package](#consume-the-package)).

## Flow

```
PR with a change ──► npm run changeset ──► merge
                                             │
release PR: npm run release:version ─► CHANGELOG + versions ─► merge to main
                                             │
Actions → Release → Run workflow (publish: off) ─► dry run: pack + checks + tarball artifact
                                             │  looks right?
Actions → Release → Run workflow (publish: on, confirm_version) ─► publish that exact tarball, tag, GitHub release
```

Every PR that touches a package also runs the dry run automatically.

## Version rules (semver)

| Change | Before 1.0 (now) | From 1.0 |
|---|---|---|
| Bug fix, docs, internal refactor, no visual change | patch | patch |
| New component, new prop, new token, new entry point | minor | minor |
| Visual change to an existing component (colour, size, spacing) | minor | minor, called out under **Changed** |
| Breaking: removed or renamed prop/token/export, changed default, new required prop, dropped React version | **minor** (+ `Breaking:` changeset) | major |
| Deprecation (old name kept, warns once in dev) | minor | minor |

- Renames keep a deprecated alias for at least one minor version (existing policy in the CHANGELOG).
- `major` on a 0.x version is refused. Use `--graduate` with `release:version` to go to 1.0.0 deliberately.
- Tokens ship inside `@studio/monodot-react` (`tokens.css`), so a token change is a change to that package.
- React and React Native packages version separately. One CHANGELOG, headed by the React version.

## Changesets

One small file per change, in the PR that makes the change. Same format as [Changesets](https://github.com/changesets/changesets), so the real tool can replace `tools/release/` later without touching existing files.

```sh
npm run changeset -- react minor "Added: Sparkline gets a max prop"
npm run changeset -- react,rn patch "Fixed: Toggle announces its state"
npm run changeset -- react minor "Breaking: Card label is now required"
```

Summary prefixes become CHANGELOG sections: `Breaking`, `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security` (default `Changed`).

Why not the Changesets CLI itself: it needs npm workspaces at the root. Converting the repo to workspaces changes how every package installs (hoisting), which is a bigger change than this needs. Revisit if the repo moves to workspaces.

## Cut a release

1. `npm run release:version -- --dry` → check the plan (package, bump, from, to).
2. `npm run release:version` → bumps `package.json` + lockfile, writes the CHANGELOG entry (date in IST), deletes the changesets.
3. Review the diff, open a PR "Release x.y.z", merge.
4. GitHub → Actions → **Release** → Run workflow on `main`, publish **off**. Read the job summary; download the `release-x.y.z` artifact if you want to inspect the tarball.
5. Run it again with publish **on** and `confirm_version` = `x.y.z`.

The publish job runs only if all are true: manual run, branch `main`, run by the repo owner, `confirm_version` matches, the dry-run tarball checksum matches, and that version is not already published. It publishes the same tarball the dry run checked, then creates tag `monodot-react@x.y.z` and a GitHub release with the SHA-256.

Optional hardening: Settings → Environments → `release` → add yourself as required reviewer (availability on private repos depends on your plan).

## What the dry run checks

| Check | Fails when |
|---|---|
| Name scoped to repo owner, not private, registry = GitHub Packages | Staging rewrite broke |
| Version is semver and has a CHANGELOG entry | Forgot `release:version` |
| Required files present | e.g. `tokens.css` missing (prepack did not run) |
| No `test/`, `scripts/`, `node_modules`, `.env`, `.npmrc`, `.tgz` | `files` list too loose |
| Every `main`/`types`/`exports` target is in the tarball | Export points to a file that is not shipped |
| Unpacked size budget (React 900 KB, RN 600 KB) | Something big slipped in |
| Font licences shipped with fonts | OFL files dropped |
| Import smoke test (React only): unpack into a temp app, `import` every JS entry | Broken ESM import, missing file |

Run locally: `npm run build && npm run release:check` (output in `.release/`, git-ignored).

Known: `@studio/monodot-react-native` fails the "no tests" check today because its `package.json` has no `files` list. The PR dry run checks the React package only until that is fixed.

## Provenance

| Option | Works here? | Why |
|---|---|---|
| `npm publish --provenance` | **No** | npm provenance needs a public source repo and the npmjs.com registry |
| GitHub artifact attestations | **No** on Free/Pro/Team for private repos | Needs GitHub Enterprise Cloud for private repos |
| What we do instead | Yes | SHA-256 of the exact tarball in the job summary, `SHA256SUMS`, `manifest.json` (commit, run URL, npm integrity), attached to the GitHub release; publish verifies the checksum before upload |

If the repo becomes public or moves to Enterprise Cloud, add `actions/attest-build-provenance` to the publish job.

## Consume the package

In another project (local machine):

1. Create a **classic** personal access token with `read:packages` (GitHub → Settings → Developer settings → Tokens (classic)). Store it in your shell profile as `GITHUB_PACKAGES_TOKEN`, never in the repo.
2. Add `.npmrc` next to the app's `package.json` (safe to commit, it holds no secret):

```ini
@yashodharpalkuru:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
```

3. Install with an alias so imports keep the source name:

```sh
npm install @studio/monodot-react@npm:@yashodharpalkuru/monodot-react@^0.5.0
```

```json
"dependencies": { "@studio/monodot-react": "npm:@yashodharpalkuru/monodot-react@^0.5.0" }
```

4. Set up as in [Getting started](getting-started.md).

In the other project's GitHub Actions: give that repo read access to the package (package page → Package settings → Manage Actions access → add repository), then:

```yaml
- uses: actions/setup-node@v4
  with: { node-version: 22 }
- run: npm ci   # the committed .npmrc reads this variable
  env: { GITHUB_PACKAGES_TOKEN: '${{ secrets.GITHUB_TOKEN }}' }
```

Vercel/Netlify/other CI: add `GITHUB_PACKAGES_TOKEN` as a build secret.

## Not tested

| Item | Status |
|---|---|
| Real publish to GitHub Packages | **Not run** (by design: only you trigger it) |
| npm alias install from GitHub Packages | Not run (no published package yet). Aliases resolve the target name's scope registry; confidence high |
| Release workflow on GitHub | YAML linted with actionlint; first real run happens on this PR (dry run) |
| `release:version` | Tested on a copy of the repo: minor + patch changesets, lockfile, CHANGELOG, `major` on 0.x refused |
| Dry run (pack, checks, smoke import) | Tested locally: React package passes; RN fails the "no tests" check as expected |

Sources: [GitHub: npm registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry) · [npm: provenance](https://docs.npmjs.com/generating-provenance-statements) · [GitHub: artifact attestations](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations) · [Changesets](https://github.com/changesets/changesets) · [Semantic Versioning 2.0.0](https://semver.org/)
