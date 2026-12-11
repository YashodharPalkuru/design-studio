// Monodot dates: Calendar, DatePicker, DateRangePicker. India first: day-first input (DD/MM/YYYY), weeks start on Sunday,
// "today" is the date in IST, financial-year presets, English or Hindi labels (locale 'en' | 'hi').
// Keyboard: WAI-ARIA APG Date Picker Dialog + Grid. Range behaviour: React Aria RangeCalendar (click start, click end, preview between).
import * as React from 'react';
import { Icon, IconButton, logicalKey, useStrings, defaultStrings } from './monodot.js';
import { fwd, useMergedRef, joinIds } from './react-util.js';
import { todayIST, addDays, addMonths, startOfMonth, startOfWeek, endOfWeek, monthGrid, compareDates, parseDateInput, formatDate, formatDateRange, labelsFor, rangePresets, inRange, clampDate } from './date-core.js';
export { todayIST, addDays, addMonths, formatDate, formatDateRange, parseDateInput, rangePresets, financialYear, monthGrid, labelsFor } from './date-core.js';

const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');
const isHi = (l) => String(l || '').toLowerCase().startsWith('hi');

/* ---------- Calendar (single date or range) ---------- */
export const Calendar = fwd(function Calendar({ value, defaultValue, onChange, range = false, min, max, isDateDisabled, locale = 'en', weekStart = 0, months = 1, today: todayProp, label, autoFocus, className, ref: outer, ...rest }) {
  const L = labelsFor(locale); const today = todayProp || todayIST();
  const [inner, setInner] = React.useState(defaultValue ?? (range ? { start: null, end: null } : null));
  const cur = value !== undefined ? value : inner;
  const sel = range ? cur || { start: null, end: null } : { start: cur, end: cur };
  const [anchor, setAnchor] = React.useState(null); const [hover, setHover] = React.useState(null);
  const [focused, setFocused] = React.useState(() => clampDate(sel.start || today, min, max));
  const [view, setView] = React.useState(() => startOfMonth(focused));
  const [msg, setMsg] = React.useState('');
  const root = React.useRef(null); const rootRef = useMergedRef(root, outer); const wantFocus = React.useRef(!!autoFocus);
  const id = React.useId();
  const disabled = (d) => (min && d < min) || (max && d > max) || (isDateDisabled ? !!isDateDisabled(d) : false);
  const last = addMonths(view, months - 1);
  const moveTo = (d) => { d = clampDate(d, min, max); setFocused(d); const m = startOfMonth(d); if (m < view) setView(m); else if (m > last) setView(addMonths(m, -(months - 1))); wantFocus.current = true; };
  React.useEffect(() => { if (!wantFocus.current || !root.current) return; wantFocus.current = false; const b = root.current.querySelector(`[data-date="${focused}"]`); b && b.focus(); });
  const commit = (v) => { if (value === undefined) setInner(v); onChange && onChange(v); };
  const pick = (d) => {
    if (disabled(d)) return; setFocused(d);
    if (!range) { commit(d); return; }
    if (!anchor) { setAnchor(d); setMsg(`${L.start}: ${formatDate(d, { style: 'long', locale })}. ${L.end}?`); return; }
    const [s, e] = compareDates(d, anchor) < 0 ? [d, anchor] : [anchor, d];
    setAnchor(null); setHover(null); setMsg(`${formatDateRange(s, e, { locale })} ${L.selected}`); commit({ start: s, end: e });
  };
  const onKey = (e) => {
    const k = logicalKey(e); let d = null;
    if (k === 'ArrowLeft') d = addDays(focused, -1); else if (k === 'ArrowRight') d = addDays(focused, 1);
    else if (k === 'ArrowUp') d = addDays(focused, -7); else if (k === 'ArrowDown') d = addDays(focused, 7);
    else if (k === 'Home') d = startOfWeek(focused, weekStart); else if (k === 'End') d = endOfWeek(focused, weekStart);
    else if (k === 'PageUp') d = addMonths(focused, e.shiftKey ? -12 : -1); else if (k === 'PageDown') d = addMonths(focused, e.shiftKey ? 12 : 1);
    if (d) { e.preventDefault(); moveTo(d); if (anchor) setHover(clampDate(d, min, max)); }
  };
  const lo = anchor && hover ? (hover < anchor ? hover : anchor) : sel.start; const hi = anchor && hover ? (hover < anchor ? anchor : hover) : anchor ? anchor : sel.end;
  // At min/max the month buttons are aria-disabled, not disabled: a disabled button drops focus to <body> (APG Date Picker Dialog).
  const atMin = !!min && view <= startOfMonth(min); const atMax = !!max && addMonths(last, 1) > max;
  const heads = Array.from({ length: 7 }, (_, i) => (i + weekStart) % 7);
  const grid = (m, gi) => {
    const tid = `${id}-t${gi}`;
    return h('div', { key: m, className: 'md-cal-month' },
      h('div', { id: tid, className: 'md-cal-title', 'aria-live': gi === 0 ? 'polite' : undefined }, formatDate(m, { style: 'month', locale })),
      h('table', { role: 'grid', className: 'md-cal-grid', 'aria-labelledby': tid, 'aria-multiselectable': range || undefined },
        h('thead', null, h('tr', null, heads.map((d) => h('th', { key: d, scope: 'col', abbr: L.days[d] }, h('span', { 'aria-hidden': true }, L.daysShort[d]), h('span', { className: 'md-visually-hidden' }, L.days[d]))))),
        h('tbody', null, monthGrid(m, weekStart).map((w, wi) => h('tr', { key: wi }, w.map(({ date, outside }) => {
          if (outside) return h('td', { key: date, role: 'gridcell', className: 'md-cal-out' });
          const dis = disabled(date); const isSel = range ? inRange(date, lo, hi) || date === anchor : date === sel.start;
          const edge = range && (date === lo || date === hi);
          return h('td', { key: date, role: 'gridcell', 'aria-selected': isSel ? 'true' : undefined, className: cx(isSel && 'is-sel', range && isSel && 'is-range', edge && 'is-edge', date === lo && 'is-lo', date === hi && 'is-hi') },
            h('button', { type: 'button', 'data-date': date, tabIndex: date === focused ? 0 : -1, className: cx('md-cal-day', date === today && 'is-today'),
              'aria-label': formatDate(date, { style: 'long', locale }) + (date === today ? `, ${L.today}` : ''), 'aria-current': date === today ? 'date' : undefined, 'aria-disabled': dis || undefined,
              onClick: () => pick(date), onMouseEnter: () => anchor && !dis && setHover(date), onFocus: () => { if (focused !== date) setFocused(date); if (anchor && !dis) setHover(date); } }, Number(date.slice(8))));
        }))))));
  };
  return h('div', { ...rest, ref: rootRef, className: cx('md-cal', months > 1 && 'is-multi', className), role: 'group', 'aria-label': label || (range ? L.choose : L.chooseDate), lang: isHi(locale) ? 'hi' : undefined, onKeyDown: onKey },
    h('div', { className: 'md-cal-nav' },
      h(IconButton, { icon: 'chevron-left', label: L.prevMonth, variant: 'ghost', size: 'sm', 'aria-disabled': atMin || undefined, onClick: () => { if (atMin) return; setView(addMonths(view, -1)); setFocused(clampDate(addMonths(focused, -1), min, max)); } }),
      h(IconButton, { icon: 'chevron-right', label: L.nextMonth, variant: 'ghost', size: 'sm', 'aria-disabled': atMax || undefined, onClick: () => { if (atMax) return; setView(addMonths(view, 1)); setFocused(clampDate(addMonths(focused, 1), min, max)); } })),
    h('div', { className: 'md-cal-months' }, Array.from({ length: months }, (_, i) => grid(addMonths(view, i), i))),
    h('div', { className: 'md-visually-hidden', role: 'status' }, msg));
});

/* ---------- Field parts shared by the pickers: the forms.js Field layout (label, hint, error, then control) ---------- */
// The format hint stays visible next to an error: the user needs it most when the date was wrong.
// The hidden "Error:" prefix: a StringsProvider override of `error` wins; otherwise the locale table's word (Hindi or English).
const useErrorPrefix = (L) => { const S = useStrings(); return S.error !== defaultStrings.error ? S.error : L.error + ' '; };
const fieldMsgs = (id, hint, err, L, prefix) => [
  h('div', { key: 'h', id: id + '-hint', className: 'md-field-hint' }, hint || L.format),
  err ? h('div', { key: 'e', id: id + '-error', className: 'md-field-error' }, h(Icon, { name: 'alert', size: 'sm' }), h('span', null, h('span', { className: 'md-visually-hidden' }, prefix), err)) : null];
const describedBy = (id, err) => (err ? `${id}-error ${id}-hint` : id + '-hint');
// Anchored popover on wider screens; on phones a bottom sheet over a scrim, with a handle, like Sheet.
// Named by aria-labelledby on a hidden copy of the label, which may be JSX. tabIndex -1 keeps focus inside when the panel's padding is clicked.
const popPanel = (p, id, title, label, className, kids) => p.open ? [h('div', { key: 's', className: 'md-date-scrim', 'aria-hidden': true }),
  h('div', { key: 'p', ref: p.panel, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id + '-dlg', tabIndex: -1, className, onKeyDown: p.onKeyDown },
    h('span', { id: id + '-dlg', hidden: true }, title, label ? ': ' : null, label), h('span', { className: 'md-sheet-handle md-date-handle', 'aria-hidden': true }), ...kids)] : null;

/* ---------- Popup shared by the pickers: modal dialog, focus trapped, Escape returns focus ---------- */
function usePopup() {
  const [open, setOpen] = React.useState(false); const btn = React.useRef(null); const panel = React.useRef(null);
  const close = React.useCallback((refocus = true) => { setOpen(false); if (refocus) setTimeout(() => btn.current && btn.current.focus(), 0); }, []);
  React.useEffect(() => {
    if (!open) return;
    // The calendar focuses its day itself (autoFocus); this only covers a panel without one.
    const t = setTimeout(() => { const p = panel.current; if (!p || p.contains(document.activeElement)) return; const el = p.querySelector('.md-cal-day[tabindex="0"]') || p.querySelector('button'); el && el.focus(); }, 0);
    // A press outside closes without moving focus (the user is going somewhere else); a tap on the phone scrim returns focus to the button.
    const away = (e) => { if (panel.current && !panel.current.contains(e.target) && !(btn.current && btn.current.contains(e.target))) close(!!(e.target.closest && e.target.closest('.md-date-scrim'))); };
    // Escape still closes if focus has left the panel (e.g. a click on its padding in a browser that does not focus it).
    const esc = (e) => { if (e.key === 'Escape' && panel.current && !panel.current.contains(document.activeElement)) { e.preventDefault(); close(); } };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { clearTimeout(t); document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    const els = [...panel.current.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), [tabindex="0"]')];
    if (!els.length) return; const first = els[0], lastEl = els[els.length - 1]; const at = els.indexOf(document.activeElement);
    if (e.shiftKey && at <= 0) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && (at === -1 || at === els.length - 1)) { e.preventDefault(); first.focus(); }
  };
  return { open, setOpen, close, btn, panel, onKeyDown };
}

// Text entry: parsed on blur. Day first. Invalid text keeps what was typed and shows a message.
function useDateText(iso, locale, onValid, { min, max }) {
  const L = labelsFor(locale);
  const [text, setText] = React.useState(iso ? formatDate(iso, { style: 'numeric' }) : ''); const [err, setErr] = React.useState(null);
  React.useEffect(() => { setText(iso ? formatDate(iso, { style: 'numeric' }) : ''); setErr(null); }, [iso]);
  const blur = () => {
    if (!text.trim()) { setErr(null); if (iso) onValid(null); return; }
    const d = parseDateInput(text);
    if (!d) return setErr(L.invalid);
    if (min && d < min) return setErr(`${L.beforeMin} ${formatDate(min, { locale })}`);
    if (max && d > max) return setErr(`${L.afterMax} ${formatDate(max, { locale })}`);
    setErr(null); setText(formatDate(d, { style: 'numeric' })); if (d !== iso) onValid(d);
  };
  return { text, setText, err, blur };
}

/* ---------- DatePicker ---------- */
export const DatePicker = fwd(function DatePicker({ label, value, defaultValue, onChange, min, max, isDateDisabled, locale = 'en', hint, error, disabled, weekStart = 0, today, name, className, id: idProp, ref, 'aria-describedby': ownDesc, ...rest }) {
  const L = labelsFor(locale); const auto = React.useId(); const id = idProp || auto;
  const [inner, setInner] = React.useState(defaultValue ?? null); const cur = value !== undefined ? value : inner;
  const set = (d) => { if (value === undefined) setInner(d); onChange && onChange(d); };
  const t = useDateText(cur, locale, set, { min, max }); const p = usePopup(); const prefix = useErrorPrefix(L);
  const err = error || t.err;
  return h('div', { ...rest, className: cx('md-field md-datepicker', err && 'has-error', className), lang: isHi(locale) ? 'hi' : undefined },
    h('label', { className: 'md-field-label', htmlFor: id }, label),
    ...fieldMsgs(id, hint, err, L, prefix),
    h('div', { className: 'md-date-row' },
      h('input', { ref, id, name, className: 'md-input', inputMode: 'numeric', autoComplete: 'off', placeholder: L.format, value: t.text, disabled, 'aria-describedby': joinIds(ownDesc, describedBy(id, err)), 'aria-invalid': err ? 'true' : undefined,
        onChange: (e) => t.setText(e.target.value), onBlur: t.blur, onKeyDown: (e) => { if (e.key === 'Enter') t.blur(); if (e.key === 'ArrowDown' && e.altKey) { e.preventDefault(); p.setOpen(true); } } }),
      h('button', { ref: p.btn, type: 'button', className: 'md-iconbtn md-iconbtn-ghost', disabled, 'aria-label': `${L.chooseDate}${cur ? ', ' + formatDate(cur, { style: 'long', locale }) : ''}`, 'aria-haspopup': 'dialog', 'aria-expanded': p.open, onClick: () => p.setOpen(!p.open) }, h(Icon, { name: 'calendar' }))),
    popPanel(p, id, L.chooseDate, label, 'md-date-pop', [
      h(Calendar, { key: 'c', value: cur, onChange: (d) => { set(d); p.close(); }, min, max, isDateDisabled, locale, weekStart, today, autoFocus: true }),
      h('div', { key: 'f', className: 'md-date-foot' },
        h('button', { type: 'button', className: 'md-btn md-btn-ghost md-btn-sm', onClick: () => { set(clampDate(today || todayIST(), min, max)); p.close(); } }, L.today),
        h('button', { type: 'button', className: 'md-btn md-btn-ghost md-btn-sm', onClick: () => p.close() }, L.cancel))]));
});

/* ---------- DateRangePicker ---------- */
// value: { start, end } ISO dates or null. presets: true (Today ... last financial year), false, or your own [{ id, label, start, end }].
export const DateRangePicker = fwd(function DateRangePicker({ label, value, defaultValue, onChange, min, max, isDateDisabled, locale = 'en', hint, error, disabled, presets = true, months = 2, weekStart = 0, today, startLabel, endLabel, className, id: idProp, ...rest }) {
  const L = labelsFor(locale); const auto = React.useId(); const id = idProp || auto;
  const [inner, setInner] = React.useState(defaultValue ?? { start: null, end: null }); const cur = value !== undefined ? value || { start: null, end: null } : inner;
  const set = (v) => { if (value === undefined) setInner(v); onChange && onChange(v); };
  const ts = useDateText(cur.start, locale, (d) => set({ start: d, end: cur.end && d && cur.end < d ? null : cur.end }), { min, max });
  const te = useDateText(cur.end, locale, (d) => set({ start: cur.start, end: d }), { min: cur.start || min, max });
  const p = usePopup(); const prefix = useErrorPrefix(L);
  const list = presets === true ? rangePresets(today || todayIST(), locale).filter((x) => (!min || x.start >= min) && (!max || x.end <= max)) : presets || [];
  const err = error || ts.err || te.err; const desc = describedBy(id, err);
  const [phone, setPhone] = React.useState(false);
  React.useEffect(() => { if (typeof matchMedia !== 'function') return; const mq = matchMedia('(max-width: 599.98px)'); const f = () => setPhone(mq.matches); f(); mq.addEventListener && mq.addEventListener('change', f); return () => mq.removeEventListener && mq.removeEventListener('change', f); }, []);
  return h('fieldset', { ...rest, className: cx('md-fieldset md-field md-datepicker md-daterange', err && 'has-error', className), lang: isHi(locale) ? 'hi' : undefined }, // the error and hint are described on each input, not also on the group (read once per input)
    h('legend', { className: 'md-field-label' }, label),
    ...fieldMsgs(id, hint, err, L, prefix),
    h('div', { className: 'md-date-row' },
      h('input', { id: id + '-s', className: 'md-input', inputMode: 'numeric', autoComplete: 'off', placeholder: L.format, 'aria-label': startLabel || L.start, value: ts.text, disabled, 'aria-invalid': ts.err || error ? 'true' : undefined, 'aria-describedby': desc, onChange: (e) => ts.setText(e.target.value), onBlur: ts.blur, onKeyDown: (e) => e.key === 'Enter' && ts.blur() }),
      h('span', { className: 'md-date-dash', 'aria-hidden': true }, '–'),
      h('input', { id: id + '-e', className: 'md-input', inputMode: 'numeric', autoComplete: 'off', placeholder: L.format, 'aria-label': endLabel || L.end, value: te.text, disabled, 'aria-invalid': te.err || error ? 'true' : undefined, 'aria-describedby': desc, onChange: (e) => te.setText(e.target.value), onBlur: te.blur, onKeyDown: (e) => e.key === 'Enter' && te.blur() }),
      h('button', { ref: p.btn, type: 'button', className: 'md-iconbtn md-iconbtn-ghost', disabled, 'aria-label': `${L.choose}${cur.start ? ', ' + formatDateRange(cur.start, cur.end, { locale }) : ''}`, 'aria-haspopup': 'dialog', 'aria-expanded': p.open, onClick: () => p.setOpen(!p.open) }, h(Icon, { name: 'calendar-range' }))),
    popPanel(p, id, L.choose, label, 'md-date-pop md-range-pop', [
      list.length ? h('div', { key: 'r', className: 'md-range-presets', role: 'group', 'aria-label': L.presets }, list.map((x) => h('button', { key: x.id, type: 'button', className: cx('md-range-preset', cur.start === x.start && cur.end === x.end && 'is-on md-is-selected'), 'aria-pressed': cur.start === x.start && cur.end === x.end,
        onClick: () => { set({ start: x.start, end: x.end }); p.close(); } }, x.label))) : null,
      h(Calendar, { key: 'c', range: true, value: cur, onChange: (v) => { set(v); p.close(); }, min, max, isDateDisabled, locale, weekStart, today, months: phone ? 1 : months, autoFocus: true })]));
});
