'use client';
// Demo page: AppShell (sidebar on desktop, bottom bar on phone), responsive Grid, KPI cards,
// a chart, a table, ₹ and IST formatting, and a theme toggle. Delete what you don't need.
import { useState } from 'react';
import { AppShell, Grid, Col, Card, Text, Stack, IconButton, Table, Badge, EmptyState, useTheme } from '@studio/monodot-react';
import { formatINR, formatCompactINR, formatNumberIN, formatPercent, formatDateTimeIST, financialYearIST } from '@studio/monodot-react/india';
import { BarChart } from '@studio/monodot-react/charts';
import { kpis, monthly, orders, updatedAt, type Kpi, type Order } from '../data/demo';

const NAV = [
  { id: 'overview', icon: 'house', label: 'Overview' },
  { id: 'orders', icon: 'credit-card', label: 'Orders' },
  { id: 'settings', icon: 'settings', label: 'Settings' },
] as const;

function kpiValue(k: Kpi) {
  if (k.kind === 'inr') return k.value >= 1_00_000 ? formatCompactINR(k.value) : formatINR(k.value, { fractionDigits: 0 });
  if (k.kind === 'percent') return formatPercent(k.value, { digits: 1 });
  return formatNumberIN(k.value);
}

const statusVariant = { Paid: 'neutral', Pending: 'outline', Refunded: 'accent' } as const;

const columns = [
  { key: 'id', label: 'Order' },
  { key: 'customer', label: 'Customer' },
  { key: 'placedAt', label: 'Placed (IST)', render: (o: Order) => formatDateTimeIST(o.placedAt) },
  { key: 'status', label: 'Status', render: (o: Order) => <Badge variant={statusVariant[o.status]}>{o.status}</Badge> },
  { key: 'amount', label: 'Amount', numeric: true, render: (o: Order) => formatINR(o.amount) },
];

export function Dashboard({ appTitle }: { appTitle: string }) {
  const [view, setView] = useState<string>('overview');
  const { theme, setTheme } = useTheme();
  const current = NAV.find((n) => n.id === view) ?? NAV[0];
  const themeToggle = (
    <IconButton
      icon={theme === 'dark' ? 'sun' : 'moon'}
      label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    />
  );
  return (
    <AppShell
      items={[...NAV]}
      value={view}
      onChange={setView}
      title={current.label}
      actions={themeToggle}
      brand={<Text variant="heading" as="span">{appTitle}</Text>}
    >
      {view === 'overview' ? (
        <Stack gap={6}>
          <Stack gap={1}>
            <Text variant="label" tone="secondary">{financialYearIST(updatedAt)}</Text>
            <Text variant="title" as="h1">{appTitle}</Text>
            <Text variant="body-s" tone="secondary">Updated {formatDateTimeIST(updatedAt, { zone: true })}</Text>
          </Stack>
          {/* Grid columns: 4 on phones, 8 from sm, 12 from lg. So "half" is sm={4} and lg={6}.
              The large dot-matrix KPI values need about 260 px, so cards stay 2 across on desktop. */}
          <Grid>
            {kpis.map((k) => (
              <Col key={k.id} span={4} sm={4} lg={6}>
                <Card label={k.label} value={kpiValue(k)}>
                  <Text variant="caption" tone="secondary">{formatPercent(k.change, { digits: 1, sign: true })} vs last month</Text>
                </Card>
              </Col>
            ))}
            <Col span={4} sm={8} lg={12}>
              <Card>
                <BarChart
                  title="Monthly revenue"
                  data={monthly}
                  x="month"
                  xLabel="Month"
                  series={[{ key: 'revenue', label: 'Revenue' }]}
                  highlight={monthly[monthly.length - 1].month}
                  format={(v) => formatCompactINR(v)}
                />
              </Card>
            </Col>
            <Col span={4} sm={8} lg={12}>
              <Table caption="Recent orders" columns={columns} rows={orders} />
            </Col>
          </Grid>
        </Stack>
      ) : (
        <EmptyState title={`${current.label} is empty`} body="This screen is a placeholder in the starter. Build it from Monodot components." />
      )}
    </AppShell>
  );
}
