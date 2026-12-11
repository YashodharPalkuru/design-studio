# First release and private docs (step list)

For the repo owner. About 15 minutes for A, 30–45 for B. Claude can do A1–A3 (they are a pull request); only you can do A4–A6 (publishing) and B (your Cloudflare account).

Versions: `@studio/monodot-react` **0.7.0**, `@studio/monodot-react-native` **0.4.0** (first published versions; 0.6.0 was never published). Rules: [Releasing](releasing.md).

## A. Publish to GitHub Packages (₹0: GitHub Free includes 500 MB package storage and 1 GB transfer a month; one release is about 330 KB)

| # | Where | Do | Expect |
|---|---|---|---|
| A1 | GitHub | Merge the night's Monodot PRs first, so their notes are in "Unreleased" | `main` green |
| A2 | Terminal on `main` | `npm ci && npm run release:version -- --dry` | `@studio/monodot-react minor 0.6.0 → 0.7.0`, `@studio/monodot-react-native minor 0.3.0 → 0.4.0` |
| A3 | Terminal | `git switch -c release-0.7.0 && npm run release:version && git commit -am "Release 0.7.0"`, push, open a PR, merge when CI is green | CHANGELOG has `## 0.7.0 (date)`, "Unreleased" is empty |
| A4 | GitHub → Actions → **Release** → Run workflow | Branch `main`, package `@studio/monodot-react`, publish **off** | Green; job summary table all "pass"; artifact `release-0.7.0` |
| A5 | Same | Run again: publish **on**, `confirm_version` = `0.7.0` | Package `@yashodharpalkuru/monodot-react` on your profile → Packages (private); tag + release `monodot-react@0.7.0` |
| A6 | Same | Repeat A4 and A5 with package `@studio/monodot-react-native`, `confirm_version` = `0.4.0` | `@yashodharpalkuru/monodot-react-native` 0.4.0 |

Check it installs (any app folder):

1. GitHub → Settings → Developer settings → Personal access tokens → **Tokens (classic)** → scope `read:packages` only, expiry 90 days. GitHub Packages accepts only classic tokens.
2. `export GITHUB_PACKAGES_TOKEN=…` in your shell profile (never in a repo).
3. `.npmrc` in the app: see [Consume the package](releasing.md#consume-the-package). Then `npm install @studio/monodot-react@npm:@yashodharpalkuru/monodot-react@^0.7.0`.

If A5 fails:

| Message | Cause | Fix |
|---|---|---|
| `confirm_version '…' does not match` | Typo | Run again with the exact version |
| `already published` | That version exists | New changeset, `release:version`, merge, repeat |
| 403 on publish | Workflow permissions | Settings → Actions → General → Workflow permissions: keep "Read repository contents"; the job asks for `packages: write` itself. If the package already exists under another repo, give this repo access on the package page |
| Publish job skipped | Not on `main`, publish off, or not run by the repo owner | Run from `main` as yourself |

## B. Private docs site

Cloudflare Pages + Access: ₹0, up to 50 people.

Why this host and the alternatives: [Hosting the docs](hosting.md).

| # | Where | Do |
|---|---|---|
| B1 | GitHub → Actions → **Docs site** → latest green run on `main` | Download artifact `docs-site`, unzip to a folder `docs-site/` (or build: `npm run build && npm run artifact && npm run docs`) |
| B2 | dash.cloudflare.com | Sign up or sign in. Workers & Pages → Create → Pages → **Upload assets** → project name `monodot-docs` → upload the `docs-site` folder → Deploy. Site: `monodot-docs.pages.dev` |
| B3 | Pages project → Settings → General | **Enable access policy**. Cloudflare asks you to set up Zero Trust: pick a team name and the **Free** plan (it may ask for a card even on Free; unsure, medium confidence). This protects preview URLs only (`*.monodot-docs.pages.dev`) |
| B4 | Zero Trust → Access → Applications → the app B3 made → Configure → Public hostname | In **Subdomain**, delete the `*` and Save. This now protects `monodot-docs.pages.dev` itself |
| B5 | Pages project → Settings → General | **Enable access policy** again (re-protects previews). Zero Trust should now list two apps: `monodot-docs.pages.dev` and `*.monodot-docs.pages.dev` |
| B6 | Each app → Policies | Allow → Include → Emails → your email (and anyone else). Login method: One-time PIN |
| B7 | A private browser window | Open `https://monodot-docs.pages.dev`: you see the Cloudflare login, not the docs. Enter the PIN from email: you see the docs |
| B8 | Later updates | Upload again (B2, "Create new deployment"), or `npx wrangler pages deploy docs-site --project-name monodot-docs` after `npx wrangler login` |

Custom domain later: add it in the Pages project, then add a third Access app for that hostname. Without it, the login page shows but does not work for that domain.

Sources: [Cloudflare Pages known issues: Enable Access on your pages.dev domain](https://developers.cloudflare.com/pages/platform/known-issues/) · [GitHub: npm registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry) · [GitHub included usage](https://docs.github.com/en/billing/reference/product-usage-included) · [Cloudflare Zero Trust plans](https://www.cloudflare.com/plans/sase-zero-trust/)
