// Indian number, currency, date and phone formatting. No dependencies, no ICU: output is identical in every browser and in Node.
const trim = (s) => s.replace(/\.?0+$/, '');
const fix = (n, d) => { const f = 10 ** d; return Math.round((Math.abs(n) + Number.EPSILON) * f) / f; };

/** 1234567.5 -> "12,34,567.5" (lakh grouping). decimals: max fraction digits (default 2, trailing zeros trimmed unless fixed). */
export function formatNumberIN(n, { decimals = 2, fixed = false } = {}) {
  if (!Number.isFinite(n)) return '–';
  const v = fix(n, decimals); const [int, frac = ''] = v.toFixed(decimals).split('.');
  const g = int.length > 3 ? int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + int.slice(-3) : int;
  const f = fixed ? frac : trim('0.' + frac).slice(2);
  return (n < 0 && v !== 0 ? '-' : '') + g + (f ? '.' + f : '');
}
/** formatINR(1234567.5) -> "₹12,34,567.50". fractionDigits: 2 by default; 0 for whole rupees. */
export function formatINR(n, { fractionDigits = 2, symbol = true } = {}) {
  if (!Number.isFinite(n)) return '–';
  const s = formatNumberIN(n, { decimals: fractionDigits, fixed: true });
  return s.startsWith('-') ? '-' + (symbol ? '₹' : '') + s.slice(1) : (symbol ? '₹' : '') + s;
}
/** Compact for dot-matrix values and charts: ₹45,000 · ₹12.5 L · ₹1.25 Cr · ₹3.5 L Cr. Always at most 7 characters before the unit. */
export function formatCompactINR(n, { symbol = true } = {}) {
  if (!Number.isFinite(n)) return '–';
  const a = Math.abs(n), sign = n < 0 ? '-' : '', cur = symbol ? '₹' : '';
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
/** "10 Dec 2026" in IST. */
export function formatDateIST(d) { const t = ist(d); return `${t.getUTCDate()} ${MON[t.getUTCMonth()]} ${t.getUTCFullYear()}`; }
/** "13:45" (24h, default) or "1:45 pm" in IST. */
export function formatTimeIST(d, { hour12 = false } = {}) {
  const t = ist(d), h = t.getUTCHours(), m = p2(t.getUTCMinutes());
  return hour12 ? `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}` : `${p2(h)}:${m}`;
}
/** "10 Dec 2026, 1:45 pm IST" */
export function formatDateTimeIST(d, opts = { hour12: true }) { return `${formatDateIST(d)}, ${formatTimeIST(d, opts)} IST`; }
/** "+919876543210" or "9876543210" -> "+91 98765 43210". Returns the input unchanged if it is not a 10-digit Indian mobile. */
export function formatPhoneIN(s) {
  const d = String(s).replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(d) ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : String(s);
}
