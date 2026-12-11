# @studio/monodot-react

Monodot design system for React 18 and 19: 45 accessible components plus DataTable, date pickers, command palette, tree view and form patterns, 5 charts, responsive layout, site header, theme helper, Indian formatting. Plain ES modules, no build step, no runtime dependencies.

Internal package: not published to npm. Install from a packed tarball (see Install).

## Install

```sh
# in design-studio/
npm run build                      # tokens
cd packages/react && npm pack      # → studio-monodot-react-<version>.tgz (tokens.css is copied in by prepack)

# in your app
npm install /path/to/studio-monodot-react-<version>.tgz
```

## Set up

```js
// main.jsx: order matters (tokens first)
import '@studio/monodot-react/fonts/fonts.css'; // self-hosted Space Grotesk, Inter, Space Mono (OFL)
import '@studio/monodot-react/tokens.css';
import '@studio/monodot-react/monodot.css';
```

```html
<html lang="en-IN" data-theme="dark">
  <head><script>/* paste themeScript here, see Theme */</script></head>
  <body class="md-root">  <!-- optional: page background, text colour, font -->
```

`monodot.css` does not style `body`. Add `md-root` to `<body>` or your app root for the Monodot page base.

iOS Dynamic Type (opt-in): add `class="md-dynamic-type"` to `<html>` and Safari on iPhone and iPad follows the system text size. All type tokens are rem, so everything scales. At the default setting body text is 17px, not 16px. macOS Safari is not affected.

## Strings

Every built-in word ("Dismiss", "Next page", "No results", ...) is in `defaultStrings`. Wrap the app, or a part of it, to translate or reword:

```jsx
import { StringsProvider, defaultStrings, useStrings } from '@studio/monodot-react';

<StringsProvider strings={{ dismiss: 'बंद करें', results: (n) => `${n} नतीजे` }}><App /></StringsProvider>
```

Nested providers change only the keys they name. Component props (`emptyText`, `label`, ...) still win. Not routed yet: the DataTable card layout's own words and the chart summary sentences. See `docs/content-writing.md`.

## Use

```jsx
import { AppShell, Card, Button, ToastProvider } from '@studio/monodot-react';
import { formatCompactINR } from '@studio/monodot-react/india';
import { monoStyle, highlight } from '@studio/monodot-react/chart';
```

| Entry | Contents | Docs |
|---|---|---|
| `@studio/monodot-react` | Components, layout (`Container`, `Grid`, `Col`, `Stack`, `AppShell`), theme, `Field`, `StringsProvider` / `useStrings` / `defaultStrings`, `logicalKey` | `docs/components.md`, `docs/platforms.md` |
| `/tokens.css` | Design tokens, dark (default) + light | root `README.md` |
| `/monodot.css` | Component styles (`md-` prefix) | |
| `/fonts/fonts.css` | Self-hosted fonts | |
| `/india` | ₹, lakh/crore, IST, phone | `docs/india-formatting.md` |
| `/charts` | `LineChart`, `AreaChart`, `BarChart`, `DonutChart`, `Sparkline` (SVG, table view, no dependencies) | `docs/charts.md` |
| `/chart` | Chart colours for any chart library | `docs/charts.md` |
| `/theme` | Theme functions without React (`createThemeScript`, `setTheme`) for build configs and SSR | below |
| `/data-table` | `DataTable`: sort, filter, columns, pages, selection, states, keyboard grid, cards on phones | `docs/advanced-components.md` |
| `/dates` | `Calendar`, `DatePicker`, `DateRangePicker` (IST today, DD/MM/YYYY, FY presets, Hindi) | `docs/advanced-components.md` |
| `/command` | `CommandPalette` (⌘K / Ctrl+K), `CommandButton` | `docs/advanced-components.md` |
| `/tree` | `TreeView` | `docs/advanced-components.md` |
| `/forms` | `Field` (same as the root export), `useForm`, `Form`, `ErrorSummary`, `AmountInput` (₹), `PhoneInput` (+91) | `docs/advanced-components.md`, `docs/content-writing.md` |
| `/motion` | `PageTransition`, `LoadingRegion`, `SkeletonText`, `SkeletonCard`, `usePrefersReducedMotion` | `docs/motion.md` |

## Theme

Dark is the default. `data-theme` on `<html>` switches modes.

```jsx
import { useTheme, themeScript } from '@studio/monodot-react';

const { theme, preference, setTheme } = useTheme(); // preference: 'dark' | 'light' | 'system'
setTheme('light');  // saved in localStorage ('monodot-theme'); 'system' follows the OS live
```

To avoid a dark-to-light flash on load, inline `themeScript` in `<head>` (copy its string, or render it server-side with `dangerouslySetInnerHTML`).

Follow the OS when nothing is saved: `useTheme({ fallback: 'system' })` plus `createThemeScript({ fallback: 'system' })`. Import from `@studio/monodot-react/theme` in a Vite or Node config (no React):

```js
import { createThemeScript } from '@studio/monodot-react/theme';
// vite.config: transformIndexHtml: (html) => html.replace('</head>', `<script>${createThemeScript()}</script></head>`)
```

## Installing from a local folder

Prefer the packed `.tgz`. A `file:../packages/react` directory link resolves React from the library's own `node_modules` too, so two copies of React load (invalid hook call). If you must link the folder, add `resolve: { dedupe: ['react', 'react-dom'] }` in Vite. Re-packing with the same version can be served from npm's cache: reinstall after removing the package from `package-lock.json`.

## Requirements

| | |
|---|---|
| React | 18.2+ or 19 |
| TypeScript | Types included (`.d.ts`); works with `skipLibCheck: false` |
| Browsers | Evergreen. Uses container queries (Chrome 105, Safari 16, Firefox 110) |
