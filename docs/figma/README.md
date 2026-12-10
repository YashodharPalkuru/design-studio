# Monodot in Figma

Two ways to get the tokens into Figma. Both are generated from the same sources by `npm run figma` and checked by `npm run figma:check`.

| | A. Figma native import | B. Tokens Studio plugin |
|---|---|---|
| Files | `dist/monodot/figma/variables/*.tokens.json` (3) | `dist/monodot/figma/tokens-studio.json` (1) |
| Format | DTCG 2025.10 + `com.figma.*` extensions | Tokens Studio JSON (`value`/`type`), sets + `$themes` |
| Creates | Variables: 2 collections, Dark/Light modes | Variables **and** text styles + effect styles |
| Cost | No plugin. 2 modes needs a plan that allows 2+ modes per collection | Plugin free for sets; Dark/Light as modes needs **Tokens Studio Pro** (themes) |
| Text styles, shadows | Make by hand from [REFERENCE.md](../../dist/monodot/figma/REFERENCE.md) | Created by the plugin |
| Pick when | You only need variables, or don't have Pro | You want styles too and have Pro |

Recommendation: **A** for variables, then build the 9 text styles and 3 effect styles by hand (10 minutes). Use **B** only if you already pay for Tokens Studio Pro.

## Collections and modes

| Collection | Modes | Contains | Aliases |
|---|---|---|---|
| Monodot Primitives | Value | `color/neutral/*`, `color/red/*`, `space/*`, `size/*`, `radius/*`, `opacity/*`, `duration/*`, `breakpoint/*`, `z/*`, `font/*`, `type/*` | font family inside `type/*` → `font/*` |
| Monodot Theme | Dark, Light | `color/*` (semantic), `component/*` | semantic → Primitives; component → semantic or Primitives |

Designers should bind to **Monodot Theme** variables (`color/ink`, `component/button/bg-primary`) and Primitives only for spacing, radius and type. Switch a frame's mode (Dark/Light) to preview both themes.

Scopes are set so pickers stay short: radius tokens only in corner radius, `space/*` in gap/padding, font sizes in font size, durations/breakpoints/z-index hidden (code only).

## A. Figma native import

1. Open the Figma file. Local variables panel: make sure no "Monodot Primitives" collection exists yet.
2. **Import** → choose `primitives.value.tokens.json` → new collection, name it **Monodot Primitives**. Rename its mode to **Value**.
3. **Import** → choose both `theme.dark.tokens.json` and `theme.light.tokens.json` → new collection, name it **Monodot Theme**. Rename modes to **Dark** and **Light**.
   - Order matters: Primitives first, because Theme aliases point at it by collection + variable name.
4. Check: `color/bg` in Theme shows an alias chip to `color/neutral/1000` (Dark) and `color/neutral/50` (Light).
5. Create text styles and effect styles from [REFERENCE.md](../../dist/monodot/figma/REFERENCE.md), binding size/line/tracking to the `type/*` variables.

Updating later: re-import each file into the **existing** collection and pick the matching mode. Variables with the same name and type are updated, so bindings in designs survive.

## B. Tokens Studio

1. Plugin → Settings → Token format: **Legacy** (this file uses `value`/`type`).
2. Load `tokens-studio.json` (Tools → Load from file, or sync the repo: GitHub, single file, path `dist/monodot/figma/tokens-studio.json`, branch `main`).
3. Themes tab: you get groups **Monodot Primitives** (Value) and **Monodot Theme** (Dark, Light).
4. Styles & Variables → Export to Figma → **Themes** → select all → tick Variables, Text styles, Effect styles.
   - Without Pro: export **Sets** instead. Each set becomes its own collection (`semantic/dark` and `semantic/light` separately), so you lose mode switching. Use route A then.

Typography composites live in the `typography` set (`typography/display-xl`, `typography/title-compact`, …).

## Status

| Item | Status |
|---|---|
| Files match DTCG 2025.10 rules used (names, types, value shapes) | Tested (`figma:check`) |
| Files match Figma's documented import table (px dimensions, seconds, single-string fonts, same tokens in every mode file) | Tested |
| `com.figma.scopes` values exist in Figma's `VariableScope` (from `@figma/plugin-typings` 1.143.0) | Tested |
| Every value equals what Style Dictionary resolves from `brands/monodot/*` (both modes) | Tested |
| Tokens Studio file resolves through `@tokens-studio/sd-transforms` 2.0.3 with every theme, values equal source | Tested |
| Token types are valid `@tokens-studio/types` 0.5.2 types; `$themes` match `ThemeObject` | Tested |
| Importing into a real Figma file (route A) | **Not tested** (no Figma here) |
| Cross-collection alias via `com.figma.aliasData` re-links on import | **Not tested**. Documented by Figma, field names taken from third-party exporters |
| Scopes and descriptions are kept on import | **Not tested** |
| Tokens Studio plugin load + export to Figma (route B) | **Not tested** |
| Font weight names (Bold, Medium, Regular) match the installed fonts' style names | Assumed |

If an import fails, run `npm run figma:check` first, then send the Figma error text.

## Choices made (cheap to change)

| Choice | Why |
|---|---|
| 2 collections (Primitives, Theme); components live in Theme | Component colours alias moded semantic colours; one moded collection keeps aliases in-file |
| Font families exported as the first family only (Space Grotesk, Inter, Space Mono) | Figma accepts one string; full stack kept in the description |
| Font weights as `number` variables | Figma's import table has no fontWeight type |
| Shadows, easing curves not exported as variables | No Figma variable type; shadows go to effect styles |
| Tokens Studio file uses legacy `value`/`type` | Default plugin format; widest support |
| Output under `dist/<brand>/figma/`, committed | Same as other platform outputs; CI fails if stale |

## Maintenance

```sh
npm run build          # existing platforms
npm run figma          # writes dist/<brand>/figma/ for every brand (or: npm run figma -- monodot)
npm ci --prefix tools/figma && npm run figma:check
```

New brands (`npm run new-brand`) get a Figma export automatically; collection names use the brand's display name.

Rebuild guide for components: [component-spec.md](component-spec.md). Library structure, naming and build checklist: [library.md](library.md).

Sources: [Figma: Modes for variables (import/export)](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables) · [DTCG Format 2025.10](https://www.w3.org/community/reports/design-tokens/CG-FINAL-format-20251028/) · [Tokens Studio: export themes (Pro)](https://docs.tokens.studio/figma/export/themes) · [Tokens Studio JSON](https://docs.tokens.studio/tokens/json-schema)
