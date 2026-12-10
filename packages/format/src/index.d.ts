export function groupIndian(digits: string | number): string;
export function formatNumber(n: number, opts?: { decimals?: number; trimZeros?: boolean }): string;
export function formatINR(amount: number, opts?: { paise?: boolean; decimals?: 0 | 2; symbol?: boolean; code?: boolean }): string;
export function formatCompact(n: number, opts?: { digits?: number; long?: boolean; currency?: boolean; minUnit?: 'K' | 'L' | 'Cr' }): string;
export function formatPercent(ratio: number, opts?: { digits?: number; sign?: boolean }): string;
export type DateInput = Date | number | string;
export interface ISTParts { year: number; month: number; day: number; hour: number; minute: number; second: number; weekday: number }
export function istParts(input: DateInput): ISTParts | null;
export function formatDateIST(input: DateInput, opts?: { style?: 'medium' | 'long' | 'numeric' | 'iso' | 'weekday' }): string;
export function formatTimeIST(input: DateInput, opts?: { hour12?: boolean; seconds?: boolean }): string;
export function formatDateTimeIST(input: DateInput, opts?: { style?: 'medium' | 'long' | 'numeric' | 'iso' | 'weekday'; hour12?: boolean; seconds?: boolean; zone?: boolean }): string;
export function toISTISOString(input: DateInput): string;
export function financialYearIST(input: DateInput, opts?: { short?: boolean }): string;
export function parsePhoneIN(input: string | number | null | undefined): { national: string; e164: string } | null;
export function isValidMobileIN(input: string | number | null | undefined): boolean;
export function formatPhoneIN(input: string | number | null | undefined, opts?: { international?: boolean }): string;
