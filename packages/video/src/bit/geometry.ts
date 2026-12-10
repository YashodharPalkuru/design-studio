// Pure geometry for arrows and diagram edges. Quadratic curve with arc-length lookup so a head can ride the drawing tip.
export type Pt = { x: number; y: number };

export function curve(a: Pt, b: Pt, bend = 0) {
  // Control point: midpoint pushed perpendicular by bend * length.
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y; const len = Math.hypot(dx, dy) || 1;
  const c = { x: mx - (dy / len) * bend * len, y: my + (dx / len) * bend * len };
  const at = (t: number): Pt => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
  const tan = (t: number): Pt => ({ x: 2 * (1 - t) * (c.x - a.x) + 2 * t * (b.x - c.x), y: 2 * (1 - t) * (c.y - a.y) + 2 * t * (b.y - c.y) });
  const N = 64; const lens = [0]; let prev = a;
  for (let i = 1; i <= N; i++) { const p = at(i / N); lens.push(lens[i - 1] + Math.hypot(p.x - prev.x, p.y - prev.y)); prev = p; }
  const length = lens[N];
  /** Parameter t at a fraction 0..1 of the arc length. */
  const tAt = (f: number) => {
    const target = Math.min(1, Math.max(0, f)) * length;
    let i = 1; while (i < N && lens[i] < target) i++;
    const seg = lens[i] - lens[i - 1] || 1;
    return (i - 1 + (target - lens[i - 1]) / seg) / N;
  };
  const d = `M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`;
  return { a, b, c, d, length, at, tan, tAt };
}

/** Where the segment from a centre toward `to` leaves a w×h box (or circle when round). */
export function exitPoint(center: Pt, to: Pt, w: number, h: number, round = false, diamond = false): Pt {
  const dx = to.x - center.x, dy = to.y - center.y; const len = Math.hypot(dx, dy) || 1;
  if (diamond) { const k = 1 / (Math.abs(dx) / (w / 2) + Math.abs(dy) / (h / 2) || 1); return { x: center.x + dx * k, y: center.y + dy * k }; }
  if (round) { const r = Math.min(w, h) / 2; return { x: center.x + (dx / len) * r, y: center.y + (dy / len) * r }; }
  const sx = dx === 0 ? Infinity : (w / 2) / Math.abs(dx), sy = dy === 0 ? Infinity : (h / 2) / Math.abs(dy);
  const s = Math.min(sx, sy);
  return { x: center.x + dx * s, y: center.y + dy * s };
}

/** Nice tick step for a numeric range (1, 2, 5 × 10^n), aiming at ~target ticks. */
export function niceStep(span: number, target = 8) {
  const raw = span / target; const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p; return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}
export function ticks(from: number, to: number, target = 8) {
  const step = niceStep(to - from, target); const out: number[] = [];
  for (let v = Math.ceil(from / step) * step; v <= to + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return { step, values: out };
}
