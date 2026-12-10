# Portfolio site (Monodot real-world test)

One-page personal branding site for Yashodhar Palkuru, built with `@studio/monodot-react` and Monodot tokens.
Not deployed anywhere. Review build shows "Verify" badges on claims that need confirmation.

```bash
npm ci            # links ../../packages/react (Monodot 0.4.0)
npm run dev       # http://localhost:5173
npm run build     # copies tokens.css into the package (its prepack script), then review build
VITE_REVIEW=0 npm run build   # clean build, no badges
npm test          # privacy + build smoke test (run after build)
```

Content lives in `src/content.js`. Source of truth: the Aug 2026 resume, then the Personal Branding project's LinkedIn drafts ("resume is truth").
No phone number, email or address is on the page; `npm test` fails if one is added.

## Open items before going public

| Item | Why |
|---|---|
| Team size 8 vs 6 | Resume says 8 (5–6 devs + 2 QA); brand brief says 6 |
| Magnit title dates | LinkedIn: Senior SE until Aug 2024, Lead from Sep 2024; resume: Lead from Nov 2022 |
| HealthcareNow title | LinkedIn "Project Leader" to Dec 2022; resume "Lead Software Engineer" to Nov 2022 |
| Pulse architecture detail, "600+ clients / 124 countries" | Employer social-media / confidentiality policy unchecked (count left out) |
| Year ranges on two work cards | Guessed |
| X handle | Account has no posts yet |
| AI skills | Resume says "familiar"; shown as learning in public |

## Monodot friction log

Status after Monodot 0.4.0 (PR 3). The tarball route (`npm pack` + install the .tgz) was also checked: installs on React 19 with no workaround and builds.

| # | Friction | Severity | Status | Workaround still here |
|---|---|---|---|---|
| 1 | Peer deps allowed React 18 only | High | Fixed in 0.4.0 | None (`.npmrc` removed) |
| 2 | `tokens.css` not shipped in the package | High | Fixed in 0.4.0 (`@studio/monodot-react/tokens.css`) | Directory link has no tokens.css until `prepack` runs, so `prebuild` runs `copy-tokens.mjs` |
| 3 | `file:` directory link loads a second React from `packages/react/node_modules` | High | Open | Vite `resolve.dedupe` (not needed with the .tgz) |
| 4 | No theme helper | Medium | Fixed in 0.4.0 (`useTheme`, `themeScript`) | See 4a, 4b |
| 4a | `themeScript` is only exported from the main module, which imports React, so a build config can't use it | Low | Open | Pre-paint script inlined in `index.html` (same key) |
| 4b | No "follow OS when nothing saved" default; preference defaults to dark | Low | Open | `setTheme('system', { persist: false })` before render |
| 5 | `Button` can't render a link (`href`/`as`) | Medium | Open | Raw `<a class="md-btn md-btn-primary">` |
| 6 | `Text` display variants are Doto only; no big sans heading | Medium | Open | Custom `.pf-h1` from type tokens |
| 7 | Hidden `Tooltip` bubble widens the page near the right edge | Medium (bug) | Open | `html, body { overflow-x: clip }` |
| 8 | No brand icons (LinkedIn, GitHub, X) | Low | Open | `external-link` icon |
| 9 | No website header / site nav | Low | Open | Custom `.pf-header` |
| 10 | No Timeline pattern | Low | Open | Custom `.pf-timeline` |
| 11 | `Tooltip` child must be focusable; `Badge` isn't | Low | Open | `<span tabIndex=0>` wrapper |
| 12 | Types used global `JSX` namespace | Low | Fixed in 0.4.0 | None |
| 13 | Body base styles became opt-in (`md-root`) in 0.4.0 | Low (breaking) | By design | `<body class="md-root">` |

What worked without friction: Container/Grid/Col layout, Stack, Card with Doto value, Chip, Badge, Alert, Link (auto external icon + SR text), IconButton, self-hosted fonts via `fonts/*` export, light/dark tokens. axe WCAG 2.2 AA: 0 violations on phone and desktop, both themes (Chromium).
