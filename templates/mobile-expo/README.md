# __APP_TITLE__

Expo (React Native) app for Android and iOS using the Monodot design system (__MONODOT_VERSION__). Created with `npm run create-app` from design-studio.

| Command | |
|---|---|
| `npm start` | Expo dev server (scan the QR code with Expo Go) |
| `npm run lint` | `expo lint` |
| `npm run typecheck` | Type check |
| `npm run bundle` | Bundle JS for Android and iOS into `dist/` (CI check) |
| `npx expo install <pkg>` | Add a package at the SDK-compatible version |

| Where | What |
|---|---|
| `App.tsx` | Fonts (Doto, Inter, Space Mono), splash screen, `MonodotProvider`, light/dark from the OS + toggle |
| `src/components/Dashboard.tsx` | Demo screen: cards, chart, list. Replace it. |
| `src/components/BarChart.tsx` | `react-native-svg` bar chart on Monodot chart tokens |
| `src/lib/india.js` | ₹, lakh/crore, IST helpers (copied from design-studio; do not edit) |
| `vendor/*.tgz` | Packed `@studio/monodot-react-native`. Commit it. |

Not set up: navigation (add Expo Router), saving the theme choice, native builds (EAS). Test screens with VoiceOver and TalkBack; there is no automatic accessibility lint for React Native.
