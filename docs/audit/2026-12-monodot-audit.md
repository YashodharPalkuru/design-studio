# Monodot audit, December 2026: findings log

Date: 2026-12-10 to 2026-12-11. Scope: `@studio/monodot-react` (components, `monodot.css`, `.d.ts`), Monodot tokens, Monodot docs.

## Method

- Reviews with the Claude design skills: accessibility-review (WCAG 2.2 AA, WAI-ARIA APG), design-system (tokens, states, consistency), design-critique, design-handoff, ux-copy and dataviz.
- Playwright on Chromium with axe, on `/preview/<Name>` and `/harness`, dark and light, 320 to 1440px, 200% text size, reduced motion, `dir="rtl"`.
- CI runs the same specs in Firefox and WebKit, plus iPhone and Android phone emulation.
- India formatting cross-checked against Node `Intl` `en-IN` (random values and fixed edge cases).
- TypeScript strict and server rendering (`react-dom/server`) over the README and docs samples.

Not verified here: real phones, screen readers (VoiceOver, TalkBack, NVDA), Telugu text (no Telugu font in the build container), Firefox and WebKit (only in CI). Use `docs/testing/manual-test-pack.md` for these.

Severity: **major** = clear AA failure or broken pattern in a common path; **minor** = edge case or partial gap; **nit** = polish. Status: Fixed, Partly, Not fixed, Handed to release thread. Evidence is a test name (e2e in `e2e/`, unit in `packages/react/test/`) or a file.

## Accessibility (A)

| id | finding | severity | status | evidence |
|---|---|---|---|---|
| A1 | DataTable card layout had no sort and no select all | major | Fixed | v06 "DataTable cards: Sort by and Select all stay available; sort is announced" |
| A2 | Calendar month buttons at `min`/`max` became `disabled` and dropped focus; Escape then failed | major | Fixed | v06 "Calendar: month buttons at min/max keep focus (aria-disabled), Escape still closes; RTL arrows" |
| A3 | Pagination Previous/Next dropped focus at the ends | major | Fixed | audit "A3/A25: Pagination Next/Previous keep focus at the ends…"; v06.test "A3/A20/A33…" |
| A4 | FileUpload Remove, DataTable Clear selection and Clear filters dropped focus | major | Fixed | audit "A4: FileUpload Remove moves focus…"; v06 "DataTable: focus after Clear selection / Clear filters…" |
| A5 | Toast reached by Tab lost focus on dismiss | minor | Fixed | audit "A5: Tabbing into a toast and dismissing it returns focus…" |
| A6 | Sticky SiteHeader covered the focused link | major | Fixed | audit "A6: a sticky SiteHeader never covers the focused link (scroll-padding-top)" |
| A7 | DataTable sticky header covered the focused cell | major | Fixed | v06 "DataTable: sticky header never covers the focused cell" |
| A8 | Toast stack covered the focused control on phones | minor | Fixed | audit "A8: on a phone…" and "A8: tabbing on a phone, the snackbar never covers the focused control" (round 2: a page-end spacer; scroll-padding could not scroll past the end, 43% was covered) |
| A9 | Hover tooltip did not close on Escape | major | Fixed | audit "A9: a tooltip opened by hover closes on Escape while focus is elsewhere" |
| A10 | Combobox and CommandPalette active option was a 1.1:1 fill only | major | Fixed | audit "A10/A28/D32…"; v06 "CommandPalette: active option has a focus ring…" |
| A11 | TreeView selected row was a 1.1:1 fill only | major | Fixed | v06 "TreeView: selected bar, Enter toggles parents…" |
| A12 | Calendar range band was a fill under 3:1 | minor | Fixed | v06 "DateRangePicker at 320px: … range band shows" |
| A13 | SegmentedControl selected segment had no 3:1 cue | minor | Fixed | audit "A13/S23/S16: SegmentedControl selected ring is line-strong…" |
| A14 | Arrow keys not mirrored in RTL (Tabs, Calendar, DataTable, TreeView) | minor | Fixed | audit "A14/S16…"; v06 Calendar, TreeView and "DataTable: RTL arrows follow the visual direction" |
| A15 | Direction icons and select chevron not mirrored in RTL | minor | Fixed | audit "A15: RTL mirrors direction icons and moves the select chevron to the start side" (some other components still use physical `left/right`) |
| A16 | Reduced motion did not stop indeterminate Progress and the spinner | minor | Fixed | v06 "Reduced motion stops indeterminate Progress and the Button spinner…" |
| A17 | Chart labels clipped at 200% text size; donut centre overlapped | minor | Fixed | v05 "Charts at 200% text size: labels stay inside the figure…" |
| A18 | DateRangePicker inputs clipped the year at 320px | minor | Fixed | v06 "DateRangePicker at 320px: dates are not clipped…" |
| A19 | Calendar sized to the viewport and overflowed narrow containers | minor | Fixed | v06 "Calendar fits a narrow container…" |
| A20 | Slider with `format` had no `aria-valuetext` | minor | Fixed | audit "A20: Slider with format sets aria-valuetext" |
| A21 | Menu missing APG keys (ArrowDown/Up on button, Home/End, type-ahead) | minor | Fixed | audit "A21/A33: Menu opens with ArrowDown/ArrowUp…" |
| A22 | TreeView `selectionMode="none"`: Enter did not open a parent | minor | Fixed | v06 "TreeView: … Enter toggles parents when selectionMode none…" |
| A23 | Table was an unnamed tab stop even when not scrolling | minor | Fixed | audit "A23: core Table is a named, focusable region only when it scrolls" |
| A24 | Accordion and EmptyState heading levels were fixed | minor | Fixed | audit "A24: Accordion and EmptyState take a headingLevel" |
| A25 | Pagination gap was `ink-3` (3.08:1 light) and silent | minor | Fixed | audit "A3/A25…" |
| A26 | TreeView and CommandPalette labels truncated with no way to read them | minor | Partly | TreeView wraps (v06 "TreeView: … long labels wrap"); CommandPalette items still use ellipsis (`.md-cmd-label`) |
| A27 | Chart table toggle changed its name and `aria-pressed` together | nit | Fixed | v05 "Chart toggle keeps its name; aria-pressed carries the state" |
| A28 | Combobox arrows landed on disabled options | nit | Fixed | audit "A10/A28/D32…" |
| A29 | Paged DataTable had no `aria-rowcount` | nit | Fixed | v06 "DataTable: … aria-rowcount when paged" |
| A30 | Tabs and pager hit areas were 40px on touch | nit | Fixed | audit "A30: on touch screens tabs and pager buttons get a 44px hit area" |
| A31 | Light categorical slot 2 (amber) is 2.83:1 on the page | nit | Fixed | `--chart-cat-2` light `#BA7E05`: 3.09:1 on bg, 3.46:1 on surface; `npm run check` 0 fail (CVD, normal dE, highlight dE 16.3) |
| A32 | Light control border was exactly 3.00:1 | nit | Fixed | audit "A32/S10: light control border is #7a7a7a…" |
| A33 | Closed Menu had a dangling `aria-controls` | nit | Fixed | audit "A21/A33…"; v06.test "A3/A20/A33…" |

## System (S)

| id | finding | severity | status | evidence |
|---|---|---|---|---|
| S1 | DataTable numeric header labels sat 2px high | major | Fixed | v06 "DataTable header: labels share one baseline…" |
| S2 | Default donut used 4 hues | major | Fixed | v05 "Donut: grey ramp by default, largest first… categorical is opt-in" |
| S3 | Donut folded into Other in input order, not by size | major | Fixed | v05 "Donut: … largest first, smallest fold into a hatched Other" |
| S4 | Highlight-mode grey slices merged; `chart.other` = `mono-3` | minor | Fixed | v05 Donut test; tokens `--chart-other` now differs from `--chart-mono-3` |
| S5 | Three error patterns across inputs | major | Fixed | audit "S5/D10: Input uses the forms Field pattern…"; v06.test "S5/D10: one Field…" |
| S6 | Toast under a modal Dialog backdrop | major | Fixed | audit "S6: a toast fired inside a modal Dialog is on top (hit-testable)…" |
| S7 | DateRangePicker inputs clipped below 380px | major | Fixed | v06 "DateRangePicker at 320px: dates are not clipped…" |
| S8 | Selected state was a fill only (TreeView, CommandPalette, range presets, Sidebar) | major | Fixed | TreeView, CommandPalette (round 1); range presets and Sidebar current item get `md-is-selected` (round 2, audit "S8: Sidebar current item and selected range preset show the ink bar") |
| S9 | TreeView hover used `surface` (invisible in a Card) | minor | Fixed | `monodot.css` `.md-tree-row:hover` uses `surface-2` |
| S10 | Light skeleton nearly invisible | minor | Fixed | audit "A32/S10…"; v06.test "S20/S10…" |
| S11 | Toast 64px tall, chip 34px (content-box) | minor | Fixed | audit "S11/S15: a one-line toast is 48px tall, a chip 32px…" |
| S12 | CommandPalette footer keys overflowed and clipped | minor | Fixed | v06 "CommandPalette: … footer keys fit" |
| S13 | Date popover on phone had no scrim and no handle | minor | Fixed | v06 "DateRangePicker at 320px: … phone sheet has scrim and handle" |
| S14 | DateField and DatePicker: two visual languages for dates | major | Partly | DateField marked deprecated only (`monodot.d.ts`); not aliased or restyled |
| S15 | Hover and press recipes inconsistent; hover missing on several controls | minor | Fixed | Hover on toast buttons, chips, segments, tabs ("S11/S15…"); `.md-dt-sort` hover added in round 2 ("S15/IME…") |
| S16 | No disabled style for Tabs, SegmentedControl, Slider, NavBar/Sidebar, pager, CommandButton, presets | minor | Partly | Tabs, segments, pager fixed (audit "A13/S23/S16", "A14/S16", "A3/A25"); Slider, NavBar/Sidebar, CommandButton, presets still none |
| S17 | docs/states.md stale | minor | Fixed | `docs/states.md` (0.6.0 rows, Selected column, gaps) |
| S18 | charts.md said the diverging positive arm is ink; tokens use blue | minor | Fixed | `docs/charts.md` now says "positive blue arm" (tokens unchanged; second red not derived from accent) |
| S19 | Toast and tooltip timing tokens unused | minor | Fixed | audit "S19: toast count and timing defaults come from the tokens"; Tooltip reads `--component-tooltip-delay` |
| S20 | Undefined `--danger-*` tokens; wrong card fallbacks | minor | Fixed | v06.test "S20/S10: no undefined --danger-* tokens; card value fallbacks match…" |
| S21 | About 150 px literals, several duplicating tokens | minor | Partly | Exact duplicates only (e.g. `component.container.max-width`); other literals remain |
| S22 | AppShell desktop title 8px off the content column | minor | Fixed | audit "S22: AppShell desktop title lines up with the content column" |
| S23 | SegmentedControl stretched in a column | minor | Fixed | audit "A13/S23/S16…" (`fit-content`, `fill` prop) |
| S24 | DataTable select column 76px wide | minor | Fixed | v06 "DataTable header: … select column shrinks to its checkbox" |
| S25 | Seven control heights | nit | Not fixed | No `component.control-height-*` tokens |
| S26 | Line chart y-axis mixed number formats | nit | Fixed | v05 "Axis ticks use one unit (₹0.5 L … ₹2 L) with formatCompactINR" |
| S27 | Dialog without controls showed the UA focus ring | nit | Fixed | audit "S27/D29: a Dialog with no control shows no UA ring…" |

## Docs and API (D)

| id | finding | severity | status | evidence |
|---|---|---|---|---|
| D1 | `formatINR` rounding not half-up above about 2 | major | Fixed | india-extra "D1: half-up on the decimal value, matching Intl en-IN…" |
| D2 | `formatCompactINR` unit boundaries and grouping | major | Fixed | india-extra "D2/D3: formatCompactINR rounds before picking the unit…" |
| D3 | 6 vs 7 character limit; false JSDoc | nit | Fixed | india-extra "D2/D3…"; `india.d.ts`; `docs/states.md` (7) |
| D4 | Exponent form at 1e21 and above | minor | Fixed | india-extra "D4: no exponent form at 1e21 and above" |
| D5 | `maskPhoneIN` dropped digits after a 91 or 0091 prefix | major | Fixed | india-extra "D5: maskPhoneIN strips only a whole prefix…" |
| D6 | `parsePhoneIN` rejected `(+91) …` | minor | Fixed | india-extra "D6: parsePhoneIN accepts (+91)…" |
| D7 | DataTable dropped a non-string `error` node | minor | Fixed | v06 "DataTable without row ids: … custom error node is kept" |
| D8 | Date picker dialog named "[object Object]" for JSX labels | major | Fixed | v06 "DatePicker: JSX label names the dialog…" |
| D9 | Chart toggle name and `aria-pressed` changed together | major | Fixed | v05 "Chart toggle keeps its name; aria-pressed carries the state" |
| D10 | Three error patterns in one form | major | Fixed | audit "S5/D10…"; v06.test "S5/D10…" |
| D11 | About 35 strings had no override | major | Fixed | audit and v06.test "D11: StringsProvider…"; round 2 routes the DataTable card bar, date picker error prefix and chart names (audit "R2-9…"). The `summarize` sentence inside chart names is still English |
| D12 | `command.d.ts`, `tree.d.ts` import `./monodot` without `.js` (TS2835 under nodenext) | major | Fixed | `from './monodot.js'` in both files |
| D13 | Slider type missing `id`, `name` | minor | Fixed | `monodot.d.ts` Slider |
| D14 | Install docs pin `^0.5.0` | major | Handed to release thread | `docs/getting-started.md`, `docs/migration.md` |
| D15 | Six entry points missing from getting-started | minor | Handed to release thread | `docs/getting-started.md` |
| D16 | getting-started says `theme` can be `'system'` | minor | Handed to release thread | `docs/getting-started.md` |
| D17 | No 0.5 → 0.6 or Unreleased migration row | minor | Handed to release thread | `docs/migration.md` |
| D18 | Docs site has no props or keys tables for 0.6.0 components | major | Handed to release thread | `scripts/build-docs.mjs` |
| D19 | Docs site shows no defaults for `(p)` components | minor | Handed to release thread | `scripts/build-docs.mjs` |
| D20 | Checkbox props table lists text-input attributes | nit | Handed to release thread | `scripts/lib/dts-props.mjs` |
| D21 | Docs said F8 focuses the newest toast; code focuses the first (oldest) | minor | Fixed | `docs/advanced-components.md` Toasts (docs changed to match code) |
| D22 | `component.toast.max-visible` was not read | minor | Fixed | audit "S19: toast count and timing defaults come from the tokens" |
| D23 | states.md said Menu scrolls at 280px | minor | Fixed | `docs/states.md` ("Menu does not scroll") |
| D24 | states.md listed sortable Table as a gap | nit | Fixed | `docs/states.md` ("sortable `Table` (use `DataTable`)") |
| D25 | motion.md placed the reduced-motion rule in tokens.css | minor | Fixed | `docs/motion.md` |
| D26 | charts.md legend and axis colour claims wrong | minor | Fixed | `docs/charts.md` |
| D27 | DataTable `rows` typed as required | nit | Fixed | `datatable.d.ts` `rows?: R[]` |
| D28 | DataTable keys without `rowKey` used three different indexes | minor | Fixed | v06 "DataTable without row ids: keys are stable across pages and bulk actions…" |
| D29 | `toast.update` ignored the `'error'` alias | minor | Fixed | audit "S27/D29…" |
| D30 | `useLayoutEffect` warning on the server | minor | Fixed | v06.test "D30: AmountInput and PhoneInput render on the server without the useLayoutEffect warning" |
| D31 | FileUpload copy: "browse", "Drop files", errors without a fix | minor | Fixed | audit "A4: … Choose files"; `defaultStrings.fileTooLarge`, `fileWrongType` |
| D32 | Empty-state and result-count copy inconsistent | nit | Fixed | audit "A10/A28/D32…"; v06.test "D32/D33/A23/A24…" |
| D33 | Avatar without a name announced as "Avatar" | nit | Fixed | v06.test "D32/D33/A23/A24…" |
| D34 | React Native README listed Toast as built and not built | minor | Fixed | `packages/react-native/README.md` |
| D35 | React Native `fonts` type lacked `display` | minor | Fixed | `packages/react-native/src/index.d.ts` |
| D36 | React Native toast had no `'error'` alias | nit | Fixed | `packages/react-native/src/index.d.ts`, `advanced.js` |
| D37 | CHANGELOG filed component weight changes under Showcase | nit | Fixed | `CHANGELOG.md` Unreleased |
| D38 | CHANGELOG missed the SiteHeader hit area and toast `aria-relevant` | nit | Fixed | `CHANGELOG.md` Unreleased |
| D39 | 0.6.0 contents depend on which commit is packed; no tags | nit | Handed to release thread | `docs/releasing.md` |
| D40 | platforms.md said 1200 is content width; it includes margins | nit | Fixed | `docs/platforms.md` |
| D41 | accessibility.md said only Table scrolls sideways | nit | Fixed | `docs/accessibility.md` Reflow |
| D42 | `tree.js` header comment mentioned `href` | nit | Fixed | `tree.js` header |

Open items outside the tables: Hindi preset labels ("इस महीने", "पिछले महीने") need review by a native speaker. The ErrorSummary double announcement, IME Enter in Combobox, and Telugu clipping need a screen reader, an IME and a Telugu font.

## Round 2

Read-only re-audit in Chromium (scripts and screenshots kept outside the repo). Fixes and tests: `e2e/audit.spec.mjs`, tests named by id.

| id | finding | severity | status | evidence |
|---|---|---|---|---|
| R2-1 | Escape in a Menu or Popover inside a Dialog also closed the Dialog; focus fell to `<body>` | major | Fixed | `preventDefault` + `stopPropagation` on Escape; audit "R2-1/R2-4: Escape in a Menu, Popover or Tooltip inside a Dialog closes only the popup" |
| R2-2 | DataTable row and select-all checkboxes showed no check or minus mark | major | Fixed | `.md-dt-sel/.md-dt-hit .md-check-box` is `display: grid`; audit "R2-2…" (mark is 10px, centre pixels change when it is hidden) |
| R2-3 | Toast fired in the action that closes a Dialog was likely not announced (region re-created in `<body>` with the text inside) | major | Fixed | Region portalled into one box that is moved with `appendChild`; new messages render one commit later, after the move. Audit "R2-3…" (same node before/after, the `<li>` is inserted once, outside the dialog). Screen reader confirmation still to do |
| R2-4 | Tooltip open inside a Dialog: first Escape closed both | minor | Fixed | Capture-phase document listener consumes Escape while open; same test as R2-1 |
| R2-5 | Calendar month title overlapped Next in a 170px box | minor | Fixed | Title padded past both buttons, wraps, sticky over the visible box; audit "R2-5…" (en and hi) |
| R2-6 | RTL: range presets divider on the wrong side | minor | Fixed | `border-inline-end`/`padding-inline-end`; audit "R2-6/R2-7/R2-8…" |
| R2-7 | DateRangePicker error and hint read up to 3 times | minor | Fixed | No `aria-describedby` on the fieldset; each input keeps error + hint; same test |
| R2-8 | DateRangePicker used a 12px rhythm, other Fields 8px | minor | Fixed | `.md-fieldset.md-field` gap and legend margin `--space-2`; same test compares with DatePicker |
| R2-9 | StringsProvider did not reach date picker error prefix, DataTable card bar, chart names | minor | Fixed | New keys `selectAll`, `sortBy`, `originalOrder`, `clearSelection`, `sortDirection`, `chartKind`, `lineChart`, `areaChart`, `barChart`, `donutChart`, `highlighted`; audit "R2-9…" |
| R2-10 | Donut grey extremes nearly vanish (light #C4C4C4 1.56:1, dark #4A4A4A 2.37:1) | minor | Fixed | Steps 1-3 get a 1px `line-strong` outline inside the slice and on the swatch; audit "R2-10/R2-11…" (light and dark: every sub-3:1 slice outlined, outline ≥3:1) |
| R2-11 | `highlight` changed the other slices' greys | nit | Fixed | Grey step by sorted position among all named slices; same test (fills equal apart from the highlighted slot) |
| R2-12 | D12 carry-over: extensionless `./monodot` import in d.ts | major | Fixed | See D12 |
| S8 (rest) | Range presets and Sidebar current item fill only | major | Fixed | See S8 |
| A8 (rest) | Snackbar covered 40% of a focused control on a phone | minor | Fixed | See A8 |
| S15 (rest) | DataTable sort button had no hover; Combobox Enter during IME | minor | Fixed | See S15; Combobox checks `isComposing` / keyCode 229 (audit "S15/IME…", synthetic event; a real IME still to try) |
| A31 | Light amber 2.83:1 | nit | Fixed | See A31 |
| Literals | New 44px literals in the CSS | nit | Fixed | Select and Combobox padding use `--component-hit-min` |

Still open: screen reader runs for R2-3 (NVDA + Chrome, VoiceOver + Safari); RTL AmountInput prefix placement; `.md-dynamic-type` on a real iOS device; Hindi preset labels.

## Round 3 (CI, Firefox and WebKit)

| id | finding | severity | status | evidence |
|---|---|---|---|---|
| R3-1 | Firefox: after round 2, a toast stayed paused after the pointer left. One `paused` flag served hover, focus and hidden tab; a dismissed focused toast fires no blur in Firefox, and hover listeners went through React delegation on a region that now moves. | major | Fixed | Separate hover/focus/hidden flags, native listeners on the region. `e2e/v06.spec.mjs` "Toasts queue…" passes in Firefox on CI. |
| R3-2 | Firefox: test clicked a rounded panel corner (Firefox hit-tests border-radius). Test bug. | nit | Fixed | `e2e/v06.spec.mjs` Calendar month buttons test. |
| R3-3 | WebKit: programmatic `focus()` does not scroll; sticky-header test now scrolls with `scrollIntoView`, which follows the same `scroll-padding`. Test bug. | nit | Fixed | `e2e/audit.spec.mjs` A6. |
| R3-4 | Firefox logs a font "download failed" when a navigation aborts a lazy weight load (NS_BINDING_ABORTED). Not a missing file. | nit | Ignored in test helper (that status only) | `e2e/helpers.mjs`. |
| R3-5 | 34 visual baselines changed as intended (form errors, donuts, calendar, chips, toasts, selection). Regenerated on the CI runner after a local look. | info | Done | Bot commit on PR 29. |

Verdict after round 3: no open critical or major findings that can be checked here. Open: screen reader checks (toast after dialog close, error summary), real IME, real phones, Telugu rendering, native Hindi review.

