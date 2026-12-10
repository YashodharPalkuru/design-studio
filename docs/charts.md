# Chart colours

Tokens (dark and light): `--chart-mono-1…3` + `--chart-highlight` (default), `--chart-cat-1…6`, `--chart-other`, `--chart-seq-1…7`, `--chart-div-neg-1…3` / `--chart-div-pos-1…3` (`--chart-div-neg`/`-pos` = strongest step), `--chart-div-mid`, `--chart-grid/axis/label`. Helpers: `@studio/monodot-react/chart` (`monoStyle(i)`, `highlight`, `seriesStyle(i)`, `other`, `sequential(k)` k 1–7, `diverging(v, max?)`, `chrome`).

| Job | Tokens | Rule |
|---|---|---|
| Categorical (which series) | `chart-cat-1…6` | Fixed order, never cycled. A 7th series is not a new colour: fold into "Other" or use small multiples. `seriesStyle(i)` also returns a dash pattern and marker shape, so colour is never the only channel. |
| Sequential (how much) | `chart-seq-1…7` | One ink ramp. Light mode: darker is more. Dark mode flips: lighter is more. |
| Diverging (which side of zero) | `chart-div-neg-1…3`, `chart-div-pos-1…3`, `chart-div-mid` | Negative red, positive ink, neutral midpoint. Red here means "below baseline", so use it only on charts where that is the message. |
| Status | none | Monodot has no green/yellow status colours. Use icon + label. |

Chart text uses `ink` and `ink-2`, never the series colour. Grid lines `line`, axes `ink-2`. Direct labels for up to 4 series; a legend for 2 or more.

## Validation (run with the dataviz validator)

| Check | Dark (surface #111111) | Light (surface #FFFFFF and #F2F2F2) |
|---|---|---|
| Lightness band, chroma floor | pass | pass |
| Colour-blind separation, adjacent pairs | pass, worst ΔE 10.1 | pass, worst ΔE 11.8 (protan), tritan 5.6 |
| Normal-vision separation | pass, worst ΔE 21.1 | pass, worst ΔE 20.5 |
| Contrast ≥ 3:1 vs surface | pass | **warn** for orange, aqua, yellow, magenta (2.0 to 2.9:1) |

The light-mode warning means: **always show direct value labels or a table view** on light charts. The tritan figure on light is below the 6 floor for one pair, so keep the dash/marker encoding. Colours come from the validated default data-viz palette (first six slots, red removed to protect the red budget); not hand-picked.

The categorical colours are the only chroma in Monodot, and they belong to data, not chrome. Sequential and diverging ramps are monochrome. Charts are not built as components yet: the tokens and helpers are ready for any chart library.
