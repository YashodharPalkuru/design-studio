# Install check (before a release)

Proves the packed tarballs install the way a consumer will install them: from a registry, through the npm alias, into fresh apps. Uses a throwaway local registry ([Verdaccio](https://verdaccio.org)) in place of GitHub Packages, so nothing is published. Manual, about 10 minutes; not in CI (it needs the npm registry and Expo's packages).

Last run: 2026-12-11 IST on 0.7.0 / RN 0.4.0 (branch `claude/project-thread-1k1vo8`).

| App | Made with | Result |
|---|---|---|
| React 19.3 + Vite 8 + TypeScript 7 | `npm create vite@latest -- --template react-ts` | Typecheck, build, render at 1280 and 390 px, axe WCAG 2.2 AA: no violations, no console errors |
| React 18.3 (same app, `react@18`, `@types/react@18`) | as above | Same |
| Expo SDK 58 (React Native 0.88, React 19.3) | `create-expo-app --template blank-typescript` | Typecheck, `expo export --platform web`, render at 390 px with Space Grotesk loaded. Not run on a device or simulator |

Each app uses components from every entry point: main, `/charts`, `/chart`, `/india`, `/data-table`, `/dates`, `/command`, `/tree`, `/forms`, `/motion` (`web-App.tsx`, `expo-App.tsx`). The web check clicks Save (toast), opens ⌘K, switches theme, types an amount (lakh grouping), checks sideways overflow, loaded fonts and axe.

## Steps

```sh
npm run build && npm run release:check                     # .release/*.tgz
npx verdaccio@6 -c tools/release/install-check/verdaccio.yaml &   # http://127.0.0.1:4873
for t in .release/*.tgz; do npm publish $t --registry http://127.0.0.1:4873 --//127.0.0.1:4873/:_authToken=x; done

# Web app (repeat with react@18 + @types/react@18 for React 18)
npm create vite@latest r19 -- --template react-ts && cd r19
echo '@yashodharpalkuru:registry=http://127.0.0.1:4873/' > .npmrc      # same shape as the GitHub Packages .npmrc
npm i '@studio/monodot-react@npm:@yashodharpalkuru/monodot-react@^0.7.0'
cp ../tools/release/install-check/web-App.tsx src/App.tsx   # main.tsx imports fonts.css, tokens.css, monodot.css; body class md-root
npm run build && npx vite preview --port 4119 &
AXE=<repo>/node_modules/@axe-core/playwright NODE_PATH=<repo>/node_modules node <repo>/tools/release/install-check/web-check.cjs http://localhost:4119/ shot

# Expo app
npx create-expo-app ex --template blank-typescript && cd ex
echo '@yashodharpalkuru:registry=http://127.0.0.1:4873/' > .npmrc
npm i '@studio/monodot-react-native@npm:@yashodharpalkuru/monodot-react-native@^0.4.0' react-native-svg react-native-web react-dom @expo/metro-runtime expo-font @expo-google-fonts/space-grotesk @expo-google-fonts/inter @expo-google-fonts/space-mono
cp ../tools/release/install-check/expo-App.tsx App.tsx
npx tsc --noEmit && npx expo export --platform web --output-dir dist
(cd dist && python3 -m http.server 4200 &) && NODE_PATH=<repo>/node_modules node <repo>/tools/release/install-check/expo-check.cjs
```

Use the versions in `expo/bundledNativeModules.json` for the Expo packages (`npx expo install` does this but needs api.expo.dev).

## Found by this check (fixed before 0.7.0)

- DataTable card layout (phones): search box `aria-controls` pointed at a missing id.
- React Native types: `fonts.display` was not accepted by `MonodotProvider`.
- React Native tarball shipped its tests (no `files` list).

Not covered: installing from the real GitHub Packages registry with a token (first possible after the first publish), Next.js, iOS/Android builds.
