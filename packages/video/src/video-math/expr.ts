// Formulas typed as text in the storyboard ("2*x + 3", "sin(x)/x", "x^2") -> functions of x, via mathjs (Apache-2.0).
import { compile } from 'mathjs';

const cache = new Map<string, (x: number) => number>();
/** f(x) from an expression in x. Throws on a syntax error (schema validation catches it first). */
export function fnOf(expr: string): (x: number) => number {
  const hit = cache.get(expr); if (hit) return hit;
  const code = compile(expr);
  const f = (x: number) => { const v = code.evaluate({ x }); return typeof v === 'number' ? v : NaN; };
  cache.set(expr, f); return f;
}
/** Error message if the expression doesn't parse or doesn't give a number at x = 0.5, else null. */
export function checkExpr(expr: string): string | null {
  try { const v = compile(expr).evaluate({ x: 0.5 }); return typeof v === 'number' ? null : `"${expr}" does not give a number`; } catch (e) { return `"${expr}": ${(e as Error).message}`; }
}
/** Readout text: {x} / {y} replaced with the value (integers plain, else `decimals` places). */
export function fillReadout(tpl: string, vals: { x: number; y: number }, decimals = 2) {
  const f = (v: number) => { const r = Number(v.toFixed(decimals)); return Number.isInteger(r) ? String(r) : r.toFixed(decimals); };
  return tpl.replace(/\{x\}/g, f(vals.x)).replace(/\{y\}/g, f(vals.y));
}

const cache2 = new Map<string, (x: number, y: number) => number>();
/** f(x, y) from an expression in x and y ("x + sin(y)", "x*y/4"). */
export function fn2Of(expr: string): (x: number, y: number) => number {
  const hit = cache2.get(expr); if (hit) return hit;
  const code = compile(expr);
  const f = (x: number, y: number) => { const v = code.evaluate({ x, y }); return typeof v === 'number' ? v : NaN; };
  cache2.set(expr, f); return f;
}
/** Error message if an expression in x and y doesn't parse or doesn't give a number at (0.5, 0.5), else null. */
export function checkExpr2(expr: string): string | null {
  try { const v = compile(expr).evaluate({ x: 0.5, y: 0.5 }); return typeof v === 'number' ? null : `"${expr}" does not give a number`; } catch (e) { return `"${expr}": ${(e as Error).message}`; }
}
