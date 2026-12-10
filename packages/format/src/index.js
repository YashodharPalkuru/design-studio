// India-first formatting helpers. Pure functions, no dependencies, no Intl:
// output is identical in Node, browsers and React Native (Hermes ships without full ICU).

const MINUS = '-';
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);

// Round half away from zero at `d` decimals, avoiding most binary drift (1.005 -> 1.01).
const roundTo = (n, d) => { const f = 10 ** d; return Math.sign(n) * Math.round(Number((Math.abs(n) * f).toPrecision(15))) / f; };

/** Group an integer string the Indian way: last 3 digits, then pairs. "1234567" -> "12,34,567". */
export function groupIndian(digits) {
  const s = String(digits);
  if (s.length <= 3) return s;
  const head = s.slice(0, -3), tail = s.slice(-3);
  return head.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + tail;
}

/** Plain number with lakh/crore grouping. formatNumber(1234567.8, { decimals: 1 }) -> "12,34,567.8" */
export function formatNumber(n, { decimals = 0, trimZeros = false } = {}) {
  if (!isNum(n)) return '';
  const r = roundTo(n, decimals);
  let [int, frac = ''] = Math.abs(r).toFixed(decimals).split('.');
  if (trimZeros) frac = frac.replace(/0+$/, '');
  const sign = r < 0 ? MINUS : '';
  return sign + groupIndian(int) + (frac ? '.' + frac : '');
}

/**
 * Indian rupees. formatINR(1234567.5) -> "₹12,34,567.50".
 * opts.paise: input is integer paise (exact, preferred for money). opts.decimals: 0 or 2 (default 2).
 * opts.symbol: false -> "12,34,567.50". opts.code: true -> "INR 12,34,567.50".
 */
export function formatINR(amount, { paise = false, decimals = 2, symbol = true, code = false } = {}) {
  if (!isNum(amount)) return '';
  let neg, int, frac;
  if (paise) {
    const p = Math.round(amount);
    neg = p < 0;
    const a = Math.abs(p);
    const rupees = Math.floor(a / 100), rem = a % 100;
    if (decimals === 0) { int = String(rupees + (rem >= 50 ? 1 : 0)); frac = ''; }
    else { int = String(rupees); frac = String(rem).padStart(2, '0'); }
  } else {
    const r = roundTo(amount, decimals);
    neg = r < 0;
    [int, frac = ''] = Math.abs(r).toFixed(decimals).split('.');
  }
  if (int === '0' && !/[1-9]/.test(frac)) neg = false;
  const prefix = code ? 'INR ' : symbol ? '₹' : '';
  return (neg ? MINUS : '') + prefix + groupIndian(int) + (frac ? '.' + frac : '');
}

const UNITS = [
  { v: 1e7, short: 'Cr', long: 'crore' },
  { v: 1e5, short: 'L', long: 'lakh' },
  { v: 1e3, short: 'K', long: 'thousand' },
];

/**
 * Compact Indian number. formatCompact(12500000) -> "1.25 Cr"; 250000 -> "2.5 L"; 1200 -> "1.2K".
 * opts.digits: max decimals (default 2, trailing zeros dropped). opts.long: "1.25 crore".
 * opts.currency: prefix "₹". Above 1,000 Cr stays in crore with grouping: "12,345 Cr".
 * opts.minUnit: smallest unit to compact to: 'K' (default) | 'L' | 'Cr'.
 */
export function formatCompact(n, { digits = 2, long = false, currency = false, minUnit = 'K' } = {}) {
  if (!isNum(n)) return '';
  const abs = Math.abs(n);
  const sign = n < 0 ? MINUS : '';
  const cur = currency ? '₹' : '';
  const floor = UNITS.find((u) => u.short === minUnit)?.v ?? 1e3;
  for (let i = 0; i < UNITS.length; i++) {
    const u = UNITS[i];
    if (u.v < floor || abs < u.v) continue;
    let q = roundTo(abs / u.v, digits);
    let unit = u;
    // Rounding can reach the next unit: 99,99,999 -> 100 L -> 1 Cr.
    const up = UNITS[i - 1];
    if (up && q * u.v >= up.v) { unit = up; q = roundTo(abs / up.v, digits); }
    const num = formatNumber(q, { decimals: digits, trimZeros: true });
    const label = long ? ' ' + unit.long : unit.short === 'K' ? 'K' : ' ' + unit.short;
    return sign + cur + num + label;
  }
  // Below the floor: plain grouping. Rounding up to the floor ("999.999" -> "1K") is handled.
  const q = roundTo(abs, digits);
  if (q >= floor && floor >= 1e3) return formatCompact(Math.sign(n) * q, { digits, long, currency, minUnit });
  return sign + cur + formatNumber(q, { decimals: digits, trimZeros: true });
}

/** Percent from a ratio. formatPercent(0.1234) -> "12.3%". opts.sign: "+12.3%" for gains. */
export function formatPercent(ratio, { digits = 1, sign = false } = {}) {
  if (!isNum(ratio)) return '';
  const v = roundTo(ratio * 100, digits);
  const s = formatNumber(v, { decimals: digits });
  return (sign && v > 0 ? '+' : '') + s + '%';
}

// ---------- IST dates and times ----------
// IST is UTC+05:30 with no daylight saving, so we shift and read UTC fields: no Intl/ICU needed.
const IST_OFFSET_MIN = 330;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n, w = 2) => String(n).padStart(w, '0');

const toDate = (d) => (d instanceof Date ? d : new Date(d));
/** Calendar fields of an instant, as seen in IST. */
export function istParts(input) {
  const d = toDate(input);
  if (Number.isNaN(d.getTime())) return null;
  const s = new Date(d.getTime() + IST_OFFSET_MIN * 60000);
  return { year: s.getUTCFullYear(), month: s.getUTCMonth() + 1, day: s.getUTCDate(), hour: s.getUTCHours(), minute: s.getUTCMinutes(), second: s.getUTCSeconds(), weekday: s.getUTCDay() };
}

/**
 * Date in IST. styles: 'medium' "10 Dec 2026" (default) | 'long' "10 December 2026" |
 * 'numeric' "10/12/2026" (DD/MM/YYYY) | 'iso' "2026-12-10" | 'weekday' "Thu, 10 Dec 2026".
 */
export function formatDateIST(input, { style = 'medium' } = {}) {
  const p = istParts(input);
  if (!p) return '';
  switch (style) {
    case 'numeric': return `${pad(p.day)}/${pad(p.month)}/${p.year}`;
    case 'iso': return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
    case 'long': return `${p.day} ${MONTHS_LONG[p.month - 1]} ${p.year}`;
    case 'weekday': return `${DAYS[p.weekday]}, ${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
    default: return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
  }
}

/** Time in IST. "6:46 pm" (default, 12-hour) | { hour12: false } "18:46" | { seconds: true } adds :ss. */
export function formatTimeIST(input, { hour12 = true, seconds = false } = {}) {
  const p = istParts(input);
  if (!p) return '';
  const sec = seconds ? ':' + pad(p.second) : '';
  if (!hour12) return `${pad(p.hour)}:${pad(p.minute)}${sec}`;
  const h = p.hour % 12 || 12;
  return `${h}:${pad(p.minute)}${sec} ${p.hour < 12 ? 'am' : 'pm'}`;
}

/** "10 Dec 2026, 6:46 pm IST". opts: date style, hour12, seconds, zone (default true). */
export function formatDateTimeIST(input, { style = 'medium', hour12 = true, seconds = false, zone = true } = {}) {
  const date = formatDateIST(input, { style });
  if (!date) return '';
  return `${date}, ${formatTimeIST(input, { hour12, seconds })}${zone ? ' IST' : ''}`;
}

/** ISO 8601 with the IST offset: "2026-12-10T18:46:06+05:30". */
export function toISTISOString(input) {
  const p = istParts(input);
  if (!p) return '';
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}+05:30`;
}

/** Indian financial year (April-March) of an instant in IST: "FY 2026-27". opts.short: "FY27". */
export function financialYearIST(input, { short = false } = {}) {
  const p = istParts(input);
  if (!p) return '';
  const start = p.month >= 4 ? p.year : p.year - 1;
  return short ? `FY${pad((start + 1) % 100)}` : `FY ${start}-${pad((start + 1) % 100)}`;
}

// ---------- Indian phone numbers ----------
/**
 * Parse an Indian mobile number. Accepts +91, 91, 0091 or 0 prefixes, spaces, dashes, dots, brackets.
 * Valid = 10 digits starting 6-9 (TRAI mobile series). Returns null for anything else (landlines,
 * toll-free, short codes: their formats vary by STD code and are out of scope).
 */
export function parsePhoneIN(input) {
  if (input == null) return null;
  const raw = String(input).trim();
  if (!/^[+\d][\d\s().-]*$/.test(raw)) return null;
  let d = raw.replace(/\D/g, '');
  if (raw.startsWith('+')) { if (!d.startsWith('91')) return null; d = d.slice(2); }
  else if (d.length === 14 && d.startsWith('0091')) d = d.slice(4);
  else if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (!/^[6-9]\d{9}$/.test(d)) return null;
  return { national: d, e164: '+91' + d };
}

export const isValidMobileIN = (input) => parsePhoneIN(input) !== null;

/**
 * "+91 98765 43210" (default) | { international: false } "98765 43210".
 * Returns the input unchanged (trimmed) when it is not a valid Indian mobile, so display never loses data.
 */
export function formatPhoneIN(input, { international = true } = {}) {
  const p = parsePhoneIN(input);
  if (!p) return input == null ? '' : String(input).trim();
  const n = `${p.national.slice(0, 5)} ${p.national.slice(5)}`;
  return international ? `+91 ${n}` : n;
}
