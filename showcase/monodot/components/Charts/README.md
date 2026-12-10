# Charts

`LineChart`, `AreaChart`, `BarChart`, `DonutChart`, `Sparkline` from `@studio/monodot-react/charts`. SVG, chart tokens, width follows the container.

- Default palette is grey with one red series, bar or slice (`highlight`). Use red only for what the reader must see.
- Never colour alone: dashes and markers on lines, patterns on multi-series bars, values and % next to donut slices.
- Every chart has a **Table** button that swaps in a data table. Captions come from `title`.
- Format numbers with `format` (for rupees: `formatCompactINR`, lakh/crore).
- 7+ series: fold into "Other" or use small multiples. Donuts fold automatically after 6.
