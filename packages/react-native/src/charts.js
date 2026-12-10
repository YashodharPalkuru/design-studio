// Monodot charts for React Native (react-native-svg): LineChart, AreaChart, BarChart, DonutChart, Sparkline.
// Same props as the web charts where they apply. No table view on native: each chart is one accessible image
// whose label states the values. Geometry is shared with the web (./chart-geom.js, copied by npm run sync:native).
import * as React from 'react';
import { View } from 'react-native';
import Svg, { Path, Circle, Rect, Line, Text as SvgText } from 'react-native-svg';
import { useMonodot } from './theme.js';
import { Text } from './components.js';
import { niceTicks, linear, extent, linePath, areaPath, arcPath, donutSlices, spreadLabels, labelStride, summarize, pickStyles } from './chart-geom.js';

const h = React.createElement;
const CHAR = 7;
const DASH = [undefined, '6 4', '2 3', '10 3 2 3', '1 4', '12 4'];
const MARK = ['circle', 'square', 'triangle', 'diamond', 'cross', 'plus'];
const defaultFormat = (v) => String(Math.round(v * 10) / 10);

function palette(ch) {
  return {
    monoStyle: (i) => ({ color: ch.mono[String(i + 1)], dash: DASH[i], marker: MARK[i] }),
    seriesStyle: (i) => { if (i > 5) throw new RangeError('Monodot charts support 6 series.'); return { color: ch.cat[String(i + 1)], dash: DASH[i], marker: MARK[i] }; },
    highlightColor: ch.highlight,
  };
}
function Marker({ shape, x, y, r = 3, color }) {
  if (shape === 'square') return h(Rect, { x: x - r, y: y - r, width: 2 * r, height: 2 * r, fill: color });
  if (shape === 'triangle') return h(Path, { d: `M${x} ${y - r * 1.15}L${x + r * 1.1} ${y + r * 0.85}L${x - r * 1.1} ${y + r * 0.85}Z`, fill: color });
  if (shape === 'diamond') return h(Path, { d: `M${x} ${y - r * 1.3}L${x + r * 1.3} ${y}L${x} ${y + r * 1.3}L${x - r * 1.3} ${y}Z`, fill: color });
  if (shape === 'cross') return h(Path, { d: `M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`, stroke: color, strokeWidth: 2 });
  if (shape === 'plus') return h(Path, { d: `M${x - r} ${y}L${x + r} ${y}M${x} ${y - r}L${x} ${y + r}`, stroke: color, strokeWidth: 2 });
  return h(Circle, { cx: x, cy: y, r, fill: color });
}
function useWidth(initial) { const [w, set] = React.useState(initial); return [w, (e) => { const v = Math.round(e.nativeEvent.layout.width); if (v > 0 && v !== w) set(v); }]; }
function Frame({ title, label, onLayout, children }) {
  const { t } = useMonodot();
  return h(View, { style: { gap: t.space[3] } }, title ? h(Text, { variant: 'heading' }, title) : null,
    h(View, { onLayout, accessible: true, accessibilityRole: 'image', accessibilityLabel: label }, children));
}

export function LineChart({ title, data, x, series, width = 320, height = 220, format = defaultFormat, xFormat = String, area = false, zero, palette: pal = 'auto', highlight }) {
  const { c, fonts } = useMonodot(); const ch = c.chart; const [W, onLayout] = useWidth(width); const n = data.length;
  const styles = pickStyles(series, { palette: pal, highlight }, palette(ch));
  const [lo, hi] = extent(data, series.map((s) => s.key), { zero: zero ?? area }); const ticks = niceTicks(lo, hi, 4);
  const y0 = ticks[0]; const y1 = ticks[ticks.length - 1]; const direct = series.length > 1 && series.length <= 4;
  const left = Math.max(...ticks.map((v) => format(v).length)) * CHAR + 10; const right = direct ? Math.max(...series.map((s) => s.label.length)) * CHAR + 18 : 12;
  const top = 10; const bottom = 26; const pw = Math.max(40, W - left - right); const ph = height - top - bottom;
  const X = (i) => left + (n <= 1 ? pw / 2 : (i * pw) / (n - 1)); const Y = linear(y0, y1, top + ph, top); const stride = labelStride(data.map((d) => xFormat(d[x])), pw);
  const pts = series.map((s) => data.map((d, i) => [X(i), Number.isFinite(Number(d[s.key])) ? Y(Number(d[s.key])) : null]));
  const lastY = pts.map((p) => p[p.length - 1]?.[1] ?? top); const ly = direct ? spreadLabels(lastY, 14, top + 4, top + ph) : [];
  const txt = { fill: ch.label, fontSize: 11, fontFamily: fonts.mono };
  return h(Frame, { title, onLayout, label: `${title ? title + '. ' : ''}${area ? 'Area' : 'Line'} chart. ${summarize(data, x, series, format)}` },
    h(Svg, { width: W, height },
      ticks.map((v) => [h(Line, { key: 'g' + v, x1: left, x2: left + pw, y1: Y(v), y2: Y(v), stroke: v === 0 ? ch.axis : ch.grid, strokeWidth: 1 }),
        h(SvgText, { key: 't' + v, x: left - 8, y: Y(v) + 4, textAnchor: 'end', ...txt }, format(v))]),
      data.map((d, i) => i % stride === 0 ? h(SvgText, { key: 'x' + i, x: X(i), y: height - 8, textAnchor: 'middle', ...txt }, xFormat(d[x])) : null),
      series.map((s, si) => [
        area ? h(Path, { key: 'a' + si, d: areaPath(pts[si], Y(Math.max(y0, Math.min(0, y1)))), fill: styles[si].color, fillOpacity: 0.12 }) : null,
        h(Path, { key: 'l' + si, d: linePath(pts[si]), fill: 'none', stroke: styles[si].color, strokeWidth: styles[si].highlighted ? 2.5 : 2, strokeDasharray: styles[si].dash, strokeLinejoin: 'round', strokeLinecap: 'round' }),
        ...pts[si].map(([px, py], i) => py != null && (n <= 12 || i === n - 1) ? h(Marker, { key: `m${si}-${i}`, shape: styles[si].marker, x: px, y: py, color: styles[si].color }) : null)]),
      direct ? series.map((s, i) => h(SvgText, { key: 'd' + i, x: left + pw + 8, y: ly[i] + 4, ...txt, fill: c.ink }, s.label)) : null));
}
export function AreaChart(p) { return h(LineChart, { ...p, area: true }); }

export function BarChart({ title, data, x, series, width = 320, height = 220, format = defaultFormat, xFormat = String, highlight, palette: pal = 'auto', valueLabels = 'auto' }) {
  const { c, fonts } = useMonodot(); const ch = c.chart; const [W, onLayout] = useWidth(width); const n = data.length; const m = series.length;
  const styles = pickStyles(series, { palette: pal }, palette(ch));
  const [lo, hi] = extent(data, series.map((s) => s.key)); const ticks = niceTicks(lo, hi, 4); const showVals = valueLabels === true || (valueLabels === 'auto' && n * m <= 8);
  const left = Math.max(...ticks.map((v) => format(v).length)) * CHAR + 10; const top = showVals ? 20 : 10; const bottom = 26;
  const pw = Math.max(40, W - left - 8); const ph = height - top - bottom; const band = pw / Math.max(1, n); const bw = Math.min(40, (band * 0.72) / m);
  const Y = linear(ticks[0], ticks[ticks.length - 1], top + ph, top); const cats = data.map((d) => xFormat(d[x])); const stride = labelStride(cats, pw);
  const txt = { fill: ch.label, fontSize: 11, fontFamily: fonts.mono };
  return h(Frame, { title, onLayout, label: `${title ? title + '. ' : ''}Bar chart. ${summarize(data, x, series, format)}${highlight != null ? ` Highlighted: ${xFormat(highlight)}.` : ''}` },
    h(Svg, { width: W, height },
      ticks.map((v) => [h(Line, { key: 'g' + v, x1: left, x2: left + pw, y1: Y(v), y2: Y(v), stroke: v === 0 ? ch.axis : ch.grid }), h(SvgText, { key: 't' + v, x: left - 8, y: Y(v) + 4, textAnchor: 'end', ...txt }, format(v))]),
      data.map((d, i) => { const gx = left + i * band + (band - bw * m) / 2; return [
        ...series.map((s, si) => { const v = Number(d[s.key]) || 0; const ya = Y(Math.max(0, v)); const yb = Y(Math.min(0, v)); const fill = m === 1 && d[x] === highlight ? ch.highlight : styles[si].color;
          return [h(Rect, { key: `b${i}-${si}`, x: gx + si * bw + 1, y: ya, width: Math.max(1, bw - 2), height: Math.max(1, yb - ya), rx: 2, fill, opacity: m > 1 && si > 0 ? 0.75 : 1 }),
            showVals ? h(SvgText, { key: `v${i}-${si}`, x: gx + si * bw + bw / 2, y: ya - 6, textAnchor: 'middle', ...txt }, format(v)) : null]; }),
        i % stride === 0 ? h(SvgText, { key: 'c' + i, x: left + i * band + band / 2, y: height - 8, textAnchor: 'middle', ...txt }, cats[i]) : null]; })),
    m > 1 ? h(View, { style: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 } }, series.map((s, i) => h(View, { key: s.key, style: { flexDirection: 'row', alignItems: 'center', gap: 6 } },
      h(View, { style: { width: 12, height: 12, borderRadius: 2, backgroundColor: styles[i].color, opacity: i > 0 ? 0.75 : 1 } }), h(Text, { variant: 'body-s', tone: 'secondary' }, s.label)))) : null);
}

export function DonutChart({ title, data, format = defaultFormat, highlight, centerLabel = 'Total', centerValue, size = 180, max = 6, otherLabel = 'Other' }) {
  const { t, c } = useMonodot(); const ch = c.chart; const P = palette(ch);
  const { total, slices } = donutSlices(data, { max, otherLabel }); let g = 0;
  const colors = slices.map((s, i) => s.other ? ch.other : highlight != null ? (s.label === highlight ? ch.highlight : P.monoStyle(Math.min(2, g++)).color) : P.seriesStyle(Math.min(5, i)).color);
  const r = size / 2; const ir = r * 0.62; const pad = slices.length > 1 ? 0.025 : 0;
  const pct = (s) => (Math.round(s.share * 1000) / 10).toString().replace(/\.0$/, '') + '%';
  return h(Frame, { title, label: `${title ? title + '. ' : ''}Donut chart. ${centerLabel} ${format(total)}. ` + slices.map((s) => `${s.label} ${pct(s)}`).join(', ') + '.' },
    h(View, { style: { alignItems: 'center', gap: t.space[4] } },
      h(View, { style: { width: size, height: size } },
        h(Svg, { width: size, height: size }, slices.map((s, i) => s.value > 0 ? h(Path, { key: i, d: arcPath(r, r, r, ir, s.a0 + pad / 2, Math.max(s.a0 + pad / 2 + 0.001, s.a1 - pad / 2)), fill: colors[i] }) : null)),
        h(View, { style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' } },
          h(Text, { variant: 'caption', tone: 'secondary' }, centerLabel), h(Text, { variant: 'heading' }, centerValue ?? format(total)))),
      h(View, { style: { alignSelf: 'stretch', gap: t.space[2] } }, slices.map((s, i) => h(View, { key: i, style: { flexDirection: 'row', alignItems: 'center', gap: t.space[3] } },
        h(View, { style: { width: 12, height: 12, borderRadius: 3, backgroundColor: colors[i] } }), h(Text, { variant: 'body-s', style: { flex: 1 } }, s.label),
        h(Text, { variant: 'body-s', tone: 'secondary' }, format(s.value)), h(Text, { variant: 'body-s', tone: s.label === highlight ? undefined : 'secondary' }, pct(s)))))));
}

export function Sparkline({ data, label, width = 120, height = 32, area = false, format = defaultFormat, highlightLast = false }) {
  const { c } = useMonodot(); const ch = c.chart; const vals = data.map(Number); const ok = vals.filter(Number.isFinite);
  const lo = Math.min(...ok); const hi = Math.max(...ok); const pad = 3;
  const X = linear(0, Math.max(1, vals.length - 1), pad, width - pad); const Y = linear(lo, hi === lo ? lo + 1 : hi, height - pad, pad);
  const pts = vals.map((v, i) => [X(i), Number.isFinite(v) ? Y(v) : null]); const last = pts[pts.length - 1];
  return h(View, { accessible: true, accessibilityRole: 'image', accessibilityLabel: ok.length ? `${label}: ${format(ok[0])} to ${format(ok[ok.length - 1])}, low ${format(lo)}, high ${format(hi)}` : `${label}: no data` },
    h(Svg, { width, height },
      area ? h(Path, { d: areaPath(pts, height - pad), fill: ch.mono['1'], fillOpacity: 0.12 }) : null,
      h(Path, { d: linePath(pts), fill: 'none', stroke: ch.mono['1'], strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round' }),
      last && last[1] != null ? h(Circle, { cx: last[0], cy: last[1], r: 2.5, fill: highlightLast ? ch.highlight : ch.mono['1'] }) : null));
}
