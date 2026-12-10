# Portfolio site (Monodot real-world test)

One-page personal branding site for Yashodhar Palkuru, built with `@studio/monodot-react` and Monodot tokens.
Not deployed anywhere. Review build shows "Verify" badges on claims that need confirmation.

```bash
npm ci            # .npmrc sets legacy-peer-deps (Monodot peers on React 18, site uses React 19)
npm run dev       # http://localhost:5173
npm run build     # review build (Verify badges on)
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

| # | Friction | Severity | Workaround here | Fix in library |
|---|---|---|---|---|
| 1 | Peer deps allow React 18 only | High | `.npmrc` legacy-peer-deps | Allow `^18 \|\| ^19` (in progress) |
| 2 | `tokens.css` not shipped in the React package | High | Import `../../../dist/monodot/web/tokens.css`; Vite `server.fs.allow` | Export `./tokens.css` (in progress) |
| 3 | `file:` link pulls a second React from `packages/react/node_modules` | High | Vite `resolve.dedupe: ['react','react-dom']` | Document; or move react to peer-only dev setup |
| 4 | No theme helper; dark is default, light needs `data-theme` before paint | Medium | Inline pre-paint script + `useTheme` hook in `App.jsx` | Ship `themeScript` string + `useTheme()` (in progress) |
| 5 | `Button` can't render a link (`href`/`as`) | Medium | Raw `<a class="md-btn md-btn-primary">` + `a.md-btn { text-decoration:none }` | Add `href` → `<a>` or `as` prop |
| 6 | `Text` display variants are Doto only; no big sans heading for names | Medium | Custom `.pf-h1` from type tokens | Add `display-sans` variant or `font` prop |
| 7 | Hidden `Tooltip` bubble widens the page near the right edge | Medium (bug) | `html, body { overflow-x: clip }` | Hide with `display:none`/`visibility` + position check |
| 8 | No brand icons (LinkedIn, GitHub, X); Lucide dropped them | Low | `external-link` icon | Optional small brand-icon set with licences |
| 9 | No website header / site nav (TopBar is app-style with back button) | Low | Custom `.pf-header` | Add `SiteHeader` (logo, anchor nav, actions) |
| 10 | No Timeline / experience list pattern | Low | Custom `.pf-timeline` | Consider `Timeline` |
| 11 | `Tooltip` child must be focusable; `Badge` isn't | Low | Wrapped Badge in `<span tabIndex=0>` | Make Tooltip add tabindex or warn |
| 12 | Types use global `JSX` namespace (breaks on React 19 TS) | Low here (JS site) | None needed | Use `React.JSX` (in progress) |

What worked without friction: Container/Grid/Col layout, Stack, Card with Doto value, Chip, Badge, Alert, Link (auto external icon + SR text), IconButton, self-hosted fonts via `fonts/*` export, light/dark tokens. axe WCAG 2.2 AA: 0 violations on phone and desktop, both themes (Chromium).
