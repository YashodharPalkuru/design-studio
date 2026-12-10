# __APP_TITLE__

Next.js (App Router) + TypeScript app using the Monodot design system (__MONODOT_VERSION__). Created with `npm run create-app` from design-studio.

| Command | |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run lint` | Lint, including jsx-a11y accessibility rules |
| `npm run typecheck` | Type check |

| Where | What |
|---|---|
| `src/components/Dashboard.tsx` | Demo page: `AppShell`, `Grid`, cards, chart, table, theme toggle. Replace it. |
| `src/data/demo.ts` | Demo data |
| `src/app/layout.tsx` | CSS imports and the pre-paint theme script in `<head>` (no dark/light flash) |
| `vendor/*.tgz` | Packed Monodot library. Commit it. |

Monodot rules: use tokens (`var(--...)`) for colour, space and type; one red signal per screen; dark is the default theme. Docs: design-studio `packages/react/README.md`, `docs/`.

Update Monodot: in design-studio, `npm run build && cd packages/react && npm pack --pack-destination <this app>/vendor`, delete the old `.tgz`, then `npm install ./vendor/<new>.tgz`.
