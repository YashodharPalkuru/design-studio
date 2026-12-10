# Changelog

Semantic versioning for `@studio/monodot-react` and the token package. Before 1.0, minor versions may change visuals or rename props; every rename keeps a deprecated alias for one minor version and warns once in development.

## Unreleased

### Added
- Brand `lapisleaf`: light-first, lapis-blue accent `#3A6FB0`, Newsreader / Public Sans / IBM Plex Mono (OFL, self-hosted). See `docs/brands/lapisleaf.md`.
- Optional semantic tokens `danger`, `danger-text`, `danger-soft`. Field errors, error hint, error Alert, ErrorSummary links and danger menu items use them and fall back to the accent when a brand does not define them (Monodot and Inkfold unchanged). Contrast gate checks them when present.
- `showcase/inkfold/compare.html?brands=a,b,c`: compare any set of brands.
- Video: Bit Explorer channel kit in `packages/video/src/bit/` (tokens.ts, 14 components incl. 5-pose avatar and arrowed timeline, zod storyboard in en/hi/te with JSON Schema, voice-timing adapters, `calculateMetadata` voice sync, local fonts incl. Noto Sans Telugu). See `docs/bit-explorer.md`.
- Video, Bit Explorer avatar v2: 12 poses, 6 expressions (blink, lip flap synced to voice words), 5 hand shapes, 5 topic outfits, swappable looks (face + hair parts) for a photo-based likeness, `PointerHand`, review sheets + motion reel (`npm run bit:avatars`).
- Video, Bit Explorer icons: 209 original line-art engineering objects in 8 categories (one 48-grid style, one red part), `Icon` component with draw-in, SVG + sprite export (`scripts/bit-icons.mjs`).
- Video, Bit Explorer diagram parts: Layers, SignalWave, Circuit, Pipes, CrossSection, Cutaway, Split, ZoomIn; Diagram gains diamond (decision) and icon nodes. All in the storyboard schema.
- Video, Bit Explorer scene templates: ColdOpen, Hook, Steps (how it works), MythFact, Compare, Recap, Outro (end-screen slots kept clear), plus Timeline; storyboard-driven in en/hi/te, sample `stories/templates.json`. `bit-render.mjs --no-avatars`, story-id file prefix.
- Video, Bit Explorer thumbnail kit: 5 layouts (number, question, object, versus, split), slots, callouts (circle, arrow, badge), A/B variants (paper vs ink, mirrored), 3840 x 2160 export (`npm run bit:thumbs`), `schema/thumbs.schema.json`.
- Video: Bit Explorer number + map pieces: `Counter` (₹/$), `BigReveal`, `UnitConvert`, `ScaleLadder`, `Map` (India + US states, highlight, zoom, choropleth, markers; Natural Earth public domain, India's official outline). en/hi/te number formatting with lakh/crore. Bit's Space Grotesk ₹ now uses Monodot's patched font. See `docs/bit-explorer.md` (Numbers and maps).
- Video: Bit Explorer sound pack (`src/bit/audio/`: 4 synthesised SFX + 3 loopable beds, optional storyboard `music` / `sfx` fields, ducking under voice, `bit:loudnorm` mastering to −14 LUFS / −1 dBTP) and @BitExplorer channel art (`src/bit/branding/`: banner, profile, watermark, end screen, playlist and Shorts covers). See `docs/bit-explorer.md`.
- `formatINR` / `formatCompactINR` option `hairSpace`: puts U+200A after ₹ for text drawn with an unpatched Space Grotesk (React Native, native apps, video). Not needed on the web with Monodot's fonts.
- Toast `variant: 'error'`, same as `'alert'` (the word Alert uses).
- Tests: `e2e/audit.spec.mjs` (₹ spacing in all three browsers), "controls grow with their text" at a 200% default font size, contrast gate for slider/progress tracks (Monodot).

### Docs site
- Props tables and playgrounds for the 0.6.0 entry points (DataTable, Calendar + DatePicker, DateRangePicker, CommandPalette, TreeView, Form fields, Loading); keyboard tables for them and Toast; defaults for components written as `(p)` (e.g. Button `variant`, Slider `min`/`max`, Textarea `rows`); Checkbox lists checkbox attributes.
- `npm run docs:check`: links and anchors, coverage of every exported component, Space Grotesk files, console errors and axe (WCAG 2.2 AA) on every page in both themes, search, every playground.
- Code blocks are keyboard-scrollable (`tabindex=0`); the playground canvas is a labelled group.
- Getting started: install `^0.7.0`, all entry points, `useTheme` returns `preference` and `theme`. Migration: 0.5 → 0.7.

### Release
- React Native package ships only `src`, `tokens`, `README.md`; the release dry run checks both packages on PRs and import-tests the RN tarball (against the test stubs).
- `release:version` moves the hand-written notes under "Unreleased" into the release entry.

### Changed (Monodot)
- **Web type tokens are rem** (`--type-*-font-size`, `-line-height`, `-letter-spacing`; 16px = 1rem). A user's browser or OS default font size now scales Monodot text. Spacing, radii and control sizes stay px. Native outputs unchanged (sp/pt already scale).
- Buttons, inputs, badges, chips, menu/sidebar items, pager and command button use `min-height`, so they grow with larger text instead of letting it spill.
- Slider and progress track: `surface-2` → `line-strong` (3:1 against the page, WCAG 1.4.11).
- DataTable sticky header uses `component.data-table.header-bg`, now `color.surface` (was a page-colour token the CSS ignored).
- Touch screens (`pointer: coarse`): checkbox/radio rows, slider, tree rows and the command button get 44px targets. Tabs and DataTable sort buttons get a 44px hit area everywhere.
- Toast lists use `aria-live` without `role` (`role="status"`/`"alert"` are not allowed on `<ol>`). Same announcements.
- Default copy: DataTable error "Could not load the data. Check your connection and try again."; DataTable loading status "Loading rows"; Combobox empty text "No results" (same as CommandPalette).
- Reduced-motion override applies to Monodot elements only (was every element on the page).
- Showcase: Cover title, slider value and empty-state glyph use the display weight (600) instead of Doto's 700; DataTable preview stacks dark above light.

### Fixed (Monodot)
- DataTable on phones (card layout): the search box's `aria-controls` pointed at a table that is not rendered; the card list now has that id (axe `aria-valid-attr-value`).
- React Native types: `MonodotProvider` `fonts` accepts `display` (it only listed the deprecated `dot`).
- **₹ touched the next digit** in the display face (Space Grotesk's own ₹ has a thin right side bearing). The self-hosted Space Grotesk Latin Ext file has ₹ 0.07em wider (`tools/fonts/patch-rupee.py`, OFL Modified Version; outline unchanged).
- NavBar no longer overflows at 320px (items shrink from 56px to the 44px minimum).
- Calendar weekday headers had no accessible text (only an `abbr`); they now include the full day name.
- Pressed (`:active`) state was missing on Calendar days, command items and button, combobox options, DataTable sort, range presets, toast action and tree rows.

## 0.6.0 (2026-12-10)

Not published. The display face change below and the RN 0.3.0 font default landed after the 0.6.0 commit, with no version bump. The first published release (above) contains all of it.

Advanced components, built by reference (WAI-ARIA APG patterns; behaviour from Radix, React Aria, TanStack Table, cmdk, GOV.UK, Material 3). React Native package 0.3.0. No new runtime dependencies.

### Added
- `@studio/monodot-react/data-table`: `DataTable` with sorting (`aria-sort`, numeric collation), search and select filters, column visibility, pagination with page size, row selection (indeterminate header, bulk actions), loading / empty / no results / error + retry, APG keyboard grid (one tab stop), sticky header (`maxHeight`), card layout below 600px container width, `manual` server mode. `processRows` helper.
- `@studio/monodot-react/dates`: `Calendar` (single or range, 1 or 2 months), `DatePicker`, `DateRangePicker`. Today in IST, day-first typing (DD/MM/YYYY), weeks start Sunday, presets incl. this/last financial year, English or Hindi (`locale="hi"`), bottom sheet on phones. Pure helpers in `date-core.js`.
- Toast queue: up to 3 visible (`component.toast.max-visible`), the rest queue (no longer dropped); pause on hover, focus and hidden tab; F8 focuses, Escape dismisses; `toast.snackbar`, `toast.promise`, `toast.update`, `toast.dismiss`, `toast.clear`; `useSnackbar()`. Alerts go to an assertive live region. Actions keep a message at least 10s.
- `@studio/monodot-react/command`: `CommandPalette` (⌘K / Ctrl+K, groups, ranked fuzzy filter, shortcuts, disabled items) and `CommandButton`.
- `@studio/monodot-react/tree`: `TreeView` (APG tree: arrows, type-ahead, `*`, single/multiple/none selection).
- `@studio/monodot-react/forms`: `Field` (label, hint, error, "(optional)" for any control), `useForm` + `Form` with `ErrorSummary` (GOV.UK pattern), `AmountInput` (₹ lakh/crore grouping while typing, stable caret), `PhoneInput` (+91, paste-safe), `maskAmountIN`, `maskPhoneIN`, `isMobileIN`.
- `@studio/monodot-react/motion`: `PageTransition` (fade + 8px rise, focus to new page, none under reduced motion), `LoadingRegion` (delayed skeleton, no flash), `SkeletonText`, `SkeletonCard`, `usePrefersReducedMotion`, `useDelayedFlag`.
- Tokens: `ease.enter`, `motion.distance.sm/md/lg`, `component.page-transition.*`, `component.data-table.*`, `component.calendar.*`, `component.tree.*`, `component.command.*`, `component.snackbar.*`, `component.error-summary.*`, `component.toast.max-visible`. Also in `brands/_template`.
- 11 icons: arrow-up, arrow-down, arrow-up-down, columns-3, command, corner-down-left, folder-open, chevrons-left, chevrons-right, circle-x, calendar-range.
- React Native 0.3.0: `AmountInput`, `PhoneInput`, `ErrorSummary`, `ToastProvider` / `useToast` / `useSnackbar`, `Calendar`, `DateRangePicker`, `SkeletonText` (shared `mask.js`, `date-core.js`).
- Docs: `docs/advanced-components.md` (references, keyboard, limits), `docs/motion.md`, `docs/content-writing.md` (English and Hindi). Showcase previews for the new components.

### Changed
- Display face: Doto → **Space Grotesk**, because Doto read too close to Nothing's dot-matrix look (OFL, Fontsource 5.3.1 variable, Latin + Latin Ext, 41 KB). `display-xl/l/m` weight 700 → 600, tracking +0.02em → −0.03 / −0.025 / −0.02em, with `letter-spacing-compact` tokens for phone sizes.
- Card value: tracking −0.02em and tabular figures (tokens `component.card.value-tracking`, `value-tabular`).
- Native: Swift/Compose/Flutter tokens regenerated; Flutter `pubspec.yaml` expects `SpaceGrotesk-SemiBold.ttf` / `-Bold.ttf`; React Native default display font `SpaceGrotesk-SemiBold`; Expo template uses `@expo-google-fonts/space-grotesk`.
- Toast region is a labelled `section` ("Notifications (F8)") with polite and assertive lists; the snackbar sits below toasts.
- Under reduced motion, dialogs, sheets, toasts, popovers and skeletons no longer move at all (were 1ms).

### Deprecated
- Token `font.dot` (`--font-dot`, `fontDot`): now an alias of the new `font.display`. Component CSS reads `var(--font-display, var(--font-dot))`, so brands that only define `font.dot` (Inkfold) are unchanged. React Native `fonts.dot` still works and sets `fonts.display`.

### Removed
- Doto woff2 files and `OFL-Doto.txt` from `packages/react/fonts/`.

### Fixed
- `test/icon.test.mjs` exited before its regression check ran.

## 0.5.0 (2026-12-10)

From the portfolio build and the adoption notes. React Native package 0.2.0.

### Added
- Charts, `@studio/monodot-react/charts`: `LineChart`, `AreaChart`, `BarChart` (vertical/horizontal), `DonutChart`, `Sparkline`. SVG, no dependencies, chart tokens only, table view, direct labels, dash/marker/pattern so colour is never the only channel. React Native versions (no table view). Geometry shared in `chart-geom.js`.
- `SiteHeader`: website header with page links, actions, and a menu button below 905px.
- `Timeline`: ordered events (work history).
- `Button` / `IconButton` `href` (+ `external`): render links with button looks. Native: `href` opens with `Linking`.
- `Text` `headline-l` / `headline-m`: sans headlines. New tokens `type.headline-l`, `type.headline-m` (all platforms, Figma).
- Brand icons `brand-linkedin`, `brand-github`, `brand-x` (aliases `linkedin`, `github`). Tabler Icons 3.57.0, MIT, see NOTICE.
- `@studio/monodot-react/theme`: theme functions without React. `createThemeScript({ fallback })`, `useTheme({ fallback: 'system' })` to follow the OS when nothing is saved.
- `TopBar` `leading` slot; `AppShell` shows `brand` there below 905px.

### Changed
- `Grid`/`Col` inside `AppShell` or a `Col` size their columns by the content width (container queries), not the window. Standalone pages unchanged.
- `Tooltip`: a non-focusable child is wrapped in a focusable span (was unreachable by keyboard).

### Fixed
- A closed `Tooltip` near the right edge widened the page (horizontal scroll on phones).

## 0.4.0 (2026-12-10)

Found by consuming the packed package in fresh Vite apps (React 18 and 19).

### Changed (breaking)
- `monodot.css` no longer styles `body`. Add `class="md-root"` to `<body>` or your app root for the page background, text colour and font.

### Added
- React 19 support: peer range `^18.2.0 || ^19.0.0`.
- `@studio/monodot-react/tokens.css`: tokens ship inside the package (copied from `dist/monodot/web/tokens.css` at pack time).
- Theme helper: `useTheme()`, `setTheme('dark' | 'light' | 'system')`, `getThemePreference()`, `themeScript` (no-flash inline script). Dark stays the default.
- Package README; `files` list (tests no longer shipped).

### Fixed
- Types: `Text` `as` used the global `JSX` namespace (error with React 19 types); now `React.JSX`.
- Package version matches the CHANGELOG.
- `docs/charts.md`: sequential ramp is 7 steps; lists all chart tokens and helpers.

## 0.3.0 (2026-12-10)

### Added
- 11 components: Text, Link, Divider, Chip, Alert, Accordion, Breadcrumb, Pagination, Popover, Combobox, FileUpload (43 total). Table gained `loading`, `loadingRows`, `empty`.
- `docs/states.md`: state matrix and edge cases (long text, empty, loading, error, Indian scripts).
- `@studio/monodot-react/india`: `formatINR`, `formatCompactINR` (lakh/crore), `formatNumberIN`, `parseINR`, `formatPercent`, IST date/time (date styles, ISO, financial year), phone parse/validate/format, exact paise mode. No `Intl` (works on Hermes). Types in `india.d.ts`.
- `@studio/monodot-react/chart` plus chart tokens (`brands/<b>/chart.<mode>.json`): grey + red highlight default (`monoStyle`, `highlight`), 6 categorical (no red/orange), 7-step neutral sequential, 7-step red/blue diverging, chart chrome. Gated in CI by `scripts/check-chart.mjs` (contrast, colour-blind separation, ramps). `docs/charts.md`.
- Static docs site: `npm run docs`.
- Native component libraries: React Native (23 components, stub-tested), Flutter (13), SwiftUI (12), Compose (12). Flutter, SwiftUI and Compose are **uncompiled**. `docs/native-libraries.md`.
- `npm run check:native`, `npm run sync:native`.

## 0.2.0 (2026-12-10)

### Changed (visual)
- **Red budget.** Red is used only for: the primary action, live/recording indicators, errors and destructive actions, and the focus ring. Toggle-on, active nav dot, tab indicator, active sidebar icon and progress steps are now ink (white in dark, black in light).
- Card values scale with their grid column, so dot-matrix numbers no longer clip on phones.
- Empty-state glyph on phones is 48px (was 56px, off-scale). Sidebar and menu labels are 16px (were 15px, off-scale).

### Added
- Pressed state on buttons, icon buttons, list rows, nav, sidebar, menu, segmented control, tabs.
- 44px hit area for small buttons, small icon buttons, toggle, segmented items, toast close and compact density.
- Hover styles apply only on devices that can hover.
- Tokens: `z-nav/tooltip/menu/toast`, `component-hit-min`, `component-spinner-*`, `component-skeleton-duration`, `component-progress-*`, `component-card-value-min-size`.
- Web CSS now reads component tokens (`--component-*`) and type tokens (`--type-*`); changing them in a brand re-skins the React components.
- Tests: Firefox and WebKit run the interaction and axe suites.

### Deprecated (removed in 1.0)
- `useToast(msg, { tone })` → `variant`.
- Menu item `onSelect` → `onClick`.
- `Icon name="x"` still works; `icon` now accepts a name or a Lucide component on every component (Button, IconButton, NavBar, Sidebar, ListItem, Menu, Icon).

### Fixed
- Error indicator dot no longer read aloud by screen readers.

## 0.1.0 (2026-12-10)
First release: tokens (7 targets), 29 React components, layout, docs, tests, CI.
