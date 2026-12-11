# Design Studio

Reusable design systems for all my projects. One source of design decisions, many brands, every platform.

| Folder | What |
|---|---|
| `brands/`, `tokens/core/` | Design tokens (DTCG JSON). One folder per design system. |
| `dist/<brand>/` | Generated tokens for web, React Native, iOS, Android, Flutter |
| `packages/react/` | `@studio/monodot-react`: 45 accessible React components, 5 charts (`/charts`), responsive layout (AppShell, Grid, Stack). Setup: `packages/react/README.md` |
| `docs/` | Component specs (all platforms), accessibility, platform rules, Indian scripts. Figma import: `docs/figma/` |
| `packages/video/` | YouTube video kit (Remotion): video tokens, safe zones, frame-based motion, title card, lower third, chapter, code, terminal, quote, stat, chart, end screen, captions (EN + HI), thumbnails. Any brand. Guide: `docs/video.md` |
| `packages/react/fonts/` | Self-hosted fonts: Space Grotesk, Inter, Space Mono. woff2, Latin + Latin Extended (incl. ₹), used weights only, 225 KB total. A Latin-only page loads about 103 KB; text with ₹ also loads the Latin Ext file of each face that draws it (Inter 35 KB per weight, Space Grotesk 19 KB). Space Grotesk's ₹ is widened by 0.07em (`tools/fonts/patch-rupee.py`). OFL licences alongside. |
| `e2e/` | Playwright browser tests: interactions, axe, touch (iPhone/Android emulation), zoom and text spacing, visual baselines. Policy: `docs/testing/README.md` |
| `vendor/lucide-static-1.89.0/` | Pinned Lucide icon SVGs (ISC). `npm run icons` regenerates the built-in set. |
| `showcase/monodot/` | Source of the Monodot design-system page (previews, cover) |
| `templates/`, `tools/create-app/` | Starter apps wired to Monodot (Vite, Next.js, Expo) and the CLI that creates them: `npm run create-app -- web my-app`. See `templates/README.md` |

Design systems: **Monodot** (minimal monochrome, one red signal, Space Grotesk display).

```
brands/<brand>/*.json  ─┐
tokens/core/*.json     ─┼─► npm run build ─► dist/<brand>/ web · react-native · ios · android · flutter
                        │
                        └─► npm run check ─► WCAG contrast gate (fails the build if a pair drops)
```

## Token tiers

| Tier | Where | Example | Who changes it |
|---|---|---|---|
| 1. Primitives | `brands/<b>/primitives.json` | `color.red.500 = #D02A06` | Brand designer |
| 2. Semantic (per mode) | `brands/<b>/semantic.dark.json`, `semantic.light.json` | `color.accent = {color.red.500}` | Brand designer |
| 3. Component | `brands/<b>/component.json` | `component.button.radius = {radius.pill}` | Design system owner |
| Core (shared) | `tokens/core/` | `space.4 = 16px`, `duration.fast = 160ms` | Studio-wide |

Rules:
- Product code uses **semantic or component** tokens only. Never primitives, never hex.
- Every brand keeps the **same semantic names**. That is what makes brands swappable.
- Brands: `monodot` (dark-first), `inkfold` (light-first stress test; findings in `docs/brands/inkfold.md`) and `lapisleaf` (light-first, blue accent; `docs/brands/lapisleaf.md`).
- Format is W3C DTCG JSON (`$value`, `$type`), built with Style Dictionary 5.8.0.

## Commands

| Command | Does |
|---|---|
| `npm install` | Once. |
| `npm run build` | All brands. `npm run build -- monodot` for one. |
| `npm run figma` | Figma export: variables (native import) + Tokens Studio file in `dist/<brand>/figma/`. `npm run figma:check` validates (needs `npm ci --prefix tools/figma`). Guide: `docs/figma/README.md`. |
| `npm run check` | Contrast gate: 15 text/control pairs × every mode. Run in CI. |
| `npm run sync:native` | Copy generated tokens into the RN, Flutter, SwiftUI, Compose packages. |
| `npm run check:native` | Static check: every token the native libraries use exists; brackets balance. Not a compiler. |
| `npm run docs` | Build the docs site into `docs-site/`: search, live playground per component, tokens browser, guides. Static, host anywhere: `docs/hosting.md`. |
| `npm run changeset -- react minor "Added: …"` | Record a change for the next release. Rules: `docs/releasing.md`. |
| `npm run release:version` | Apply changesets: bump versions, write CHANGELOG. |
| `npm run release:check` | Release dry run: pack, check and smoke-test the tarballs in `.release/`. Publishes nothing. |
| `npm run figma:library` | Regenerate the Figma library checklist `docs/figma/library-components.md` from the React types. |
| `npm run artifact` | Rebuild the showcase page bundle from `packages/react`. |
| `cd packages/react && npm test` | Render + a11y smoke test of all components. |
| `npm test` | Everything CI runs: build, contrast, unit, bundle, browser tests. |
| `npm run test:e2e` | Browser tests only (Chromium). First time: `npx playwright install chromium`. |
| Visual baselines | Regenerated in CI only: add the `update-snapshots` label to the PR (see `docs/testing/README.md`). |
| `npm run new-brand -- <slug> "<Name>"` | Copies `brands/_template`. Edit its primitives + `brand.json`, build, check. |

## Outputs per brand

| Platform | File(s) | Use |
|---|---|---|
| Web CSS | `web/tokens.css` (all modes) | `<html data-theme="dark">`. Vars: `--bg`, `--space-4`, `--radius-pill`… |
| Tailwind | `web/tailwind.preset.js` | `presets: [monodot]` → `bg-surface text-ink rounded-pill p-4` |
| JS/TS | `web/tokens.<mode>.js` + `.d.ts` | Charts, canvas, emails |
| React Native | `react-native/tokens.<mode>.ts` | Numbers in dp: `tokens.space[4] // 16` |
| iOS | `ios/<Brand><Mode>.swift` | `MonodotDark.colorBg`, `CGFloat`, `TimeInterval` |
| Android | `android/<Brand><Mode>.kt` | Compose: `16.dp`, text `16.sp`, `FontWeight(400)` |
| Flutter | `flutter/<brand>_<mode>.dart` | `Color`, `double`, `Duration`, `FontWeight` |

Web-only (not emitted to native): shadows, easing curves, breakpoints. Native apps use surface contrast + 1px border instead of shadows; use the platform's standard curves.

## Verified vs not

| | Status |
|---|---|
| Build for all 7 targets | Ran, clean |
| TypeScript (web + RN) | Type-checked with `tsc --strict` |
| Contrast, chart and breakpoint gates | `npm run check`: contrast pairs (dark + light), chart palette rules, CSS/JS breakpoints match the tokens |
| Tailwind preset | Loads; not tested inside a Tailwind project |
| Swift / Kotlin / Dart | Generated, **not compiled** (no toolchains here) |
| React components | Node tests (`packages/react/test`): server render, a11y attributes, forms, dates, refs and extra props on every component, hydration-safe links |
| Real browser (Playwright, `e2e/`) | Interaction suites: keyboard, dialogs, toasts, forms, DataTable, dates, refs on React 18, hydration, reduced motion, forced colours, Hindi labels, self-hosted fonts, no external requests. Chromium, Firefox, WebKit and two phone emulations in CI |
| Accessibility scan | axe-core, WCAG 2.2 A/AA, all form/data components, dark + light: 0 violations |
| Visual regression | Every preview, desktop 960px + iPhone, dark + light; rendered on the CI runner (`e2e/__screenshots__`) |
| React Native library | Tests against a stub of `react-native`: structure, a11y props, token use, state. No device or simulator |
| Flutter, SwiftUI, Compose libraries | **Not compiled, not run.** Static check only (`check:native`) |
| iPhone (WebKit) and Android 360px (Chromium) emulation | Touch, target size, reflow, axe; iPhone visual baselines |
| Safari on a real iPhone, real Android, screen readers | **Not automated.** Manual pack: `docs/testing/manual-test-pack.md` |

## Not built yet
- A compiled, device-tested pass of the Flutter, SwiftUI and Compose libraries. See `docs/native-libraries.md`.
- Real Figma library. Build spec and checklist exist (`docs/figma/library.md`); never built in Figma.
- Published packages. Release workflow exists (`.github/workflows/release.yml`, manual publish to GitHub Packages); nothing published yet.

## CI
`.github/workflows/release.yml`: release dry run on PRs that touch packages; publish only by hand (`docs/releasing.md`). `.github/workflows/docs-site.yml`: builds the docs site on main, kept as a downloadable artifact.

`.github/workflows/ci.yml` runs on every push to main and every PR: build, contrast gate, unit tests, generated files in sync, Playwright (interaction + axe + visual). Every PR gets a visual-diff comment and, if anything changed, a `visual-diffs` artifact. Visual baselines are rendered on the CI runner (ubuntu-24.04, Playwright 1.63), so visual tests run in CI only. After an intended visual change: add the `update-snapshots` label to the PR; a bot commits new baselines and re-runs CI. Review the PNGs in that commit. Fallback: Actions → CI → Run workflow → tick **update_snapshots**.

## Fonts
```css
@import '@studio/monodot-react/fonts/fonts.css'; /* or copy packages/react/fonts/ to your static folder */
@import '@studio/monodot-react/tokens.css';
@import '@studio/monodot-react/monodot.css';
```
The showcase page still loads fonts from Google Fonts (the page host can't serve font files); products should self-host.
