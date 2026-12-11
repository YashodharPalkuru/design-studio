// Monodot React Native 0.3.0 additions: ₹ and phone inputs, ErrorSummary, toast queue + snackbar, Calendar, DateRangePicker, SkeletonText.
// Same logic as web (mask.js and date-core.js are copied from packages/react by npm run sync:native). Not yet run on a device.
import * as React from 'react';
import { View, Pressable, TextInput, Modal, Animated, AccessibilityInfo } from 'react-native';
import { useMonodot, useReducedMotion } from './theme.js';
import { Text, Icon, IconButton, Button, Skeleton } from './components.js';
import { maskAmountIN, maskPhoneIN } from './mask.js';
import { todayIST, addMonths, startOfMonth, monthGrid, formatDate, formatDateRange, labelsFor, rangePresets, inRange, compareDates } from './date-core.js';
export { maskAmountIN, maskPhoneIN, isMobileIN } from './mask.js';
export { todayIST, formatDate, formatDateRange, parseDateInput, rangePresets, financialYear } from './date-core.js';

const h = React.createElement;

/* ---------- Masked inputs ---------- */
function Affixed({ label, hint, error, optional, prefix, mask, value, defaultValue, onChange, keyboardType, ...rest }) {
  const { t, c } = useMonodot(); const i = t.component.input; const [focus, setFocus] = React.useState(false);
  const [inner, setInner] = React.useState(() => mask(defaultValue ?? '').value); const raw = value !== undefined ? String(value ?? '') : inner;
  const change = (s) => { const m = mask(s); if (value === undefined) setInner(m.value); onChange && onChange(m.value); };
  return h(View, { style: { gap: t.space[2] } },
    h(Text, { variant: 'label', tone: 'secondary' }, label + (optional ? ' (optional)' : '')),
    h(View, { style: { flexDirection: 'row', alignItems: 'center', height: i.height, borderRadius: i.radius, paddingHorizontal: i['padding-x'], backgroundColor: i.bg, borderWidth: focus ? 2 : 1, borderColor: error ? i['border-error'] : focus ? c.ink : i.border, gap: t.space[2] } },
      h(Text, { tone: 'secondary', accessibilityElementsHidden: true, importantForAccessibility: 'no' }, prefix),
      h(TextInput, { accessibilityLabel: label, accessibilityHint: error || hint, keyboardType, placeholderTextColor: c['ink-2'], ...rest, value: mask(raw).display, onChangeText: change,
        onFocus: () => setFocus(true), onBlur: () => setFocus(false), style: { flex: 1, color: c.ink, fontSize: t.type.body['font-size'], fontVariant: ['tabular-nums'] } })),
    error || hint ? h(Text, { variant: 'body-s', style: { color: error ? c['accent-text'] : c['ink-2'] }, accessibilityLiveRegion: error ? 'polite' : undefined }, (error ? '● ' : '') + (error || hint)) : null);
}
/** ₹ amount with Indian grouping. onChange gets '100000.50'. */
export function AmountInput({ decimals = 2, ...p }) { return h(Affixed, { ...p, prefix: '₹', keyboardType: decimals ? 'decimal-pad' : 'number-pad', mask: (s) => maskAmountIN(s, { decimals }) }); }
/** Indian mobile, fixed +91. onChange gets 10 digits. */
export function PhoneInput(p) { return h(Affixed, { ...p, prefix: '+91', keyboardType: 'phone-pad', textContentType: 'telephoneNumber', autoComplete: 'tel', mask: maskPhoneIN }); }

/** Error list at the top of a form. onPressError(id) should focus that field (keep refs in your form). */
export function ErrorSummary({ title = 'There is a problem', errors, onPressError }) {
  const { t, c } = useMonodot(); const s = t.component['error-summary'];
  React.useEffect(() => { if (errors.length) AccessibilityInfo.announceForAccessibility?.(`${title}. ${errors.map((e) => e.message).join('. ')}`); }, [errors.map((e) => e.id).join('|')]);
  if (!errors.length) return null;
  return h(View, { accessibilityRole: 'alert', style: { borderLeftWidth: s['border-width'], borderLeftColor: s.border, backgroundColor: c.surface, borderRadius: t.radius.md, padding: t.space[4], gap: t.space[2] } },
    h(Text, { variant: 'heading' }, title),
    errors.map((e) => h(Pressable, { key: e.id, accessibilityRole: 'link', onPress: () => onPressError && onPressError(e.id), style: { minHeight: t.component.hit.min, justifyContent: 'center' } },
      h(Text, { style: { color: c['accent-text'], textDecorationLine: 'underline' } }, e.message))));
}

/* ---------- Toasts + Snackbar ---------- */
const Ctx = React.createContext(null);
const uid = () => Math.random().toString(36).slice(2);
/** Toasts queue (max visible from tokens), snackbar one at a time. Each new message is announced to the screen reader. */
export function ToastProvider({ children, duration, snackbarDuration }) {
  const { t, c } = useMonodot(); const max = t.component.toast['max-visible'];
  const base = { toast: duration ?? t.component.toast.duration, snackbar: snackbarDuration ?? t.component.snackbar.duration };
  const [items, setItems] = React.useState([]);
  const dismiss = React.useCallback((id) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const add = React.useCallback((kind, msg, o = {}) => { if (o.variant === 'error') o = { ...o, variant: 'alert' }; // same word as Alert's variant
    const id = o.id || uid(); const ms = o.duration || (o.action ? Math.max(base[kind], t.component.snackbar['action-min-duration']) : base[kind]);
    setItems((xs) => [...xs.filter((x) => x.id !== id), { kind, msg, ...o, id, ms }]); AccessibilityInfo.announceForAccessibility?.(typeof msg === 'string' ? msg + (o.action ? `. ${o.action.label} available` : '') : ''); return id; }, [base.toast, base.snackbar]);
  const visible = [...items.filter((x) => x.kind === 'toast').slice(0, max), ...items.filter((x) => x.kind === 'snackbar').slice(0, 1)];
  React.useEffect(() => { const ts = visible.filter((x) => !x.persist).map((x) => setTimeout(() => dismiss(x.id), x.ms)); return () => ts.forEach(clearTimeout); }, [visible.map((x) => x.id).join('|')]);
  const api = React.useMemo(() => { const f = (m, o) => add('toast', m, o); f.snackbar = (m, o) => add('snackbar', m, o); f.dismiss = dismiss; f.clear = () => setItems([]); return f; }, [add, dismiss]);
  const tt = t.component.toast;
  return h(Ctx.Provider, { value: api }, children,
    visible.length ? h(View, { pointerEvents: 'box-none', style: { position: 'absolute', left: t.space[4], right: t.space[4], bottom: t.space[6], gap: t.space[2] } },
      visible.map((x) => h(View, { key: x.id, accessibilityLiveRegion: x.variant === 'alert' ? 'assertive' : 'polite', style: { flexDirection: 'row', alignItems: 'center', minHeight: t.component.hit.min, gap: t.space[3], paddingLeft: t.space[4], paddingRight: t.space[1], borderRadius: tt.radius, backgroundColor: tt.bg } },
        h(Text, { variant: 'body-s', style: { flex: 1, color: tt.fg } }, x.msg),
        x.action ? h(Pressable, { accessibilityRole: 'button', onPress: () => { x.action.onClick && x.action.onClick(); x.action.onPress && x.action.onPress(); dismiss(x.id); }, style: { minHeight: t.component.hit.min, justifyContent: 'center', paddingHorizontal: t.space[2] } },
          h(Text, { variant: 'label', style: { color: tt.fg, textDecorationLine: 'underline' } }, x.action.label)) : null,
        h(Pressable, { accessibilityRole: 'button', accessibilityLabel: 'Dismiss', onPress: () => dismiss(x.id), style: { width: t.component.hit.min, height: t.component.hit.min, alignItems: 'center', justifyContent: 'center' } }, h(Icon, { name: 'x', size: t.size['icon-sm'], color: tt.fg }))))) : null);
}
export const useToast = () => { const v = React.useContext(Ctx); if (!v) throw new Error('useToast needs <ToastProvider>'); return v; };
export const useSnackbar = () => useToast().snackbar;

/* ---------- Calendar ---------- */
export function Calendar({ value, onChange, range = false, min, max, isDateDisabled, locale = 'en', weekStart = 0, today: todayProp }) {
  const { t, c } = useMonodot(); const k = t.component.calendar; const L = labelsFor(locale); const today = todayProp || todayIST();
  const sel = range ? value || { start: null, end: null } : { start: value, end: value };
  const [view, setView] = React.useState(startOfMonth(sel.start || today)); const [anchor, setAnchor] = React.useState(null);
  const off = (d) => (min && d < min) || (max && d > max) || (isDateDisabled ? !!isDateDisabled(d) : false);
  const pick = (d) => { if (off(d)) return; if (!range) return onChange && onChange(d); if (!anchor) { setAnchor(d); AccessibilityInfo.announceForAccessibility?.(`${L.start} ${formatDate(d, { style: 'long', locale })}. ${L.end}?`); return; }
    const [s, e] = compareDates(d, anchor) < 0 ? [d, anchor] : [anchor, d]; setAnchor(null); onChange && onChange({ start: s, end: e }); };
  const heads = Array.from({ length: 7 }, (_, i) => (i + weekStart) % 7);
  return h(View, { style: { gap: t.space[2] } },
    h(View, { style: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } },
      h(IconButton, { icon: 'chevron-left', label: L.prevMonth, variant: 'ghost', size: 'sm', onPress: () => setView(addMonths(view, -1)) }),
      h(Text, { variant: 'label', accessibilityRole: 'header', accessibilityLiveRegion: 'polite' }, formatDate(view, { style: 'month', locale })),
      h(IconButton, { icon: 'chevron-right', label: L.nextMonth, variant: 'ghost', size: 'sm', onPress: () => setView(addMonths(view, 1)) })),
    h(View, { style: { flexDirection: 'row' }, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' }, heads.map((d) => h(Text, { key: d, variant: 'caption', tone: 'secondary', style: { width: k['cell-size'], textAlign: 'center' } }, L.daysShort[d]))),
    monthGrid(view, weekStart).map((w, wi) => h(View, { key: wi, style: { flexDirection: 'row' } }, w.map(({ date, outside }) => {
      if (outside) return h(View, { key: date, style: { width: k['cell-size'], height: k['cell-size'] } });
      const lo = anchor || sel.start, hi = anchor ? anchor : sel.end; const on = range ? inRange(date, lo, hi) || date === anchor : date === sel.start; const edge = !range ? on : date === lo || date === hi || date === anchor; const dis = off(date);
      return h(View, { key: date, style: { width: k['cell-size'], height: k['cell-size'], backgroundColor: range && on && !edge ? k['range-bg'] : 'transparent' } },
        h(Pressable, { accessibilityRole: 'button', accessibilityLabel: formatDate(date, { style: 'long', locale }) + (date === today ? `, ${L.today}` : ''), accessibilityState: { selected: on, disabled: !!dis }, disabled: dis, onPress: () => pick(date),
          style: { flex: 1, borderRadius: k['cell-size'] / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: edge ? k['selected-bg'] : 'transparent', opacity: dis ? t.opacity.disabled : 1 } },
          h(Text, { variant: 'body-s', style: { color: edge ? k['selected-fg'] : c.ink, fontVariant: ['tabular-nums'], textDecorationLine: date === today ? 'underline' : 'none' } }, String(Number(date.slice(8))))));
    }))));
}

/** Two date fields that open a bottom sheet with presets and a calendar. value: { start, end }. */
export function DateRangePicker({ label, value, onChange, min, max, isDateDisabled, locale = 'en', presets = true, hint, error, today }) {
  const { t, c } = useMonodot(); const L = labelsFor(locale); const [open, setOpen] = React.useState(false); const cur = value || { start: null, end: null };
  const list = presets === true ? rangePresets(today || todayIST(), locale) : presets || [];
  const set = (v) => { onChange && onChange(v); setOpen(false); };
  return h(View, { style: { gap: t.space[2] } },
    h(Text, { variant: 'label', tone: 'secondary' }, label),
    h(Pressable, { accessibilityRole: 'button', accessibilityLabel: `${label}: ${cur.start ? formatDateRange(cur.start, cur.end, { locale }) : L.choose}`, accessibilityHint: error || hint, onPress: () => setOpen(true),
      style: { flexDirection: 'row', alignItems: 'center', gap: t.space[2], height: t.component.input.height, borderRadius: t.component.input.radius, borderWidth: 1, borderColor: error ? t.component.input['border-error'] : t.component.input.border, paddingHorizontal: t.component.input['padding-x'], backgroundColor: t.component.input.bg } },
      h(Icon, { name: 'calendar-range', size: t.size['icon-sm'], color: c['ink-2'] }), h(Text, { style: { flex: 1, color: cur.start ? c.ink : c['ink-2'] } }, cur.start ? formatDateRange(cur.start, cur.end, { locale }) : L.choose)),
    error || hint ? h(Text, { variant: 'body-s', style: { color: error ? c['accent-text'] : c['ink-2'] } }, error || hint) : null,
    h(Modal, { visible: open, transparent: true, animationType: 'slide', onRequestClose: () => setOpen(false) },
      h(View, { style: { flex: 1, justifyContent: 'flex-end', backgroundColor: t.component.dialog.scrim } },
        h(View, { accessibilityViewIsModal: true, style: { backgroundColor: c.surface, borderTopLeftRadius: t.radius.lg, borderTopRightRadius: t.radius.lg, padding: t.space[4], gap: t.space[3], alignItems: 'center' } },
          h(View, { style: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2], alignSelf: 'stretch' } }, list.map((p) => h(Button, { key: p.id, size: 'sm', variant: cur.start === p.start && cur.end === p.end ? 'inverse' : 'secondary', onPress: () => set({ start: p.start, end: p.end }) }, p.label))),
          h(Calendar, { range: true, value: cur, onChange: set, min, max, isDateDisabled, locale, today }),
          h(Button, { variant: 'ghost', onPress: () => setOpen(false) }, L.cancel)))));
}

/** Paragraph placeholder. Pulse stops under reduce motion (Skeleton handles it). */
export function SkeletonText({ lines = 3 }) {
  const { t } = useMonodot();
  return h(View, { style: { gap: t.space[2] }, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' }, Array.from({ length: lines }, (_, i) => h(Skeleton, { key: i, height: 12, width: i === lines - 1 ? '60%' : '100%' })));
}
