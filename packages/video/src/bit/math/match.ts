// Pairs glyphs of two formulas for a step transform: same glyph key -> move; leftovers fade out / in.
// Pure, so tests can pin the pairing. Within one key, glyphs pair in reading order (left to right, top to bottom).
import type { Glyph } from './tex.ts';

export type Pairing = { pairs: Array<[number, number]>; out: number[]; in: number[] };

const reading = (g: Glyph[]) => (a: number, b: number) => (Math.abs(g[a].cx - g[b].cx) > 1 ? g[a].cx - g[b].cx : g[a].cy - g[b].cy);

/**
 * @param hints extra key equivalences, e.g. { '2B': '2212' } lets '+' turn into '−' instead of fading.
 */
export function matchGlyphs(a: Glyph[], b: Glyph[], hints: Record<string, string> = {}): Pairing {
  const norm = (k: string) => hints[k] ?? k;
  const byKey = (g: Glyph[]) => {
    const m = new Map<string, number[]>();
    g.forEach((x, i) => { const k = norm(x.key); (m.get(k) ?? m.set(k, []).get(k)!).push(i); });
    for (const v of m.values()) v.sort(reading(g));
    return m;
  };
  const A = byKey(a), B = byKey(b);
  const pairs: Array<[number, number]> = []; const out: number[] = []; const inn: number[] = [];
  for (const [k, ia] of A) {
    const ib = B.get(k) ?? [];
    const n = Math.min(ia.length, ib.length);
    for (let i = 0; i < n; i++) pairs.push([ia[i], ib[i]]);
    out.push(...ia.slice(n));
  }
  for (const [k, ib] of B) { const na = A.get(k)?.length ?? 0; inn.push(...ib.slice(na)); }
  return { pairs, out: out.sort((x, y) => x - y), in: inn.sort((x, y) => x - y) };
}
