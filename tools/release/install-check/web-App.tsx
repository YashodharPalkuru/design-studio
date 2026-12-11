import { useState } from 'react';
import { AppShell, Card, Button, ToastProvider, useToast, Text, Grid, Col, Stack, Alert, useTheme } from '@studio/monodot-react';
import { LineChart, Sparkline } from '@studio/monodot-react/charts';
import { formatINR, formatCompactINR } from '@studio/monodot-react/india';
import { DataTable } from '@studio/monodot-react/data-table';
import { DatePicker } from '@studio/monodot-react/dates';
import { CommandPalette, CommandButton } from '@studio/monodot-react/command';
import { TreeView } from '@studio/monodot-react/tree';
import { Field, AmountInput, PhoneInput } from '@studio/monodot-react/forms';
import { PageTransition, SkeletonText } from '@studio/monodot-react/motion';
import { seriesStyle } from '@studio/monodot-react/chart';

type Row = { id: number; name: string; city: string; amount: number };
const rows: Row[] = [
  { id: 1, name: 'Asha', city: 'Hyderabad', amount: 125000 },
  { id: 2, name: 'Ravi', city: 'Pune', amount: 98000 },
  { id: 3, name: 'Meena', city: 'Chennai', amount: 4500000 },
];

function Inner() {
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  void seriesStyle(0);
  return (
    <AppShell title="Install check" items={[{ id: 'home', icon: 'house', label: 'Home' }]}>
      <PageTransition transitionKey="home">
        <Stack gap={4}>
          <Text variant="display-m" as="h1">{formatINR(124500)}</Text>
          <Alert title="Installed from the registry">React {theme}</Alert>
          <Grid>
            <Col sm={4} lg={4}><Card label="Balance" value={formatCompactINR(4500000)} /></Col>
            <Col sm={4} lg={4}><Sparkline data={[1, 3, 2, 5, 4]} label="Trend" /></Col>
          </Grid>
          <Button variant="primary" onClick={() => toast('Saved')}>Save</Button>
          <Button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>Theme</Button>
          <CommandButton onClick={() => setOpen(true)} />
          <CommandPalette open={open} onOpenChange={setOpen} commands={[{ label: 'Home', onSelect: () => setOpen(false) }]} />
          <LineChart title="Spend" data={[{ m: 'Jan', a: 1 }, { m: 'Feb', a: 3 }]} x="m" series={[{ key: 'a', label: 'A' }]} />
          <DataTable caption="People" rows={rows} rowKey="id" searchable columns={[{ key: 'name', label: 'Name', sortable: true }, { key: 'city', label: 'City' }, { key: 'amount', label: 'Amount', numeric: true }]} />
          <DatePicker label="Date" />
          <TreeView label="Files" items={[{ id: 'a', label: 'src', children: [{ id: 'b', label: 'App.tsx' }] }]} />
          <AmountInput label="Amount" value={amount} onValueChange={setAmount} />
          <PhoneInput label="Phone" optional value={phone} onValueChange={setPhone} />
          <Field label="Note" hint="Plain field">{(p) => <input {...p} />}</Field>
          <SkeletonText lines={2} />
        </Stack>
      </PageTransition>
    </AppShell>
  );
}

export default function App() {
  return <ToastProvider><Inner /></ToastProvider>;
}
