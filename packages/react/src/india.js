// Indian number, currency, date and phone formatting. No dependencies, no ICU: output is identical in every browser and in Node.
const trim = (s) => s.replace(/\.?0+$/, '');
const fix = (n, d) => { const f = 10 ** d; return Math.round((Math.abs(n) + Number.EPSILON) * f) / f; };

/** Indian digit grouping of an integer string: "1234567" -> "12,34,567". */
export function groupIndian(int) { const t = String(int); return t.length > 3 ? t.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + t.slice(-3) : t; }
/** 1234567.5 -> "12,34,567.5" (lakh grouping). decimals: max fraction digits (default 2, trailing zeros trimmed unless fixed). */
export function formatNumberIN(n, { decimals = 2, fixed = false } = {}) {
  if (!Number.isFinite(n)) return '–';
  const v = fix(n, decimals); const [int, frac = ''] = v.toFixed(decimals).split('.');
  const g = groupIndian(int);
  const f = fixed ? frac : trim('0.' + frac).slice(2);
  return (n < 0 && v !== 0 ? '-' : '') + g + (f ? '.' + f : '');
}
// U+200A hair space after ₹, for display text drawn with an unpatched Space Grotesk (React Native, native apps, video, a
// Google Fonts copy) where ₹ touches the next digit. Not needed with Monodot's self-hosted web fonts. Screen readers ignore it
// and parseINR accepts it.
const RUPEE_GAP = '\u200A';
/** formatINR(1234567.5) -> "₹12,34,567.50". fractionDigits: 2 by default; 0 for whole rupees.
 *  paise: true -> input is integer paise (exact; preferred for money). code: true -> "INR 12,34,567.50".
 *  hairSpace: true -> "₹\u200A12,34,567.50" (see RUPEE_GAP above). */
export function formatINR(n, { fractionDigits = 2, symbol = true, paise = false, code = false, hairSpace = false } = {}) {
  if (!Number.isFinite(n)) return '–';
  const pre = code ? 'INR ' : symbol ? (hairSpace ? '₹' + RUPEE_GAP : '₹') : '';
  let s;
  if (paise) {
    const p = Math.round(n), a = Math.abs(p), r = Math.floor(a / 100), rem = a % 100;
    s = fractionDigits === 0 ? groupIndian(r + (rem >= 50 ? 1 : 0)) : `${groupIndian(r)}.${String(rem).padStart(2, '0')}`;
    if (p < 0 && /[1-9]/.test(s)) s = '-' + s;
  } else s = formatNumberIN(n, { decimals: fractionDigits, fixed: true });
  return s.startsWith('-') ? '-' + pre + s.slice(1) : pre + s;
}
/** Compact for display values and charts: ₹45,000 · ₹12.5 L · ₹1.25 Cr · ₹3.5 L Cr. Always at most 7 characters before the unit. hairSpace: as formatINR. */
export function formatCompactINR(n, { symbol = true, hairSpace = false } = {}) {
  if (!Number.isFinite(n)) return '–';
  const a = Math.abs(n), sign = n < 0 ? '-' : '', cur = symbol ? (hairSpace ? '₹' + RUPEE_GAP : '₹') : '';
  const unit = (v, u) => `${sign}${cur}${trim(fix(v, 2).toFixed(2))} ${u}`;
  if (a >= 1e12) return unit(a / 1e12, 'L Cr');
  if (a >= 1e7) return a >= 1e10 ? `${sign}${cur}${formatNumberIN(a / 1e7, { decimals: 0 })} Cr` : unit(a / 1e7, 'Cr');
  if (a >= 1e5) return unit(a / 1e5, 'L');
  return `${sign}${cur}${formatNumberIN(a, { decimals: 0 })}`;
}
/** parseINR("₹ 12,34,567.50") -> 1234567.5. Returns NaN when it is not a number. */
export function parseINR(s) {
  const t = String(s).replace(/[₹\s]/g, '').replace(/^Rs\.?/i, '').replace(/,/g, '');
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IST = 19800000; // UTC+5:30, no daylight saving
const ist = (d) => new Date(new Date(d).getTime() + IST);
const p2 = (n) => String(n).padStart(2, '0');
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Calendar fields of an instant as seen in IST, or null for an invalid date. */
export function istParts(d) {
  const t = ist(d); if (Number.isNaN(t.getTime())) return null;
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), hour: t.getUTCHours(), minute: t.getUTCMinutes(), second: t.getUTCSeconds(), weekday: t.getUTCDay() };
}
/** "10 Dec 2026" in IST. style: 'medium' (default) | 'long' "10 December 2026" | 'numeric' "10/12/2026" | 'iso' "2026-12-10" | 'weekday' "Thu, 10 Dec 2026". */
export function formatDateIST(d, { style = 'medium' } = {}) {
  const p = istParts(d); if (!p) return '–';
  if (style === 'numeric') return `${p2(p.day)}/${p2(p.month)}/${p.year}`;
  if (style === 'iso') return `${p.year}-${p2(p.month)}-${p2(p.day)}`;
  if (style === 'long') return `${p.day} ${MONTH[p.month - 1]} ${p.year}`;
  return `${style === 'weekday' ? DAY[p.weekday] + ', ' : ''}${p.day} ${MON[p.month - 1]} ${p.year}`;
}
/** "13:45" (24h, default) or "1:45 pm" in IST. seconds: true adds ":ss". */
export function formatTimeIST(d, { hour12 = false, seconds = false } = {}) {
  const p = istParts(d); if (!p) return '–';
  const m = p2(p.minute) + (seconds ? ':' + p2(p.second) : '');
  return hour12 ? `${p.hour % 12 || 12}:${m} ${p.hour < 12 ? 'am' : 'pm'}` : `${p2(p.hour)}:${m}`;
}
/** "10 Dec 2026, 1:45 pm IST". Options pass through to the date and time formatters; zone: false drops "IST". */
export function formatDateTimeIST(d, { style, hour12 = true, seconds, zone = true } = {}) {
  if (!istParts(d)) return '–';
  return `${formatDateIST(d, { style })}, ${formatTimeIST(d, { hour12, seconds })}${zone ? ' IST' : ''}`;
}
/** ISO 8601 with the IST offset: "2026-12-10T18:46:06+05:30". */
export function toISTISOString(d) {
  const p = istParts(d); if (!p) return '';
  return `${p.year}-${p2(p.month)}-${p2(p.day)}T${p2(p.hour)}:${p2(p.minute)}:${p2(p.second)}+05:30`;
}
/** Indian financial year (April-March) in IST: "FY 2026-27"; short: "FY27". */
export function financialYearIST(d, { short = false } = {}) {
  const p = istParts(d); if (!p) return '–';
  const y = p.month >= 4 ? p.year : p.year - 1, e = p2((y + 1) % 100);
  return short ? `FY${e}` : `FY ${y}-${e}`;
}
/** formatPercent(0.1234) -> "12.3%"; sign: true -> "+12.3%" for gains. */
export function formatPercent(ratio, { digits = 1, sign = false } = {}) {
  if (!Number.isFinite(ratio)) return '–';
  const s = formatNumberIN(ratio * 100, { decimals: digits, fixed: true });
  return (sign && Number(s.replace(/,/g, '')) > 0 ? '+' : '') + s + '%';
}

/** Parse an Indian mobile (10 digits, starts 6-9). Accepts +91, 91, 0091, 0 prefixes and spaces, dashes, dots, brackets.
 *  Returns { national, e164 } or null (landlines, toll-free and short codes are out of scope). */
export function parsePhoneIN(s) {
  if (s == null) return null;
  const raw = String(s).trim();
  if (!/^[+\d][\d\s().-]*$/.test(raw)) return null;
  let d = raw.replace(/\D/g, '');
  if (raw.startsWith('+')) { if (!d.startsWith('91')) return null; d = d.slice(2); }
  else if (d.length === 14 && d.startsWith('0091')) d = d.slice(4);
  else if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? { national: d, e164: '+91' + d } : null;
}
export const isValidMobileIN = (s) => parsePhoneIN(s) !== null;
/** "+919876543210" or "9876543210" -> "+91 98765 43210"; international: false -> "98765 43210".
 *  Returns the input unchanged if it is not an Indian mobile, so display never loses data. */
export function formatPhoneIN(s, { international = true } = {}) {
  const p = parsePhoneIN(s);
  if (!p) return s == null ? '' : String(s);
  const n = `${p.national.slice(0, 5)} ${p.national.slice(5)}`;
  return international ? `+91 ${n}` : n;
}
