// Demo screen: header with theme toggle, two-column card grid on wide screens, a chart,
// a list of orders, ₹ and IST formatting. React Native has no AppShell: use your navigation
// library (Expo Router, React Navigation) for tabs and stacks.
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { Text, Card, IconButton, List, ListItem, BarChart, useMonodot } from '@studio/monodot-react-native';
import { formatINR, formatCompactINR, formatNumberIN, formatPercent, formatDateTimeIST, financialYearIST } from '../lib/india';
import { kpis, monthly, orders, updatedAt, type Kpi } from '../data/demo';

function kpiValue(k: Kpi) {
  if (k.kind === 'inr') return k.value >= 1_00_000 ? formatCompactINR(k.value) : formatINR(k.value, { fractionDigits: 0 });
  if (k.kind === 'percent') return formatPercent(k.value, { digits: 1 });
  return formatNumberIN(k.value);
}

interface Props { appTitle: string; mode: 'dark' | 'light'; onToggleTheme: () => void }

export function Dashboard({ appTitle, mode, onToggleTheme }: Props) {
  const { s } = useMonodot();
  const { width } = useWindowDimensions();
  const cols = width >= 600 ? 2 : 1; // tablets and landscape: two columns
  const cardWidth = cols === 2 ? '48.5%' : '100%';
  return (
    <ScrollView contentContainerStyle={{ padding: s[4], gap: s[5] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ gap: s[1], flexShrink: 1 }}>
          <Text variant="label" tone="secondary">{financialYearIST(updatedAt)}</Text>
          <Text variant="title" accessibilityRole="header">{appTitle}</Text>
          <Text variant="body-s" tone="secondary">Updated {formatDateTimeIST(updatedAt, { zone: true })}</Text>
        </View>
        <IconButton icon={mode === 'dark' ? 'sun' : 'moon'} label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onPress={onToggleTheme} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: s[3] }}>
        {kpis.map((k) => (
          <Card key={k.id} label={k.label} value={kpiValue(k)} style={{ width: cardWidth }}>
            <Text variant="caption" tone="secondary">{formatPercent(k.change, { digits: 1, sign: true })} vs last month</Text>
          </Card>
        ))}
      </View>
      <Card>
        <BarChart
          title="Monthly revenue"
          data={monthly}
          x="month"
          series={[{ key: 'revenue', label: 'Revenue' }]}
          highlight={monthly[monthly.length - 1].month}
          format={(v) => formatCompactINR(v)}
        />
      </Card>
      <View style={{ gap: s[2] }}>
        <Text variant="heading" accessibilityRole="header">Recent orders</Text>
        <List>
          {orders.map((o, i) => (
            <ListItem key={o.id} icon="credit-card" title={`${o.customer} · ${formatINR(o.amount)}`} subtitle={formatDateTimeIST(o.placedAt)} meta={o.status} last={i === orders.length - 1} />
          ))}
        </List>
      </View>
    </ScrollView>
  );
}
