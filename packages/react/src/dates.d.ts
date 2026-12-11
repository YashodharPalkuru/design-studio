import type * as React from 'react';
import type { Dom } from './monodot.js';
/** Calendar date 'YYYY-MM-DD' (no time zone). */
export type ISODate = string;
export type DateRange = { start: ISODate | null; end: ISODate | null };
export type Locale = 'en' | 'hi' | (string & {});
type Common = { min?: ISODate; max?: ISODate; isDateDisabled?: (d: ISODate) => boolean; locale?: Locale; /** 0 = Sunday (India default), 1 = Monday. */ weekStart?: 0 | 1; /** Override "today" (default: today in IST). */ today?: ISODate };
export declare function Calendar(p: Dom<Common & ({ range?: false; value?: ISODate | null; defaultValue?: ISODate | null; onChange?: (d: ISODate) => void } | { range: true; value?: DateRange; defaultValue?: DateRange; onChange?: (r: { start: ISODate; end: ISODate }) => void }) & { months?: 1 | 2; label?: string; autoFocus?: boolean; className?: string }, HTMLDivElement>): React.ReactElement;
export declare function DatePicker(p: Dom<Common & { label: React.ReactNode; value?: ISODate | null; defaultValue?: ISODate | null; onChange?: (d: ISODate | null) => void; hint?: React.ReactNode; error?: React.ReactNode; disabled?: boolean; name?: string; id?: string; className?: string }, HTMLInputElement>): React.ReactElement;
export type RangePreset = { id: string; label: string; start: ISODate; end: ISODate };
export declare function DateRangePicker(p: Dom<Common & { label: React.ReactNode; value?: DateRange; defaultValue?: DateRange; onChange?: (r: DateRange) => void; hint?: React.ReactNode; error?: React.ReactNode; disabled?: boolean;
  /** true: Today … Last financial year. Or your own list. */ presets?: boolean | RangePreset[]; months?: 1 | 2; startLabel?: string; endLabel?: string; id?: string; className?: string }, HTMLFieldSetElement>): React.ReactElement;
export declare function todayIST(now?: number | Date): ISODate;
export declare function addDays(d: ISODate, n: number): ISODate;
export declare function addMonths(d: ISODate, n: number): ISODate;
export declare function formatDate(d: ISODate, o?: { style?: 'numeric' | 'medium' | 'long' | 'month'; locale?: Locale }): string;
export declare function formatDateRange(start: ISODate | null, end: ISODate | null, o?: { style?: 'numeric' | 'medium' | 'long'; locale?: Locale }): string;
/** Day first: 31/03/2027, 31-3-27, 31.03.2027, or ISO. Null when not a real date. */
export declare function parseDateInput(text: string): ISODate | null;
export declare function rangePresets(today?: ISODate, locale?: Locale): RangePreset[];
export declare function financialYear(d: ISODate): { start: ISODate; end: ISODate; label: string };
export declare function monthGrid(d: ISODate, weekStart?: 0 | 1): { date: ISODate; outside: boolean }[][];
export declare function labelsFor(locale?: Locale): Record<string, any>;
