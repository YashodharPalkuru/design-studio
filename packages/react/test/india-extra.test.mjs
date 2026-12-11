// Edge cases for india.js and chart.js. Runs twice in CI: host time zone and America/New_York.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/india.js';
import * as C from '../src/chart.js';
import * as K from '../src/mask.js';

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

test('D1: half-up on the decimal value, matching Intl en-IN (random 3-decimal values)', (t) => {
  for (const [n, o] of [[4.265, '₹4.27'], [8.415, '₹8.42'], [1.005, '₹1.01'], [9999999.995, '₹1,00,00,000.00'], [645807.695, '₹6,45,807.70'], [-4.265, '-₹4.27'], [-0.004, '₹0.00']]) assert.equal(F.formatINR(n), o, String(n));
  assert.equal(F.formatNumberIN(4.265), '4.27');
  assert.equal(F.formatPercent(0.04265, { digits: 2 }), '4.27%');
  assert.equal(F.formatPercent(0.0465), '4.7%');
  const cf = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
  if (cf.format(1234567) !== '₹12,34,567.00') return t.skip('runtime lacks en-IN data');
  const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
  let seed = 11; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 20000; i++) {
    const n = Math.floor(rnd() * 10 ** (1 + Math.floor(rnd() * 12))) / 1000;
    assert.equal(F.formatINR(n), cf.format(n), String(n));
    assert.equal(F.formatNumberIN(n), nf.format(n), String(n));
  }
});

test('D2/D3: formatCompactINR rounds before picking the unit and groups every unit', () => {
  for (const [n, o] of [[99999, '₹99,999'], [99999.4, '₹99,999'], [99999.5, '₹1 L'], [9999999, '₹1 Cr'], [9994999, '₹99.95 L'], [9999999999, '₹1,000 Cr'], [1e10, '₹1,000 Cr'],
    [1.25e10, '₹1,250 Cr'], [999999999999, '₹1 L Cr'], [3.5e12, '₹3.5 L Cr'], [1e15, '₹1,000 L Cr'], [1e21, '₹1,00,00,00,000 L Cr'], [-9999999, '-₹1 Cr'], [-0.4, '₹0']])
    assert.equal(F.formatCompactINR(n), o, String(n));
  let seed = 3; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 5000; i++) { const n = rnd() * 10 ** (rnd() * 15); assert.ok(F.formatCompactINR(n).split(' ')[0].length <= 7, `${n} ${F.formatCompactINR(n)}`); }
});

test('D4: no exponent form at 1e21 and above', () => {
  assert.equal(F.formatINR(1e21, { fractionDigits: 0 }), '₹1,00,00,00,00,00,00,00,00,00,000');
  assert.equal(F.formatINR(1e21), '₹1,00,00,00,00,00,00,00,00,00,000.00');
  assert.equal(F.groupIndian(1e21), '1,00,00,00,00,00,00,00,00,00,000');
  assert.equal(F.formatNumberIN(Number.MAX_SAFE_INTEGER), '9,00,71,99,25,47,40,991');
  assert.equal(F.formatNumberIN(1.5e-7), '0');
});

test('D5: maskPhoneIN strips only a whole prefix, and typing never changes earlier digits', () => {
  assert.deepEqual(K.maskPhoneIN('0091 98765 43210'), { display: '98765 43210', value: '9876543210' });
  assert.deepEqual(K.maskPhoneIN('91234567890'), { display: '91 23456 7890', value: '91234567890' });
  assert.deepEqual(K.maskPhoneIN('(+91) 98765 43210'), { display: '98765 43210', value: '9876543210' });
  assert.deepEqual(K.maskPhoneIN('9123456789'), { display: '91234 56789', value: '9123456789' });
  for (const typed of ['9123456789', '919876543210', '00919876543210', '09876543210', '98765432109']) {
    let display = '';
    for (const ch of typed) {
      const before = display.replace(/\D/g, ''); const m = K.maskPhoneIN(display + ch); const after = m.display.replace(/\D/g, '');
      // the new digit is appended, ignored at the limit, or a completed prefix is dropped: never anything else
      assert.ok(after === before + ch || after === before || (K.isMobileIN(after) && (before + ch).endsWith(after)), `${typed}: ${display} + ${ch} -> ${m.display}`);
      display = m.display;
    }
    assert.equal(K.maskPhoneIN(display).value, F.parsePhoneIN(typed)?.national ?? K.maskPhoneIN(display).value, typed);
  }
  let seed = 5; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 20000; i++) { // the mask and parsePhoneIN agree on what is a valid mobile
    let s = ['', '0', '91', '0091', '+91 '][i % 5]; const len = Math.floor(rnd() * 11); for (let j = 0; j < len; j++) s += Math.floor(rnd() * 10);
    const m = K.maskPhoneIN(s), p = F.parsePhoneIN(s);
    assert.equal(K.isMobileIN(m.value), !!p && p.national === m.value, s);
  }
});

test('D6: parsePhoneIN accepts (+91) and still allows only one + at the start', () => {
  for (const i of ['(+91) 98765 43210', '(+91)9876543210', '(98765) 43210']) assert.deepEqual(F.parsePhoneIN(i), { national: '9876543210', e164: '+919876543210' }, i);
  for (const i of ['++91 9876543210', '(+91)+9876543210', '9+876543210', '+(+91) 9876543210']) assert.equal(F.parsePhoneIN(i), null, i);
});

test('impossible ISO calendar days are invalid, not rolled over', () => {
  for (const d of ['2026-02-29', '2026-04-31', '2100-02-29', '2026-02-30T10:00:00+05:30']) {
    assert.equal(F.formatDateIST(d), '–', d); assert.equal(F.istParts(d), null, d); assert.equal(F.toISTISOString(d), '', d); assert.equal(F.formatDateTimeIST(d), '–', d);
  }
  assert.equal(F.formatDateIST('2024-02-29'), '29 Feb 2024');
  assert.equal(F.formatDateIST('2000-02-29'), '29 Feb 2000');
  assert.equal(F.formatDateIST('2026-02-28T20:00:00Z'), '1 Mar 2026'); // a real instant that is 1 Mar in IST
});
