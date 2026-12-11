# Chart colours

Tokens (dark and light): `--chart-mono-1…3` + `--chart-highlight` (default), `--chart-cat-1…6`, `--chart-other`, `--chart-seq-1…7`, `--chart-div-neg-1…3` / `--chart-div-pos-1…3` (`--chart-div-neg`/`-pos` = strongest step), `--chart-div-mid`, `--chart-grid/axis/label`. Helpers: `@studio/monodot-react/chart` (`monoStyle(i)`, `highlight`, `seriesStyle(i)`, `other`, `sequential(k)` k 1–7, `diverging(v, max?)`, `chrome`).

| Job | Tokens | Rule |
|---|---|---|
| Categorical (which series) | `chart-cat-1…6` | Fixed order, never cycled. A 7th series is not a new colour: fold into "Other" or use small multiples. `seriesStyle(i)` also returns a dash pattern and marker shape, so colour is never the only channel. |
| Sequential (how much) | `chart-seq-1…7` | One ink ramp. Light mode: darker is more. Dark mode flips: lighter is more. |
| Diverging (which side of zero) | `chart-div-neg-1…3`, `chart-div-pos-1…3`, `chart-div-mid` | Negative red arm, positive blue arm, grey midpoint. Red here means "below baseline", so use it only on charts where that is the message. |
| Status | none | Monodot has no green/yellow status colours. Use icon + label. |

Chart text uses `ink` and `ink-2`, never the series colour. Grid lines `line`, axes and baseline `line-strong`, labels `ink-2`. Direct labels at the line end for 2–4 line series; a legend for 5–6 (and for every multi-series bar chart).

## Validation (run with the dataviz validator)

| Check | Dark (surface #111111) | Light (surface #FFFFFF and #F2F2F2) |
|---|---|---|
| Lightness band, chroma floor | pass | pass |
| Colour-blind separation, adjacent pairs | pass, worst ΔE 10.1 | pass, worst ΔE 11.8 (protan), tritan 5.6 |
| Normal-vision separation | pass, worst ΔE 21.1 | pass, worst ΔE 20.5 |
| Contrast ≥ 3:1 vs surface | pass | **warn** for orange, aqua, yellow, magenta (2.0 to 2.9:1) |

The light-mode warning means: **always show direct value labels or a table view** on light charts. The tritan figure on light is below the 6 floor for one pair, so keep the dash/marker encoding. Colours come from the validated default data-viz palette (first six slots, red removed to protect the red budget); not hand-picked.

The categorical colours and the blue diverging arm are the only chroma in Monodot besides the one red, and they belong to data, not chrome. The sequential ramp is monochrome. Chart components are in `@studio/monodot-react/charts` (below); the tokens and helpers also work with any chart library.

## Components (`@studio/monodot-react/charts`, 0.5.0)

SVG, no dependencies, width follows the container. React Native has the same five (no table view).

| Component | Use | Key props | Colour rule |
|---|---|---|---|
| `LineChart` | Trend over time, up to 6 series | `data`, `x`, `series`, `format`, `highlight` (series key), `zero`, `markers` | ≤3 series: grey ramp + optional red series; 4-6: categorical |
| `AreaChart` | One or two totals over time | as LineChart | as LineChart |
| `BarChart` | Compare categories; `orientation="horizontal"` for long names | `highlight` (one category in red), `highlightSeries`, `valueLabels` | One series: grey bars. 2+: categorical + fill pattern per series |
| `DonutChart` | Parts of a whole, ≤6 slices, largest first (the smallest fold into Other) | `highlight`, `palette`, `centerLabel`, `centerValue` | Grey sequential ramp (`chart-seq-7` down), largest slice strongest, 2px `surface` gaps; Other is `chart-other` with a hatch. `highlight`: that slice red. `palette="categorical"` only when slice identity must match another chart on the page. Legend always lists value and % |
| `Sparkline` | Word-sized trend in text, tables, cards | `label` (required), `width` (`'fill'`), `highlightLast` | Ink only; red last point optional |

```jsx
import { LineChart, BarChart } from '@studio/monodot-react/charts';
import { formatCompactINR } from '@studio/monodot-react/india';
<LineChart title="Cash flow" data={rows} x="month" series={[{ key: 'income', label: 'Income' }, { key: 'spend', label: 'Spend' }]} format={formatCompactINR} highlight="spend" />
```

Accessibility
- Each chart is a `<figure>` with a visible `<figcaption>` (`title`) and an SVG `role="img"` whose name summarises the data ("Income: ₹1.85 L to ₹1.95 L, high ₹1.95 L in Nov").
- **Table** toggle button: its name stays "Table view of …" and `aria-pressed` says whether the table is showing; it swaps the chart for a real data table. Turn off with `table={false}` only when the same numbers are on the page.
- Never colour alone: lines get dash + marker shape, bars get fill patterns, donuts list values and %. 2–4 line series are labelled at the line end; 5–6 get a legend.
- Axis and label margins are measured from the rendered label font, so text-only zoom (200%) does not clip labels; the donut centre text is sized from the hole.
- With `format={formatCompactINR}` the value axis uses one unit, picked from the largest tick ("₹0.5 L … ₹2 L", not "₹50,000 … ₹2 L").
- Tested: axe WCAG 2.2 AA (chart and table view, dark and light), resize, table switch (`e2e/v05.spec.mjs`).

Not included: hover tooltips, zoom, stacked bars, dual axes, animation.
