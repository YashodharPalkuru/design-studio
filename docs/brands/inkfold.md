# Inkfold (brand #2): multi-brand stress test

Inkfold is a second brand built on the **unchanged** `@studio/monodot-react` components, re-skinned only through tokens. Its job is to show where the library resists a different personality. Library issues are listed, not fixed. Checked against Monodot 0.5.0 (main a147f8c), including the charts entry.

Preview: `npm run build && npm run artifact`, then `node e2e/server.mjs` and open `http://localhost:4173/showcase/inkfold/compare.html` (`?theme=dark` for dark). Screenshots: `docs/brands/img/compare-light.png`, `compare-dark.png`.

## Personality

| | Monodot | Inkfold |
|---|---|---|
| Mood | Minimal, monochrome, device-like | Warm, editorial, friendly |
| Default mode | Dark | Light (warm paper) |
| Accent | One red signal | One moss green |
| Display face | Space Grotesk 600 (Doto before 0.6) | Fraunces (soft serif) |
| Text / labels | Inter / Space Mono | Figtree / DM Mono |
| Shape | Sharp-ish, pill primary only | Rounded everywhere, all buttons pill |
| Elevation | Hairlines | Soft warm shadows (light), hairlines (dark) |
| Motion | 160/240/400 ms, standard curve | 180/280/440 ms, gentle ease-out |

## References (studied, not copied)

| Reference | What was taken (principle only) | Source |
|---|---|---|
| The Guardian, Source design system | Editorial hierarchy: serif headlines, sans for metadata, hairline rules, colour kept for meaning | [guardian/csnx (Source)](https://github.com/guardian/csnx), [@guardian/source](https://www.npmjs.com/package/@guardian/source-foundations) |
| Material Design 3 | Rounded shape scale (small 8, large 16, extra-large 28 dp) and a single tonal accent | [Compose `Shapes`](https://developer.android.com/reference/kotlin/androidx/compose/material3/Shapes), [material-web shape](https://material-web.dev/theming/shape) |
| Shopify Polaris | Friendly radii (8 to 30 px), soft shadows for depth, 150 to 300 ms UI motion | `@shopify/polaris-tokens` 9.4.2 (npm): `--p-border-radius-*`, `--p-motion-*` |

No names, logos, colours or proprietary fonts from these systems are used. Guardian Headline/Text Sans are proprietary, so they were not used.

## Tokens

| Area | Light | Dark |
|---|---|---|
| bg / surface / surface-2 | `#F7F2E9` / `#FFFDF8` / `#EFE7DA` | `#17140F` / `#201C17` / `#2A251F` |
| ink / ink-2 | `#1E1A16` / `#5A4F44` | `#F4EEE4` / `#BCB0A1` |
| accent / on-accent | `#2F6A4A` / `#FFFDF8` | `#5FAE7F` / `#122419` |
| Radius sm / md / lg / pill | 12 / 18 / 28 / 999 px | same |
| Type | Display: Fraunces 600, 64/44/32 px. Title Fraunces 500 28. Heading Figtree 600 20. Body 17/26 (Monodot 16/24). Label DM Mono 500 12. | same |

Gates: `npm run check` passes for both modes. Contrast: all 15 pairs ≥ min. Chart: 0 fail, 0 warn (categorical blue, clay, plum, ochre, violet, rose; sequential moss; diverging clay ↔ blue; highlight = moss). `npm run figma:check` passes.

## Fonts and licences

| Font | Role | Licence | Source |
|---|---|---|---|
| Fraunces | Display | SIL OFL 1.1 | Fontsource 5.3.1, `brands/inkfold/fonts/` |
| Figtree | Text | SIL OFL 1.1 | Fontsource 5.3.1 |
| DM Mono | Labels | SIL OFL 1.1 | Fontsource 5.3.1 |

Unmodified woff2 subsets (Latin + Latin Ext, incl. ₹), with `OFL-*.txt`. Indian scripts fall back to Noto.

## Name check

"Inkfold": TMview search (contains, all offices incl. India CGDPTM, all classes), 10 Dec 2026: no mark named Inkfold. Two unrelated substring hits (ShrinkFold, class 21; Drinkfolders, expired). Rejected first: Quire, Sorrel (live marks in classes 9/42). This is a search, not legal advice; get a professional clearance before any public or commercial use.

## Findings: where components resisted re-skinning

Severity: **H** = wrong meaning or broken look, **M** = brand cannot express itself, **L** = cosmetic or tooling friction.

| # | Sev | Where | What resisted | Effect in Inkfold | Proposed fix |
|---|---|---|---|---|---|
| 1 | H | `monodot.css` 36, 250, 373-374 | Error hint, error Alert and danger menu item use `accent-text` / `accent-soft` | Errors render **green** (see screenshots) | Add semantic `danger`, `danger-text`, `danger-soft`; Monodot aliases them to its red |
| 2 | M | `monodot.css`, 16 rules | `text-transform: uppercase` + `font-mono` hardcoded on buttons, labels, tabs, table headers | Inkfold cannot have sentence-case labels or sans buttons | Tokens `type.label.text-transform`, `component.button.font-family` |
| 3 | M | `.md-tab::after` 143, `.md-nav-dot` 79, radio 118 | Selected tab and nav item = 4 px dot (Monodot motif) | Indicator is a tiny dot, not an underline or pill | `component.tabs.indicator-shape` (dot / underline) + width/height tokens |
| 4 | M | `font.dot` name; `.md-card-value` 45, `.md-slider-val` 122, `.md-empty-glyph` 209 | Token named for dot-matrix; glyph and slider use weight `700` literal; card value `line-height: 1.08`, `letter-spacing: .02em` | Works, but semantics wrong and weights not brandable | Done for Monodot: `font.display` + deprecated `dot` alias; card value tracking/figures are tokens with CSS fallbacks. Inkfold still defines only `font.dot` (works via fallback). Literal 700 weights remain |
| 5 | M | `monodot.js` 24-26, `.md-icon` 5 | Lucide at 1.5 stroke and 24 px fixed in code | Cannot use a softer 2 px stroke or rounded icon set | `--icon-stroke`, `--icon-size` tokens; `Icon` reads stroke from CSS |
| 6 | L | `theme.js` 3, 8-17 | Storage key fixed to `monodot-theme`; default `dark` unless every call passes `fallback` (0.5.0 added the option) | Two brands on one origin share a preference; easy to forget `fallback: 'light'` | `createTheme({ key, fallback })` once, or default from `brand.config.json` |
| 7 | M | `tokens/core/motion.json` | Motion is core-only; Inkfold overrides by path collision (Style Dictionary warnings are off) | Works by accident; a collision warning would flag it | Move `duration`/`ease` into brand tier, defaults in `_template` |
| 8 | L | `.md-li` 52, `.md-live` 47, `.md-badge-dot` 172, `.md-pager-gap` 403 | px literals: list divider inset 56, live dot 8, badge dot 6, hit sizes | Insets don't follow Inkfold's larger padding | Component tokens or `calc()` from icon size + space |
| 9 | L | `.md-btn-primary:hover` 18, `.md-toggle:active` 266 | `filter: brightness()` for hover/press | Fine on dark-green; weak on light accents | `accent-hover`, `accent-pressed` semantic tokens |
| 10 | L | `.md-input:focus` 32, `.md-check:active` 268, `.md-drop` 419 | Focus/active border = `var(--ink)` directly | Ignores brand focus colour | `component.input.border-focus` |
| 11 | L | `build.mjs` css filter | Non-default mode drops only primitives named `neutral` and `red` | Inkfold's `moss`, `paper` primitives leak into `tokens.dark.css` | Filter on `attributes.tier` or source file, not names |
| 12 | L | `brands/_template/component.json` | Template is behind Monodot (no `card.value-min-size`, `progress.*`, `spinner`, `skeleton`, `hit`) | `new-brand` output misses tokens the CSS uses; copied Monodot's file instead | Regenerate template from Monodot; CI test that template keys ⊇ CSS vars |
| 13 | L | `build-artifact.mjs`, `build-docs.mjs`, `sync-native.mjs`, `check-native.mjs`, `packages/*` | Hardcoded `monodot` paths, `Monodot` namespace, `md-` prefix, package fonts | Native libs and docs site cannot be built per brand | Brand argument on each script; package ships tokens per brand (`/tokens/<brand>.css`) |
| 14 | L | `packages/react` exports | Package ships only Monodot fonts and tokens | Inkfold fonts live in `brands/inkfold/fonts`, consumer wires them manually | Per-brand font CSS in `dist/<brand>/web/fonts/` |
| 15 | L | `charts.d.ts`, `docs/charts.md` | Highlight documented as "the one red"; code uses `--chart-highlight`, so it renders moss correctly | Docs only | Say "accent highlight" |

Re-skinned cleanly with tokens alone: colours, radii, shadows, type sizes and families, button/input/card/list/dialog radii, toggle/checkbox/slider/progress/tabs colours, chart palette, Figma export.

## Assumptions

- Body 17/26 chosen for editorial reading; no clipping in the ~600 px preview panes. Not tested on phones.
- Inkfold uses Monodot's component tier with 20 overrides (see `brands/inkfold/component.json`).
- Inkfold adds `headline-l/m` in Fraunces (Monodot uses sans for headlines).
- Chromium only. Dialog, Sheet, Toast, Tooltip, Menu not shown in the preview (portals/overlays).
