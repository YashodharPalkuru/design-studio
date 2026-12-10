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

/** Indian mobile: drops a +91 / 91 / 0 prefix, keeps 10 digits, shows '98765 43210'. */
export function maskPhoneIN(input) {
  let d = String(input ?? '').replace(/\D/g, '');
  if (d.length > 10 && d.startsWith('91')) d = d.slice(2);
  else if (d.length > 10 && d.startsWith('0')) d = d.slice(1);
  d = d.slice(0, 10);
  return { display: d.length > 5 ? d.slice(0, 5) + ' ' + d.slice(5) : d, value: d };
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
