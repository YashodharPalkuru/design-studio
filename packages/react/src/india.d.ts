export type DateInput = Date | number | string;
export function groupIndian(int: string | number): string;
/** Rounds half-up on the decimal value, like Intl en-IN (4.265 -> 4.27). Exact up to Number.MAX_SAFE_INTEGER; above that the
 *  digits are those of the nearest double, written out in full (no exponent form). Use paise or strings for money that large. */
export function formatNumberIN(n: number, opts?: { decimals?: number; fixed?: boolean }): string;
/** hairSpace: put U+200A after ₹ for text drawn with an unpatched Space Grotesk (React Native, native, video). Not needed on the web with Monodot's fonts. */
export function formatINR(n: number, opts?: { fractionDigits?: 0 | 2; symbol?: boolean; paise?: boolean; code?: boolean; hairSpace?: boolean }): string;
/** ₹45,000 · ₹12.5 L · ₹1.25 Cr · ₹3.5 L Cr. Rounds first, then picks the unit (99,99,999 -> ₹1 Cr). 1,000 or more of a unit is
 *  whole and grouped (₹1,250 Cr, ₹1,000 L Cr). At most 7 characters before the unit (₹ included) below ₹1,000 L Cr. */
export function formatCompactINR(n: number, opts?: { symbol?: boolean; hairSpace?: boolean }): string;
export function parseINR(s: string): number;
export function formatPercent(ratio: number, opts?: { digits?: number; sign?: boolean }): string;
export interface ISTParts { year: number; month: number; day: number; hour: number; minute: number; second: number; weekday: number }
/** null for an invalid date, including impossible ISO days ('2026-02-29'); the formatters then return '–' ('' for toISTISOString). */
export function istParts(d: DateInput): ISTParts | null;
export type DateStyle = 'medium' | 'long' | 'numeric' | 'iso' | 'weekday';
export function formatDateIST(d: DateInput, opts?: { style?: DateStyle }): string;
export function formatTimeIST(d: DateInput, opts?: { hour12?: boolean; seconds?: boolean }): string;
export function formatDateTimeIST(d: DateInput, opts?: { style?: DateStyle; hour12?: boolean; seconds?: boolean; zone?: boolean }): string;
export function toISTISOString(d: DateInput): string;
export function financialYearIST(d: DateInput, opts?: { short?: boolean }): string;
/** Accepts +91, 91, 0091 and 0 prefixes, spaces, dashes, dots and brackets ('(+91) 98765 43210'). At most one +, at the start. */
export function parsePhoneIN(s: string | number | null | undefined): { national: string; e164: string } | null;
export function isValidMobileIN(s: string | number | null | undefined): boolean;
export function formatPhoneIN(s: string | number | null | undefined, opts?: { international?: boolean }): string;
