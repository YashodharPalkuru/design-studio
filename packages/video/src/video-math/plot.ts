// Pure plot maths (Node-testable).

/** Pure mapping from data to 1080-reference px (y up). */
export function axesMap(x: [number, number], y: [number, number], box: { x: number; y: number; w: number; h: number }) {
  const ux = (v: number) => box.x + ((v - x[0]) / (x[1] - x[0])) * box.w;
  const uy = (v: number) => box.y + box.h - ((v - y[0]) / (y[1] - y[0])) * box.h;
  return { ux, uy };
}

/** Sample f over [a, b] into an SVG path (in px). Breaks the line where f is not finite. */
export function plotPath(f: (x: number) => number, a: number, b: number, sx: (v: number) => number, sy: (v: number) => number, n = 200) {
  let d = ''; let pen = false;
  for (let i = 0; i <= n; i++) {
    const xv = a + ((b - a) * i) / n; const yv = f(xv);
    if (!Number.isFinite(yv)) { pen = false; continue; }
    d += `${pen ? 'L' : 'M'}${sx(xv).toFixed(2)} ${sy(yv).toFixed(2)}`; pen = true;
  }
  return d;
}

/** Tick spacing for <Axes>: a number, or a fraction of π so ticks (and labels) land on π, π/2, π/4. */
export type TickStep = number | 'pi' | 'pi/2' | 'pi/3' | 'pi/4';
const PI_DENOM: Record<string, number> = { pi: 1, 'pi/2': 2, 'pi/3': 3, 'pi/4': 4 };

/** Multiples of `step` inside [lo, hi] (inclusive, tolerant of float error). */
export function stepTicks(lo: number, hi: number, step: number): number[] {
  if (!(step > 0)) return [];
  const out: number[] = []; const eps = step * 1e-6;
  for (let k = Math.ceil((lo - eps) / step); k * step <= hi + eps; k++) out.push(k * step);
  return out;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** TeX label for k·π/denom, reduced: π, 2π, \frac{π}{2}, -\frac{3π}{4}. */
export function piTex(k: number, denom: number): string {
  if (k === 0) return '0';
  const g = gcd(Math.abs(k), denom); const n = Math.abs(k) / g, d = denom / g; const s = k < 0 ? '-' : '';
  const num = n === 1 ? '\\pi' : `${n}\\pi`;
  return d === 1 ? `${s}${num}` : `${s}\\frac{${num}}{${d}}`;
}
/** Tick values and TeX labels for one axis. No step: the core's round-number ticks. */
export function axisTicks(lo: number, hi: number, step: TickStep | undefined, auto: (lo: number, hi: number) => number[]): Array<{ v: number; tex: string }> {
  if (step == null) return auto(lo, hi).map((v) => ({ v, tex: String(v) }));
  if (typeof step === 'number') return stepTicks(lo, hi, step).map((v) => ({ v, tex: String(Number(v.toFixed(6))) }));
  const d = PI_DENOM[step]; const unit = Math.PI / d;
  return stepTicks(lo, hi, unit).map((v) => ({ v, tex: piTex(Math.round(v / unit), d) }));
}
