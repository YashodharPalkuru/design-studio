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
