// Monodot form patterns: Field wrapper, useForm + Form with an error summary, ₹ amount and Indian mobile inputs.
// Error pattern follows the GOV.UK Design System (error summary + inline message) and WAI-ARIA form guidance.
import * as React from 'react';
import { Icon } from './monodot.js';
import { maskAmountIN, maskPhoneIN, isMobileIN, caretAfter, significantBefore } from './mask.js';
export { maskAmountIN, maskPhoneIN, isMobileIN } from './mask.js';

const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');

/* ---------- Field: label, hint, error and (optional) for any one control ---------- */
// The child gets id, aria-describedby, aria-invalid and aria-required. A function child receives those props instead.
export function Field({ label, hint, error, optional, required, optionalText = '(optional)', id: idProp, className, children }) {
  const auto = React.useId(); const id = idProp || auto;
  const hintId = hint ? id + '-hint' : undefined; const errId = error ? id + '-error' : undefined;
  const control = { id, 'aria-describedby': [errId, hintId].filter(Boolean).join(' ') || undefined, 'aria-invalid': error ? 'true' : undefined, 'aria-required': required || undefined };
  const kid = typeof children === 'function' ? children(control) : React.isValidElement(children) ? React.cloneElement(children, { ...control, ...withoutUndef(children.props, ['id']) }) : children;
  return h('div', { className: cx('md-field', error && 'has-error', className) },
    label ? h('label', { className: 'md-field-label', htmlFor: id }, label, optional ? h('span', { className: 'md-field-optional' }, ' ', optionalText) : null) : null,
    hint ? h('div', { id: hintId, className: 'md-field-hint' }, hint) : null,
    error ? h('div', { id: errId, className: 'md-field-error' }, h(Icon, { name: 'alert', size: 'sm' }), h('span', null, h('span', { className: 'md-visually-hidden' }, 'Error: '), error)) : null,
    kid);
}
const withoutUndef = (p, keys) => { const r = {}; keys.forEach((k) => { if (p[k] !== undefined) r[k] = p[k]; }); return r; };

/* ---------- ErrorSummary ---------- */
// List of links to the fields with errors. Takes focus when it appears so screen readers read it (GOV.UK pattern).
// focusKey: focus moves to the summary when this changes (Form passes the submit count), not while the user fixes fields.
export function ErrorSummary({ title = 'There is a problem', errors, focusOnMount = true, focusKey, className }) {
  const ref = React.useRef(null); const tid = React.useId();
  const key = focusKey ?? errors.map((e) => e.id).join('|');
  React.useEffect(() => { if (focusOnMount && errors.length && ref.current) ref.current.focus(); }, [key]);
  if (!errors.length) return null;
  const go = (e, id) => { const el = typeof document !== 'undefined' && document.getElementById(id); if (!el) return; e.preventDefault(); el.focus(); el.scrollIntoView && el.scrollIntoView({ block: 'center' }); };
  return h('div', { ref, className: cx('md-error-summary', className), tabIndex: -1, role: 'alert', 'aria-labelledby': tid },
    h('h2', { id: tid, className: 'md-error-summary-title' }, title),
    h('ul', { className: 'md-error-summary-list' }, errors.map((e) => h('li', { key: e.id }, h('a', { href: '#' + e.id, className: 'md-link', onClick: (ev) => go(ev, e.id) }, e.message)))));
}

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

export function Form({ form, onSubmit, summaryTitle, className, children, ...rest }) {
  const submit = async (e) => {
    e.preventDefault(); if (form.submitting) return;
    if (!form._submit()) return;
    form.setSubmitting(true);
    try { await (onSubmit && onSubmit(form.values)); } finally { form.setSubmitting(false); }
  };
  return h('form', { ...rest, noValidate: true, className: cx('md-form', className), onSubmit: submit, 'aria-busy': form.submitting || undefined },
    h(ErrorSummary, { title: summaryTitle, errors: form.summary, focusKey: form.submitCount }), children);
}

/* ---------- Masked inputs ---------- */
// Keeps the caret next to the digit the user typed, even when commas or spaces move.
function useMasked(mask, { value, defaultValue, onChange, onValueChange }) {
  const ref = React.useRef(null); const caret = React.useRef(null);
  const [inner, setInner] = React.useState(() => mask(defaultValue ?? '').value);
  const raw = value !== undefined ? String(value ?? '') : inner;
  const display = mask(raw).display;
  React.useLayoutEffect(() => { if (caret.current != null && ref.current && document.activeElement === ref.current) { ref.current.setSelectionRange(caret.current, caret.current); caret.current = null; } });
  const handle = (e) => {
    const el = e.target; const n = significantBefore(el.value, el.selectionStart ?? el.value.length); const m = mask(el.value);
    caret.current = caretAfter(m.display, n);
    if (value === undefined) setInner(m.value);
    onValueChange && onValueChange(m.value);
    onChange && onChange(m.value);
  };
  return { ref, display, raw, handle };
}
const fieldProps = ['label', 'hint', 'error', 'optional', 'required', 'className', 'value', 'defaultValue', 'onChange', 'onValueChange', 'decimals', 'id'];
const pass = (p) => { const r = {}; for (const k in p) if (!fieldProps.includes(k)) r[k] = p[k]; return r; };

/** ₹ amount. onChange receives the plain value ('100000.50'), not the event. Shows 1,00,000.50 while typing. */
export function AmountInput(p) {
  const decimals = p.decimals ?? 2;
  const m = useMasked((s) => maskAmountIN(s, { decimals }), p);
  return h(Field, { label: p.label, hint: p.hint, error: p.error, optional: p.optional, required: p.required, id: p.id, className: p.className }, (c) =>
    h('div', { className: 'md-affix', style: { '--md-affix': 1 } }, h('span', { className: 'md-affix-text', 'aria-hidden': true }, '₹'),
      h('input', { ...pass(p), ...c, ref: m.ref, type: 'text', inputMode: decimals ? 'decimal' : 'numeric', autoComplete: 'off', className: 'md-input md-input-affixed', value: m.display, onChange: m.handle,
        'aria-label': p['aria-label'] || (typeof p.label === 'string' ? `${p.label}, in rupees` : undefined) })));
}
/** Indian mobile number. Fixed +91; onChange receives 10 digits. Validate with isMobileIN. */
export function PhoneInput(p) {
  const m = useMasked(maskPhoneIN, p);
  return h(Field, { label: p.label, hint: p.hint, error: p.error, optional: p.optional, required: p.required, id: p.id, className: p.className }, (c) =>
    h('div', { className: 'md-affix', style: { '--md-affix': 3 } }, h('span', { className: 'md-affix-text', 'aria-hidden': true }, '+91'),
      h('input', { ...pass(p), ...c, ref: m.ref, type: 'tel', inputMode: 'numeric', autoComplete: 'tel-national', className: 'md-input md-input-affixed', value: m.display, onChange: m.handle })));
}
