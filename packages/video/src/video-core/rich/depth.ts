// Pure maths for the parallax camera and the charts (no React, so Node tests can check them).

export const CAMERA_MOVES = ['push', 'pull', 'left', 'right', 'up', 'down'] as const;
export type CameraMove = (typeof CAMERA_MOVES)[number];

/**
 * Where one layer sits at camera progress p (0..1). depth 0 = far background (barely moves), 1 = nearest foreground
 * (moves most). `amount` is the nearest layer's travel as a fraction of the frame (pan) or its extra scale (push).
 * Far layers still move a little (15% of the travel), otherwise the picture looks pinned to the glass.
 */
export function parallaxLayer(depth: number, p: number, move: CameraMove = 'push', amount = 0.08) {
  const d = 0.15 + 0.85 * Math.min(1, Math.max(0, depth)); const k = (p - 0.5) * 2; // -1..1 around the scene's middle
  switch (move) {
    case 'push': return { tx: 0, ty: 0, scale: 1 + amount * d * p + amount * 0.15 };
    case 'pull': return { tx: 0, ty: 0, scale: 1 + amount * d * (1 - p) + amount * 0.15 };
    case 'left': return { tx: (amount * d * k) / 2, ty: 0, scale: 1 + amount };
    case 'right': return { tx: (-amount * d * k) / 2, ty: 0, scale: 1 + amount };
    case 'up': return { tx: 0, ty: (amount * d * k) / 2, scale: 1 + amount };
    case 'down': return { tx: 0, ty: (-amount * d * k) / 2, scale: 1 + amount };
  }
}
/** Far layers go slightly soft, like a lens: blur in 1080-reference px. */
export const depthBlur = (depth: number, max = 3) => Math.max(0, (0.35 - depth) / 0.35) * max;

/** Round axis ticks covering [min, max] (about `count` of them). */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (!(max > min)) return [min];
  const raw = (max - min) / count; const mag = 10 ** Math.floor(Math.log10(raw)); const n = raw / mag;
  const step = (n >= 7 ? 10 : n >= 3.5 ? 5 : n >= 1.5 ? 2 : 1) * mag; const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

/** Chart points -> pixel points inside a w x h plot (y up). Domain padded to the ticks so the line never touches the frame. */
export function plotPoints(values: Array<{ x: number; y: number }>, w: number, h: number, yFrom?: number) {
  const xs = values.map((v) => v.x), ys = values.map((v) => v.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs); const lo = yFrom ?? Math.min(0, Math.min(...ys)); const ticks = niceTicks(lo, Math.max(...ys));
  const y0 = Math.min(lo, ticks[0]), y1 = Math.max(Math.max(...ys), ticks[ticks.length - 1]);
  const sx = (x: number) => (x1 === x0 ? w / 2 : ((x - x0) / (x1 - x0)) * w), sy = (y: number) => h - ((y - y0) / (y1 - y0 || 1)) * h;
  return { pts: values.map((v) => [sx(v.x), sy(v.y)] as [number, number]), ticks: ticks.map((t) => ({ value: t, y: sy(t) })), sx, sy };
}

/** Pictogram grid: `total` icons in rows of `perRow`; returns each icon's cell and whether it is in the counted share. */
export function pictogramCells(total: number, filled: number, perRow = 10) {
  return Array.from({ length: total }, (_, i) => ({ col: i % perRow, row: Math.floor(i / perRow), on: i < filled }));
}
