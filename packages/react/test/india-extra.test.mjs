// Edge cases for india.js and chart.js. Runs twice in CI: host time zone and America/New_York.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/india.js';
import * as C from '../src/chart.js';

test('groupIndian', () => {
  for (const [i, o] of [['0', '0'], ['999', '999'], ['1000', '1,000'], ['100000', '1,00,000'], ['123456789', '12,34,56,789'], ['1000000000000', '10,00,00,00,00,000']]) assert.equal(F.groupIndian(i), o);
});

test('formatNumberIN rounding and edges', () => {
  assert.equal(F.formatNumberIN(1.005, { decimals: 2, fixed: true }), '1.01');
  assert.equal(F.formatNumberIN(Infinity), '–');
  assert.equal(F.formatNumberIN(99999.999, { decimals: 2, fixed: true }), '1,00,000.00');
});

test('formatINR paise (exact) and code', () => {
  assert.equal(F.formatINR(123456789, { paise: true }), '₹12,34,567.89');
  assert.equal(F.formatINR(5, { paise: true }), '₹0.05');
  assert.equal(F.formatINR(-250, { paise: true }), '-₹2.50');
  assert.equal(F.formatINR(-0.4, { paise: true }), '₹0.00');
  assert.equal(F.formatINR(150, { paise: true, fractionDigits: 0 }), '₹2');
  assert.equal(F.formatINR(149, { paise: true, fractionDigits: 0 }), '₹1');
  assert.equal(F.formatINR(1234.5, { code: true }), 'INR 1,234.50');
  assert.equal(F.formatINR(-1234.5, { code: true }), '-INR 1,234.50');
});

test('formatPercent', () => {
  assert.equal(F.formatPercent(0.1234), '12.3%');
  assert.equal(F.formatPercent(0.1234, { sign: true }), '+12.3%');
  assert.equal(F.formatPercent(-0.05, { sign: true }), '-5.0%');
  assert.equal(F.formatPercent(0, { sign: true }), '0.0%');
  assert.equal(F.formatPercent(12.5, { digits: 0 }), '1,250%');
});

const T = Date.UTC(2026, 11, 10, 13, 16, 6); // 18:46:06 IST
test('IST date styles, time, ISO', () => {
  assert.equal(F.formatDateIST(T, { style: 'long' }), '10 December 2026');
  assert.equal(F.formatDateIST(T, { style: 'numeric' }), '10/12/2026');
  assert.equal(F.formatDateIST(T, { style: 'iso' }), '2026-12-10');
  assert.equal(F.formatDateIST(T, { style: 'weekday' }), 'Thu, 10 Dec 2026');
  assert.equal(F.formatDateIST('not a date'), '–');
  assert.equal(F.formatTimeIST(T, { seconds: true }), '18:46:06');
  assert.equal(F.formatDateTimeIST(T, { zone: false, hour12: false }), '10 Dec 2026, 18:46');
  assert.equal(F.formatDateTimeIST(Date.UTC(2026, 11, 31, 18, 29)), '31 Dec 2026, 11:59 pm IST');
  assert.equal(F.toISTISOString(T), '2026-12-10T18:46:06+05:30');
  assert.equal(new Date(F.toISTISOString(T)).getTime(), T);
  assert.deepEqual(F.istParts(T), { year: 2026, month: 12, day: 10, hour: 18, minute: 46, second: 6, weekday: 4 });
});

test('financial year', () => {
  assert.equal(F.financialYearIST(T), 'FY 2026-27');
  assert.equal(F.financialYearIST(T, { short: true }), 'FY27');
  assert.equal(F.financialYearIST(Date.UTC(2027, 2, 31, 18, 29)), 'FY 2026-27');
  assert.equal(F.financialYearIST(Date.UTC(2027, 2, 31, 18, 30)), 'FY 2027-28');
  assert.equal(F.financialYearIST(Date.UTC(2099, 5, 1), { short: true }), 'FY00');
});

test('phones', () => {
  for (const i of ['9876543210', '+91 98765 43210', '+91-98765-43210', '919876543210', '09876543210', '0091 98765 43210', '+91 (98765) 43210', ' 98765.43210 ', 9876543210])
    assert.deepEqual(F.parsePhoneIN(i), { national: '9876543210', e164: '+919876543210' }, String(i));
  for (const i of ['5876543210', '987654321', '98765432101', '+1 9876543210', '022 2345 6789', '1800 123 4567', 'abc', '', null, undefined, '98765x43210'])
    assert.equal(F.parsePhoneIN(i), null, String(i));
  assert.equal(F.isValidMobileIN('6000000000'), true);
  assert.equal(F.formatPhoneIN('+919876543210', { international: false }), '98765 43210');
  assert.equal(F.formatPhoneIN('0091 98765 43210'), '+91 98765 43210');
  assert.equal(F.formatPhoneIN(null), '');
});

test('matches Intl en-IN where the runtime has full ICU', (t) => {
  const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  if (nf.format(1234567) !== '12,34,567') return t.skip('runtime lacks en-IN data');
  const cf = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
  let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 2000; i++) {
    const n = Math.floor(rnd() * 10 ** (1 + Math.floor(rnd() * 14)));
    assert.equal(F.formatNumberIN(n), nf.format(n), String(n));
    const paise = Math.floor(rnd() * 1e12);
    assert.equal(F.formatINR(paise, { paise: true }), cf.format(paise / 100), String(paise));
  }
});

test('chart helpers', () => {
  assert.equal(C.monoStyle(0).color, 'var(--chart-mono-1)');
  assert.throws(() => C.monoStyle(3), RangeError);
  assert.equal(C.highlight, 'var(--chart-highlight)');
  assert.equal(C.sequential(9), 'var(--chart-seq-7)');
  assert.equal(C.diverging(-1), 'var(--chart-div-neg)');
  assert.equal(C.diverging(0), 'var(--chart-div-mid)');
  assert.equal(C.diverging(-10, 30), 'var(--chart-div-neg-1)');
  assert.equal(C.diverging(25, 30), 'var(--chart-div-pos-3)');
});

test('hairSpace option puts U+200A after ₹ and round-trips through parseINR', () => {
  assert.equal(F.formatCompactINR(12500000, { hairSpace: true }), '₹ 1.25 Cr');
  assert.equal(F.formatINR(-1234.5, { hairSpace: true }), '-₹ 1,234.50');
  assert.equal(F.formatINR(1234.5, { hairSpace: true, code: true }), 'INR 1,234.50');
  assert.equal(F.parseINR(F.formatINR(1234567.5, { hairSpace: true })), 1234567.5);
  assert.equal(F.formatCompactINR(45000), '₹45,000'); // default unchanged
});
