# Migration notes

What to change in an app when you upgrade. Only versions that need action are listed; everything else is in the [Changelog](../CHANGELOG.md).

| From → to | Effort | Action needed |
|---|---|---|
| 0.5 → 0.7 | Small | Fonts file swap (web: none); check layouts at a larger default text size; native apps load Space Grotesk; Tailwind preset responsive classes changed; `Col lg` / `Alert variant="info"` renamed (still work). 0.6.0 was never published |
| 0.4 → 0.5 | None to small | Only if you relied on the old Grid or Tooltip behaviour (below) |
| 0.3 → 0.4 | Small | Add `md-root`; import tokens from the package |
| 0.2 → 0.3 | None | Additive |
| 0.1 → 0.2 | Small | Visual review (red budget); deprecated names still work |

## 0.5 → 0.7

0.6.0 has a CHANGELOG entry but was never published; 0.7.0 is the first published version and includes it.

| Change | Who is affected | Do |
|---|---|---|
| Display face Doto → Space Grotesk (web fonts ship in the package) | Web: nobody, `fonts/fonts.css` loads it. Apps that copied font files | Web: nothing. React Native: load `SpaceGrotesk-SemiBold` (e.g. `@expo-google-fonts/space-grotesk`) instead of `Doto-Bold`. Flutter: add `SpaceGrotesk-SemiBold.ttf` / `-Bold.ttf` to `pubspec.yaml` |
| Token `font.dot` / `--font-dot` / RN `fonts.dot` deprecated, alias of `font.display` | Code that reads `--font-dot` or passes `fonts={{ dot }}` | Rename to `--font-display` / `fonts={{ display }}`. Old names work until 1.0 |
| Web type tokens are `rem` (16px = 1rem) | Pages where users set a larger browser or OS text size | Check your screens at 125% and 200% default text size. Controls now use `min-height` and grow; fixed-height containers you wrote around Monodot text may clip |
| Slider and progress track colour `line-strong` | Screenshot tests | Update baselines |
| Toast region is a labelled `section`; up to 3 toasts, rest queue | Tests that query `role="status"` on the toast list | Query by text or the region name "Notifications (F8)" |
| Under reduced motion, overlays do not move at all | Tests that wait for a 1ms transition | Wait for visibility instead |
| Default copy: Combobox empty text "No results" (was "No matches"), DataTable error and loading text | Tests or screenshots that match the old words | Update them, or pass `emptyText` |
| Tailwind preset `screens` = breakpoint tokens (600 / 905 / 1240) | Apps using `sm:` `md:` `lg:` `xl:` `2xl:` with the preset | Check those pages; `xl:` and `2xl:` no longer exist |
| `Col lg` → `md` | Grids that pass `lg` | Rename (old name warns once in development) |
| `Alert variant="info"` → `"neutral"` | Alerts with `info` | Rename (old name warns once) |
| Components forward `ref` and extra props | Code that worked around it (wrapper divs, `querySelector`) | Optional clean-up |
| `color-scheme` set per theme | Dark apps | Scrollbars, select menus and autofill turn dark; check custom styles that assumed light ones |
| Toggle: `id`, `name` | Forms with a Toggle | Optional: give it `name` to submit with the form |
| New entry points `/forms`, `/dates`, `/command`, `/tree`, `/data-table`, `/motion` | Nobody | Optional |

## 0.4 → 0.5

| Change | Who is affected | Do |
|---|---|---|
| `Grid`/`Col` inside `AppShell` or a `Col` size by the container, not the window | Layouts that counted on window breakpoints inside the shell | Check pages at 600 px and 905 px content width. Standalone pages are unchanged |
| `Tooltip` wraps a non-focusable child in a focusable span | Tests that count tab stops | Update the expected tab order |
| New `/charts` and `/theme` entries | Nobody | Optional: replace your own chart code |

## 0.3 → 0.4 (breaking)

| Change | Do |
|---|---|
| `monodot.css` no longer styles `body` | Add `class="md-root"` to `<body>` (or your app root) |
| Tokens ship in the package | Replace any copied `tokens.css` with `import '@studio/monodot-react/tokens.css'` |
| React 19 supported | Nothing; peer range is `^18.2.0 \|\| ^19.0.0` |
| `Text` `as` uses `React.JSX` | Nothing, unless you patched the types for React 19 |

## 0.1 → 0.2 (visual)

| Change | Do |
|---|---|
| Red budget: toggle-on, active nav dot, tab indicator, active sidebar icon, progress steps are ink, not red | Visual review only |
| `useToast(msg, { tone })` deprecated | Rename to `variant`. `tone` works until 1.0 |
| Menu item `onSelect` deprecated | Rename to `onClick`. `onSelect` works until 1.0 |

## Deprecations removed in 1.0

| Old | New |
|---|---|
| `useToast(msg, { tone })` | `{ variant }` |
| Menu item `onSelect` | `onClick` |

## Moving to the GitHub Packages install

From a tarball or `file:` install:

1. Add the `.npmrc` and token from [Releasing → Consume the package](releasing.md#consume-the-package).
2. `npm uninstall @studio/monodot-react` then `npm install @studio/monodot-react@npm:@yashodharpalkuru/monodot-react@^0.7.0`.
3. No import changes: the alias keeps the name.
