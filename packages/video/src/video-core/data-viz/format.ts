// Number formatting in en / hi / te. Pure (no React, no Intl): same output in Node, Chrome and the render.
// Grouping: 'indian' = 12,34,567 (lakh/crore), 'western' = 1,234,567. Digits stay Latin in every language (as BigNumber).
// Indian grouping mirrors packages/react/src/india.js (groupIndian, formatCompactINR); test/numbers-maps.test.ts checks parity.
import type { Lang } from '../tokens.ts';

export type NumSystem = 'indian' | 'western';
/** ISO 4217 code. Symbols below for the common ones; any other code prints as "CHF 12". */
export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY' | (string & {});
export type UnitStyle = 'short' | 'long';
/** Compact unit key. '' = no unit (number shown in full). */
export type UnitKey = '' | 'thousand' | 'lakh' | 'crore' | 'lakhCrore' | 'million' | 'billion' | 'trillion';

export type FormatOpts = {
  lang?: Lang;
  currency?: Currency;
  /** Default: INR → indian, USD → western, else en → western, hi/te → indian. */
  system?: NumSystem;
  /** true = short in en ('12.5 L', '4.2B'), long in hi/te ('12.5 लाख'). */
  compact?: boolean | UnitStyle;
  /** Fraction digits. Full numbers: default 0. Compact: default up to 2, trailing zeros trimmed. */
  decimals?: number;
  /** Keep trailing zeros (counters: stops the width jumping while counting). */
  fixed?: boolean;
  /** Force this compact unit (counters lock to the final value's unit). */
  unit?: UnitKey;
  /** '+' on positive numbers (deltas). */
  sign?: boolean;
  /** U+200A after ₹ for fonts whose ₹ touches the next digit. Not needed with the bundled, patched Space Grotesk. */
  hairSpace?: boolean;
};

export type Formatted = { text: string; sign: string; currency: string; number: string; unit: string; unitKey: UnitKey };

export const CURRENCY_SYMBOL: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', CNY: '¥', AUD: 'A$', CAD: 'C$', SGD: 'S$', HKD: 'HK$', NZD: 'NZ$' };
export const currencySymbol = (code: string) => CURRENCY_SYMBOL[code] ?? `${code} `;
/** Languages that group digits the Indian way (12,34,567) by default. Others group in threes. */
export const INDIAN_GROUPING_LANGS = new Set(['hi', 'te', 'mr', 'gu', 'bn', 'ta', 'kn', 'ml', 'pa', 'or']);
const MINUS = '−';
const STEPS: Record<NumSystem, Array<[UnitKey, number]>> = {
  indian: [['lakhCrore', 1e12], ['crore', 1e7], ['lakh', 1e5]],
  western: [['trillion', 1e12], ['billion', 1e9], ['million', 1e6], ['thousand', 1e3]],
};
/** Below this, compact numbers are shown in full (4,500 reads better than 4.5K). */
const FULL_BELOW: Record<NumSystem, number> = { indian: 1e5, western: 1e4 };
export const UNIT_VALUE: Record<Exclude<UnitKey, ''>, number> = { thousand: 1e3, lakh: 1e5, crore: 1e7, lakhCrore: 1e12, million: 1e6, billion: 1e9, trillion: 1e12 };

/** Unit words. one = form used when the number is exactly 1 (Telugu inflects; Hindi does not). hi/te need native review. */
const WORDS: Record<string, Record<Exclude<UnitKey, ''>, { short?: string; long: string; one?: string }>> = {
  en: {
    thousand: { short: 'K', long: 'thousand' }, million: { short: 'M', long: 'million' }, billion: { short: 'B', long: 'billion' }, trillion: { short: 'T', long: 'trillion' },
    lakh: { short: 'L', long: 'lakh' }, crore: { short: 'Cr', long: 'crore' }, lakhCrore: { short: 'L Cr', long: 'lakh crore' },
  },
  hi: {
    thousand: { long: 'हज़ार' }, million: { long: 'मिलियन' }, billion: { long: 'बिलियन' }, trillion: { long: 'ट्रिलियन' },
    lakh: { long: 'लाख' }, crore: { long: 'करोड़' }, lakhCrore: { long: 'लाख करोड़' },
  },
  te: {
    thousand: { long: 'వేలు', one: 'వెయ్యి' }, million: { long: 'మిలియన్లు', one: 'మిలియన్' }, billion: { long: 'బిలియన్లు', one: 'బిలియన్' }, trillion: { long: 'ట్రిలియన్లు', one: 'ట్రిలియన్' },
    lakh: { long: 'లక్షలు', one: 'లక్ష' }, crore: { long: 'కోట్లు', one: 'కోటి' }, lakhCrore: { long: 'లక్షల కోట్లు', one: 'లక్ష కోట్లు' },
  },
};

export function defaultSystem(lang: Lang = 'en', currency?: Currency): NumSystem {
  if (currency === 'INR') return 'indian';
  if (currency) return 'western';
  return INDIAN_GROUPING_LANGS.has(lang) ? 'indian' : 'western';
}

/** "1234567" → "12,34,567" (indian) or "1,234,567" (western). Integer digit strings only. */
export function group(int: string, system: NumSystem): string {
  if (system === 'western') return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return int.length > 3 ? int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + int.slice(-3) : int;
}

const round = (n: number, d: number) => { const f = 10 ** d; return Math.round((n + Number.EPSILON) * f) / f; };

/** Digits of |n| with grouping and `decimals` fraction digits. */
function digits(a: number, system: NumSystem, decimals: number, fixed: boolean): string {
  const [int, frac = ''] = round(a, decimals).toFixed(decimals).split('.');
  const f = fixed ? frac : frac.replace(/0+$/, '');
  return group(int, system) + (f ? '.' + f : '');
}

/** Compact unit a value would use (for locking a counter to its final unit). */
export function unitFor(n: number, opts: FormatOpts = {}): UnitKey {
  const system = opts.system ?? defaultSystem(opts.lang, opts.currency);
  const a = Math.abs(n);
  if (!opts.compact || a < FULL_BELOW[system]) return '';
  for (const [k, v] of STEPS[system]) if (a >= v) return k;
  return '';
}

/** Auto decimals for a compact number: 3 significant figures, at most 2 decimals (12.5 L, 1.25 Cr, 345 Cr). */
export function autoDecimals(scaled: number) { const a = Math.abs(scaled); return a >= 100 ? 0 : a >= 10 ? 1 : 2; }

export function formatParts(n: number, opts: FormatOpts = {}): Formatted {
  const lang = opts.lang ?? 'en';
  if (!Number.isFinite(n)) return { text: '–', sign: '', currency: '', number: '–', unit: '', unitKey: '' };
  const system = opts.system ?? defaultSystem(lang, opts.currency);
  const unitKey = opts.unit ?? unitFor(n, { ...opts, lang, system });
  const scaled = unitKey ? n / UNIT_VALUE[unitKey] : n;
  const decimals = opts.decimals ?? (unitKey ? autoDecimals(scaled) : 0);
  // A lakh-crore count can exceed 1,000 (e.g. 2,500 lakh crore): its multiplier is grouped like any number.
  const num = digits(Math.abs(scaled), system, decimals, opts.fixed ?? false);
  const isZero = Number(num.replace(/,/g, '')) === 0;
  const sign = n < 0 && !isZero ? MINUS : opts.sign && n > 0 && !isZero ? '+' : '';
  const currency = opts.currency ? currencySymbol(opts.currency) + (opts.hairSpace && opts.currency === 'INR' ? ' ' : '') : '';
  let unit = '';
  if (unitKey) {
    const w = (WORDS[lang] ?? WORDS.en)[unitKey];
    const style: UnitStyle = opts.compact === 'long' || opts.compact === 'short' ? opts.compact : lang === 'en' ? 'short' : 'long';
    unit = style === 'short' && w.short ? w.short : num === '1' && w.one ? w.one : w.long;
  }
  const tight = unit && lang === 'en' && /^[KMBT]$/.test(unit); // 4.2B, 12K; 12.5 L / 1.2 lakh keep a space
  const text = `${sign}${currency}${num}${unit ? (tight ? '' : ' ') + unit : ''}`;
  return { text, sign, currency, number: num, unit: unit ? (tight ? '' : ' ') + unit : '', unitKey };
}

export const formatNumber = (n: number, opts: FormatOpts = {}) => formatParts(n, opts).text;

/** Spoken-friendly words for narration and claims sheets: 12500000 → "1.25 crore" (en, indian), "12.5 million" (en, western). */
export const sayNumber = (n: number, opts: FormatOpts = {}) => formatNumber(n, { ...opts, compact: 'long' });
