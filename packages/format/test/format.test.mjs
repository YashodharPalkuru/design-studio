import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/index.js';

test('groupIndian', () => {
  for (const [i, o] of [['0', '0'], ['999', '999'], ['1000', '1,000'], ['99999', '99,999'], ['100000', '1,00,000'], ['1234567', '12,34,567'], ['123456789', '12,34,56,789'], ['1000000000000', '10,00,00,00,00,000']]) assert.equal(F.groupIndian(i), o);
});

test('formatNumber', () => {
  assert.equal(F.formatNumber(1234567), '12,34,567');
  assert.equal(F.formatNumber(1234567.891, { decimals: 2 }), '12,34,567.89');
  assert.equal(F.formatNumber(-1234.5, { decimals: 1 }), '-1,234.5');
  assert.equal(F.formatNumber(2.5, { decimals: 0 }), '3');
  assert.equal(F.formatNumber(1.005, { decimals: 2 }), '1.01');
  assert.equal(F.formatNumber(12.50, { decimals: 2, trimZeros: true }), '12.5');
  assert.equal(F.formatNumber(NaN), '');
  assert.equal(F.formatNumber(Infinity), '');
});

test('formatINR rupees', () => {
  assert.equal(F.formatINR(1234567.5), '₹12,34,567.50');
  assert.equal(F.formatINR(0), '₹0.00');
  assert.equal(F.formatINR(-0.001), '₹0.00');
  assert.equal(F.formatINR(-1500), '-₹1,500.00');
  assert.equal(F.formatINR(99999.999), '₹1,00,000.00');
  assert.equal(F.formatINR(1234.5, { decimals: 0 }), '₹1,235');
  assert.equal(F.formatINR(1234.5, { symbol: false }), '1,234.50');
  assert.equal(F.formatINR(1234.5, { code: true }), 'INR 1,234.50');
  assert.equal(F.formatINR('12'), '');
});

test('formatINR paise (exact)', () => {
  assert.equal(F.formatINR(123456789, { paise: true }), '₹12,34,567.89');
  assert.equal(F.formatINR(5, { paise: true }), '₹0.05');
  assert.equal(F.formatINR(-250, { paise: true }), '-₹2.50');
  assert.equal(F.formatINR(150, { paise: true, decimals: 0 }), '₹2');
  assert.equal(F.formatINR(149, { paise: true, decimals: 0 }), '₹1');
  // 0.1 + 0.2 style drift cannot happen with paise.
  assert.equal(F.formatINR(10 + 20, { paise: true }), '₹0.30');
});

test('formatCompact', () => {
  const c = F.formatCompact;
  assert.equal(c(0), '0');
  assert.equal(c(999), '999');
  assert.equal(c(999.999), '1K');
  assert.equal(c(1200), '1.2K');
  assert.equal(c(99_500), '99.5K');
  assert.equal(c(1_00_000), '1 L');
  assert.equal(c(2_50_000), '2.5 L');
  assert.equal(c(99_99_999), '1 Cr');
  assert.equal(c(1_25_00_000), '1.25 Cr');
  assert.equal(c(1_23_45_00_00_000), '12,345 Cr');
  assert.equal(c(-2_50_000), '-2.5 L');
  assert.equal(c(1_25_00_000, { currency: true }), '₹1.25 Cr');
  assert.equal(c(1_25_00_000, { long: true }), '1.25 crore');
  assert.equal(c(2_50_000, { long: true }), '2.5 lakh');
  assert.equal(c(1_23_456, { digits: 1 }), '1.2 L');
  assert.equal(c(45_000, { minUnit: 'L' }), '45,000');
  assert.equal(c(12.345), '12.35');
  assert.equal(c(NaN), '');
});

test('formatCompact boundary 99,999', () => {
  // 99,999 / 1000 = 99.999 -> 100.00 at 2 digits -> promoted to the next unit, like 99,99,999 -> 1 Cr.
  assert.equal(F.formatCompact(99_999), '1 L');
  assert.equal(F.formatCompact(99_999, { digits: 3 }), '99.999K');
});

test('formatPercent', () => {
  assert.equal(F.formatPercent(0.1234), '12.3%');
  assert.equal(F.formatPercent(0.1234, { sign: true }), '+12.3%');
  assert.equal(F.formatPercent(-0.05, { sign: true }), '-5.0%');
  assert.equal(F.formatPercent(12.5, { digits: 0 }), '1,250%');
});

// 2026-12-10T13:16:06Z = 18:46:06 IST
const T = Date.UTC(2026, 11, 10, 13, 16, 6);
test('IST dates', () => {
  assert.equal(F.formatDateIST(T), '10 Dec 2026');
  assert.equal(F.formatDateIST(new Date(T), { style: 'long' }), '10 December 2026');
  assert.equal(F.formatDateIST(T, { style: 'numeric' }), '10/12/2026');
  assert.equal(F.formatDateIST(T, { style: 'iso' }), '2026-12-10');
  assert.equal(F.formatDateIST(T, { style: 'weekday' }), 'Thu, 10 Dec 2026');
  assert.equal(F.formatDateIST('2026-12-10T13:16:06Z'), '10 Dec 2026');
  assert.equal(F.formatDateIST('not a date'), '');
});

test('IST crosses the UTC date line', () => {
  // 31 Dec 2026 19:00 UTC = 1 Jan 2027 00:30 IST
  const d = Date.UTC(2026, 11, 31, 19, 0);
  assert.equal(F.formatDateIST(d), '1 Jan 2027');
  assert.equal(F.formatTimeIST(d), '12:30 am');
  // 18:29 UTC = 23:59 IST same day
  assert.equal(F.formatDateTimeIST(Date.UTC(2026, 11, 31, 18, 29)), '31 Dec 2026, 11:59 pm IST');
});

test('IST times', () => {
  assert.equal(F.formatTimeIST(T), '6:46 pm');
  assert.equal(F.formatTimeIST(T, { hour12: false }), '18:46');
  assert.equal(F.formatTimeIST(T, { seconds: true }), '6:46:06 pm');
  assert.equal(F.formatTimeIST(Date.UTC(2026, 0, 1, 6, 30)), '12:00 pm');
  assert.equal(F.formatDateTimeIST(T), '10 Dec 2026, 6:46 pm IST');
  assert.equal(F.formatDateTimeIST(T, { zone: false, hour12: false }), '10 Dec 2026, 18:46');
  assert.equal(F.toISTISOString(T), '2026-12-10T18:46:06+05:30');
  assert.equal(new Date(F.toISTISOString(T)).getTime(), T);
});

test('IST does not depend on the machine time zone', () => {
  // Same instant, any TZ env: helpers read UTC fields only.
  assert.deepEqual(F.istParts(T), { year: 2026, month: 12, day: 10, hour: 18, minute: 46, second: 6, weekday: 4 });
});

test('financial year', () => {
  assert.equal(F.financialYearIST(T), 'FY 2026-27');
  assert.equal(F.financialYearIST(T, { short: true }), 'FY27');
  assert.equal(F.financialYearIST(Date.UTC(2027, 2, 31, 18, 29)), 'FY 2026-27'); // 31 Mar 23:59 IST
  assert.equal(F.financialYearIST(Date.UTC(2027, 2, 31, 18, 30)), 'FY 2027-28'); // 1 Apr 00:00 IST
  assert.equal(F.financialYearIST(Date.UTC(2099, 5, 1), { short: true }), 'FY00');
});

test('phone parse and validate', () => {
  for (const i of ['9876543210', '+91 98765 43210', '+91-98765-43210', '919876543210', '09876543210', '0091 98765 43210', '+91 (98765) 43210', ' 98765.43210 ', 9876543210])
    assert.deepEqual(F.parsePhoneIN(i), { national: '9876543210', e164: '+919876543210' }, String(i));
  for (const i of ['5876543210', '987654321', '98765432101', '+1 9876543210', '022 2345 6789', '1800 123 4567', 'abc', '', null, undefined, '98765x43210'])
    assert.equal(F.parsePhoneIN(i), null, String(i));
  assert.equal(F.isValidMobileIN('6000000000'), true);
});

test('phone format', () => {
  assert.equal(F.formatPhoneIN('9876543210'), '+91 98765 43210');
  assert.equal(F.formatPhoneIN('+919876543210', { international: false }), '98765 43210');
  assert.equal(F.formatPhoneIN(' 022 2345 6789 '), '022 2345 6789');
  assert.equal(F.formatPhoneIN(null), '');
});

test('matches Intl en-IN where the runtime has full ICU', (t) => {
  const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  if (nf.format(1234567) !== '12,34,567') return t.skip('runtime lacks en-IN data');
  const cf = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
  let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 2000; i++) {
    const n = Math.floor(rnd() * 10 ** (1 + Math.floor(rnd() * 14)));
    assert.equal(F.formatNumber(n), nf.format(n), String(n));
    const paise = Math.floor(rnd() * 1e12);
    assert.equal(F.formatINR(paise, { paise: true }), cf.format(paise / 100), String(paise));
  }
});
