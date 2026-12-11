// Pure camera maths (Node-testable).
import { lerp, smooth, span } from './rate.ts';

export type CamState = { x: number; y: number; zoom: number };

/** Pure: camera state at frame f given resolved key start frames and durations. First key = initial view. */
export function cameraAt(f: number, keys: Array<{ start: number; dur: number; x: number; y: number; zoom: number }>): CamState {
  let s: CamState = { x: keys[0].x, y: keys[0].y, zoom: keys[0].zoom };
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]; const p = span(f, k.start, k.dur, smooth);
    if (p <= 0) break;
    // Zoom interpolates in log space so a 1x -> 4x push feels even.
    s = { x: lerp(s.x, k.x, p), y: lerp(s.y, k.y, p), zoom: Math.exp(lerp(Math.log(s.zoom), Math.log(k.zoom), p)) };
  }
  return s;
}
