# @studio/monodot-react

Monodot design system for React 18 and 19: 43 accessible components, responsive layout, theme helper, Indian formatting and chart colour helpers. Plain ES modules, no build step, no runtime dependencies.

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
import '@studio/monodot-react/fonts/fonts.css'; // self-hosted Doto, Inter, Space Mono (OFL)
import '@studio/monodot-react/tokens.css';
import '@studio/monodot-react/monodot.css';
```

```html
<html lang="en-IN" data-theme="dark">
  <head><script>/* paste themeScript here, see Theme */</script></head>
  <body class="md-root">  <!-- optional: page background, text colour, font -->
```

`monodot.css` does not style `body`. Add `md-root` to `<body>` or your app root for the Monodot page base.

## Use

```jsx
import { AppShell, Card, Button, ToastProvider } from '@studio/monodot-react';
import { formatCompactINR } from '@studio/monodot-react/india';
import { monoStyle, highlight } from '@studio/monodot-react/chart';
```

| Entry | Contents | Docs |
|---|---|---|
| `@studio/monodot-react` | Components, layout (`Container`, `Grid`, `Col`, `Stack`, `AppShell`), theme | `docs/components.md`, `docs/platforms.md` |
| `/tokens.css` | Design tokens, dark (default) + light | root `README.md` |
| `/monodot.css` | Component styles (`md-` prefix) | |
| `/fonts/fonts.css` | Self-hosted fonts | |
| `/india` | ₹, lakh/crore, IST, phone | `docs/india-formatting.md` |
| `/chart` | Chart colours for any chart library | `docs/charts.md` |

## Theme

Dark is the default. `data-theme` on `<html>` switches modes.

```jsx
import { useTheme, themeScript } from '@studio/monodot-react';

const { theme, preference, setTheme } = useTheme(); // preference: 'dark' | 'light' | 'system'
setTheme('light');  // saved in localStorage ('monodot-theme'); 'system' follows the OS live
```

To avoid a dark-to-light flash on load, inline `themeScript` in `<head>` (copy its string, or render it server-side with `dangerouslySetInnerHTML`).

## Requirements

| | |
|---|---|
| React | 18.2+ or 19 |
| TypeScript | Types included (`.d.ts`); works with `skipLibCheck: false` |
| Browsers | Evergreen. Uses container queries (Chrome 105, Safari 16, Firefox 110) |
