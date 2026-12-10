import assert from 'node:assert/strict';
import { formatNumberIN, formatINR, formatCompactINR, parseINR, formatDateIST, formatTimeIST, formatDateTimeIST, formatPhoneIN } from '../src/india.js';
import { seriesStyle, diverging } from '../src/chart.js';
const eq = (a, b, m) => assert.equal(a, b, m);
eq(formatNumberIN(1234567.5), '12,34,567.5'); eq(formatNumberIN(999), '999'); eq(formatNumberIN(1000), '1,000'); eq(formatNumberIN(100000), '1,00,000'); eq(formatNumberIN(12345678901), '12,34,56,78,901');
eq(formatNumberIN(-1234.5), '-1,234.5'); eq(formatNumberIN(0), '0'); eq(formatNumberIN(NaN), '–'); eq(formatNumberIN(-0.001), '0');
eq(formatINR(1234567.5), '₹12,34,567.50'); eq(formatINR(1234567.5, { fractionDigits: 0 }), '₹12,34,568'); eq(formatINR(-250), '-₹250.00'); eq(formatINR(5, { symbol: false }), '5.00'); eq(formatINR(0.1 + 0.2), '₹0.30');
eq(formatCompactINR(45000), '₹45,000'); eq(formatCompactINR(100000), '₹1 L'); eq(formatCompactINR(1250000), '₹12.5 L'); eq(formatCompactINR(12500000), '₹1.25 Cr'); eq(formatCompactINR(123456789012), '₹12,346 Cr'); eq(formatCompactINR(3.5e12), '₹3.5 L Cr'); eq(formatCompactINR(-250000), '-₹2.5 L'); eq(formatCompactINR(99999), '₹99,999');
eq(parseINR('₹ 12,34,567.50'), 1234567.5); eq(parseINR('Rs. 1,000'), 1000); assert.ok(Number.isNaN(parseINR('abc')));
// IST: 2026-12-10T08:15:00Z is 13:45 IST; late-UTC dates roll into the next IST day
const d = new Date('2026-12-10T08:15:00Z');
eq(formatDateIST(d), '10 Dec 2026'); eq(formatTimeIST(d), '13:45'); eq(formatTimeIST(d, { hour12: true }), '1:45 pm'); eq(formatDateTimeIST(d), '10 Dec 2026, 1:45 pm IST');
eq(formatDateIST('2026-12-31T20:00:00Z'), '1 Jan 2027'); eq(formatTimeIST('2026-12-10T18:30:00Z'), '00:00'); eq(formatTimeIST('2026-12-10T18:30:00Z', { hour12: true }), '12:00 am'); eq(formatTimeIST('2026-12-10T06:30:00Z', { hour12: true }), '12:00 pm');
eq(formatPhoneIN('+919876543210'), '+91 98765 43210'); eq(formatPhoneIN('09876543210'), '+91 98765 43210'); eq(formatPhoneIN('12345'), '12345');
eq(seriesStyle(0).color, 'var(--chart-cat-1)'); eq(seriesStyle(1).dash, '6 4'); assert.throws(() => seriesStyle(6), RangeError); eq(diverging(-1), 'var(--chart-div-neg)');
console.log('india + chart helpers ok');
