# Getting started

Monodot for a React 18 or 19 web app in about 10 minutes. React Native, Flutter, SwiftUI and Compose: see [Native libraries](native-libraries.md).

## 1. Install

| Route | When | Command |
|---|---|---|
| A. GitHub Packages (private) | After the first release is published | `npm install @studio/monodot-react@npm:@yashodharpalkuru/monodot-react@^0.7.0` |
| B. Tarball | Before any release, or offline | In this repo: `npm run build && cd packages/react && npm pack`. In the app: `npm install /path/to/studio-monodot-react-<version>.tgz` |

Route A needs a one-time token and an `.npmrc`: [Releasing → Consume the package](releasing.md#consume-the-package). Both routes keep the import name `@studio/monodot-react`.

## 2. Load fonts, tokens and styles

```js
// main.jsx: order matters (tokens first)
import '@studio/monodot-react/fonts/fonts.css';  // self-hosted Space Grotesk, Inter, Space Mono (OFL)
import '@studio/monodot-react/tokens.css';
import '@studio/monodot-react/monodot.css';
```

```html
<html lang="en-IN" data-theme="dark">
  <body class="md-root">
```

`md-root` gives the page background, text colour and font. Leave it off if your app styles `body` itself.

## 3. Theme without a flash

```html
<head>
  <script>/* paste the string from: import { themeScript } from '@studio/monodot-react' */</script>
</head>
```

```jsx
import { useTheme } from '@studio/monodot-react';
const { preference, theme, setTheme } = useTheme();
// preference: 'dark' (default) | 'light' | 'system'   theme: what is shown now, 'dark' | 'light'
// setTheme('system') follows the OS; setTheme('dark' | 'light') saves a choice
```

## 4. First screen

```jsx
import { AppShell, Card, Button, ToastProvider } from '@studio/monodot-react';

export default function App() {
  return (
    <ToastProvider>
      <AppShell title="Home" items={[{ id: 'home', icon: 'house', label: 'Home' }]}>
        <Card label="Balance" value="₹1,24,500" />
        <Button variant="primary">Add money</Button>
      </AppShell>
    </ToastProvider>
  );
}
```

## 5. Rules that keep it Monodot

| Rule | Why |
|---|---|
| One `primary` button per view | Red is the single signal |
| Use semantic or component tokens (`var(--ink)`, `var(--component-button-radius)`), never hex or primitives | Brands and modes swap cleanly |
| Every `IconButton`, `Toggle`, `NavBar` item gets a `label` | Screen readers |
| Format money with `formatINR` / `formatCompactINR` from `/india` | Lakh/crore grouping, IST |
| Charts from `/charts`, colours from `/chart` | Colour-blind-safe palettes, table view |

## 6. Entry points

| Import | Contents |
|---|---|
| `@studio/monodot-react` | Components, layout, theme hook |
| `/charts` | Line, Area, Bar, Donut, Sparkline |
| `/chart` | Chart colours for other chart libraries |
| `/india` | ₹, lakh/crore, IST, phone |
| `/theme` | Theme functions without React (SSR, build config) |
| `/forms` | `Field`, `Form` + `useForm` + `ErrorSummary`, `AmountInput`, `PhoneInput` |
| `/dates` | `Calendar`, `DatePicker`, `DateRangePicker`, IST date helpers |
| `/command` | `CommandPalette` (⌘K), `CommandButton` |
| `/tree` | `TreeView` |
| `/data-table` | `DataTable` (sort, filter, select, paginate, cards on phones) |
| `/motion` | `PageTransition`, `LoadingRegion`, `SkeletonText`, `SkeletonCard` |
| `/tokens.css`, `/monodot.css`, `/fonts/fonts.css` | Styles |

## Requirements

| | |
|---|---|
| React | 18.2+ or 19 |
| Browsers | Evergreen (container queries: Chrome 105, Safari 16, Firefox 110) |
| TypeScript | Types included |

Problems on install: [Migration notes](migration.md) lists every breaking change, and `packages/react/README.md` covers local-folder installs.
