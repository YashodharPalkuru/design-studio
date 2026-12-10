// Chart colour helpers. Colours come from CSS variables (--chart-cat-1 ...), so they follow the theme.
// Colour is never the only channel: each series also gets a dash pattern and a marker shape.
const DASH = [undefined, '6 4', '2 3', '10 3 2 3', '1 4', '12 4'];
const MARK = ['circle', 'square', 'triangle', 'diamond', 'cross', 'plus'];
/** Style for series i (0-based), max 6. A 7th series is never a new colour: fold into "Other" or use small multiples. */
export function seriesStyle(i) {
  if (!Number.isInteger(i) || i < 0 || i > 5) throw new RangeError('Monodot charts support 6 series. Fold the rest into "Other" or use small multiples.');
  return { color: `var(--chart-cat-${i + 1})`, dash: DASH[i], marker: MARK[i] };
}
/** CSS colour for step k (1-5) of the magnitude ramp. Dark mode flips so more = lighter. */
export const sequential = (k) => `var(--chart-seq-${k})`;
/** Colour for a signed value: negative red, positive ink, zero neutral. */
export const diverging = (v) => (v < 0 ? 'var(--chart-div-neg)' : v > 0 ? 'var(--chart-div-pos)' : 'var(--chart-div-mid)');
