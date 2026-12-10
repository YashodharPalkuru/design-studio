# Charts (Monodot)

Tokens: `brands/monodot/chart.{dark,light}.json` → `--chart-*` (CSS), `chart.*` (JS/RN), `colorChart*` (Swift/Kotlin/Dart).
Gate: `npm run check` runs `scripts/check-chart.mjs` (fails CI on any rule below).
Preview: `showcase/monodot/charts/preview.html` (open after `npm run build`).

## Pick a palette

| Data job | Palette | Tokens | Max |
|---|---|---|---|
| 1–3 series, one matters most | **Mono + highlight** (default) | `mono-1..3`, `highlight` | 3 grey + 1 red |
| 1–3 series, equal weight | Mono | `mono-1..3` | 3 |
| 4–6 series, identity matters | Categorical | `cat-1..6`, then `other` | 6 (+ Other) |
| Scatter, map, small multiples | Categorical | `cat-1..3` only | 3 |
| Magnitude (heatmap, choropleth) | Sequential, neutral | `seq-1..7` | 7 steps |
| Above / below a baseline or target | Diverging | `div-neg-3..mid..div-pos-3` | 7 steps |
| Ordered stages (funnel, tiers) | Sequential, skip `seq-1` | `seq-2..7` | 6 |
| Gridlines / axis / text | Chrome | `grid`, `axis`, `label` | — |

## Rules

| # | Rule | Why |
|---|---|---|
| 1 | Red is one signal. `highlight` marks one series or one point. Never with `cat-*`. | Brand: one red. |
| 2 | Assign `cat-1, cat-2…` in order. Never cycle. 7+ series → fold into `other`, or facet. | Order is what makes it CVD-safe. |
| 3 | Colour follows the entity, not its rank. A filter must not repaint survivors. | Stable meaning. |
| 4 | ≥ 2 series → legend. ≤ 4 series → also direct labels. Never colour alone. | CVD, print. |
| 5 | Text uses `label` / ink tokens, never a series colour. | Contrast. |
| 6 | Light mode `cat-2` (amber) is 3.2:1 on `surface`, 2.8:1 on `bg`: chart on `surface`, and label amber marks or offer a table. | Relief rule. |
| 7 | Diverging: red arm = below target / loss, blue arm = above / gain. Midpoint grey = zero. Do not use `highlight` in a diverging chart. | Red already means "attention". |
| 8 | No green/yellow "good/warning" status colours. Status = `highlight` + icon + label for bad; nothing for normal. | Brand decision. |
| 9 | One y-axis. Two measures → two charts. | Dual axes mislead. |
| 10 | Marks: 2px lines, ≥ 8px points, 2px `surface` gap between adjacent fills. | Separation without borders. |

## What the check enforces

| Check | Threshold | Applies to |
|---|---|---|
| Mark contrast vs `surface` and `bg` | ≥ 3:1 (WCAG 1.4.11) | mono, highlight, other, seq top, div ends. `cat` = warn (relief rule) |
| CVD separation, protan + deutan (Machado 2009) | ΔE ≥ 8 (OKLab ×100) | cat adjacent pairs, cat 1–3 all pairs, highlight vs mono, div mirror pairs |
| Normal-vision separation | ΔE ≥ 15 | cat adjacent, cat 1–3 all pairs, mono neighbours, cat vs highlight |
| Lightness band, chroma | L 0.48–0.72 dark, 0.43–0.78 light; C ≥ 0.10 | cat |
| Ramp steps | ΔL ≥ 0.06, moving away from surface | seq, each div arm |
| Diverging midpoint | chroma < 0.02 (grey) | div-mid |
| Same hue in both modes | drift ≤ 15° | cat |

Current results: 0 fail, 1 warn (rule 6). Worst cat adjacent CVD ΔE: 11.3 dark, 13.3 light.

## Assumptions

- Charts sit on `surface` (cards). `bg` is also checked.
- Categorical hues (blue, amber, pink, green, violet, teal) chosen by search over OKLCH lightness and order, maximising the worst CVD pair. No red or orange in `cat`, so they never read as the signal.
- Sequential is neutral (one hue = grey) to stay monochrome. A coloured sequential ramp is not provided.
- Tritan (blue-yellow) deficiency is not gated (rare, about 0.01%).
