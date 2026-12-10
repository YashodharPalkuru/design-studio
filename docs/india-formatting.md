# Indian formatting

`@studio/monodot-react/india` (plain ES module, no dependencies, same output in every browser and Node). Types: `india.d.ts`. Tested: `packages/react/test/india.test.mjs` and `india-extra.test.mjs` (edge cases, run in two time zones, 2,000 values cross-checked against Node `Intl en-IN`).

| Function | Example | Result |
|---|---|---|
| `formatINR(1234567.5)` | rupees, 2 decimals | `₹12,34,567.50` |
| `formatINR(1234567.5, { fractionDigits: 0 })` | whole rupees | `₹12,34,568` |
| `formatNumberIN(12345678901)` | lakh grouping | `12,34,56,78,901` |
| `formatCompactINR(1250000)` | for display values and charts | `₹12.5 L` |
| `formatCompactINR(12500000)` | | `₹1.25 Cr` |
| `formatCompactINR(3.5e12)` | | `₹3.5 L Cr` |
| `formatCompactINR(12500000, { hairSpace: true })` | display text in React Native, native apps or video, where Space Grotesk is not Monodot's patched web file | `₹\u200A1.25 Cr` (hair space; screen readers ignore it, `parseINR` accepts it) |
| `parseINR('₹ 12,34,567.50')` | user input back to a number | `1234567.5` |
| `formatDateIST(date)` | IST, no locale needed | `10 Dec 2026` |
| `formatTimeIST(date, { hour12: true })` | | `1:45 pm` |
| `formatDateTimeIST(date)` | | `10 Dec 2026, 1:45 pm IST` |
| `formatPhoneIN('+919876543210')` | | `+91 98765 43210` |
| `formatINR(123456789, { paise: true })` | exact, integer paise (use for money) | `₹12,34,567.89` |
| `formatINR(1234.5, { code: true })` | | `INR 1,234.50` |
| `formatPercent(0.123, { sign: true })` | | `+12.3%` |
| `formatDateIST(date, { style })` | `long`, `numeric`, `iso`, `weekday` | `10 December 2026`, `10/12/2026`, `2026-12-10`, `Thu, 10 Dec 2026` |
| `toISTISOString(date)` | | `2026-12-10T18:46:06+05:30` |
| `financialYearIST(date)` | April–March | `FY 2026-27`, `{ short: true }` → `FY27` |
| `parsePhoneIN(s)` / `isValidMobileIN(s)` | +91, 0091, 0 prefixes | `{ national, e164 }` or `null` |

Rules
- Show **₹** before the number, no space. Use lakh and crore for Indian audiences; do not mix with K and M.
- Below ₹1 lakh the compact form shows the full number (`₹45,000`). Above, it switches to L and Cr.
- Times are IST (UTC+5:30, no daylight saving). Store UTC, format at the edge.
- Display values: 6 characters is the design limit, so use the compact form there.
- Rounding is half-up on the decimal value; negative zero is shown as `0`.

Not covered: number words ("twelve lakh"), Devanagari or other native digits, GST/PAN/IFSC validation, landline numbers.
