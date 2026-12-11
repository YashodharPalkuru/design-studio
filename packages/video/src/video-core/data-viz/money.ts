// Money and unit-conversion text for UnitConvert. Pure (no React), so Node tests import it.
import type { Lang } from '../tokens.ts';
import { CURRENCY_SYMBOL, currencySymbol, formatParts, type Currency } from './format.ts';
import { UNITS, convert, rateOf, sigDecimals, unitLabel } from './units.ts';

/** Money rate: `value` units of the other currency per 1 `base` (default USD), with its date and source. */
export type Rate = { value: number; asOf: string; source?: string; base?: Currency };
export const isMoney = (u: string): u is Currency => u in CURRENCY_SYMBOL || (/^[A-Z]{3}$/.test(u) && !(u in UNITS));
/** Currency uses `rate` (other currency per 1 `rate.base`, default USD, with its date). Everything else uses units.ts. */
export function convertValue(value: number, from: string, to: string, rate?: { value: number; base?: Currency }) {
  if (isMoney(from) || isMoney(to)) {
    if (from === to) return value;
    if (!(isMoney(from) && isMoney(to))) throw new Error(`Cannot convert ${from} to ${to}`);
    if (!rate) throw new Error(`Currency conversion needs rate (${to} per 1 ${from}) with its date`);
    const base = rate.base ?? 'USD';
    if (from === base) return value * rate.value;
    if (to === base) return value / rate.value;
    throw new Error(`rate is per 1 ${base}; cannot convert ${from} to ${to}`);
  }
  return convert(value, from, to);
}

/** "1 mi = 1.609 km" / "$1 = ₹92.74 · 10 Dec 2026 · Wise". Temperature gets its formula instead. */
export function rateLine(from: string, to: string, lang: Lang, rate?: Rate) {
  if (isMoney(from) || isMoney(to)) {
    if (!rate) return '';
    const base = rate.base ?? 'USD'; const quote = from === base ? to : from;
    return [`${currencySymbol(base)}1 = ${formatParts(rate.value, { lang, currency: quote, decimals: 2 }).text}`, rate.asOf, rate.source].filter(Boolean).join(' · ');
  }
  if (from === 'C' && to === 'F') return '°F = °C × 9/5 + 32';
  if (from === 'F' && to === 'C') return '°C = (°F − 32) × 5/9';
  const r = rateOf(from, to);
  if (r == null) return '';
  return `1 ${unitLabel(from).replace(/s$/, '')} = ${formatParts(r, { lang, decimals: Math.min(sigDecimals(r), 6) }).text} ${unitLabel(to)}`;
}
