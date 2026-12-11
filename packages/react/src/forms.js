// Monodot form patterns: Field wrapper, useForm + Form with an error summary, ₹ amount and Indian mobile inputs.
// Error pattern follows the GOV.UK Design System (error summary + inline message) and WAI-ARIA form guidance.
import * as React from 'react';
import { Field, useStrings } from './monodot.js';
import { fwd, useMergedRef } from './react-util.js';
import { maskAmountIN, maskPhoneIN, isMobileIN, caretAfter, significantBefore } from './mask.js';
export { maskAmountIN, maskPhoneIN, isMobileIN } from './mask.js';

const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');

/* ---------- Field: label, hint, error and (optional) for any one control. Lives in monodot.js (Input, Select... use it too). ---------- */
export { Field };

/* ---------- ErrorSummary ---------- */
// List of links to the fields with errors. Takes focus when it appears so screen readers read it (GOV.UK pattern).
// focusKey: focus moves to the summary when this changes (Form passes the submit count), not while the user fixes fields.
export const ErrorSummary = fwd(function ErrorSummary({ title, errors, focusOnMount = true, focusKey, className, ref: outer, ...rest }) {
  const ref = React.useRef(null); const mref = useMergedRef(ref, outer); const tid = React.useId(); const S = useStrings();
  const key = focusKey ?? errors.map((e) => e.id).join('|');
  React.useEffect(() => { if (focusOnMount && errors.length && ref.current) ref.current.focus(); }, [key]);
  if (!errors.length) return null;
  const go = (e, id) => { const el = typeof document !== 'undefined' && document.getElementById(id); if (!el) return; e.preventDefault(); el.focus(); el.scrollIntoView && el.scrollIntoView({ block: 'center' }); };
  return h('div', { ...rest, ref: mref, className: cx('md-error-summary', className), tabIndex: -1, role: 'alert', 'aria-labelledby': tid },
    h('h2', { id: tid, className: 'md-error-summary-title' }, title ?? S.errorSummary),
    h('ul', { className: 'md-error-summary-list' }, errors.map((e) => h('li', { key: e.id }, h('a', { href: '#' + e.id, className: 'md-link', onClick: (ev) => go(ev, e.id) }, e.message)))));
});

/* ---------- useForm + Form ---------- */
// validate(values) returns { name: message } for invalid fields (falsy = valid). Errors appear after the first submit,
// or after a field the user changed loses focus; then they update as the user types.
export function useForm({ initialValues = {}, validate, idPrefix } = {}) {
  const auto = React.useId(); const pre = idPrefix || 'f' + auto.replace(/[^a-zA-Z0-9]/g, '');
  const [values, setValues] = React.useState(initialValues);
  const [shown, setShown] = React.useState({}); const [submitted, setSubmitted] = React.useState(0);
  const [extra, setExtra] = React.useState({}); const [submitting, setSubmitting] = React.useState(false);
  const all = { ...(validate ? clean(validate(values)) : {}), ...clean(extra) };
  const visible = (n) => (submitted || shown[n]) && all[n] ? all[n] : undefined;
  const idOf = (n) => `${pre}-${n}`;
  const setValue = (n, v) => { setValues((x) => ({ ...x, [n]: v })); if (extra[n]) setExtra((x) => ({ ...x, [n]: undefined })); };
  const field = (n) => ({
    id: idOf(n), name: n, value: values[n] ?? '', error: visible(n),
    onChange: (e) => setValue(n, e && e.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e),
    onBlur: () => { if ((values[n] ?? '') !== (initialValues[n] ?? '')) setShown((s) => ({ ...s, [n]: true })); },
  });
  const order = Object.keys(all).filter((n) => all[n]);
  return { values, setValue, setValues, errors: all, field, idOf, submitting, setSubmitting, submitted: submitted > 0, submitCount: submitted,
    /** Server-side errors: { name: message }. Shown until the field changes. */
    setErrors: (e) => { setExtra(e || {}); setSubmitted((c) => c + 1); },
    summary: submitted ? order.map((n) => ({ id: idOf(n), message: all[n] })) : [],
    reset: () => { setValues(initialValues); setShown({}); setSubmitted(0); setExtra({}); },
    _submit: () => { setSubmitted((c) => c + 1); return order.length === 0; } };
}
const clean = (o) => { const r = {}; for (const k in o || {}) if (o[k]) r[k] = o[k]; return r; };

export const Form = fwd(function Form({ form, onSubmit, summaryTitle, className, children, ...rest }) {
  const submit = async (e) => {
    e.preventDefault(); if (form.submitting) return;
    if (!form._submit()) return;
    form.setSubmitting(true);
    try { await (onSubmit && onSubmit(form.values)); } finally { form.setSubmitting(false); }
  };
  return h('form', { ...rest, noValidate: true, className: cx('md-form', className), onSubmit: submit, 'aria-busy': form.submitting || undefined },
    h(ErrorSummary, { title: summaryTitle, errors: form.summary, focusKey: form.submitCount }), children);
});

/* ---------- Masked inputs ---------- */
// Keeps the caret next to the digit the user typed, even when commas or spaces move.
// useLayoutEffect warns during server rendering (React 18); the caret only matters in the browser.
const useIsoLayoutEffect = typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;
function useMasked(mask, { value, defaultValue, onChange, onValueChange }) {
  const ref = React.useRef(null); const caret = React.useRef(null);
  const [inner, setInner] = React.useState(() => mask(defaultValue ?? '').value);
  const raw = value !== undefined ? String(value ?? '') : inner;
  const display = mask(raw).display;
  useIsoLayoutEffect(() => { if (caret.current != null && ref.current && document.activeElement === ref.current) { ref.current.setSelectionRange(caret.current, caret.current); caret.current = null; } });
  const handle = (e) => {
    const el = e.target; const n = significantBefore(el.value, el.selectionStart ?? el.value.length); const m = mask(el.value);
    caret.current = caretAfter(m.display, n);
    if (value === undefined) setInner(m.value);
    onValueChange && onValueChange(m.value);
    onChange && onChange(m.value);
  };
  return { ref, display, raw, handle };
}
const fieldProps = ['label', 'hint', 'error', 'optional', 'required', 'className', 'value', 'defaultValue', 'onChange', 'onValueChange', 'decimals', 'id', 'ref', 'aria-describedby'];
const pass = (p) => { const r = {}; for (const k in p) if (!fieldProps.includes(k)) r[k] = p[k]; return r; };

/** ₹ amount. onChange receives the plain value ('100000.50'), not the event. Shows 1,00,000.50 while typing. */
export const AmountInput = fwd(function AmountInput(p) {
  const decimals = p.decimals ?? 2; const S = useStrings();
  const m = useMasked((s) => maskAmountIN(s, { decimals }), p); const ref = useMergedRef(m.ref, p.ref);
  return h(Field, { label: p.label, hint: p.hint, error: p.error, optional: p.optional, required: p.required, id: p.id, className: p.className, describedBy: p['aria-describedby'] }, (c) =>
    h('div', { className: 'md-affix', style: { '--md-affix': 1 } }, h('span', { className: 'md-affix-text', 'aria-hidden': true }, '₹'),
      h('input', { ...pass(p), ...c, ref, type: 'text', inputMode: decimals ? 'decimal' : 'numeric', autoComplete: 'off', className: 'md-input md-input-affixed', value: m.display, onChange: m.handle,
        'aria-label': p['aria-label'] || (typeof p.label === 'string' ? S.inRupees(p.label) : undefined) })));
});
/** Indian mobile number. Fixed +91; onChange receives 10 digits. Validate with isMobileIN. */
export const PhoneInput = fwd(function PhoneInput(p) {
  const m = useMasked(maskPhoneIN, p); const ref = useMergedRef(m.ref, p.ref);
  return h(Field, { label: p.label, hint: p.hint, error: p.error, optional: p.optional, required: p.required, id: p.id, className: p.className, describedBy: p['aria-describedby'] }, (c) =>
    h('div', { className: 'md-affix', style: { '--md-affix': 3 } }, h('span', { className: 'md-affix-text', 'aria-hidden': true }, '+91'),
      h('input', { ...pass(p), ...c, ref, type: 'tel', inputMode: 'numeric', autoComplete: 'tel-national', className: 'md-input md-input-affixed', value: m.display, onChange: m.handle })));
});
