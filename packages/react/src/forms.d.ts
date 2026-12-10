import type * as React from 'react';
export type ControlProps = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: 'true'; 'aria-required'?: boolean };
/** Label, hint, error and "(optional)" for any one control. The child gets id and ARIA wiring. */
export declare function Field(p: { label?: React.ReactNode; hint?: React.ReactNode; error?: React.ReactNode; optional?: boolean; required?: boolean; optionalText?: string; id?: string; className?: string;
  children: React.ReactElement | ((control: ControlProps) => React.ReactNode) }): React.ReactElement;
export declare function ErrorSummary(p: { title?: React.ReactNode; errors: { id: string; message: React.ReactNode }[]; focusOnMount?: boolean; /** Focus moves to the summary when this changes. Default: when the list of fields changes. */ focusKey?: unknown; className?: string }): React.ReactElement | null;
export type Errors<V> = Partial<Record<keyof V & string, string | false | null | undefined>>;
export interface FormApi<V extends Record<string, any>> {
  values: V; errors: Errors<V>; submitting: boolean; submitted: boolean; submitCount: number;
  setValue<K extends keyof V>(name: K, value: V[K]): void; setValues(v: V): void; setSubmitting(b: boolean): void;
  /** Server errors; shown until the field changes. */ setErrors(e: Errors<V>): void; reset(): void; idOf(name: keyof V & string): string;
  /** Spread onto Input, Select, AmountInput, PhoneInput, DatePicker... */
  field<K extends keyof V & string>(name: K): { id: string; name: K; value: V[K]; error?: string; onChange: (eOrValue: any) => void; onBlur: () => void };
  summary: { id: string; message: string }[];
}
export declare function useForm<V extends Record<string, any>>(o?: { initialValues?: V; validate?: (v: V) => Errors<V>; idPrefix?: string }): FormApi<V>;
export declare function Form<V extends Record<string, any>>(p: Omit<React.FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> & { form: FormApi<V>; onSubmit?: (values: V) => void | Promise<void>; summaryTitle?: React.ReactNode; children?: React.ReactNode }): React.ReactElement;
type Masked = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange'> & { label: React.ReactNode; hint?: React.ReactNode; error?: React.ReactNode; optional?: boolean; required?: boolean;
  /** Plain digits: '100000.50' / '9876543210'. */ value?: string; defaultValue?: string; onChange?: (value: string) => void; onValueChange?: (value: string) => void };
/** ₹ amount with Indian grouping while typing. onChange gets '100000.50'. */
export declare function AmountInput(p: Masked & { decimals?: 0 | 1 | 2 }): React.ReactElement;
/** Indian mobile with fixed +91. onChange gets 10 digits. */
export declare function PhoneInput(p: Masked): React.ReactElement;
export declare function maskAmountIN(input: string, o?: { decimals?: number; maxDigits?: number }): { display: string; value: string };
export declare function maskPhoneIN(input: string): { display: string; value: string };
export declare function isMobileIN(digits: string): boolean;
