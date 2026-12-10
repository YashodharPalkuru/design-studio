# Indian formatting

`@studio/monodot-react/india` (plain ES module, no dependencies, same output in every browser and Node). Tested: `packages/react/test/india.test.mjs`.

| Function | Example | Result |
|---|---|---|
| `formatINR(1234567.5)` | rupees, 2 decimals | `₹12,34,567.50` |
| `formatINR(1234567.5, { fractionDigits: 0 })` | whole rupees | `₹12,34,568` |
| `formatNumberIN(12345678901)` | lakh grouping | `12,34,56,78,901` |
| `formatCompactINR(1250000)` | for dot-matrix values and charts | `₹12.5 L` |
| `formatCompactINR(12500000)` | | `₹1.25 Cr` |
| `formatCompactINR(3.5e12)` | | `₹3.5 L Cr` |
| `parseINR('₹ 12,34,567.50')` | user input back to a number | `1234567.5` |
| `formatDateIST(date)` | IST, no locale needed | `10 Dec 2026` |
| `formatTimeIST(date, { hour12: true })` | | `1:45 pm` |
| `formatDateTimeIST(date)` | | `10 Dec 2026, 1:45 pm IST` |
| `formatPhoneIN('+919876543210')` | | `+91 98765 43210` |

Rules
- Show **₹** before the number, no space. Use lakh and crore for Indian audiences; do not mix with K and M.
- Below ₹1 lakh the compact form shows the full number (`₹45,000`). Above, it switches to L and Cr.
- Times are IST (UTC+5:30, no daylight saving). Store UTC, format at the edge.
- Dot-matrix values: 6 characters is the design limit, so use the compact form there.
- Rounding is half-up on the decimal value; negative zero is shown as `0`.

Not covered: number words ("twelve lakh"), Devanagari or other native digits, GST/PAN/IFSC validation, financial-year helpers.
