# Portfolio site (Monodot real-world test)

Personal site and blog for Yashodhar Palkuru, built with `@studio/monodot-react` and Monodot tokens.
Pre-rendered static pages (home, /blog/, posts), RSS, sitemap. Going public: see `DEPLOY.md`. Posts live in `content/posts/`. Review build shows "Verify" badges on claims that need confirmation.

```bash
npm ci            # links ../../packages/react (Monodot 0.7.0)
npm run dev       # http://localhost:5173
npm run build     # copies tokens.css into the package (its prepack script), then review build
VITE_REVIEW=0 npm run build   # clean build, no badges
npm test          # privacy + build smoke test (run after build)
```

Content lives in `src/content.js`. Source of truth: LinkedIn for titles and dates (Yash confirmed 2026-12-10), otherwise the Aug 2026 resume. "600+ clients / 124 countries" stays off the site (Yash's call).
No phone number, email or address is on the page; `npm test` fails if one is added.

## Open items before going public

None. Yash answered all Verify items on 2026-12-10. The `review` field and badges stay available for future unconfirmed claims.

## Monodot friction log

Status after Monodot 0.7.0 (site moved to SiteHeader, Timeline, Button href, headline type, brand icons). The tarball route (`npm pack` + install the .tgz) was also checked: installs on React 19 with no workaround and builds.

| # | Friction | Severity | Status | Workaround still here |
|---|---|---|---|---|
| 1 | Peer deps allowed React 18 only | High | Fixed in 0.4.0 | None (`.npmrc` removed) |
| 2 | `tokens.css` not shipped in the package | High | Fixed in 0.4.0 (`@studio/monodot-react/tokens.css`) | Directory link has no tokens.css until `prepack` runs, so `prebuild` runs `copy-tokens.mjs` |
| 3 | `file:` directory link loads a second React from `packages/react/node_modules` | High | Open | Vite `resolve.dedupe` (not needed with the .tgz) |
| 4 | No theme helper | Medium | Fixed in 0.4.0 (`useTheme`, `themeScript`) | See 4a, 4b |
| 4a | `themeScript` is only exported from the main module, which imports React, so a build config can't use it | Low | Open | Pre-paint script inlined in `index.html` (same key) |
| 4b | No "follow OS when nothing saved" default; preference defaults to dark | Low | Fixed (`useTheme({ fallback: 'system' })`) | None |
| 5 | `Button` can't render a link (`href`/`as`) | Medium | Fixed in 0.7.0 (`href`) | None |
| 6 | `Text` display variants are Doto only; no big sans heading | Medium | Fixed (`headline-l`, `headline-m`; display is Space Grotesk) | None |
| 7 | Hidden `Tooltip` bubble widens the page near the right edge | Medium (bug) | Open | `html, body { overflow-x: clip }` |
| 8 | No brand icons (LinkedIn, GitHub, X) | Low | Fixed (`brand-*` icons) | None |
| 9 | No website header / site nav | Low | Fixed (`SiteHeader`, menu panel on phones) | None |
| 10 | No Timeline pattern | Low | Fixed (`Timeline`) | None |
| 11 | `Tooltip` child must be focusable; `Badge` isn't | Low | Open | `<span tabIndex=0>` wrapper |
| 12 | Types used global `JSX` namespace | Low | Fixed in 0.4.0 | None |
| 13 | Body base styles became opt-in (`md-root`) in 0.4.0 | Low (breaking) | By design | `<body class="md-root">` |

What worked without friction: Container/Grid/Col layout, Stack, Card with Doto value, Chip, Badge, Alert, Link (auto external icon + SR text), IconButton, self-hosted fonts via `fonts/*` export, light/dark tokens. axe WCAG 2.2 AA: 0 violations on phone and desktop, both themes (Chromium).
