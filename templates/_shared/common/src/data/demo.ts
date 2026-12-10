// Demo data. Replace with your API. Amounts are in rupees; times are UTC instants shown in IST.
export interface Kpi { id: string; label: string; value: number; kind: 'inr' | 'count' | 'percent'; change: number }
export interface MonthPoint { month: string; revenue: number }
export interface Order { id: string; customer: string; city: string; amount: number; placedAt: string; status: 'Paid' | 'Pending' | 'Refunded' }

export const kpis: Kpi[] = [
  { id: 'revenue', label: 'Revenue (month)', value: 4_875_000, kind: 'inr', change: 0.124 },
  { id: 'orders', label: 'Orders', value: 1_284, kind: 'count', change: 0.061 },
  { id: 'aov', label: 'Average order', value: 3_797, kind: 'inr', change: 0.058 },
  { id: 'refunds', label: 'Refund rate', value: 0.018, kind: 'percent', change: -0.004 },
];

export const monthly: MonthPoint[] = [
  { month: 'Jul', revenue: 3_120_000 },
  { month: 'Aug', revenue: 3_480_000 },
  { month: 'Sep', revenue: 3_260_000 },
  { month: 'Oct', revenue: 4_010_000 },
  { month: 'Nov', revenue: 4_340_000 },
  { month: 'Dec', revenue: 4_875_000 },
];

export const orders: Order[] = [
  { id: 'ORD-1042', customer: 'Asha Rao', city: 'Hyderabad', amount: 12_499, placedAt: '2026-12-10T04:35:00Z', status: 'Paid' },
  { id: 'ORD-1041', customer: 'Vikram Nair', city: 'Kochi', amount: 2_350, placedAt: '2026-12-10T03:12:00Z', status: 'Pending' },
  { id: 'ORD-1040', customer: 'Meera Iyer', city: 'Chennai', amount: 1_15_000, placedAt: '2026-12-09T15:48:00Z', status: 'Paid' },
  { id: 'ORD-1039', customer: 'Rahul Desai', city: 'Pune', amount: 899, placedAt: '2026-12-09T11:05:00Z', status: 'Refunded' },
];

export const updatedAt = '2026-12-10T05:00:00Z';
