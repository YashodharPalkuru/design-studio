# Lapisleaf (brand #3): blue ink on paper

Lapisleaf is a third brand on the **unchanged** `@studio/monodot-react` components, re-skinned through tokens. It takes Inkfold's light-first paper feel and swaps the moss green for a lapis blue (`#3A6FB0`, the blue from Inkfold's chart palette). Type, shape and paper are changed so it does not read as "Inkfold in blue".

Preview: `npm run build && npm run artifact`, then `node e2e/server.mjs` and open `http://localhost:4173/showcase/inkfold/compare.html?brands=monodot,inkfold,lapisleaf` (`&theme=dark` for dark). Screenshots: `docs/brands/img/compare3-light.png`, `compare3-dark.png`.

## Personality

| | Inkfold | Lapisleaf |
|---|---|---|
| Mood | Warm, editorial, friendly | Calm, bookish, precise |
| Paper | Warm cream `#F7F2E9` | Neutral linen `#F6F4EE`, blue-black ink `#171A21` |
| Accent | Moss `#2F6A4A` | Lapis `#3A6FB0` (dark `#7FA8DE`) |
| Errors | Accent (green) | Own brick red `#A93A26` (dark `#F2937B`) |
| Display | Fraunces 600 (soft serif) | Newsreader 500 (book serif, optical sizes) |
| Text / labels | Figtree / DM Mono | Public Sans / IBM Plex Mono |
| Body | 17/26 | 16/24 |
| Radius sm / md / lg | 12 / 18 / 28 | 8 / 12 / 20 |
| Buttons | All pill | Primary pill, others 12 px |
| Elevation (light) | Soft warm shadows | One tight neutral shadow |
| Motion | 180/280/440 ms | 160/240/380 ms |

## Tokens

| Area | Light | Dark |
|---|---|---|
| bg / surface / surface-2 | `#F6F4EE` / `#FFFEFB` / `#ECE9E1` | `#121419` / `#1A1D24` / `#23262E` |
| ink / ink-2 | `#171A21` / `#4A4D56` | `#EEF0F4` / `#A8ADB8` |
| accent / on-accent / accent-text | `#3A6FB0` / `#FFFEFB` / `#2F62A3` | `#7FA8DE` / `#0E1C2E` / `#A9C6EE` |
| danger-text / danger-soft | `#A93A26` / `#FBEAE5` | `#F2937B` / `#2E1814` |

Light `accent-text` is one step darker than the fill (`#2F62A3`) so small blue text passes 4.5:1 on every surface; the fill itself gives 5.15:1 with white text.

Gates: `npm run check` passes (all contrast pairs incl. the new danger pairs). Chart gate: 0 fail, 6 warn. The warnings are categorical green and sky in light mode, and green and blue in dark mode, below 3:1 as marks; the chart components already label lines directly and offer a table view (relief rule). Highlight = lapis, sequential = lapis, diverging clay ↔ blue. Categorical order: ochre, plum, green, rose, sky, clay (no slot competes with the blue highlight). `npm run figma:check` passes.

## Fonts and licences

| Font | Role | Licence | Source |
|---|---|---|---|
| Newsreader (wght + opsz) | Display | SIL OFL 1.1 | Fontsource `@fontsource-variable/newsreader` 5.3.1 |
| Public Sans (wght) | Text | SIL OFL 1.1 | `@fontsource-variable/public-sans` 5.3.1 |
| IBM Plex Mono 400/500 | Labels | SIL OFL 1.1 | `@fontsource/ibm-plex-mono` 5.3.2 |

Unmodified woff2 subsets (Latin + Latin Ext) in `brands/lapisleaf/fonts/`, with `OFL-*.txt`. All three have the ₹ glyph (checked with fontTools). Instrument Sans was tried first and dropped: no ₹.

## Name check

"Lapisleaf" = lapis (blue stone, blue pigment) + leaf (a page). Web search, 10 Dec 2026: no product, company or mark found. TMview could not be checked this time (EUIPO's bot protection blocked the automated browser). Rejected: Bluequill (live US mark "BluQuill"). Run a TMview search yourself before any public use; this is not legal advice.

## What this brand fixed vs. Inkfold findings

| Inkfold finding | Here |
|---|---|
| #1 Errors use the accent | Fixed in the library: `danger-*` tokens with accent fallback. Lapisleaf errors are brick red. Inkfold can add `danger-*` to get red errors too. |
| Others (#2-#15) | Not touched; still open. Lapisleaf hits the same limits (uppercase mono labels, dot tab indicator, fixed icon stroke). |

## Assumptions

- "The blue Yash likes" = Inkfold's chart blue `#3A6FB0`.
- Chromium only. Not tested on phones. Dialog, Sheet, Toast, Tooltip, Menu not in the preview.
