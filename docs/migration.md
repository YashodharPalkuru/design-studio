# Migration notes

What to change in an app when you upgrade. Only versions that need action are listed; everything else is in the [Changelog](../CHANGELOG.md).

| From → to | Effort | Action needed |
|---|---|---|
| 0.4 → 0.5 | None to small | Only if you relied on the old Grid or Tooltip behaviour (below) |
| 0.3 → 0.4 | Small | Add `md-root`; import tokens from the package |
| 0.2 → 0.3 | None | Additive |
| 0.1 → 0.2 | Small | Visual review (red budget); deprecated names still work |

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
2. `npm uninstall @studio/monodot-react` then `npm install @studio/monodot-react@npm:@yashodharpalkuru/monodot-react@^0.5.0`.
3. No import changes: the alias keeps the name.
