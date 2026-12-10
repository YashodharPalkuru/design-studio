export type DateInput = Date | number | string;
export function groupIndian(int: string | number): string;
export function formatNumberIN(n: number, opts?: { decimals?: number; fixed?: boolean }): string;
/** hairSpace: put U+200A after ₹ for text drawn with an unpatched Space Grotesk (React Native, native, video). Not needed on the web with Monodot's fonts. */
export function formatINR(n: number, opts?: { fractionDigits?: 0 | 2; symbol?: boolean; paise?: boolean; code?: boolean; hairSpace?: boolean }): string;
export function formatCompactINR(n: number, opts?: { symbol?: boolean; hairSpace?: boolean }): string;
export function parseINR(s: string): number;
export function formatPercent(ratio: number, opts?: { digits?: number; sign?: boolean }): string;
export interface ISTParts { year: number; month: number; day: number; hour: number; minute: number; second: number; weekday: number }
export function istParts(d: DateInput): ISTParts | null;
export type DateStyle = 'medium' | 'long' | 'numeric' | 'iso' | 'weekday';
export function formatDateIST(d: DateInput, opts?: { style?: DateStyle }): string;
export function formatTimeIST(d: DateInput, opts?: { hour12?: boolean; seconds?: boolean }): string;
export function formatDateTimeIST(d: DateInput, opts?: { style?: DateStyle; hour12?: boolean; seconds?: boolean; zone?: boolean }): string;
export function toISTISOString(d: DateInput): string;
export function financialYearIST(d: DateInput, opts?: { short?: boolean }): string;
export function parsePhoneIN(s: string | number | null | undefined): { national: string; e164: string } | null;
export function isValidMobileIN(s: string | number | null | undefined): boolean;
export function formatPhoneIN(s: string | number | null | undefined, opts?: { international?: boolean }): string;
