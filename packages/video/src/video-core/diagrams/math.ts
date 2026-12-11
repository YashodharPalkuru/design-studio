// Pure helpers for the diagram parts (tested in test/showcase.test.ts).
export type Pt = { x: number; y: number };
export const WAVES = ['sine', 'square', 'triangle', 'saw', 'pulse', 'noise', 'am', 'fm'] as const;
export type WaveKind = (typeof WAVES)[number];

/** Value in -1..1 of a wave at phase u (cycles). Deterministic noise so renders repeat. */
export function waveAt(kind: WaveKind, u: number): number {
  const fr = u - Math.floor(u);
  switch (kind) {
    case 'square': return fr < 0.5 ? 1 : -1;
    case 'triangle': return fr < 0.5 ? 4 * fr - 1 : 3 - 4 * fr;
    case 'saw': return 2 * fr - 1;
    case 'pulse': return fr < 0.15 ? 1 : -1;
    case 'noise': { const s = Math.sin(u * 12.9898 * 7 + 78.233) * 43758.5453; const a = s - Math.floor(s); const s2 = Math.sin((u + 0.07) * 90.1) * 0.4; return Math.max(-1, Math.min(1, (a * 2 - 1) * 0.6 + s2)); }
    case 'am': return Math.sin(u * Math.PI * 2 * 4) * (0.55 + 0.45 * Math.sin(u * Math.PI * 2 * 0.5));
    case 'fm': return Math.sin(Math.PI * 2 * (u * 2.5 + 0.6 * Math.sin(u * Math.PI * 2 * 0.5)));
    case 'sine':
    default: return Math.sin(u * Math.PI * 2);
  }
}

/** SVG path for `cycles` of a wave across w px, amplitude amp, scrolled by phase (cycles). Square-ish kinds get vertical edges. */
export function wavePath(kind: WaveKind, { x = 0, y = 0, w = 800, amp = 100, cycles = 3, phase = 0, samples = 240 } = {}) {
  const pts: string[] = [];
  const hard = kind === 'square' || kind === 'pulse';
  let prev: number | null = null;
  for (let i = 0; i <= samples; i++) {
    const f = i / samples; const v = waveAt(kind, f * cycles + phase); const px = x + f * w, py = y - v * amp;
    if (hard && prev !== null && Math.sign(prev) !== Math.sign(v)) pts.push(`L ${px.toFixed(1)} ${(y - prev * amp).toFixed(1)}`);
    pts.push(`${i ? 'L' : 'M'} ${px.toFixed(1)} ${py.toFixed(1)}`); prev = v;
  }
  return pts.join(' ');
}

/** Polyline length and point/tangent at a distance. */
export function polyline(points: Pt[]) {
  const seg: number[] = []; let total = 0;
  for (let i = 1; i < points.length; i++) { const d = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y); seg.push(d); total += d; }
  const at = (dist: number): Pt & { dx: number; dy: number } => {
    let d = Math.max(0, Math.min(total, dist));
    for (let i = 0; i < seg.length; i++) {
      if (d <= seg[i] || i === seg.length - 1) {
        const a = points[i], b = points[i + 1]; const k = seg[i] ? d / seg[i] : 0;
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: (b.x - a.x) / (seg[i] || 1), dy: (b.y - a.y) / (seg[i] || 1) };
      }
      d -= seg[i];
    }
    return { ...points[0], dx: 1, dy: 0 };
  };
  const d = points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
  return { length: total, at, d };
}

/** Isometric slab: top face + two sides, centre of the top face at (cx, cy). */
export function slab(cx: number, cy: number, w: number, depth: number, thick: number) {
  const L = { x: cx - w / 2, y: cy }, R = { x: cx + w / 2, y: cy }, T = { x: cx, y: cy - depth / 2 }, B = { x: cx, y: cy + depth / 2 };
  return {
    top: `M ${L.x} ${L.y} L ${T.x} ${T.y} L ${R.x} ${R.y} L ${B.x} ${B.y} Z`,
    left: `M ${L.x} ${L.y} L ${B.x} ${B.y} L ${B.x} ${B.y + thick} L ${L.x} ${L.y + thick} Z`,
    right: `M ${B.x} ${B.y} L ${R.x} ${R.y} L ${R.x} ${R.y + thick} L ${B.x} ${B.y + thick} Z`,
    anchor: { x: R.x, y: R.y + thick / 2 },
  };
}

/** Two outer tangent lines between circles (for the zoom-in connector). */
export function tangents(a: Pt & { r: number }, b: Pt & { r: number }): [Pt, Pt][] {
  const dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1;
  const ang = Math.atan2(dy, dx); const off = Math.acos(Math.max(-1, Math.min(1, (a.r - b.r) / d)));
  return [1, -1].map((s) => {
    const t = ang + s * off;
    return [{ x: a.x + Math.cos(t) * a.r, y: a.y + Math.sin(t) * a.r }, { x: b.x + Math.cos(t) * b.r, y: b.y + Math.sin(t) * b.r }] as [Pt, Pt];
  });
}
