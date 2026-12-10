# Figma tokens

`npm run figma` writes `dist/<brand>/figma/` from the same sources as every other platform. `npm run figma:check` validates it (format rules, Figma scopes, Tokens Studio types, and every value against Style Dictionary).

| Route | File | Gives you | Needs |
|---|---|---|---|
| Figma native import | `variables/*.tokens.json` (DTCG 2025.10) | Variables: Monodot Primitives (Value), Monodot Theme (Dark, Light) | A Figma plan with 2+ modes |
| Tokens Studio | `tokens-studio.json` | Variables + text styles + effect styles | Tokens Studio Pro for themes as modes |

Recommended: native import, then text and effect styles by hand from `REFERENCE.md`.

Full guide: `docs/figma/README.md`. Component rebuild sheet: `docs/figma/component-spec.md`.

**Not verified:** importing into Figma itself (no Figma access here).
