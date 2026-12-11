// Monodot React Native 0.4.0: the web components a phone app needs that were missing. Same prop names as the web library.
// Textarea, Select, Slider, Sheet, Menu, Accordion, Pagination, Stack, TopBar, NavBar, DatePicker, Table.
// Web only (no phone equivalent, or a native library does it better): Sidebar, AppShell, SiteHeader, Breadcrumb, Tooltip,
// Popover, Combobox, FileUpload, DataTable, TreeView, CommandPalette, PageTransition. See README "Web only".
// Not yet run on a device: tested against the react-native stub (structure, accessibility props, state).
import * as React from 'react';
import { View, Pressable, Modal, ScrollView, PanResponder } from 'react-native';
import { useMonodot } from './theme.js';
import { Text, Icon, IconButton, Button, Input } from './components.js';
import { Calendar } from './advanced.js';
import { todayIST, formatDate, labelsFor } from './date-core.js';

const h = React.createElement;
const HIT = 44;
const useControlled = (value, initial, onChange) => {
  const [own, set] = React.useState(initial); const cur = value !== undefined ? value : own;
  return [cur, (v) => { if (value === undefined) set(v); onChange && onChange(v); }];
};
const fieldMsg = (t, c, hint, error) => (error || hint ? h(Text, { variant: 'body-s', style: { color: error ? c['accent-text'] : c['ink-2'] }, accessibilityLiveRegion: error ? 'polite' : undefined }, (error ? '● ' : '') + (error || hint)) : null);

/* ---------- Textarea ---------- */
/** Multi-line Input. maxLength shows a "12/70" counter that follows the value (also when the parent resets it). */
export function Textarea({ rows = 4, maxLength, value, defaultValue, onChangeText, style, ...rest }) {
  const { t } = useMonodot(); const [typed, setTyped] = React.useState(String(defaultValue ?? '').length);
  const len = value != null ? String(value).length : typed; const lh = t.type.body['line-height'];
  return h(View, { style: { gap: 4 } },
    h(Input, { ...rest, multiline: true, maxLength, value, defaultValue, textAlignVertical: 'top', onChangeText: (s) => { setTyped(s.length); onChangeText && onChangeText(s); },
      style: [{ height: undefined, minHeight: rows * lh + t.space[3] * 2, paddingVertical: t.space[3] }, style] }),
    maxLength ? h(Text, { variant: 'caption', tone: 'secondary', style: { alignSelf: 'flex-end' } }, `${len}/${maxLength}`) : null);
}

/* ---------- Sheet (bottom) ---------- */
/** Bottom sheet. onClose and onOpenChange(false) fire on the close button, the scrim and the Android back button. */
export function Sheet({ open, onClose, onOpenChange, title, children }) {
  const { t, c } = useMonodot(); const d = t.component.dialog;
  const ask = () => { onClose && onClose(); onOpenChange && onOpenChange(false); };
  return h(Modal, { visible: !!open, transparent: true, animationType: 'slide', onRequestClose: ask },
    h(View, { style: { flex: 1, justifyContent: 'flex-end' } },
      h(Pressable, { accessible: false, onPress: ask, style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: d.scrim } }),
      h(View, { accessibilityViewIsModal: true, style: { maxHeight: '85%', backgroundColor: d.bg, borderTopLeftRadius: d.radius, borderTopRightRadius: d.radius, paddingHorizontal: t.space[4], paddingBottom: t.space[5], gap: t.space[3] } },
        h(View, { style: { alignSelf: 'center', width: 32, height: 4, borderRadius: 2, marginTop: t.space[2], backgroundColor: t.component.sheet.handle } }),
        h(View, { style: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } },
          h(Text, { variant: 'heading', accessibilityRole: 'header' }, title), h(IconButton, { icon: 'x', label: 'Close', variant: 'ghost', size: 'sm', onPress: ask })),
        h(ScrollView, null, children))));
}

/* ---------- Select ---------- */
/** A field that opens a bottom sheet of options (radio semantics). onChange gets the value. */
export function Select({ label, options = [], value, defaultValue, onChange, placeholder = 'Choose', hint, error, disabled }) {
  const { t, c } = useMonodot(); const i = t.component.input; const [open, setOpen] = React.useState(false);
  const [cur, set] = useControlled(value, defaultValue, onChange); const chosen = options.find((o) => o.value === cur);
  return h(View, { style: { gap: t.space[2] } },
    label ? h(Text, { variant: 'label', tone: 'secondary' }, label) : null,
    h(Pressable, { accessibilityRole: 'button', accessibilityLabel: `${label ?? ''}${label ? ': ' : ''}${chosen ? chosen.label : placeholder}`, accessibilityHint: error || hint, accessibilityState: { disabled: !!disabled, expanded: open },
      disabled, onPress: () => setOpen(true),
      style: { flexDirection: 'row', alignItems: 'center', height: i.height, borderRadius: i.radius, borderWidth: 1, borderColor: error ? i['border-error'] : i.border, backgroundColor: i.bg, paddingHorizontal: i['padding-x'], opacity: disabled ? t.opacity.disabled : 1 } },
      h(Text, { style: { flex: 1, color: chosen ? c.ink : c['ink-2'] } }, chosen ? chosen.label : placeholder), h(Icon, { name: 'chevron-down', size: 16, color: c['ink-2'] })),
    fieldMsg(t, c, hint, error),
    h(Sheet, { open, onClose: () => setOpen(false), title: label || placeholder },
      h(View, { accessibilityRole: 'radiogroup', accessibilityLabel: label }, options.map((o) => h(Pressable, { key: o.value, accessibilityRole: 'radio', accessibilityLabel: o.label, accessibilityState: { selected: o.value === cur, disabled: !!o.disabled },
        disabled: o.disabled, onPress: () => { set(o.value); setOpen(false); },
        style: { flexDirection: 'row', alignItems: 'center', minHeight: HIT + 4, gap: t.space[3], opacity: o.disabled ? t.opacity.disabled : 1 } },
        h(Text, { style: { flex: 1 } }, o.label), o.value === cur ? h(Icon, { name: 'check', size: 20 }) : null)))));
}

/* ---------- Slider ---------- */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** Drag the track, or (screen readers) swipe up/down: role adjustable with increment/decrement. format sets the spoken and shown value. */
export function Slider({ label, min = 0, max = 100, step = 1, value, defaultValue, onChange, format = String, disabled }) {
  const { t, c } = useMonodot(); const s = t.component.slider; const [cur, set] = useControlled(value, defaultValue ?? min, onChange);
  const w = React.useRef(0); const snap = (v) => clamp(Math.round((v - min) / step) * step + min, min, max);
  const at = (x) => snap(min + (clamp(x, 0, w.current) / (w.current || 1)) * (max - min));
  const latest = React.useRef(cur); latest.current = cur; const setRef = React.useRef(set); setRef.current = set;
  const pan = React.useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !disabled, onMoveShouldSetPanResponder: () => !disabled,
    onPanResponderGrant: (e) => { const v = at(e.nativeEvent.locationX); if (v !== latest.current) setRef.current(v); },
    onPanResponderMove: (e) => { const v = at(e.nativeEvent.locationX); if (v !== latest.current) setRef.current(v); } }), [disabled, min, max, step]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = (cur - min) / (max - min || 1);
  return h(View, { style: { gap: t.space[2], opacity: disabled ? t.opacity.disabled : 1 } },
    h(View, { style: { flexDirection: 'row', justifyContent: 'space-between' } }, h(Text, { variant: 'label', tone: 'secondary' }, label), h(Text, { variant: 'heading' }, format(cur))),
    h(View, { ...pan.panHandlers, accessible: true, accessibilityRole: 'adjustable', accessibilityLabel: label, accessibilityState: { disabled: !!disabled },
      accessibilityValue: { min, max, now: cur, text: format(cur) }, accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
      onAccessibilityAction: (e) => { if (disabled) return; const d = e.nativeEvent.actionName === 'increment' ? step : -step; set(snap(cur + d)); },
      onLayout: (e) => { w.current = e.nativeEvent.layout.width; }, style: { height: HIT, justifyContent: 'center' } },
    h(View, { style: { height: 4, borderRadius: 2, backgroundColor: s.track } }, h(View, { style: { width: `${pct * 100}%`, height: 4, borderRadius: 2, backgroundColor: s.fill } })),
    h(View, { style: { position: 'absolute', left: `${pct * 100}%`, marginLeft: -s.thumb / 2, width: s.thumb, height: s.thumb, borderRadius: s.thumb / 2, backgroundColor: s.fill, borderWidth: 2, borderColor: c.bg } })));
}

/* ---------- Menu (action sheet) ---------- */
/** On a phone a menu is a bottom action sheet. items: { label, icon, onPress | onClick, danger, disabled } or { separator: true }. */
export function Menu({ label, icon = 'more', items = [] }) {
  const { t, c } = useMonodot(); const [open, setOpen] = React.useState(false);
  return h(View, null, h(IconButton, { icon, label, variant: 'ghost', onPress: () => setOpen(true) }),
    h(Sheet, { open, onClose: () => setOpen(false), title: label },
      h(View, { accessibilityRole: 'menu' }, items.map((it, i) => it.separator ? h(View, { key: i, style: { height: 1, backgroundColor: c.line, marginVertical: t.space[1] } }) :
        h(Pressable, { key: i, accessibilityRole: 'menuitem', accessibilityLabel: it.label, accessibilityState: { disabled: !!it.disabled }, disabled: it.disabled,
          onPress: () => { setOpen(false); const fn = it.onPress || it.onClick; fn && fn(); },
          style: { flexDirection: 'row', alignItems: 'center', gap: t.space[3], minHeight: HIT + 4, opacity: it.disabled ? t.opacity.disabled : 1 } },
          it.icon ? h(Icon, { name: it.icon, size: 20, color: it.danger ? c['accent-text'] : c.ink }) : null, h(Text, { style: { color: it.danger ? c['accent-text'] : c.ink } }, it.label))))));
}

/* ---------- Accordion ---------- */
/** open + onOpenChange: controlled (ids of the open items). defaultOpen: uncontrolled start. multiple: more than one open. */
export function Accordion({ items, multiple, open, defaultOpen, onOpenChange }) {
  const { t, c } = useMonodot(); const [cur, set] = useControlled(open, [].concat(defaultOpen || []), onOpenChange);
  const toggle = (id) => { const has = cur.includes(id); set(has ? cur.filter((x) => x !== id) : multiple ? [...cur, id] : [id]); };
  return h(View, null, items.map((it) => { const on = cur.includes(it.id);
    return h(View, { key: it.id, style: { borderBottomWidth: 1, borderBottomColor: c.line } },
      h(Pressable, { accessibilityRole: 'button', accessibilityLabel: typeof it.title === 'string' ? it.title : undefined, accessibilityState: { expanded: on }, onPress: () => toggle(it.id),
        style: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: t.space[3] } },
        h(Text, { variant: 'heading', style: { flex: 1 } }, it.title), h(Icon, { name: on ? 'chevron-up' : 'chevron-down', size: 20, color: c['ink-2'] })),
      on ? h(View, { style: { paddingBottom: t.space[4] } }, typeof it.content === 'string' ? h(Text, { tone: 'secondary' }, it.content) : it.content) : null); }));
}

/* ---------- Pagination ---------- */
/** Phone form: previous, "Page 3 of 12", next. */
export function Pagination({ page, defaultPage = 1, pageCount, onChange, label = 'Pagination' }) {
  const { t } = useMonodot(); const [cur, set] = useControlled(page, defaultPage, onChange);
  const go = (n) => { if (n >= 1 && n <= pageCount && n !== cur) set(n); };
  return h(View, { accessibilityLabel: label, style: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: t.space[4] } },
    h(IconButton, { icon: 'chevron-left', label: 'Previous page', size: 'sm', disabled: cur <= 1, onPress: () => go(cur - 1) }),
    h(Text, { variant: 'label', accessibilityLiveRegion: 'polite' }, `Page ${cur} of ${pageCount}`),
    h(IconButton, { icon: 'chevron-right', label: 'Next page', size: 'sm', disabled: cur >= pageCount, onPress: () => go(cur + 1) }));
}

/* ---------- Stack ---------- */
/** gap: a step of the space scale (0–9), like the web Stack. */
export function Stack({ direction = 'column', gap = 4, align, justify, wrap, style, children }) {
  const { t } = useMonodot();
  return h(View, { style: [{ flexDirection: direction, gap: t.space[gap] ?? t.space[4], alignItems: align, justifyContent: justify, flexWrap: wrap ? 'wrap' : undefined }, style] }, children);
}

/* ---------- TopBar, NavBar ---------- */
export function TopBar({ title, onBack, leading, actions }) {
  const { t } = useMonodot();
  return h(View, { style: { flexDirection: 'row', alignItems: 'center', height: t.component.topbar.height, paddingHorizontal: t.space[2], gap: t.space[2] } },
    onBack ? h(IconButton, { icon: 'chevron-left', label: 'Back', variant: 'ghost', onPress: onBack }) : leading || null,
    h(Text, { variant: 'title', accessibilityRole: 'header', numberOfLines: 1, style: { flex: 1, paddingHorizontal: onBack || leading ? 0 : t.space[2] } }, title),
    actions ? h(View, { style: { flexDirection: 'row', gap: t.space[1] } }, actions) : null);
}
/** Bottom tab bar: icon tabs with a dot under the current one (same look as web NavBar). Works beside any navigation library. */
export function NavBar({ items, value, defaultValue, onChange, label = 'Main' }) {
  const { t, c } = useMonodot(); const [cur, set] = useControlled(value, defaultValue ?? items[0]?.id, onChange); const size = t.component.nav['item-size'];
  return h(View, { accessibilityRole: 'tablist', accessibilityLabel: label, style: { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.bg } },
    items.map((it) => h(Pressable, { key: it.id, accessibilityRole: 'tab', accessibilityLabel: it.label, accessibilityState: { selected: it.id === cur }, onPress: () => set(it.id),
      style: { width: size, height: size, alignItems: 'center', justifyContent: 'center' } },
      h(Icon, { name: it.icon, color: it.id === cur ? c.ink : c['ink-2'] }),
      it.id === cur ? h(View, { style: { position: 'absolute', bottom: 8, width: 4, height: 4, borderRadius: 2, backgroundColor: t.component.nav.indicator } }) : null)));
}

/* ---------- DatePicker ---------- */
/** One date: a field that opens the Calendar in a bottom sheet. value 'YYYY-MM-DD'. */
export function DatePicker({ label, value, defaultValue, onChange, min, max, isDateDisabled, locale = 'en', weekStart = 0, today, hint, error, disabled }) {
  const { t, c } = useMonodot(); const L = labelsFor(locale); const i = t.component.input; const [open, setOpen] = React.useState(false);
  const [cur, set] = useControlled(value, defaultValue ?? null, onChange);
  const text = cur ? formatDate(cur, { locale }) : L.chooseDate;
  return h(View, { style: { gap: t.space[2] } },
    h(Text, { variant: 'label', tone: 'secondary' }, label),
    h(Pressable, { accessibilityRole: 'button', accessibilityLabel: `${label}: ${cur ? formatDate(cur, { style: 'long', locale }) : L.chooseDate}`, accessibilityHint: error || hint, accessibilityState: { disabled: !!disabled }, disabled, onPress: () => setOpen(true),
      style: { flexDirection: 'row', alignItems: 'center', gap: t.space[2], height: i.height, borderRadius: i.radius, borderWidth: 1, borderColor: error ? i['border-error'] : i.border, backgroundColor: i.bg, paddingHorizontal: i['padding-x'], opacity: disabled ? t.opacity.disabled : 1 } },
      h(Icon, { name: 'calendar', size: 20, color: c['ink-2'] }), h(Text, { style: { flex: 1, color: cur ? c.ink : c['ink-2'] } }, text)),
    fieldMsg(t, c, hint, error),
    h(Sheet, { open, onClose: () => setOpen(false), title: label },
      h(View, { style: { alignItems: 'center', gap: t.space[3] } },
        h(Calendar, { value: cur, onChange: (d) => { set(d); setOpen(false); }, min, max, isDateDisabled, locale, weekStart, today }),
        h(Button, { variant: 'ghost', onPress: () => { set(today || todayIST()); setOpen(false); } }, L.today))));
}

/* ---------- Table ---------- */
/** Small read-only table (a few columns fit a phone). For more columns use cards (List) instead. */
export function Table({ columns, rows, caption, rowKey = 'id', empty = 'No data yet' }) {
  const { t, c } = useMonodot(); const tb = t.component.table;
  const cell = (col, content, head) => h(View, { key: col.key, style: { flex: col.numeric ? 0 : 1, minWidth: col.numeric ? 72 : 0, paddingHorizontal: t.space[2] } },
    h(Text, { variant: head ? 'label' : 'body-s', style: { color: head ? tb.header : c.ink, textAlign: col.numeric ? 'right' : 'left', fontVariant: col.numeric ? ['tabular-nums'] : undefined } }, content));
  const row = (key, kids, last) => h(View, { key, style: { flexDirection: 'row', alignItems: 'center', minHeight: HIT + 4, borderBottomWidth: last ? 0 : 1, borderBottomColor: tb.divider } }, kids);
  return h(View, { accessibilityLabel: caption },
    row('head', columns.map((col) => cell(col, col.label, true))),
    rows.length ? rows.map((r, i) => row(r[rowKey] ?? i, columns.map((col) => cell(col, col.render ? col.render(r) : r[col.key])), i === rows.length - 1))
      : h(Text, { tone: 'secondary', style: { paddingVertical: t.space[4], textAlign: 'center' } }, empty));
}
