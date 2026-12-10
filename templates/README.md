# Starter templates

New apps that already use Monodot: tokens, fonts, component styles, no-flash theme, light/dark toggle, a responsive demo page with a chart, ₹ and IST formatting, accessibility lint and a CI workflow.

## Getting started

| Step | Command (in `design-studio/`) |
|---|---|
| 1. Install repo tools (once) | `npm ci` |
| 2. Create a web app (Vite + React) | `npm run create-app -- web my-app` |
| 2. Create a Next.js app | `npm run create-app -- next my-site` |
| 2. Create a mobile app (Expo) | `npm run create-app -- expo my-mobile` |
| 3. Run it | `cd ../my-app && npm run dev` (Expo: `npm start`) |

Options: `npm run create-app -- <template> <name> [dir] [--no-install]`. Default `dir` is `../<name>`, next to this repo.

What the CLI does: copies `templates/<t>` (plus `_shared/`), fills in the name, packs the local Monodot package into `<app>/vendor/*.tgz`, points `package.json` at it (`file:vendor/...`), and runs `npm install`. Commit `vendor/`: the app then builds anywhere, including its CI, without access to this repo.

## Templates

| | `web` | `next` | `expo` |
|---|---|---|---|
| Stack | Vite 8, React 19, TypeScript 7 | Next.js 16 (App Router), React 19, TypeScript 5 | Expo SDK 58, React Native 0.88, TypeScript 6 |
| Based on | `create-vite` react-ts | `create-next-app` (`--ts --app --src-dir --eslint`) | `create-expo-app` blank-typescript |
| Monodot | `@studio/monodot-react` | `@studio/monodot-react` | `@studio/monodot-react-native` |
| Layout demo | `AppShell` (sidebar ≥ 905 px, bottom bar on phones), `Grid`/`Col`, `Card`, `Table` | same | Header, 1 or 2 column cards (≥ 600 px), `List` |
| Theme | `createThemeScript()` from `/theme` inlined into `index.html` by a Vite plugin, before paint; toggle via `useTheme` | `createThemeScript()` rendered in `<head>` by the root layout (Server Component), `suppressHydrationWarning` | Follows OS (`userInterfaceStyle: automatic`), toggle in memory, splash held until fonts load |
| Chart | `BarChart` from `/charts`: one red highlight, table view switch | same | `BarChart` from the RN package (`react-native-svg`), one summary label |
| ₹ / IST | `@studio/monodot-react/india` | same | same helpers, copied to `src/lib/india.js` |
| A11y lint | oxlint `jsx-a11y` (+ react, typescript) | `eslint-config-next` + oxlint `jsx-a11y` | `eslint-config-expo` only (see Limits) |
| CI (`.github/workflows/ci.yml`) | lint, type check, build | lint, type check, build | lint, type check, `expo-doctor`, JS bundle for Android + iOS |

## Reference patterns

| Pattern | Taken from |
|---|---|
| File layout, tsconfig split, `_gitignore` rename | [create-vite](https://github.com/vitejs/vite/tree/main/packages/create-vite) `template-react-ts` (current: oxlint, TS 7) |
| `src/app`, `eslint.config.mjs`, `LayoutProps`, `next typegen` | [create-next-app](https://github.com/vercel/next.js/tree/canary/packages/create-next-app) default template |
| Inline pre-paint theme script + `suppressHydrationWarning` | [next-themes](https://github.com/pacocoursey/next-themes) |
| `blank-typescript`, `index.ts` + `registerRootComponent` | [create-expo-app](https://github.com/expo/expo/tree/main/templates/expo-template-blank-typescript) |
| Fonts with `useFonts` + `SplashScreen.preventAutoHideAsync` | [Expo fonts guide](https://docs.expo.dev/develop/user-interface/fonts/) |
| `eslint-config-expo/flat`, `expo lint` | [Expo ESLint guide](https://docs.expo.dev/guides/using-eslint/) |
| Monodot set-up (CSS order, `md-root`, theme key, packed tarball) | `sites/portfolio/` and the Monodot adoption notes |

## Test

`npm run test:templates` (or `-- web next expo`) generates each template into a temp folder, installs the packed library, then runs lint, type check and build. Web apps are served and opened in Chromium at 390 px and 1280 px, dark and light: console errors, axe WCAG 2.2 AA, horizontal overflow, sidebar vs bottom bar, chart and ₹ visible, theme toggle persists across reload. Expo: lint, type check, JS bundle for Android and iOS. `CHROMIUM_PATH` selects a browser binary.

## Limits

| | |
|---|---|
| Expo | Not run on a simulator or device. No native build (`eas build`). Fonts, SVG and VoiceOver/TalkBack untested on device. |
| RN a11y lint | No maintained ESLint 9+ plugin for React Native accessibility (`eslint-plugin-react-native-a11y` supports ESLint ≤ 8). Monodot RN components set roles and labels; check screens with VoiceOver/TalkBack. |
| India helpers on RN | `src/lib/india.js` is a copy (the web package can't be installed next to React Native: it peers on `react-dom`). Re-copy after Monodot changes it. |
| Updating Monodot | Pack the new version into `vendor/`, delete the old `.tgz`, then `npm install ./vendor/<new>.tgz`. npm caches `file:` tarballs by version, so re-packing the same version needs a version bump. |
| Browsers | Smoke test uses Chromium only. |
