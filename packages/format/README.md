# @studio/format-in

India-first display formatting. Pure ESM, no dependencies, no `Intl`: same output in Node, browsers and React Native (Hermes lacks full ICU).

| Function | Example in → out |
|---|---|
| `formatINR(n, opts)` | `1234567.5` → `₹12,34,567.50` |
| `formatINR(p, { paise: true })` | `123456789` → `₹12,34,567.89` (exact; use for money) |
| `formatNumber(n, { decimals })` | `1234567` → `12,34,567` |
| `formatCompact(n, opts)` | `12500000` → `1.25 Cr`, `250000` → `2.5 L`, `1200` → `1.2K` |
| `formatCompact(n, { currency: true, long: true })` | `₹1.25 crore` |
| `formatPercent(r, { sign: true })` | `0.123` → `+12.3%` |
| `formatDateIST(d, { style })` | `10 Dec 2026` · `long` `10 December 2026` · `numeric` `10/12/2026` · `iso` · `weekday` |
| `formatTimeIST(d, opts)` | `6:46 pm` · `{ hour12: false }` `18:46` |
| `formatDateTimeIST(d)` | `10 Dec 2026, 6:46 pm IST` |
| `toISTISOString(d)` | `2026-12-10T18:46:06+05:30` |
| `financialYearIST(d)` | `FY 2026-27` · `{ short: true }` `FY27` |
| `parsePhoneIN(s)` | `'+91 98765-43210'` → `{ national: '9876543210', e164: '+919876543210' }` or `null` |
| `formatPhoneIN(s)` | `+91 98765 43210` · `{ international: false }` `98765 43210` |
| `isValidMobileIN(s)` | `true` / `false` |

## Decisions

| Choice | Decision | Why |
|---|---|---|
| Engine | Hand-written, not `Intl` | Hermes/small-ICU builds group 12,34,567 wrongly. Tests cross-check 2,000 random values against Node's `Intl en-IN`. |
| Compact units | `K`, `L`, `Cr`; no `L Cr` | Common in Indian finance apps. ≥ 1,000 Cr stays grouped: `12,345 Cr`. |
| Rounding up a unit | `99,99,999` → `1 Cr` | Never show `100 L`. |
| Negative | `-₹1,500.00` (ASCII hyphen) | Copy/paste safe. |
| Dates | `D Mon YYYY`, `DD/MM/YYYY`, 12-hour `am/pm` | Indian convention. IST = fixed UTC+5:30, no DST, so no tz database needed. |
| Invalid input | `''` for numbers/dates; phone returns input unchanged | Display never throws or loses data. |
| Phones | Mobiles only (10 digits, 6–9) | Landline STD codes vary 2–4 digits; out of scope. |

## Not covered

Hindi/regional numerals and month names, lakh-crore words ("twelve lakh"), landlines, parsing user-typed amounts.

`npm test` runs `node:test` twice: machine TZ and `TZ=America/New_York` (IST must not depend on the host zone).
