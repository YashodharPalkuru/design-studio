// Input masks for Indian amounts and mobile numbers. Pure functions, no React, no Intl (works on Hermes).
// Shared with React Native (copied by npm run sync:native). The value you store is plain digits; only the display is formatted.

const groupIN = (int) => (int.length > 3 ? int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + int.slice(-3) : int);

/** ₹ amount: '100000.5' -> { display: '1,00,000.5', value: '100000.5' }. Keeps one dot, at most `decimals` decimals, no leading zeros. */
export function maskAmountIN(input, { decimals = 2, maxDigits = 13 } = {}) {
  let s = String(input ?? '').replace(/[^\d.]/g, '');
  const dot = s.indexOf('.');
  let int = dot === -1 ? s : s.slice(0, dot);
  let frac = dot === -1 ? null : s.slice(dot + 1).replace(/\./g, '').slice(0, decimals);
  if (decimals === 0) frac = null;
  int = int.replace(/^0+(?=\d)/, '').slice(0, maxDigits);
  if (int === '' && frac !== null) int = '0';
  const value = int + (frac !== null ? '.' + frac : '');
  return { display: groupIN(int) + (frac !== null ? '.' + frac : ''), value };
}

/** Indian mobile: shows '98765 43210'. A +91 / 91 / 0091 / 0 prefix is dropped only once the whole number is there (12, 14 or
 *  11 digits, and the rest is a mobile: the same rule as parsePhoneIN), so 91234 56789 stays as typed and a pasted
 *  '0091 98765 43210' works. Until then the digits are kept and shown after the prefix ('91 98765 4'), so no typed digit is
 *  dropped or changed silently (a pasted '+91' is always dropped); `value` is then longer than 10 digits and isMobileIN is false. */
export function maskPhoneIN(input) {
  const s = String(input ?? ''); let d = s.replace(/\D/g, '');
  if (/^\s*\(?\+91/.test(s)) d = d.slice(2); // an explicit +91 (pasted) is always the country code
  const p = d.startsWith('00') ? 4 : d.startsWith('91') ? 2 : d.startsWith('0') ? 1 : 0; // length of the prefix being typed, if any
  d = d.slice(0, 10 + p);
  if (d.length === 10 + p && p && (p !== 4 || d.startsWith('0091')) && /^[6-9]/.test(d.slice(p))) d = d.slice(p);
  const five = (x) => (x.length > 5 ? x.slice(0, 5) + ' ' + x.slice(5) : x);
  return { display: d.length > 10 ? d.slice(0, p) + ' ' + five(d.slice(p)) : five(d), value: d };
}
/** Valid Indian mobile number: 10 digits starting 6 to 9. */
export const isMobileIN = (digits) => /^[6-9]\d{9}$/.test(String(digits ?? ''));

/** Caret position in `display` after the first `n` significant characters (digits and the dot). */
export function caretAfter(display, n) {
  if (n <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < display.length; i++) if (/[\d.]/.test(display[i]) && ++seen === n) return i + 1;
  return display.length;
}
/** How many significant characters are before position `pos` in `text`. */
export const significantBefore = (text, pos) => (String(text).slice(0, pos).match(/[\d.]/g) || []).length;
