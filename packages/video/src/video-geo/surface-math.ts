// Pure helpers for Surface3D (Node-testable): mesh arrays and the orbit camera.
const hex = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);

/** Colour at s in [0, 1] along a list of #rrggbb stops. */
export function rampColor(stops: string[], s: number): number[] {
  const c = stops.map(hex); if (c.length === 1) return c[0];
  const u = Math.max(0, Math.min(1, s)) * (c.length - 1); const i = Math.min(c.length - 2, Math.floor(u)); const f = u - i;
  return c[i].map((v, k) => v + (c[i + 1][k] - v) * f);
}

/** Grid mesh of z = amp * f(x, y): positions, colours by height (scale from the full-height range), indices, wire lines. */
export function surfaceMesh(f: (x: number, y: number) => number, X: [number, number], Y: [number, number], n: number, amp: number, colors: string[]) {
  const z0: number[] = []; let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const v = f(X[0] + ((X[1] - X[0]) * i) / n, Y[0] + ((Y[1] - Y[0]) * j) / n); const z = Number.isFinite(v) ? v : 0;
    z0.push(z); lo = Math.min(lo, z); hi = Math.max(hi, z);
  }
  const pos: number[] = [], col: number[] = [], idx: number[] = [], wire: number[] = [];
  const at = (i: number, j: number) => (i * (n + 1) + j);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const z = z0[at(i, j)];
    pos.push(X[0] + ((X[1] - X[0]) * i) / n, Y[0] + ((Y[1] - Y[0]) * j) / n, z * amp);
    col.push(...rampColor(colors, hi > lo ? (z - lo) / (hi - lo) : 0.5));
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = at(i, j), b = at(i + 1, j); idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const P = (k: number) => [pos[3 * k], pos[3 * k + 1], pos[3 * k + 2] + 0.004];
  const every = Math.max(1, Math.round(n / 20)); // about 20 wire lines a side
  for (let i = 0; i <= n; i += every) for (let j = 0; j < n; j++) wire.push(...P(at(i, j)), ...P(at(i, j + 1)), ...P(at(j, i)), ...P(at(j + 1, i)));
  return { pos, col, idx, wire, zMax: hi * amp, zMin: lo * amp };
}

/** Camera position on a sphere: phi from straight down onto the plane (deg, 0 = above), theta round z (deg). z is up. */
export function orbitPos(phiDeg: number, thetaDeg: number, r: number): [number, number, number] {
  const p = (phiDeg * Math.PI) / 180, th = (thetaDeg * Math.PI) / 180;
  return [r * Math.sin(p) * Math.cos(th), r * Math.sin(p) * Math.sin(th), r * Math.cos(p)];
}
