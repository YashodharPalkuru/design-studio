// Monodot React components. ESM source; no JSX, no build step needed.
// Peer: react@18 or 19. Styles: @studio/monodot-react/tokens.css + @studio/monodot-react/monodot.css.
import * as React from 'react';
import { createPortal } from 'react-dom';
import { ICONS, ALIASES } from './icons.js';
import { fwd, useMergedRef, joinIds, withStyle } from './react-util.js';
import { themeScript, createThemeScript, getThemePreference, setTheme, subscribeTheme, themeSnapshot } from './theme.js';
export { themeScript, createThemeScript, getThemePreference, setTheme };

const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');
// Deprecated prop aliases: still work, warn once in development. Removal planned for 1.0 (see CHANGELOG).
const warned = {};
const deprecated = (what, use) => { if (warned[what] || (typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'production')) return; warned[what] = 1; if (typeof console !== 'undefined') console.warn(`[monodot] ${what} is deprecated, use ${use}`); };
// Arrow keys in right-to-left text: ArrowLeft/ArrowRight swap so "next" always moves visually forward (APG, RTL).
export function logicalKey(e) {
  const k = e.key;
  if (k !== 'ArrowLeft' && k !== 'ArrowRight') return k;
  const el = e.currentTarget && e.currentTarget.nodeType === 1 ? e.currentTarget : e.target;
  const rtl = el && typeof getComputedStyle === 'function' && getComputedStyle(el).direction === 'rtl';
  return rtl ? (k === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft') : k;
}
const omit = (o, keys) => { const r = {}; for (const k in o) if (!keys.includes(k)) r[k] = o[k]; return r; };
// Number from a CSS custom property (a token: '4000ms' -> 4000), so timing defaults follow tokens.css. Falls back on the server.
const cssNum = (name, fb) => { if (typeof document === 'undefined') return fb; const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)); return Number.isFinite(v) ? v : fb; };
// React 18 warns about useLayoutEffect during server rendering.
const useIsoLayoutEffect = typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

/* ---------- Strings: every built-in word, in one table. <StringsProvider strings={{ ... }}> replaces any of them (e.g. Hindi). ---------- */
// Functions take the values they interpolate. Component props (label, emptyText, ...) still win over these.
const listOr = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}` : xs[0] || '');
const article = (w) => ((/^[A-Z0-9]{2,}/.test(w) ? /^[AEFHILMNORSX8]/ : /^[aeiou]/i).test(w) ? 'an' : 'a');
export const defaultStrings = {
  back: 'Back', close: 'Close', dismiss: 'Dismiss', menu: 'Menu', live: 'Live', main: 'Main', sidebar: 'Sidebar', breadcrumb: 'Breadcrumb',
  error: 'Error: ', optional: '(optional)', newTab: ' (opens in a new tab)', remove: (label) => `Remove ${label}`,
  notifications: 'Notifications', moreToasts: (n) => `+${n} more`,
  pagination: 'Pagination', previousPage: 'Previous page', nextPage: 'Next page', page: (n) => `Page ${n}`, pagesSkipped: (from, to) => `Pages ${from} to ${to} skipped`,
  noResults: 'No results', results: (n) => `${n} result${n === 1 ? '' : 's'}`, noData: 'No data yet', table: 'Table',
  dropHere: 'Drop here or', chooseFile: 'Choose file', chooseFiles: 'Choose files', selectedFiles: 'Selected files',
  fileTooLarge: (name, max, size) => `Choose a file smaller than ${max} (${name} is ${size})`,
  fileWrongType: (name, types) => `Choose ${article(types)} ${types} file (${name} is not)`,
  inRupees: (label) => `${label}, in rupees`, errorSummary: 'There is a problem',
  // DataTable
  filterRows: 'Filter rows', noMatchingRows: 'No matching rows', loadError: 'Could not load the data. Check your connection and try again.', tryAgain: 'Try again', clearFilters: 'Clear filters',
  columns: 'Columns', showColumns: 'Show columns', selectAllRows: 'Select all rows', selectRow: (row) => `Select row ${row}`, filterBy: (col) => `Filter by ${col}`, allValues: (col) => `${col}: all`,
  rowsPerPage: 'Rows per page', selection: 'Selection', selected: (n) => `${n} selected`, loadingRows: 'Loading rows', rowsFound: (n) => `${n} row${n === 1 ? '' : 's'} found`,
  range: (from, to, total) => `${from}–${to} of ${total}`, pages: (caption) => `${caption} pages`, sortedBy: (col, asc) => `Sorted by ${col}, ${asc ? 'ascending' : 'descending'}`, sortRemoved: 'Sort removed',
  selectAll: (n) => `Select all (${n})`, sortBy: 'Sort by', originalOrder: 'Original order', clearSelection: 'Clear selection',
  sortDirection: (numeric, asc) => (numeric ? (asc ? 'low to high' : 'high to low') : asc ? 'A to Z' : 'Z to A'),
  // CommandPalette, charts
  commandPalette: 'Command palette', commandPlaceholder: 'Type a command or search', search: 'Search', toMove: ' to move', toRun: ' to run',
  tableView: 'Table', viewOf: (kind) => ` view of ${kind}`, lineChart: 'line chart', areaChart: 'area chart', barChart: 'bar chart', donutChart: 'donut chart',
  chartKind: (kind) => `${kind.charAt(0).toUpperCase()}${kind.slice(1)}.`, highlighted: (label) => ` Highlighted: ${label}.`, item: 'Item', value: 'Value', share: 'Share', total: 'Total', other: 'Other',
};
const StringsCtx = React.createContext(defaultStrings);
/** Override built-in strings for everything inside. Nests: an inner provider changes only the keys it names. */
export function StringsProvider({ strings, children }) {
  const parent = React.useContext(StringsCtx);
  const value = React.useMemo(() => ({ ...parent, ...strings }), [parent, strings]);
  return h(StringsCtx.Provider, { value }, children);
}
export const useStrings = () => React.useContext(StringsCtx);

/* ---------- Icon: Lucide (pinned, vendored) at 1.5 stroke ---------- */
export const iconNames = Object.keys(ICONS);
// icon: a built-in icon name (see icons.js) or any Lucide React component (lucide-react), drawn at Monodot's stroke.
// Every component that takes `icon` accepts both. `name` is kept on Icon as an alias for the string form.
export const Icon = fwd(function Icon({ name, icon, size, label, className, ...rest }) {
  const src = icon ?? name; if (typeof src === 'string') { name = src; icon = undefined; } else icon = src;
  const cls = cx('md-icon', size === 'sm' && 'md-icon-sm', className);
  const a11y = { ...rest, 'aria-hidden': label ? undefined : true, 'aria-label': label, role: label ? 'img' : undefined };
  if (icon) return h(icon, { className: cls, strokeWidth: 1.5, absoluteStrokeWidth: false, ...a11y });
  const nodes = ICONS[ALIASES[name] || name] || [];
  return h('svg', { className: cls, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', ...a11y },
    nodes.map(([tag, attrs], i) => h(tag, { key: i, ...attrs })));
});

/* ---------- Actions ---------- */
// http(s) link to another origin. Used by Link, Button and IconButton with href.
// Server and first client render agree (any absolute http(s) URL counts as external, so hydration matches); after mount an
// absolute URL to this same origin switches back to a normal link. external={true|false} skips the guess.
const isAbsolute = (href) => /^https?:\/\//i.test(href || '');
function useExternal(href, external) {
  const [sameOrigin, setSame] = React.useState(false);
  React.useEffect(() => { setSame(external == null && isAbsolute(href) && typeof window !== 'undefined' && String(href).startsWith(window.location.origin + '/')); }, [href, external]);
  return external ?? (isAbsolute(href) && !sameOrigin);
}
// With href, Button and IconButton render <a> (navigation) with the same look. Disabled links lose href and get aria-disabled.
function linkProps(p, omitKeys, ext) {
  return { ...omit(p, [...omitKeys, 'external', 'disabled', 'type', 'href']), href: p.disabled ? undefined : p.href, 'aria-disabled': p.disabled || undefined,
    role: p.disabled ? 'link' : undefined, ...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {}), ext };
}
export const Button = fwd(function Button(p) {
  const v = p.variant || 'secondary'; const S = useStrings(); const ext = useExternal(p.href, p.external);
  const className = cx('md-btn', 'md-btn-' + v, p.size === 'sm' && 'md-btn-sm', p.className);
  const lead = p.loading ? h('span', { className: 'md-spinner', 'aria-hidden': true }, h('i'), h('i'), h('i')) : p.icon ? h(Icon, { icon: p.icon, size: 'sm' }) : null;
  if (p.href != null) {
    const { ext: _e, ...a } = linkProps(p, ['variant', 'size', 'icon', 'loading', 'className', 'children'], ext);
    return h('a', { ...a, className }, lead, p.children, ext ? h('span', { className: 'md-visually-hidden' }, S.newTab) : null);
  }
  return h('button', { type: 'button', ...omit(p, ['variant', 'size', 'icon', 'loading', 'className', 'children', 'external']),
    disabled: p.disabled || p.loading, 'aria-busy': p.loading || undefined, className }, lead, p.children);
});
export const IconButton = fwd(function IconButton(p) {
  const S = useStrings(); const className = cx('md-iconbtn', p.variant && 'md-iconbtn-' + p.variant, p.size === 'sm' && 'md-iconbtn-sm', p.className);
  const ext = useExternal(p.href, p.external);
  // title shows the label on hover. title={null} turns it off (Tooltip does this, so there is one tooltip, not two).
  const title = p.title === undefined ? p.label : p.title || undefined;
  if (p.href != null) {
    const { ext: _e, ...a } = linkProps(p, ['icon', 'label', 'variant', 'size', 'className', 'title'], ext);
    return h('a', { ...a, 'aria-label': p.label + (ext ? S.newTab : ''), title, className }, h(Icon, { icon: p.icon }));
  }
  return h('button', { type: 'button', ...omit(p, ['icon', 'label', 'variant', 'size', 'className', 'external', 'title']), 'aria-label': p.label, title, className }, h(Icon, { icon: p.icon }));
});

/* ---------- Forms ---------- */
// Field: label, hint, error, then the control (GOV.UK order). The hint stays while the error shows; the error starts with a
// hidden "Error: " and an alert icon (colour is not the only cue). One implementation for Input, Select, Textarea, Combobox,
// AmountInput, PhoneInput and the date pickers. The child gets id, aria-describedby (error, then hint), aria-invalid and
// aria-required; a function child receives those props instead. count: text under the control (Textarea's 12/70).
export const Field = fwd(function Field({ label, hint, error, optional, required, optionalText, count, id: idProp, className, children, describedBy, ...rest }) {
  const S = useStrings(); const auto = React.useId(); const id = idProp || auto;
  const hintId = hint ? id + '-hint' : undefined; const errId = error ? id + '-error' : undefined;
  // describedBy: the caller's own aria-describedby on the control, kept and read first.
  const control = { id, 'aria-describedby': joinIds(describedBy, errId, hintId), 'aria-invalid': error ? 'true' : undefined, 'aria-required': required || undefined };
  const kid = typeof children === 'function' ? children(control) : React.isValidElement(children) ? React.cloneElement(children, { ...control, ...withoutUndef(children.props, ['id']) }) : children;
  return h('div', { ...rest, className: cx('md-field', error && 'has-error', className) },
    label ? h('label', { className: 'md-field-label', htmlFor: id }, label, optional ? h('span', { className: 'md-field-optional' }, ' ', optionalText ?? S.optional) : null) : null,
    hint ? h('div', { id: hintId, className: 'md-field-hint' }, hint) : null,
    error ? h('div', { id: errId, className: 'md-field-error' }, h(Icon, { name: 'alert', size: 'sm' }), h('span', null, h('span', { className: 'md-visually-hidden' }, S.error), error)) : null,
    kid,
    count ? h('div', { className: 'md-field-foot' }, h('span'), h('span', { className: 'md-field-count' }, count)) : null);
});
const withoutUndef = (p, keys) => { const r = {}; keys.forEach((k) => { if (p[k] !== undefined) r[k] = p[k]; }); return r; };
const FIELD_KEYS = ['label', 'hint', 'error', 'optional', 'className'];
const fieldOf = (p, id, extra) => ({ id, label: p.label, hint: p.hint, error: p.error, optional: p.optional, className: p.className, describedBy: p['aria-describedby'], ...extra });
export const Input = fwd(function Input(p) {
  return h(Field, fieldOf(p, p.id), (c) => h('input', { ...omit(p, FIELD_KEYS), ...c, className: 'md-input' }));
});
export const Textarea = fwd(function Textarea(p) {
  const [typed, setLen] = React.useState(String(p.defaultValue ?? '').length);
  const len = p.value !== undefined && p.value !== null ? String(p.value).length : typed; // controlled: count what the parent holds (a reset shows 0)
  return h(Field, fieldOf(p, p.id, { count: p.maxLength ? `${len}/${p.maxLength}` : null }), (c) =>
    h('textarea', { rows: 4, ...omit(p, FIELD_KEYS), ...c, className: 'md-input md-textarea', onChange: (e) => { setLen(e.target.value.length); p.onChange && p.onChange(e); } }));
});
export const Select = fwd(function Select(p) {
  return h(Field, fieldOf(p, p.id), (c) =>
    h('div', { className: 'md-select' },
      h('select', { ...omit(p, [...FIELD_KEYS, 'options', 'placeholder']), ...c, className: 'md-input',
        defaultValue: p.value === undefined && p.defaultValue === undefined && p.placeholder ? '' : p.defaultValue },
        p.placeholder ? h('option', { value: '', disabled: true }, p.placeholder) : null,
        (p.options || []).map((o) => h('option', { key: o.value, value: o.value, disabled: o.disabled }, o.label))),
      h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-select-chev' })));
});
/** @deprecated Native date input (browser format and icon). Use DatePicker from '@studio/monodot-react/dates'. */
export const DateField = fwd(function DateField(p) { deprecated('DateField', 'DatePicker from @studio/monodot-react/dates'); return h(Input, { type: 'date', ...p }); });
export const Checkbox = fwd(function Checkbox(p) {
  return h('label', { className: cx('md-check', p.disabled && 'is-disabled', p.className) },
    h('input', { type: 'checkbox', ...omit(p, ['label', 'description', 'className', 'onCheckedChange']), className: 'md-check-box',
      onChange: (e) => { p.onChange && p.onChange(e); p.onCheckedChange && p.onCheckedChange(e.target.checked); } }),
    h('span', { className: 'md-check-text' }, h('span', null, p.label), p.description ? h('span', { className: 'md-check-desc' }, p.description) : null));
});
export const RadioGroup = fwd(function RadioGroup({ label, name, options, value, defaultValue, onChange, className, ...rest }) {
  const auto = React.useId(); const nm = name || auto;
  return h('fieldset', { ...rest, className: cx('md-fieldset', className) }, label ? h('legend', { className: 'md-field-label' }, label) : null,
    options.map((o) => h('label', { key: o.value, className: cx('md-check', o.disabled && 'is-disabled') },
      h('input', { type: 'radio', name: nm, value: o.value, disabled: o.disabled, className: 'md-check-box md-radio',
        checked: value !== undefined ? value === o.value : undefined, defaultChecked: value === undefined ? defaultValue === o.value : undefined,
        onChange: () => onChange && onChange(o.value) }),
      h('span', { className: 'md-check-text' }, h('span', null, o.label), o.description ? h('span', { className: 'md-check-desc' }, o.description) : null))));
});
// Toggle (switch). id lets a visible <label htmlFor> name it (then label is optional). With name it takes part in forms like a
// checkbox: sends name=value ('on' by default) when on, nothing when off. onChange and onCheckedChange both get the new state.
export const Toggle = fwd(function Toggle(p) {
  const [s, set] = React.useState(!!p.defaultChecked); const on = p.checked != null ? p.checked : s;
  const rest = omit(p, ['label', 'checked', 'defaultChecked', 'onChange', 'onCheckedChange', 'className', 'name', 'value', 'form', 'onClick']);
  const btn = h('button', { type: 'button', ...rest, role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': p.label ?? p['aria-label'], className: cx('md-toggle', p.className),
    onClick: (e) => { p.onClick && p.onClick(e); if (e.defaultPrevented) return; if (p.checked == null) set(!on); p.onChange && p.onChange(!on); p.onCheckedChange && p.onCheckedChange(!on); } });
  if (!p.name) return btn;
  return h(React.Fragment, null, btn, h('input', { type: 'hidden', name: p.name, value: p.value ?? 'on', form: p.form, disabled: !on || p.disabled }));
});
export const Slider = fwd(function Slider(p) {
  const auto = React.useId(); const id = p.id || auto;
  const [v, setV] = React.useState(p.value ?? p.defaultValue ?? p.min ?? 0); const cur = p.value ?? v;
  const min = p.min ?? 0, max = p.max ?? 100, pct = ((cur - min) / (max - min)) * 100;
  return h('div', { className: cx('md-field', p.className) },
    h('div', { className: 'md-field-head' }, h('label', { className: 'md-field-label', htmlFor: id }, p.label), h('output', { className: 'md-slider-val', htmlFor: id }, (p.format || String)(cur))),
    h('input', { type: 'range', ...omit(p, ['label', 'format', 'className', 'value', 'defaultValue', 'onChange']), id, min, max, value: cur, className: 'md-slider', style: withStyle(p, { '--pct': pct + '%' }),
      'aria-valuetext': p.format ? p.format(cur) : undefined, // screen readers say "₹25,000", as shown, not "25000"
      onChange: (e) => { const n = Number(e.target.value); setV(n); p.onChange && p.onChange(n); } }));
});
// fill: segments share the full width (a phone toolbar). Otherwise the track is as wide as its options.
export const SegmentedControl = fwd(function SegmentedControl({ label, options, value, defaultValue, onChange, fill, disabled, className, ...rest }) {
  const nm = React.useId(); const [s, set] = React.useState(defaultValue ?? options[0]?.value); const cur = value ?? s;
  return h('div', { ...rest, role: 'radiogroup', 'aria-label': label, 'aria-disabled': disabled || undefined, className: cx('md-seg', fill && 'md-seg-fill', className) },
    options.map((o) => { const off = disabled || o.disabled;
      return h('label', { key: o.value, className: cx('md-seg-item', cur === o.value && 'is-on', off && 'is-disabled') },
        h('input', { type: 'radio', name: nm, value: o.value, checked: cur === o.value, disabled: off, className: 'md-visually-hidden', onChange: () => { set(o.value); onChange && onChange(o.value); } }), o.label); }));
});

/* ---------- Navigation ---------- */
export const Tabs = fwd(function Tabs({ tabs, value, defaultValue, onChange, label, className, ...rest }) {
  const base = React.useId(); const [s, set] = React.useState(defaultValue ?? tabs[0]?.id); const cur = value ?? s;
  const refs = React.useRef({});
  const go = (id) => { set(id); onChange && onChange(id); refs.current[id]?.focus(); };
  // Arrows follow the visual direction (logicalKey: RTL swaps them) and skip disabled tabs.
  const onKey = (e) => { const on = tabs.filter((t) => !t.disabled); const i = on.findIndex((t) => t.id === cur); const n = on.length; if (!n) return;
    const k = { ArrowRight: 1, ArrowLeft: -1 }[logicalKey(e)]; let t = null;
    if (k) t = on[(i + k + n) % n]; if (e.key === 'Home') t = on[0]; if (e.key === 'End') t = on[n - 1];
    if (t) { e.preventDefault(); go(t.id); } };
  return h('div', { ...rest, className: cx('md-tabs', className) },
    h('div', { role: 'tablist', 'aria-label': label, className: 'md-tablist', onKeyDown: onKey },
      tabs.map((t) => h('button', { key: t.id, ref: (el) => (refs.current[t.id] = el), role: 'tab', id: `${base}-t-${t.id}`, 'aria-controls': `${base}-p-${t.id}`,
        'aria-selected': cur === t.id, tabIndex: cur === t.id ? 0 : -1, disabled: t.disabled, className: 'md-tab', onClick: () => go(t.id) }, t.label))),
    tabs.map((t) => h('div', { key: t.id, role: 'tabpanel', id: `${base}-p-${t.id}`, 'aria-labelledby': `${base}-t-${t.id}`, hidden: cur !== t.id, tabIndex: 0, className: 'md-tabpanel' }, t.content)));
});
export const NavBar = fwd(function NavBar({ items, value, defaultValue, onChange, label, className, ...rest }) {
  const [s, set] = React.useState(defaultValue ?? items[0]?.id); const cur = value ?? s; const S = useStrings();
  return h('nav', { ...rest, className: cx('md-nav', className), 'aria-label': label || S.main },
    items.map((it) => h('button', { key: it.id, className: 'md-nav-item', 'aria-current': it.id === cur ? 'page' : undefined, 'aria-label': it.label, title: it.label,
      onClick: () => { set(it.id); onChange && onChange(it.id); } }, h(Icon, { icon: it.icon }), h('span', { className: 'md-nav-dot' }))));
});
export const TopBar = fwd(function TopBar({ title, onBack, leading, actions, className, ...rest }) {
  const S = useStrings();
  return h('header', { ...rest, className: cx('md-topbar', className) },
    onBack ? h(IconButton, { icon: 'chevron-left', label: S.back, variant: 'ghost', className: 'md-dir-icon', onClick: onBack }) : leading ? h('div', { className: 'md-topbar-leading' }, leading) : null,
    h('h1', { className: 'md-topbar-title' }, title), h('div', { className: 'md-topbar-actions' }, actions));
});
export const Sidebar = fwd(function Sidebar({ items, value, defaultValue, onChange, collapsed, header, footer, label, className, ...rest }) {
  const [s, set] = React.useState(defaultValue ?? items[0]?.id); const cur = value ?? s; const S = useStrings();
  return h('nav', { ...rest, className: cx('md-sidebar', collapsed && 'is-collapsed', className), 'aria-label': label || S.sidebar },
    header ? h('div', { className: 'md-sidebar-head' }, header) : null,
    h('ul', { className: 'md-sidebar-list' }, items.map((it) => h('li', { key: it.id },
      h('button', { className: cx('md-sidebar-item', it.id === cur && 'md-is-selected'), 'aria-current': it.id === cur ? 'page' : undefined, title: collapsed ? it.label : undefined,
        onClick: () => { set(it.id); onChange && onChange(it.id); } },
      h(Icon, { icon: it.icon }), h('span', { className: 'md-sidebar-label' }, it.label), it.badge ? h('span', { className: 'md-sidebar-badge' }, it.badge) : null)))),
    footer ? h('div', { className: 'md-sidebar-foot' }, footer) : null);
});

/* ---------- Data display ---------- */
// A display value never wraps ("02:14" stays on one line): it scales with its column (CSS cqi) and, if still too wide, shrinks to fit (--md-fit).
export const Card = fwd(function Card(p) {
  const S = useStrings(); const val = React.useRef(null);
  useIsoLayoutEffect(() => { const el = val.current; if (!el) return; let raf = 0;
    const fit = () => { el.style.removeProperty('--md-fit'); const r = el.clientWidth / el.scrollWidth; if (r < 1) el.style.setProperty('--md-fit', String(Math.floor(r * 100) / 100)); };
    fit(); if (document.fonts) document.fonts.ready.then(() => el.isConnected && fit()); // web font widths differ from the fallback's
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); }); ro.observe(el.parentNode);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); }; }, [p.value]);
  return h('section', { ...omit(p, ['label', 'value', 'live', 'raised', 'className', 'children']), className: cx('md-card', p.raised && 'md-card-raised', p.className) },
    p.label || p.live ? h('div', { className: 'md-card-head' }, h('span', { className: 'md-card-label' }, p.label), p.live ? h('span', { className: 'md-live', role: 'img', 'aria-label': S.live }) : null) : null,
    p.value != null ? h('div', { ref: val, className: 'md-card-value' }, p.value) : null, p.children);
});
export const List = fwd(function List({ label, className, children, ...rest }) { return h('ul', { ...rest, className: cx('md-list', className), 'aria-label': label }, children); });
export const ListItem = fwd(function ListItem(p) {
  const inner = [
    p.icon ? h(Icon, { key: 'i', icon: p.icon }) : null,
    h('span', { key: 't', className: 'md-li-text' }, h('span', { className: 'md-li-title' }, p.title), p.subtitle ? h('span', { className: 'md-li-sub' }, p.subtitle) : null),
    p.meta ? h('span', { key: 'm', className: 'md-li-meta' }, p.meta) : null,
    p.trailing || null,
    p.onClick && !p.trailing ? h(Icon, { key: 'c', name: 'chevron-right', size: 'sm', className: 'md-chev' }) : null];
  return h('li', { ...omit(p, ['icon', 'title', 'subtitle', 'meta', 'trailing', 'onClick', 'className']), className: cx('md-li-wrap', p.className) }, p.onClick ? h('button', { type: 'button', className: 'md-li is-clickable', onClick: p.onClick }, ...inner) : h('div', { className: 'md-li' }, ...inner));
});
export const Badge = fwd(function Badge({ variant = 'neutral', dot, children, className, ...rest }) {
  return h('span', { ...rest, className: cx('md-badge', 'md-badge-' + variant, className) }, dot ? h('span', { className: 'md-badge-dot', 'aria-hidden': true }) : null, children);
});
export const Avatar = fwd(function Avatar({ name = '', src, size = 'md', className, ...rest }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  // No name: decoration only (an image called "Avatar" tells nobody anything).
  return h('span', { ...rest, className: cx('md-avatar', 'md-avatar-' + size, className), role: name ? 'img' : undefined, 'aria-label': name || undefined, 'aria-hidden': name ? undefined : true },
    src ? h('img', { src, alt: '' }) : h('span', { 'aria-hidden': true }, initials || '·'));
});
// loading: shows skeleton rows. rows empty + `empty`: shows a message row instead of an empty body.
// The wrapper is a focusable, named region only while it scrolls sideways (keyboard users can then scroll it).
export const Table = fwd(function Table({ columns, rows, caption, rowKey = 'id', loading, loadingRows = 4, empty, className, ref, ...rest }) {
  const cols = columns.length; const S = useStrings(); const wrap = React.useRef(null); const wrapRef = useMergedRef(wrap, ref); const [scrolls, setScrolls] = React.useState(false);
  React.useEffect(() => { const el = wrap.current; if (!el || typeof ResizeObserver === 'undefined') return; const check = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    const ro = new ResizeObserver(check); ro.observe(el); if (el.firstChild) ro.observe(el.firstChild); check(); return () => ro.disconnect(); }, []);
  const body = loading ? Array.from({ length: loadingRows }, (_, i) => h('tr', { key: 'sk' + i, 'aria-hidden': true }, columns.map((c) => h('td', { key: c.key }, h(Skeleton, { height: 14, width: c.numeric ? '40%' : '70%' })))))
    : rows.length === 0 ? h('tr', { key: 'empty' }, h('td', { colSpan: cols, className: 'md-table-empty' }, empty || S.noData))
    : rows.map((r, i) => h('tr', { key: r[rowKey] ?? i }, columns.map((c) => h('td', { key: c.key, className: c.numeric ? 'is-num' : undefined }, c.render ? c.render(r) : r[c.key]))));
  return h('div', { ...rest, ref: wrapRef, className: cx('md-table-wrap', className), tabIndex: scrolls ? 0 : undefined, role: scrolls ? 'region' : undefined, 'aria-label': scrolls ? caption || S.table : undefined, 'aria-busy': loading || undefined },
    h('table', { className: 'md-table' }, caption ? h('caption', { className: 'md-visually-hidden' }, caption) : null,
      h('thead', null, h('tr', null, columns.map((c) => h('th', { key: c.key, scope: 'col', className: c.numeric ? 'is-num' : undefined }, c.label)))),
      h('tbody', null, body)));
});

/* ---------- Feedback ---------- */
export const Progress = fwd(function Progress({ value, max = 100, label, variant = 'bar', segments = 10, className, ...rest }) {
  const indet = value == null; const pct = indet ? 0 : Math.max(0, Math.min(1, value / max));
  const common = { ...rest, role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': indet ? undefined : value };
  if (variant === 'dots') {
    const on = Math.round(pct * segments);
    return h('div', { ...common, className: cx('md-progress-dots', className) }, Array.from({ length: segments }, (_, i) => h('span', { key: i, className: i < on ? 'is-on' : undefined })));
  }
  return h('div', { ...common, className: cx('md-progress', indet && 'is-indeterminate', className) }, h('span', { style: indet ? undefined : { width: pct * 100 + '%' } }));
});
export const Skeleton = fwd(function Skeleton({ width = '100%', height = 16, radius = 'var(--radius-sm)', className, ...rest }) {
  return h('span', { ...rest, className: cx('md-skeleton', className), 'aria-hidden': true, style: withStyle(rest, { width, height, borderRadius: radius }) });
});
export const EmptyState = fwd(function EmptyState({ glyph = '0', title, body, action, headingLevel = 2, className, ...rest }) {
  return h('div', { ...rest, className: cx('md-empty', className) }, h('div', { className: 'md-empty-glyph', 'aria-hidden': true }, glyph),
    h('h' + headingLevel, { className: 'md-empty-title' }, title), body ? h('p', { className: 'md-empty-body' }, body) : null, action || null);
});

/* ---------- Overlays ---------- */
// onClose and onOpenChange(false) both fire when the user asks to close (Escape, backdrop, close button): the parent sets open.
function useDialog(open, onClose, onOpenChange, outer) {
  const ref = React.useRef(null); const merged = useMergedRef(ref, outer);
  React.useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  const ask = () => { onClose && onClose(); onOpenChange && onOpenChange(false); };
  return { ref: merged, ask, onCancel: (e) => { e.preventDefault(); ask(); }, onClick: (e) => { if (e.target === ref.current) ask(); } };
}
export const Dialog = fwd(function Dialog({ open, onClose, onOpenChange, title, children, actions, className, ref, ...rest }) {
  const { ask, ...d } = useDialog(open, onClose, onOpenChange, ref); const tid = React.useId();
  return h('dialog', { ...rest, ...d, className: cx('md-dialog', className), 'aria-labelledby': tid },
    h('div', { className: 'md-dialog-body' }, h('h2', { id: tid, className: 'md-dialog-title' }, title), children,
      actions ? h('div', { className: 'md-dialog-actions' }, actions) : null));
});
export const Sheet = fwd(function Sheet({ open, onClose, onOpenChange, title, children, className, ref, ...rest }) {
  const { ask, ...d } = useDialog(open, onClose, onOpenChange, ref); const tid = React.useId(); const S = useStrings();
  return h('dialog', { ...rest, ...d, className: cx('md-dialog md-sheet', className), 'aria-labelledby': tid },
    h('div', { className: 'md-dialog-body' }, h('span', { className: 'md-sheet-handle', 'aria-hidden': true }),
      h('div', { className: 'md-sheet-head' }, h('h2', { id: tid, className: 'md-dialog-title' }, title), h(IconButton, { icon: 'x', label: S.close, variant: 'ghost', size: 'sm', onClick: ask })), children));
});
/* ---------- Toast queue + Snackbar ---------- */
// Toasts: up to `max` visible, newest nearest the edge, the rest wait in a queue (never dropped). Snackbar: one at a time, with an action.
// Timers pause while the pointer or focus is in the region or the tab is hidden (WCAG 2.2.1). F8 moves focus to the region,
// Escape dismisses the focused item. Polite live region for neutral, assertive for alert. Pattern: Radix Toast, Material 3 Snackbar.
const ToastCtx = React.createContext(null);
const uid = () => Math.random().toString(36).slice(2);
// Where the region lives: inside the newest modal <dialog> while one is open (outside it, everything is inert and under the
// backdrop), otherwise <body>. The region is also a manual popover, shown after the dialog, so it is on top of the top layer.
// The region is portalled into one stable box element that is moved (appendChild) between hosts, so the live regions are the
// same DOM nodes for the provider's whole life: screen readers keep tracking them. New messages are rendered one commit after
// they are added, after the box has moved, so "Save → toast + close dialog" inserts the text into the region where it now lives.
const isModal = (d) => { try { return d.matches(':modal'); } catch (e) { return true; } };
const modalHost = () => { const ds = [...document.querySelectorAll('dialog[open]')].filter(isModal); return ds[ds.length - 1] || document.body; };
const canPopover = () => typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;
// Defaults (duration, snackbarDuration, max) come from the tokens: --component-toast-duration, --component-snackbar-duration,
// --component-snackbar-action-min-duration, --component-toast-max-visible.
export function ToastProvider({ children, duration, snackbarDuration, max: maxProp, label, hotkey = 'F8' }) {
  const S = useStrings();
  const [items, setItems] = React.useState([]);
  // Three independent reasons to pause: pointer over a toast, focus inside the region, tab hidden. One flag for all three let
  // a mouse leave resume timers while a toast still had focus, and a removed focused button (no blur in Firefox) pause forever.
  const [pause, setPause] = React.useState({ hover: false, focus: false, hidden: false });
  const setP = React.useCallback((k, v) => setPause((p) => (p[k] === v ? p : { ...p, [k]: v })), []);
  const paused = pause.hover || pause.focus || pause.hidden;
  const region = React.useRef(null); const back = React.useRef(null);
  const [host, setHost] = React.useState(null);
  const box = React.useRef(null);
  const [maxTok, setMaxTok] = React.useState(3); const max = maxProp ?? maxTok;
  // Move the box (not a copy) into the current host, and re-show the popover (moving a node hides it) so it is above the dialog.
  const rehost = React.useCallback(() => {
    const b = box.current; if (!b || typeof document === 'undefined') return;
    const hst = modalHost(); if (b.parentNode !== hst) hst.appendChild(b);
    const r = region.current; if (r && canPopover() && !r.matches(':popover-open')) try { r.showPopover(); } catch (e) { /* not connected */ }
    setHost(hst);
  }, []);
  React.useEffect(() => {
    setMaxTok(cssNum('--component-toast-max-visible', 3));
    const b = document.createElement('div'); b.className = 'md-toasts-host'; b.style.display = 'contents'; box.current = b;
    rehost();
    let mo = null;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver((ms) => { if (ms.some((m) => m.type === 'attributes') || !b.isConnected) rehost(); });
      mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
    }
    return () => { mo && mo.disconnect(); b.remove(); box.current = null; };
  }, [rehost]);
  const dismiss = React.useCallback((id) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const add = React.useCallback((kind, msg, opts = {}) => {
    if (opts.tone) { deprecated('useToast tone', 'variant'); opts = { variant: opts.tone, ...opts }; }
    if (opts.variant === 'error') opts = { ...opts, variant: 'alert' }; // same word as Alert's variant
    const id = opts.id || uid();
    const base = kind === 'snackbar' ? snackbarDuration ?? cssNum('--component-snackbar-duration', 6000) : duration ?? cssNum('--component-toast-duration', 4000);
    // An action needs time to reach: at least 10s (Material 3 guidance), unless persist.
    const ms = opts.duration || (opts.action ? Math.max(base, cssNum('--component-snackbar-action-min-duration', 10000)) : base);
    setItems((xs) => { const t = { kind, msg, ...opts, id, ms, left: ms }; const i = xs.findIndex((x) => x.id === id); if (i < 0) return [...xs, { ...t, fresh: true }]; const c = xs.slice(); c[i] = { ...xs[i], ...t }; return c; });
    return id;
  }, [duration, snackbarDuration]);
  // Visible: last `max` toasts, first snackbar. Only visible items count down.
  const toasts = items.filter((x) => x.kind === 'toast'); const visT = toasts.slice(0, max);
  const snack = items.find((x) => x.kind === 'snackbar');
  const visible = snack ? [...visT, snack] : visT;
  const visKey = visible.map((x) => x.id + (x.persist ? 'p' : '')).join('|');
  // Reveal new messages after this commit's effects (a child Dialog's close() runs first) and after the box has moved.
  // Keyed on which items are fresh, not on whether any is: a toast added in the same render as this effect's own update
  // (several toasts in quick succession) keeps "some item is fresh" true across commits, and a boolean key never re-ran.
  const freshKey = items.filter((x) => x.fresh).map((x) => x.id).join('|');
  React.useEffect(() => { if (!freshKey) return; rehost(); setItems((xs) => xs.map((x) => (x.fresh ? { ...x, fresh: false } : x))); }, [freshKey, rehost]);
  React.useEffect(() => {
    if (paused) return;
    const live = visible.filter((x) => !x.persist); if (!live.length) return;
    const start = Date.now(); let fired = false;
    const next = Math.min(...live.map((x) => x.left));
    const t = setTimeout(() => { fired = true; const spent = Date.now() - start;
      setItems((xs) => xs.map((x) => (live.some((l) => l.id === x.id) ? { ...x, left: x.left - spent } : x)).filter((x) => x.persist || x.left > 0 || !live.some((l) => l.id === x.id))); }, next);
    return () => { clearTimeout(t); if (fired) return; const spent = Date.now() - start; if (spent > 0) setItems((xs) => xs.map((x) => (live.some((l) => l.id === x.id) ? { ...x, left: Math.max(1, x.left - spent) } : x))); };
  }, [paused, visKey]);
  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    const vis = () => setP('hidden', document.hidden);
    const key = (e) => { if (e.key === hotkey && region.current) { const first = region.current.querySelector('.md-toast'); if (first) { e.preventDefault(); back.current = document.activeElement; first.focus(); } } };
    document.addEventListener('visibilitychange', vis); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('visibilitychange', vis); document.removeEventListener('keydown', key); };
  }, [hotkey]);
  // Hover pause with native listeners on the region (it moves between body and dialogs): over a toast pauses, leaving every toast resumes.
  const shownAny = visible.length > 0;
  React.useEffect(() => {
    const r = region.current; if (!r) return;
    const onToast = (n) => !!(n && n.nodeType === 1 && r.contains(n) && n.closest('.md-toast'));
    const over = (e) => { if (onToast(e.target)) setP('hover', true); };
    const out = (e) => { if (!onToast(e.relatedTarget)) setP('hover', false); };
    r.addEventListener('mouseover', over); r.addEventListener('mouseout', out);
    return () => { r.removeEventListener('mouseover', over); r.removeEventListener('mouseout', out); };
  }, [shownAny, setP]);
  // A toast that leaves while hovered fires no mouseout: clear hover when the list empties.
  React.useEffect(() => { if (!shownAny) setP('hover', false); }, [shownAny, setP]);
  // Show the popover after (so above) a newly opened modal dialog (also covers the first mount).
  useIsoLayoutEffect(() => { const r = region.current; if (r && canPopover() && !r.matches(':popover-open')) try { r.showPopover(); } catch (e) { /* not connected */ } }, [host]);
  // Focused controls must not hide under the stack (WCAG 2.4.11): --md-toast-stack feeds scroll-padding-bottom on <html>.
  const shown = visible.length > 0;
  React.useEffect(() => {
    const r = region.current; const root = typeof document !== 'undefined' && document.documentElement; if (!r || !root) return;
    const set = () => root.style.setProperty('--md-toast-stack', r.offsetHeight + 'px'); set();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null; ro && ro.observe(r);
    return () => { ro && ro.disconnect(); root.style.removeProperty('--md-toast-stack'); };
  }, [shown, host]);
  const api = React.useMemo(() => {
    const toast = (msg, opts) => add('toast', msg, opts);
    toast.snackbar = (msg, opts) => add('snackbar', msg, opts);
    toast.dismiss = dismiss;
    toast.update = (id, patch) => { if (patch.variant === 'error') patch = { ...patch, variant: 'alert' }; setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch, left: patch.duration || x.left } : x))); };
    toast.clear = () => setItems([]);
    // Shows `loading` until the promise settles, then success or error (alert). Returns the promise.
    toast.promise = (p, { loading, success, error }) => { const id = add('toast', loading, { persist: true });
      p.then((v) => add('toast', typeof success === 'function' ? success(v) : success, { id, persist: false }), (e) => add('toast', typeof error === 'function' ? error(e) : error, { id, persist: false, variant: 'alert' })); return p; };
    return toast;
  }, [add, dismiss]);
  // Focus goes back where it came from: the F8 origin, or the control focused before the user Tabbed or clicked into the region.
  const restore = () => { const el = back.current; back.current = null; if (el && el.focus && document.contains(el)) el.focus(); };
  const close = (t) => { const inside = region.current && region.current.contains(document.activeElement); dismiss(t.id); t.onDismiss && t.onDismiss(); if (inside) { restore(); setP('focus', false); } };
  // Hover handlers sit on each toast: the region itself has pointer-events: none (clicks pass through to the page).
  const item = (t) => h('li', { key: t.id, className: cx(t.kind === 'snackbar' ? 'md-toast md-snackbar' : 'md-toast', t.variant === 'alert' && 'is-alert'), tabIndex: -1, 'aria-atomic': true,
    onKeyDown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(t); } } }, // preventDefault: inside a dialog, Escape closes the toast, not the dialog
    t.variant === 'alert' ? h('span', { className: 'md-live', 'aria-hidden': true }) : null,
    h('span', { className: 'md-toast-msg' }, t.msg),
    t.action ? h('button', { type: 'button', className: 'md-toast-action', onClick: () => { t.action.onClick && t.action.onClick(); close(t); } }, t.action.label) : null,
    h('button', { type: 'button', className: 'md-toast-close', 'aria-label': S.dismiss, onClick: () => close(t) }, h(Icon, { name: 'x', size: 'sm' })));
  const ready = visible.filter((t) => !t.fresh);
  const polite = ready.filter((t) => t.variant !== 'alert'); const loud = ready.filter((t) => t.variant === 'alert');
  const regionEl = h('section', { ref: region, className: 'md-toasts', 'aria-label': `${label ?? S.notifications} (${hotkey})`, tabIndex: -1, popover: canPopover() ? 'manual' : undefined,
    onFocus: (e) => { setP('focus', true); if (!e.currentTarget.contains(e.relatedTarget) && !back.current && e.relatedTarget) back.current = e.relatedTarget; },
    onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) { setP('focus', false); if (e.relatedTarget) back.current = null; } } },
    h('ol', { className: 'md-toast-list', 'aria-live': 'polite', 'aria-relevant': 'additions text' }, polite.map(item)),
    h('ol', { className: 'md-toast-list', 'aria-live': 'assertive', 'aria-relevant': 'additions text' }, loud.map(item)),
    toasts.length > max ? h('p', { className: 'md-toast-more' }, S.moreToasts(toasts.length - max)) : null);
  return h(ToastCtx.Provider, { value: api }, children, host && box.current ? createPortal(regionEl, box.current) : null);
}
export const useToast = () => { const t = React.useContext(ToastCtx); if (!t) throw new Error('useToast needs <ToastProvider>'); return t; };
/** Snackbar: one message at a time with an optional action, e.g. snackbar('Archived', { action: { label: 'Undo', onClick } }). */
export const useSnackbar = () => useToast().snackbar;
// A tooltip must be reachable by keyboard: a non-interactive child (Badge, Icon, text) is wrapped in a focusable span.
let FOCUSABLE = null; // built on first use: Link is defined further down
const focusable = (el) => (FOCUSABLE ??= new Set(['a', 'button', 'input', 'select', 'textarea', 'summary', Button, IconButton, Link])).has(el.type) || el.props.tabIndex != null;
export const Tooltip = fwd(function Tooltip({ content, children, placement = 'top', className, ...rest }) {
  const child = React.Children.only(children);
  const id = React.useId(); const [open, setOpen] = React.useState(false); const timer = React.useRef();
  const show = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(true), cssNum('--component-tooltip-delay', 400)); };
  const hide = () => { clearTimeout(timer.current); setOpen(false); };
  // Escape hides it wherever focus is, also when the pointer opened it (WCAG 1.4.13 dismissible).
  // While open, the first Escape closes only the tooltip: preventDefault stops an enclosing <dialog> from also closing (capture phase, so it runs first).
  React.useEffect(() => { if (!open) return; const k = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); } }; document.addEventListener('keydown', k, true); return () => document.removeEventListener('keydown', k, true); }, [open]);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  // The child keeps its own aria-describedby. Text that repeats the child's name (IconButton label) is not read twice, and the
  // child's native title tooltip is turned off so only this one shows.
  const same = typeof content === 'string' && (child.props.label === content || child.props['aria-label'] === content);
  const extra = { 'aria-describedby': same ? child.props['aria-describedby'] : joinIds(child.props['aria-describedby'], id), ...(child.type === IconButton || child.props.title != null ? { title: null } : {}) };
  return h('span', { ...rest, className: cx('md-tip-wrap', className), onMouseEnter: show, onMouseLeave: hide, onFocus: () => setOpen(true), onBlur: hide, onKeyDown: (e) => e.key === 'Escape' && hide() },
    focusable(child) ? React.cloneElement(child, extra) : h('span', { className: 'md-tip-target', tabIndex: 0, 'aria-describedby': id }, child),
    h('span', { role: 'tooltip', id, className: cx('md-tip', 'md-tip-' + placement, open && 'is-open') }, content));
});
// APG Menu Button: Enter/Space/ArrowDown open on the first item, ArrowUp on the last. In the menu: arrows, Home/End, type a letter.
export const Menu = fwd(function Menu({ label, icon = 'more', items, align = 'end', className, ref, ...rest }) {
  const [open, setOpen] = React.useState(false); const id = React.useId(); const btn = React.useRef(); const btnRef = useMergedRef(btn, ref); const list = React.useRef(); const startAt = React.useRef('first');
  const els = () => [...(list.current ? list.current.querySelectorAll('[role=menuitem]:not([disabled])') : [])];
  React.useEffect(() => { if (!open) return; const all = els(); const first = startAt.current === 'last' ? all[all.length - 1] : all[0]; first && first.focus(); startAt.current = 'first';
    const away = (e) => { if (!list.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', away); return () => document.removeEventListener('mousedown', away); }, [open]);
  const close = () => { setOpen(false); btn.current?.focus(); };
  const onBtnKey = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); startAt.current = e.key === 'ArrowUp' ? 'last' : 'first'; setOpen(true); } };
  const onKey = (e) => { const all = els(); const n = all.length; const i = all.indexOf(document.activeElement); let t = null;
    if (e.key === 'ArrowDown') t = all[(i + 1) % n]; else if (e.key === 'ArrowUp') t = all[(i - 1 + n) % n];
    else if (e.key === 'Home') t = all[0]; else if (e.key === 'End') t = all[n - 1];
    else if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { const c = e.key.toLowerCase(); // type-ahead: next item starting with the letter
      for (let j = 1; j <= n && !t; j++) { const el = all[(i + j) % n]; if (el.textContent.trim().toLowerCase().startsWith(c)) t = el; } }
    if (t) { e.preventDefault(); t.focus(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } // inside a <dialog>, Escape closes the menu, not the dialog
    if (e.key === 'Escape' || e.key === 'Tab') close(); };
  return h('span', { ...rest, className: cx('md-menu-wrap', className) },
    h('button', { ref: btnRef, type: 'button', className: 'md-iconbtn md-iconbtn-ghost', 'aria-label': label, title: label, 'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': open ? id : undefined, onClick: () => setOpen(!open), onKeyDown: onBtnKey }, h(Icon, { icon })),
    open ? h('div', { ref: list, id, role: 'menu', 'aria-label': label, className: cx('md-menu', 'md-menu-' + align), onKeyDown: onKey },
      items.map((it, i) => it.separator ? h('div', { key: i, role: 'separator', className: 'md-menu-sep' }) :
        h('button', { key: i, role: 'menuitem', type: 'button', tabIndex: -1, disabled: it.disabled, className: cx('md-menu-item', it.danger && 'is-danger'),
          onClick: () => { const fn = it.onClick || (it.onSelect && (deprecated('Menu item onSelect', 'onClick'), it.onSelect)); fn && fn(); close(); } }, it.icon ? h(Icon, { icon: it.icon, size: 'sm' }) : null, it.label))) : null);
});

/* ---------- Layout ---------- */
// Breakpoints (tokens breakpoint.sm / .md, same names as the Tailwind preset): base < 600 (4 cols) · sm 600–904 (8 cols) · md >= 905 (12 cols).
export const Container = fwd(function Container({ as = 'div', className, children, ...rest }) { return h(as, { ...rest, className: cx('md-container', className) }, children); });
export const Grid = fwd(function Grid({ className, children, ...rest }) { return h('div', { ...rest, className: cx('md-grid', className) }, children); });
// span: columns of 4 below 600 · sm: of 8 at 600+ · md: of 12 at 905+. lg is the old name for md (deprecated).
export const Col = fwd(function Col({ span = 4, sm, md, lg, className, children, ...rest }) {
  if (lg != null) deprecated('Col lg', 'md (same 905px breakpoint, named like the tokens)');
  const s = sm ?? Math.min(span * 2, 8); const l = md ?? lg ?? Math.min(Math.round(s * 1.5), 12);
  return h('div', { ...rest, className: cx('md-col', className), style: withStyle(rest, { '--s': span, '--s-sm': s, '--s-lg': l }) }, children);
});
// gap: a step of the space scale (0–9, tokens space.0–space.9). Anything else warns in development and uses step 4.
const SPACE_STEPS = 10;
export const Stack = fwd(function Stack({ direction = 'column', gap = 4, align, justify, wrap, as = 'div', className, children, ...rest }) {
  const ok = Number.isInteger(gap) && gap >= 0 && gap < SPACE_STEPS;
  if (!ok) deprecated('Stack gap ' + gap, 'a space step from 0 to 9');
  return h(as, { ...rest, className: cx('md-stack', className), style: withStyle(rest, { flexDirection: direction, gap: `var(--space-${ok ? gap : 4})`, alignItems: align, justifyContent: justify, flexWrap: wrap ? 'wrap' : undefined }) }, children);
});
// AppShell: bottom NavBar under 905px of its own width, Sidebar at 905px+. Uses container queries, so it also adapts inside panels.
export const AppShell = fwd(function AppShell({ items, value, defaultValue, onChange, title, onBack, actions, brand, children, className, ...rest }) {
  const [s, set] = React.useState(defaultValue ?? items[0]?.id); const cur = value ?? s;
  const pick = (id) => { set(id); onChange && onChange(id); };
  return h('div', { ...rest, className: cx('md-shell', className) },
    h('div', { className: 'md-shell-inner' },
      h('div', { className: 'md-shell-side' }, h(Sidebar, { items, value: cur, onChange: pick, header: brand })),
      h('div', { className: 'md-shell-main' }, h(TopBar, { title, onBack, actions, leading: brand ? h('div', { className: 'md-shell-brand' }, brand) : null }), h('main', { className: 'md-shell-content' }, children)),
      h('div', { className: 'md-shell-bottom' }, h(NavBar, { items, value: cur, onChange: pick }))));
});

/* ---------- Text, Link, Divider ---------- */
const TEXT_TAGS = { 'display-xl': 'div', 'display-l': 'div', 'display-m': 'div', 'headline-l': 'h1', 'headline-m': 'h2', title: 'h1', heading: 'h2', body: 'p', 'body-s': 'p', label: 'span', caption: 'span' };
// variant = a type style from the tokens. tone 'secondary' uses ink-2. Pick `as` for the right heading level; the style does not depend on the tag.
export const Text = fwd(function Text({ variant = 'body', as, tone, className, children, ...rest }) {
  return h(as || TEXT_TAGS[variant] || 'p', { ...rest, className: cx('md-text', 'md-text-' + variant, tone === 'secondary' && 'is-secondary', className) }, children);
});
export const Link = fwd(function Link({ href, external, className, children, ...rest }) {
  const S = useStrings(); const ext = useExternal(href, external);
  return h('a', { href, ...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {}), ...rest, className: cx('md-link', className) },
    children, ext ? h(Icon, { name: 'external-link', size: 'sm', className: 'md-link-ext' }) : null, ext ? h('span', { className: 'md-visually-hidden' }, S.newTab) : null);
});
export const Divider = fwd(function Divider({ orientation = 'horizontal', label, className, ...rest }) {
  if (orientation === 'vertical') return h('span', { ...rest, role: 'separator', 'aria-orientation': 'vertical', className: cx('md-divider-v', className) });
  return label ? h('div', { ...rest, role: 'separator', className: cx('md-divider md-divider-label', className) }, h('span', null, label)) : h('hr', { ...rest, className: cx('md-divider', className) });
});

/* ---------- Chip ---------- */
// Filter chip: onClick toggles (aria-pressed). onRemove adds a remove button. Static chip when neither is given.
export const Chip = fwd(function Chip({ label, selected, onClick, onRemove, icon, disabled, className, ...rest }) {
  const S = useStrings(); const body = [icon ? h(Icon, { key: 'i', icon, size: 'sm' }) : null, h('span', { key: 'l' }, label)];
  return h('span', { ...rest, className: cx('md-chip', selected && 'is-on', disabled && 'is-disabled', className) },
    onClick ? h('button', { type: 'button', className: 'md-chip-main', 'aria-pressed': !!selected, disabled, onClick }, body) : h('span', { className: 'md-chip-main' }, body),
    onRemove ? h('button', { type: 'button', className: 'md-chip-x', 'aria-label': S.remove(label), disabled, onClick: onRemove }, h(Icon, { name: 'x', size: 'sm' })) : null);
});

/* ---------- Alert (inline message) ---------- */
// variant 'neutral' (default) or 'error', the same words as Badge and toasts. 'info' is the old name for 'neutral' (deprecated).
export const Alert = fwd(function Alert({ variant = 'neutral', title, children, onDismiss, className, ...rest }) {
  if (variant === 'info') deprecated("Alert variant 'info'", "'neutral'");
  const err = variant === 'error'; const S = useStrings();
  return h('div', { ...rest, role: err ? 'alert' : 'status', className: cx('md-alert', err && 'is-error', className) },
    h(Icon, { name: err ? 'triangle-alert' : 'info', className: 'md-alert-icon' }),
    h('div', { className: 'md-alert-text' }, title ? h('div', { className: 'md-alert-title' }, title) : null, children ? h('div', { className: 'md-alert-body' }, children) : null),
    onDismiss ? h(IconButton, { icon: 'x', label: S.dismiss, variant: 'ghost', size: 'sm', onClick: onDismiss }) : null);
});

/* ---------- Accordion ---------- */
// open + onOpenChange: controlled (ids of the open items). defaultOpen: uncontrolled start.
export const Accordion = fwd(function Accordion({ items, multiple, open: openProp, defaultOpen, onOpenChange, headingLevel = 3, className, ...rest }) {
  const base = React.useId(); const [own, setOwn] = React.useState(() => new Set(defaultOpen ? [].concat(defaultOpen) : []));
  const open = openProp !== undefined ? new Set([].concat(openProp || [])) : own;
  const refs = React.useRef({});
  const toggle = (id) => { const n = new Set(multiple ? open : []); if (open.has(id)) n.delete(id); else n.add(id); if (openProp === undefined) setOwn(n); onOpenChange && onOpenChange([...n]); };
  const onKey = (e, i) => { const k = { ArrowDown: 1, ArrowUp: -1 }[e.key]; const n = items.length; let t = null;
    if (k) t = (i + k + n) % n; if (e.key === 'Home') t = 0; if (e.key === 'End') t = n - 1;
    if (t !== null) { e.preventDefault(); refs.current[items[t].id]?.focus(); } };
  return h('div', { ...rest, className: cx('md-accordion', className) }, items.map((it, i) => {
    const on = open.has(it.id);
    return h('div', { key: it.id, className: 'md-acc-item' },
      h('h' + headingLevel, { className: 'md-acc-head' }, h('button', { type: 'button', ref: (el) => (refs.current[it.id] = el), id: `${base}-b-${it.id}`, className: 'md-acc-btn', 'aria-expanded': on, 'aria-controls': `${base}-p-${it.id}`,
        onClick: () => toggle(it.id), onKeyDown: (e) => onKey(e, i) }, h('span', null, it.title), h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-acc-chev' }))),
      h('div', { role: 'region', id: `${base}-p-${it.id}`, 'aria-labelledby': `${base}-b-${it.id}`, hidden: !on, className: 'md-acc-panel' }, it.content));
  }));
});

/* ---------- Breadcrumb ---------- */
export const Breadcrumb = fwd(function Breadcrumb({ items, label, className, ...rest }) {
  const S = useStrings();
  return h('nav', { ...rest, 'aria-label': label ?? S.breadcrumb, className: cx('md-crumbs', className) }, h('ol', { className: 'md-crumbs-list' }, items.map((it, i) => {
    const last = i === items.length - 1;
    return h('li', { key: i, className: 'md-crumb' }, last || !it.href ? h('span', { 'aria-current': last ? 'page' : undefined, className: 'md-crumb-cur' }, it.label) : h('a', { href: it.href, className: 'md-link md-crumb-link' }, it.label),
      last ? null : h(Icon, { name: 'chevron-right', size: 'sm', className: 'md-crumb-sep' }));
  })));
});

/* ---------- Pagination ---------- */
function pageRange(page, count, sib) {
  const total = sib * 2 + 5; if (count <= total) return Array.from({ length: count }, (_, i) => i + 1);
  const l = Math.max(page - sib, 1), r = Math.min(page + sib, count); const showL = l > 2, showR = r < count - 1; const out = [];
  if (!showL) { for (let i = 1; i <= 3 + sib * 2; i++) out.push(i); out.push('…r', count); return out; }
  if (!showR) { out.push(1, '…l'); for (let i = count - (2 + sib * 2); i <= count; i++) out.push(i); return out; }
  out.push(1, '…l'); for (let i = l; i <= r; i++) out.push(i); out.push('…r', count); return out;
}
// Previous/Next at the ends are aria-disabled, not disabled: a disabled button drops the focus the user just put there to <body>.
export const Pagination = fwd(function Pagination({ page, defaultPage = 1, pageCount, onChange, siblings = 1, label, className, ...rest }) {
  const [s, set] = React.useState(defaultPage); const cur = page ?? s; const S = useStrings();
  const go = (n) => { if (n < 1 || n > pageCount || n === cur) return; set(n); onChange && onChange(n); };
  const pages = pageRange(cur, pageCount, siblings);
  return h('nav', { ...rest, 'aria-label': label ?? S.pagination, className: cx('md-pager', className) },
    h(IconButton, { icon: 'chevron-left', label: S.previousPage, size: 'sm', className: 'md-dir-icon', 'aria-disabled': cur <= 1 || undefined, onClick: () => go(cur - 1) }),
    pages.map((p, i) => typeof p === 'string' ? h('span', { key: p, className: 'md-pager-gap' }, h('span', { 'aria-hidden': true }, '…'), h('span', { className: 'md-visually-hidden' }, S.pagesSkipped(pages[i - 1] + 1, pages[i + 1] - 1))) :
      h('button', { key: p, type: 'button', className: 'md-pager-btn', 'aria-current': p === cur ? 'page' : undefined, 'aria-label': S.page(p), onClick: () => go(p) }, p)),
    h(IconButton, { icon: 'chevron-right', label: S.nextPage, size: 'sm', className: 'md-dir-icon', 'aria-disabled': cur >= pageCount || undefined, onClick: () => go(cur + 1) }));
});

/* ---------- Popover (non-modal panel anchored to a button) ---------- */
export const Popover = fwd(function Popover({ label, icon, trigger, children, align = 'start', className, ref, ...rest }) {
  const [open, setOpen] = React.useState(false); const id = React.useId(); const btn = React.useRef(); const panel = React.useRef(); const btnRef = useMergedRef(btn, ref);
  const close = () => { setOpen(false); btn.current?.focus(); };
  React.useEffect(() => { if (!open) return; const away = (e) => { if (!panel.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }; // preventDefault: an enclosing <dialog> stays open
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc); return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); }; }, [open]);
  const props = { ref: btnRef, type: 'button', 'aria-expanded': open, 'aria-controls': open ? id : undefined, 'aria-haspopup': 'dialog', onClick: () => setOpen(!open) };
  return h('span', { ...rest, className: cx('md-pop-wrap', className) },
    icon ? h('button', { ...props, className: 'md-iconbtn md-iconbtn-ghost', 'aria-label': label, title: label }, h(Icon, { icon })) : h('button', { ...props, className: 'md-btn' }, trigger || label),
    open ? h('div', { ref: panel, id, role: 'dialog', 'aria-label': label, className: cx('md-pop', 'md-pop-' + align)}, children) : null);
});

/* ---------- Combobox (ARIA 1.2 editable combobox with list autocomplete) ---------- */
export const Combobox = fwd(function Combobox({ label, options, value, defaultValue, onChange, placeholder, hint, error, emptyText, disabled, className, id: idProp, 'aria-describedby': describedBy, ...rest }) {
  const auto = React.useId(); const id = idProp || auto; const lid = id + '-list'; const S = useStrings(); const empty = emptyText ?? S.noResults;
  const [sel, setSel] = React.useState(defaultValue ?? null); const cur = value !== undefined ? value : sel;
  const chosen = options.find((o) => o.value === cur);
  const [text, setText] = React.useState(chosen ? chosen.label : ''); const [typed, setTyped] = React.useState(false);
  const [open, setOpen] = React.useState(false); const [active, setActive] = React.useState(-1);
  React.useEffect(() => { setText(chosen ? chosen.label : ''); setTyped(false); }, [cur]);
  const match = (t) => (t.trim() ? options.filter((o) => o.label.toLowerCase().includes(t.trim().toLowerCase())) : options);
  const list = typed ? match(text) : options;
  // Arrows skip disabled options (APG listbox): the next enabled index from `from` in direction d, else `from`.
  const step = (xs, from, d) => { for (let i = from + d; i >= 0 && i < xs.length; i += d) if (!xs[i].disabled) return i; return from; };
  const reset = () => { setOpen(false); setActive(-1); setTyped(false); setText(chosen ? chosen.label : ''); };
  const choose = (o) => { if (!o || o.disabled) return; setSel(o.value); onChange && onChange(o.value); setText(o.label); setTyped(false); setOpen(false); setActive(-1); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) { setOpen(true); setActive(step(list, -1, 1)); } else setActive((a) => step(list, a, 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!open) { setOpen(true); setActive(step(list, list.length, -1)); } else setActive((a) => step(list, a, -1)); }
    else if (e.key === 'Enter' && open && active >= 0 && !(e.nativeEvent && e.nativeEvent.isComposing) && e.keyCode !== 229) { e.preventDefault(); choose(list[active]); } // IME: the Enter that ends a composition does not pick
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); reset(); }
  };
  return h(Field, { id, label, hint, error, className, describedBy }, (c) => h('div', { className: 'md-combo' },
    h('input', { ...rest, id, type: 'text', role: 'combobox', autoComplete: 'off', 'aria-autocomplete': 'list', 'aria-expanded': open, 'aria-controls': lid, 'aria-activedescendant': open && active >= 0 ? `${id}-o-${active}` : undefined,
      'aria-invalid': c['aria-invalid'], 'aria-describedby': c['aria-describedby'], className: 'md-input', placeholder, disabled, value: text,
      onChange: (e) => { setText(e.target.value); setTyped(true); setOpen(true); setActive(step(match(e.target.value), -1, 1)); }, onKeyDown: onKey, onBlur: reset, onClick: () => setOpen(true), onFocus: (e) => e.target.select() }),
    h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-select-chev' }),
    open ? h('ul', { id: lid, role: 'listbox', 'aria-label': label, className: 'md-combo-list', onMouseDown: (e) => e.preventDefault() },
      list.length ? list.map((o, i) => h('li', { key: o.value, id: `${id}-o-${i}`, role: 'option', 'aria-selected': o.value === cur, 'aria-disabled': o.disabled || undefined,
        className: cx('md-combo-opt', i === active && 'is-active md-is-active-desc', o.value === cur && 'is-on'), onMouseEnter: () => setActive(i), onClick: () => choose(o) }, o.label, o.value === cur ? h(Icon, { name: 'check', size: 'sm' }) : null))
        : h('li', { role: 'presentation', className: 'md-combo-empty' }, empty)) : null,
    h('span', { className: 'md-visually-hidden', role: 'status', 'aria-live': 'polite' }, open ? (list.length ? S.results(list.length) : empty) : '')));
});

/* ---------- FileUpload ---------- */
const fmtSize = (b) => (b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`);
// After Remove, focus moves to the next file's Remove, else the previous one, else "Choose file" (the removed button is gone).
const typesOf = (accept) => listOr(accept.split(',').map((x) => x.trim()).filter(Boolean).map((x) => (x.startsWith('.') ? x.slice(1).toUpperCase() : x.endsWith('/*') ? x.slice(0, -2) : x.split('/').pop().toUpperCase())));
export const FileUpload = fwd(function FileUpload({ label, accept, multiple, maxSize, hint, onChange, className, name, ref, ...rest }) {
  const S = useStrings(); const auto = React.useId(); const id = rest.id || auto; const inp = React.useRef(); const root = React.useRef(); const rootRef = useMergedRef(root, ref); const pick = React.useRef(); const refocus = React.useRef(null);
  const [files, setFiles] = React.useState([]); const [errs, setErrs] = React.useState([]); const [drag, setDrag] = React.useState(false);
  const ok = (f) => { if (maxSize && f.size > maxSize) return S.fileTooLarge(f.name, fmtSize(maxSize), fmtSize(f.size));
    if (accept) { const rules = accept.split(',').map((x) => x.trim().toLowerCase()); const n = f.name.toLowerCase(); const t = (f.type || '').toLowerCase();
      if (!rules.some((r) => (r.startsWith('.') ? n.endsWith(r) : r.endsWith('/*') ? t.startsWith(r.slice(0, -1)) : t === r))) return S.fileWrongType(f.name, typesOf(accept)); }
    return null; };
  const take = (list) => { const incoming = [...list]; const bad = []; const good = [];
    incoming.forEach((f) => { const e = ok(f); if (e) bad.push(e); else good.push(f); });
    const next = multiple ? [...files, ...good] : good.slice(0, 1).concat(good.length ? [] : files); setErrs(bad); setFiles(next); onChange && onChange(next); };
  const remove = (i) => { const next = files.filter((_, j) => j !== i); refocus.current = i; setFiles(next); onChange && onChange(next); };
  React.useEffect(() => { const i = refocus.current; if (i == null) return; refocus.current = null;
    const btns = root.current ? root.current.querySelectorAll('.md-drop-file .md-iconbtn') : []; const b = btns[Math.min(i, btns.length - 1)]; (b || pick.current)?.focus(); }, [files]);
  const choose = multiple ? S.chooseFiles : S.chooseFile;
  return h('div', { ...omit(rest, ['id']), ref: rootRef, className: cx('md-field', className) },
    label ? h('span', { className: 'md-field-label', id: id + '-l' }, label) : null,
    h('div', { className: cx('md-drop', drag && 'is-drag'), role: 'group', 'aria-labelledby': label ? id + '-l' : undefined,
      onDragOver: (e) => { e.preventDefault(); setDrag(true); }, onDragLeave: () => setDrag(false), onDrop: (e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files); } },
      h(Icon, { name: 'upload', className: 'md-drop-icon' }),
      h('div', { className: 'md-drop-text' }, S.dropHere, ' ', h('button', { ref: pick, type: 'button', className: 'md-link md-drop-pick', onClick: () => inp.current.click() }, choose)),
      h('input', { ref: inp, id, type: 'file', accept, multiple, className: 'md-visually-hidden', tabIndex: -1, 'aria-label': label || choose, 'aria-describedby': hint ? id + '-h' : undefined, onChange: (e) => { take(e.target.files); e.target.value = ''; } })),
    hint ? h('div', { id: id + '-h', className: 'md-field-hint' }, hint) : null,
    errs.length ? h('ul', { className: 'md-drop-errs', role: 'alert' }, errs.map((e) => h('li', { key: e, className: 'md-field-error' }, h(Icon, { name: 'alert', size: 'sm' }), h('span', null, h('span', { className: 'md-visually-hidden' }, S.error), e)))) : null,
    files.length ? h('ul', { className: 'md-drop-files', 'aria-label': S.selectedFiles }, files.map((f, i) => h('li', { key: f.name + i, className: 'md-drop-file' },
      h(Icon, { name: 'file', size: 'sm' }), h('span', { className: 'md-drop-name' }, f.name), h('span', { className: 'md-field-count' }, fmtSize(f.size)),
      h(IconButton, { icon: 'x', label: S.remove(f.name), variant: 'ghost', size: 'sm', onClick: () => remove(i) })))) : null);
});

/* ---------- SiteHeader: website header with nav ---------- */
// Brand left, links inline at 905px+ of its own width, a menu button with a disclosure panel below that.
// links: [{ label, href, current }]. current sets aria-current="page". Escape or picking a link closes the panel.
export const SiteHeader = fwd(function SiteHeader({ brand, links = [], actions, label, sticky = true, className, ...rest }) {
  const S = useStrings(); label = label ?? S.main; const [open, setOpen] = React.useState(false); const id = React.useId(); const btn = React.useRef();
  React.useEffect(() => { if (!open) return; const k = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, [open]);
  const list = (cls) => h('ul', { className: cls }, links.map((l) => h('li', { key: l.href + l.label },
    h('a', { href: l.href, className: 'md-site-link', 'aria-current': l.current ? 'page' : undefined, onClick: () => setOpen(false) }, l.label))));
  return h('header', { ...rest, className: cx('md-site', sticky && 'is-sticky', open && 'is-open', className) },
    h('div', { className: 'md-site-bar' },
      brand ? h('div', { className: 'md-site-brand' }, brand) : null,
      links.length ? h('nav', { className: 'md-site-nav', 'aria-label': label }, list('md-site-list')) : null,
      h('div', { className: 'md-site-actions' }, actions,
        links.length ? h('button', { ref: btn, type: 'button', className: 'md-iconbtn md-iconbtn-ghost md-site-menu', 'aria-expanded': open, 'aria-controls': id,
          'aria-label': S.menu, onClick: () => setOpen((o) => !o) }, h(Icon, { icon: open ? 'x' : 'menu' })) : null)),
    links.length ? h('nav', { id, className: 'md-site-panel', 'aria-label': label, hidden: !open }, list('md-site-panel-list')) : null);
});

/* ---------- Timeline ---------- */
// Ordered events (work history, releases). Newest first is the caller's choice. Dots are decoration; dates are text.
export const Timeline = fwd(function Timeline({ items, label, headingLevel = 3, className, ...rest }) {
  return h('ol', { ...rest, className: cx('md-timeline', className), 'aria-label': label },
    items.map((it, i) => h('li', { key: it.id ?? i, className: cx('md-tl-item', it.current && 'is-current') },
      h('span', { className: 'md-tl-dot', 'aria-hidden': true }),
      h('div', { className: 'md-tl-body' },
        it.meta ? h('p', { className: 'md-tl-meta' }, it.meta) : null,
        h('h' + headingLevel, { className: 'md-tl-title' }, it.title),
        it.subtitle ? h('p', { className: 'md-tl-sub' }, it.subtitle) : null,
        it.content ? h('div', { className: 'md-tl-content' }, it.content) : null))));
});

/* ---------- Theme ---------- */
// React binding for ./theme.js. fallback: preference used when nothing is saved (default 'dark').
export function useTheme({ fallback = 'dark' } = {}) {
  const sub = React.useCallback((f) => subscribeTheme(f, fallback), [fallback]);
  const snap = React.useSyncExternalStore(sub, () => themeSnapshot(fallback), () => fallback === 'light' ? 'light:light' : fallback + ':dark');
  const [preference, theme] = snap.split(':');
  return { preference, theme, setTheme: React.useCallback((p) => setTheme(p), []) };
}
