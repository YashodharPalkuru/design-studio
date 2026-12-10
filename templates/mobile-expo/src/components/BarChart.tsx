// Small SVG bar chart that follows Monodot chart rules (docs/charts.md): grey bars, one red highlight,
// chart chrome colours from the theme tokens. Screen readers get one summary label with every value.
import { View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { useMonodot } from '@studio/monodot-react-native';

export interface BarDatum { label: string; value: number }

interface Props { title: string; data: BarDatum[]; format: (v: number) => string; highlightIndex?: number }

const W = 320, H = 180, PAD = { top: 22, right: 4, bottom: 24, left: 4 };

export function BarChart({ title, data, format, highlightIndex = data.length - 1 }: Props) {
  const { c, fonts } = useMonodot();
  const chart = c.chart as { mono: Record<string, string>; highlight: string; grid: string; axis: string; label: string };
  const max = Math.max(...data.map((d) => d.value)) || 1;
  const innerW = W - PAD.left - PAD.right, innerH = H - PAD.top - PAD.bottom;
  const step = innerW / data.length, barW = step * 0.56;
  const summary = `${title}. ${data.map((d) => `${d.label} ${format(d.value)}`).join(', ')}`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        <Line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} stroke={chart.axis} strokeWidth={1} />
        {[0.5, 1].map((f) => (
          <Line key={f} x1={PAD.left} x2={W - PAD.right} y1={PAD.top + innerH * (1 - f)} y2={PAD.top + innerH * (1 - f)} stroke={chart.grid} strokeWidth={1} />
        ))}
        {data.map((d, i) => {
          const h = (d.value / max) * innerH;
          const x = PAD.left + i * step + (step - barW) / 2;
          const y = PAD.top + innerH - h;
          const on = i === highlightIndex;
          return [
            <Rect key={`b${i}`} x={x} y={y} width={barW} height={h} rx={2} fill={on ? chart.highlight : chart.mono['2']} />,
            on ? <SvgText key={`v${i}`} x={x + barW / 2} y={y - 6} textAnchor="middle" fill={chart.label} fontSize={11} fontFamily={fonts.mono}>{format(d.value)}</SvgText> : null,
            <SvgText key={`t${i}`} x={x + barW / 2} y={H - 8} textAnchor="middle" fill={chart.label} fontSize={11} fontFamily={fonts.mono}>{d.label}</SvgText>,
          ];
        })}
      </Svg>
    </View>
  );
}
