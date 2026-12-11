// Pure geometry for marks (Node-testable).
export type Pt = { x: number; y: number };
/** Pure: brace path from a to b bulging to the left of a->b by h, in local coords then rotated. Returns path + tip. */
export function bracePath(a: Pt, b: Pt, h: number) {
  const L = Math.hypot(b.x - a.x, b.y - a.y); const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const q = Math.min(h / 2, L / 4); const m = L / 2;
  const local: Array<[string, number[]]> = [['M', [0, 0]], ['Q', [0, -q, q, -q]], ['L', [m - q, -q]], ['Q', [m, -q, m, -h]], ['Q', [m, -q, m + q, -q]], ['L', [L - q, -q]], ['Q', [L, -q, L, 0]]];
  const rot = (x: number, y: number) => ({ x: a.x + x * Math.cos(ang) - y * Math.sin(ang), y: a.y + x * Math.sin(ang) + y * Math.cos(ang) });
  const d = local.map(([c, n]) => c + Array.from({ length: n.length / 2 }, (_, i) => { const p = rot(n[2 * i], n[2 * i + 1]); return `${p.x.toFixed(2)} ${p.y.toFixed(2)}`; }).join(' ')).join('');
  return { d, tip: rot(m, -h), normal: { x: Math.sin(ang), y: -Math.cos(ang) } };
}
