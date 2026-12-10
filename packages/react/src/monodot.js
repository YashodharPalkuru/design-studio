// Monodot React components. ESM source; no JSX, no build step needed.
// Peer: react@18 or 19. Styles: @studio/monodot-react/tokens.css + @studio/monodot-react/monodot.css.
import * as React from 'react';
import { createPortal } from 'react-dom';
import { ICONS, ALIASES } from './icons.js';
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

/* ---------- Icon: Lucide (pinned, vendored) at 1.5 stroke ---------- */
export const iconNames = Object.keys(ICONS);
// icon: a built-in icon name (see icons.js) or any Lucide React component (lucide-react), drawn at Monodot's stroke.
// Every component that takes `icon` accepts both. `name` is kept on Icon as an alias for the string form.
export function Icon({ name, icon, size, label, className }) {
  const src = icon ?? name; if (typeof src === 'string') { name = src; icon = undefined; } else icon = src;
  const cls = cx('md-icon', size === 'sm' && 'md-icon-sm', className);
  const a11y = { 'aria-hidden': label ? undefined : true, 'aria-label': label, role: label ? 'img' : undefined };
  if (icon) return h(icon, { className: cls, strokeWidth: 1.5, absoluteStrokeWidth: false, ...a11y });
  const nodes = ICONS[ALIASES[name] || name] || [];
  return h('svg', { className: cls, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', ...a11y },
    nodes.map(([tag, attrs], i) => h(tag, { key: i, ...attrs })));
}

/* ---------- Actions ---------- */
// http(s) link to another origin. Used by Link, Button and IconButton with href.
const isExternal = (href) => /^https?:\/\//.test(href || '') && !(typeof window !== 'undefined' && String(href).startsWith(window.location.origin));
const NEW_TAB = ' (opens in a new tab)';
// With href, Button and IconButton render <a> (navigation) with the same look. Disabled links lose href and get aria-disabled.
function linkProps(p, omitKeys) {
  const ext = p.external ?? isExternal(p.href);
  return { ...omit(p, [...omitKeys, 'external', 'disabled', 'type', 'href']), href: p.disabled ? undefined : p.href, 'aria-disabled': p.disabled || undefined,
    role: p.disabled ? 'link' : undefined, ...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {}), ext };
}
export function Button(p) {
  const v = p.variant || 'secondary';
  const className = cx('md-btn', 'md-btn-' + v, p.size === 'sm' && 'md-btn-sm', p.className);
  const lead = p.loading ? h('span', { className: 'md-spinner', 'aria-hidden': true }, h('i'), h('i'), h('i')) : p.icon ? h(Icon, { icon: p.icon, size: 'sm' }) : null;
  if (p.href != null) {
    const { ext, ...a } = linkProps(p, ['variant', 'size', 'icon', 'loading', 'className', 'children']);
    return h('a', { ...a, className }, lead, p.children, ext ? h('span', { className: 'md-visually-hidden' }, NEW_TAB) : null);
  }
  return h('button', { type: 'button', ...omit(p, ['variant', 'size', 'icon', 'loading', 'className', 'children', 'external']),
    disabled: p.disabled || p.loading, 'aria-busy': p.loading || undefined, className }, lead, p.children);
}
export function IconButton(p) {
  const className = cx('md-iconbtn', p.variant && 'md-iconbtn-' + p.variant, p.size === 'sm' && 'md-iconbtn-sm', p.className);
  if (p.href != null) {
    const { ext, ...a } = linkProps(p, ['icon', 'label', 'variant', 'size', 'className']);
    return h('a', { ...a, 'aria-label': p.label + (ext ? NEW_TAB : ''), title: p.label, className }, h(Icon, { icon: p.icon }));
  }
  return h('button', { type: 'button', ...omit(p, ['icon', 'label', 'variant', 'size', 'className', 'external']), 'aria-label': p.label, title: p.label, className }, h(Icon, { icon: p.icon }));
}

/* ---------- Forms ---------- */
function Field({ id, label, hint, error, children, count, className }) {
  const hintId = id + '-hint';
  return h('div', { className: cx('md-field', className) },
    label ? h('label', { className: 'md-field-label', htmlFor: id }, label) : null,
    children(hint || error ? hintId : undefined),
    hint || error || count ? h('div', { className: 'md-field-foot' },
      hint || error ? h('div', { id: hintId, className: cx('md-field-hint', error && 'is-error') }, error || hint) : h('span'),
      count ? h('span', { className: 'md-field-count' }, count) : null) : null);
}
export function Input(p) {
  const auto = React.useId(); const id = p.id || auto;
  return h(Field, { id, label: p.label, hint: p.hint, error: p.error, className: p.className }, (desc) =>
    h('input', { ...omit(p, ['label', 'hint', 'error', 'className']), id, className: 'md-input', 'aria-invalid': p.error ? 'true' : undefined, 'aria-describedby': desc }));
}
export function Textarea(p) {
  const auto = React.useId(); const id = p.id || auto;
  const [len, setLen] = React.useState(String(p.value ?? p.defaultValue ?? '').length);
  return h(Field, { id, label: p.label, hint: p.hint, error: p.error, className: p.className, count: p.maxLength ? `${len}/${p.maxLength}` : null }, (desc) =>
    h('textarea', { rows: 4, ...omit(p, ['label', 'hint', 'error', 'className']), id, className: 'md-input md-textarea', 'aria-invalid': p.error ? 'true' : undefined, 'aria-describedby': desc,
      onChange: (e) => { setLen(e.target.value.length); p.onChange && p.onChange(e); } }));
}
export function Select(p) {
  const auto = React.useId(); const id = p.id || auto;
  return h(Field, { id, label: p.label, hint: p.hint, error: p.error, className: p.className }, (desc) =>
    h('div', { className: 'md-select' },
      h('select', { ...omit(p, ['label', 'hint', 'error', 'className', 'options', 'placeholder']), id, className: 'md-input', 'aria-invalid': p.error ? 'true' : undefined, 'aria-describedby': desc,
        defaultValue: p.value === undefined && p.defaultValue === undefined && p.placeholder ? '' : p.defaultValue },
        p.placeholder ? h('option', { value: '', disabled: true }, p.placeholder) : null,
        (p.options || []).map((o) => h('option', { key: o.value, value: o.value, disabled: o.disabled }, o.label))),
      h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-select-chev' })));
}
export function DateField(p) { return h(Input, { type: 'date', ...p }); }
export function Checkbox(p) {
  return h('label', { className: cx('md-check', p.disabled && 'is-disabled', p.className) },
    h('input', { type: 'checkbox', ...omit(p, ['label', 'description', 'className']), className: 'md-check-box' }),
    h('span', { className: 'md-check-text' }, h('span', null, p.label), p.description ? h('span', { className: 'md-check-desc' }, p.description) : null));
}
export function RadioGroup({ label, name, options, value, defaultValue, onChange, className }) {
  const auto = React.useId(); const nm = name || auto;
  return h('fieldset', { className: cx('md-fieldset', className) }, label ? h('legend', { className: 'md-field-label' }, label) : null,
    options.map((o) => h('label', { key: o.value, className: cx('md-check', o.disabled && 'is-disabled') },
      h('input', { type: 'radio', name: nm, value: o.value, disabled: o.disabled, className: 'md-check-box md-radio',
        checked: value !== undefined ? value === o.value : undefined, defaultChecked: value === undefined ? defaultValue === o.value : undefined,
        onChange: () => onChange && onChange(o.value) }),
      h('span', { className: 'md-check-text' }, h('span', null, o.label), o.description ? h('span', { className: 'md-check-desc' }, o.description) : null))));
}
export function Toggle(p) {
  const [s, set] = React.useState(!!p.defaultChecked); const on = p.checked != null ? p.checked : s;
  return h('button', { type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': p.label, disabled: p.disabled, className: cx('md-toggle', p.className),
    onClick: () => { if (p.checked == null) set(!on); p.onChange && p.onChange(!on); } });
}
export function Slider(p) {
  const auto = React.useId(); const id = p.id || auto;
  const [v, setV] = React.useState(p.value ?? p.defaultValue ?? p.min ?? 0); const cur = p.value ?? v;
  const min = p.min ?? 0, max = p.max ?? 100, pct = ((cur - min) / (max - min)) * 100;
  return h('div', { className: cx('md-field', p.className) },
    h('div', { className: 'md-field-head' }, h('label', { className: 'md-field-label', htmlFor: id }, p.label), h('output', { className: 'md-slider-val', htmlFor: id }, (p.format || String)(cur))),
    h('input', { type: 'range', ...omit(p, ['label', 'format', 'className', 'value', 'defaultValue', 'onChange']), id, min, max, value: cur, className: 'md-slider', style: { '--pct': pct + '%' },
      onChange: (e) => { const n = Number(e.target.value); setV(n); p.onChange && p.onChange(n); } }));
}
export function SegmentedControl({ label, options, value, defaultValue, onChange, className }) {
  const nm = React.useId(); const [s, set] = React.useState(defaultValue ?? options[0]?.value); const cur = value ?? s;
  return h('div', { role: 'radiogroup', 'aria-label': label, className: cx('md-seg', className) },
    options.map((o) => h('label', { key: o.value, className: cx('md-seg-item', cur === o.value && 'is-on') },
      h('input', { type: 'radio', name: nm, value: o.value, checked: cur === o.value, className: 'md-visually-hidden', onChange: () => { set(o.value); onChange && onChange(o.value); } }), o.label)));
}

/* ---------- Navigation ---------- */
export function Tabs({ tabs, value, defaultValue, onChange, label, className }) {
  const base = React.useId(); const [s, set] = React.useState(defaultValue ?? tabs[0]?.id); const cur = value ?? s;
  const refs = React.useRef({});
  const go = (id) => { set(id); onChange && onChange(id); refs.current[id]?.focus(); };
  const onKey = (e) => { const i = tabs.findIndex((t) => t.id === cur); const n = tabs.length;
    const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); go(tabs[(i + k + n) % n].id); }
    if (e.key === 'Home') { e.preventDefault(); go(tabs[0].id); } if (e.key === 'End') { e.preventDefault(); go(tabs[n - 1].id); } };
  return h('div', { className: cx('md-tabs', className) },
    h('div', { role: 'tablist', 'aria-label': label, className: 'md-tablist', onKeyDown: onKey },
      tabs.map((t) => h('button', { key: t.id, ref: (el) => (refs.current[t.id] = el), role: 'tab', id: `${base}-t-${t.id}`, 'aria-controls': `${base}-p-${t.id}`,
        'aria-selected': cur === t.id, tabIndex: cur === t.id ? 0 : -1, className: 'md-tab', onClick: () => go(t.id) }, t.label))),
    tabs.map((t) => h('div', { key: t.id, role: 'tabpanel', id: `${base}-p-${t.id}`, 'aria-labelledby': `${base}-t-${t.id}`, hidden: cur !== t.id, tabIndex: 0, className: 'md-tabpanel' }, t.content)));
}
export function NavBar({ items, value, defaultValue, onChange, label, className }) {
  const [s, set] = React.useState(defaultValue ?? items[0]?.id); const cur = value ?? s;
  return h('nav', { className: cx('md-nav', className), 'aria-label': label || 'Main' },
    items.map((it) => h('button', { key: it.id, className: 'md-nav-item', 'aria-current': it.id === cur ? 'page' : undefined, 'aria-label': it.label, title: it.label,
      onClick: () => { set(it.id); onChange && onChange(it.id); } }, h(Icon, { icon: it.icon }), h('span', { className: 'md-nav-dot' }))));
}
export function TopBar({ title, onBack, leading, actions, className }) {
  return h('header', { className: cx('md-topbar', className) },
    onBack ? h(IconButton, { icon: 'chevron-left', label: 'Back', variant: 'ghost', onClick: onBack }) : leading ? h('div', { className: 'md-topbar-leading' }, leading) : null,
    h('h1', { className: 'md-topbar-title' }, title), h('div', { className: 'md-topbar-actions' }, actions));
}
export function Sidebar({ items, value, defaultValue, onChange, collapsed, header, footer, label, className }) {
  const [s, set] = React.useState(defaultValue ?? items[0]?.id); const cur = value ?? s;
  return h('nav', { className: cx('md-sidebar', collapsed && 'is-collapsed', className), 'aria-label': label || 'Sidebar' },
    header ? h('div', { className: 'md-sidebar-head' }, header) : null,
    h('ul', { className: 'md-sidebar-list' }, items.map((it) => h('li', { key: it.id },
      h('button', { className: 'md-sidebar-item', 'aria-current': it.id === cur ? 'page' : undefined, title: collapsed ? it.label : undefined,
        onClick: () => { set(it.id); onChange && onChange(it.id); } },
      h(Icon, { icon: it.icon }), h('span', { className: 'md-sidebar-label' }, it.label), it.badge ? h('span', { className: 'md-sidebar-badge' }, it.badge) : null)))),
    footer ? h('div', { className: 'md-sidebar-foot' }, footer) : null);
}

/* ---------- Data display ---------- */
export function Card(p) {
  return h('section', { className: cx('md-card', p.raised && 'md-card-raised', p.className) },
    p.label || p.live ? h('div', { className: 'md-card-head' }, h('span', { className: 'md-card-label' }, p.label), p.live ? h('span', { className: 'md-live', role: 'img', 'aria-label': 'Live' }) : null) : null,
    p.value != null ? h('div', { className: 'md-card-value' }, p.value) : null, p.children);
}
export function List({ label, className, children }) { return h('ul', { className: cx('md-list', className), 'aria-label': label }, children); }
export function ListItem(p) {
  const inner = [
    p.icon ? h(Icon, { key: 'i', icon: p.icon }) : null,
    h('span', { key: 't', className: 'md-li-text' }, h('span', { className: 'md-li-title' }, p.title), p.subtitle ? h('span', { className: 'md-li-sub' }, p.subtitle) : null),
    p.meta ? h('span', { key: 'm', className: 'md-li-meta' }, p.meta) : null,
    p.trailing || null,
    p.onClick && !p.trailing ? h(Icon, { key: 'c', name: 'chevron-right', size: 'sm', className: 'md-chev' }) : null];
  return h('li', { className: 'md-li-wrap' }, p.onClick ? h('button', { type: 'button', className: 'md-li is-clickable', onClick: p.onClick }, ...inner) : h('div', { className: 'md-li' }, ...inner));
}
export function Badge({ variant = 'neutral', dot, children, className }) {
  return h('span', { className: cx('md-badge', 'md-badge-' + variant, className) }, dot ? h('span', { className: 'md-badge-dot', 'aria-hidden': true }) : null, children);
}
export function Avatar({ name = '', src, size = 'md', className }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return h('span', { className: cx('md-avatar', 'md-avatar-' + size, className), role: 'img', 'aria-label': name || 'Avatar' },
    src ? h('img', { src, alt: '' }) : h('span', { 'aria-hidden': true }, initials || '·'));
}
// loading: shows skeleton rows. rows empty + `empty`: shows a message row instead of an empty body.
export function Table({ columns, rows, caption, rowKey = 'id', loading, loadingRows = 4, empty, className }) {
  const cols = columns.length;
  const body = loading ? Array.from({ length: loadingRows }, (_, i) => h('tr', { key: 'sk' + i, 'aria-hidden': true }, columns.map((c) => h('td', { key: c.key }, h(Skeleton, { height: 14, width: c.numeric ? '40%' : '70%' })))))
    : rows.length === 0 ? h('tr', { key: 'empty' }, h('td', { colSpan: cols, className: 'md-table-empty' }, empty || 'No data'))
    : rows.map((r, i) => h('tr', { key: r[rowKey] ?? i }, columns.map((c) => h('td', { key: c.key, className: c.numeric ? 'is-num' : undefined }, c.render ? c.render(r) : r[c.key]))));
  return h('div', { className: cx('md-table-wrap', className), tabIndex: 0, role: 'region', 'aria-label': caption, 'aria-busy': loading || undefined },
    h('table', { className: 'md-table' }, caption ? h('caption', { className: 'md-visually-hidden' }, caption) : null,
      h('thead', null, h('tr', null, columns.map((c) => h('th', { key: c.key, scope: 'col', className: c.numeric ? 'is-num' : undefined }, c.label)))),
      h('tbody', null, body)));
}

/* ---------- Feedback ---------- */
export function Progress({ value, max = 100, label, variant = 'bar', segments = 10, className }) {
  const indet = value == null; const pct = indet ? 0 : Math.max(0, Math.min(1, value / max));
  const common = { role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': indet ? undefined : value };
  if (variant === 'dots') {
    const on = Math.round(pct * segments);
    return h('div', { ...common, className: cx('md-progress-dots', className) }, Array.from({ length: segments }, (_, i) => h('span', { key: i, className: i < on ? 'is-on' : undefined })));
  }
  return h('div', { ...common, className: cx('md-progress', indet && 'is-indeterminate', className) }, h('span', { style: indet ? undefined : { width: pct * 100 + '%' } }));
}
export function Skeleton({ width = '100%', height = 16, radius = 'var(--radius-sm)', className }) {
  return h('span', { className: cx('md-skeleton', className), 'aria-hidden': true, style: { width, height, borderRadius: radius } });
}
export function EmptyState({ glyph = '0', title, body, action, className }) {
  return h('div', { className: cx('md-empty', className) }, h('div', { className: 'md-empty-glyph', 'aria-hidden': true }, glyph),
    h('h2', { className: 'md-empty-title' }, title), body ? h('p', { className: 'md-empty-body' }, body) : null, action || null);
}

/* ---------- Overlays ---------- */
function useDialog(open, onClose) {
  const ref = React.useRef(null);
  React.useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return { ref, onCancel: (e) => { e.preventDefault(); onClose && onClose(); }, onClick: (e) => { if (e.target === ref.current) onClose && onClose(); } };
}
export function Dialog({ open, onClose, title, children, actions, className }) {
  const d = useDialog(open, onClose); const tid = React.useId();
  return h('dialog', { ...d, className: cx('md-dialog', className), 'aria-labelledby': tid },
    h('div', { className: 'md-dialog-body' }, h('h2', { id: tid, className: 'md-dialog-title' }, title), children,
      actions ? h('div', { className: 'md-dialog-actions' }, actions) : null));
}
export function Sheet({ open, onClose, title, children, className }) {
  const d = useDialog(open, onClose); const tid = React.useId();
  return h('dialog', { ...d, className: cx('md-dialog md-sheet', className), 'aria-labelledby': tid },
    h('div', { className: 'md-dialog-body' }, h('span', { className: 'md-sheet-handle', 'aria-hidden': true }),
      h('div', { className: 'md-sheet-head' }, h('h2', { id: tid, className: 'md-dialog-title' }, title), h(IconButton, { icon: 'x', label: 'Close', variant: 'ghost', size: 'sm', onClick: onClose })), children));
}
/* ---------- Toast queue + Snackbar ---------- */
// Toasts: up to `max` visible, newest nearest the edge, the rest wait in a queue (never dropped). Snackbar: one at a time, with an action.
// Timers pause while the pointer or focus is in the region or the tab is hidden (WCAG 2.2.1). F8 moves focus to the region,
// Escape dismisses the focused item. Polite live region for neutral, assertive for alert. Pattern: Radix Toast, Material 3 Snackbar.
const ToastCtx = React.createContext(null);
const uid = () => Math.random().toString(36).slice(2);
export function ToastProvider({ children, duration = 4000, snackbarDuration = 6000, max = 3, label = 'Notifications', hotkey = 'F8' }) {
  const [items, setItems] = React.useState([]);
  const [paused, setPaused] = React.useState(false);
  const region = React.useRef(null); const back = React.useRef(null);
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const dismiss = React.useCallback((id) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const add = React.useCallback((kind, msg, opts = {}) => {
    if (opts.tone) { deprecated('useToast tone', 'variant'); opts = { variant: opts.tone, ...opts }; }
    if (opts.variant === 'error') opts = { ...opts, variant: 'alert' }; // same word as Alert's variant
    const id = opts.id || uid();
    const base = kind === 'snackbar' ? snackbarDuration : duration;
    // An action needs time to reach: at least 10s (Material 3 guidance), unless persist.
    const ms = opts.duration || (opts.action ? Math.max(base, 10000) : base);
    setItems((xs) => { const t = { kind, msg, ...opts, id, ms, left: ms }; const i = xs.findIndex((x) => x.id === id); if (i < 0) return [...xs, t]; const c = xs.slice(); c[i] = { ...xs[i], ...t }; return c; });
    return id;
  }, [duration, snackbarDuration]);
  // Visible: last `max` toasts, first snackbar. Only visible items count down.
  const toasts = items.filter((x) => x.kind === 'toast'); const visT = toasts.slice(0, max);
  const snack = items.find((x) => x.kind === 'snackbar');
  const visible = snack ? [...visT, snack] : visT;
  const visKey = visible.map((x) => x.id + (x.persist ? 'p' : '')).join('|');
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
    const vis = () => setPaused(document.hidden);
    const key = (e) => { if (e.key === hotkey && region.current) { const first = region.current.querySelector('.md-toast'); if (first) { e.preventDefault(); back.current = document.activeElement; first.focus(); } } };
    document.addEventListener('visibilitychange', vis); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('visibilitychange', vis); document.removeEventListener('keydown', key); };
  }, [hotkey]);
  const api = React.useMemo(() => {
    const toast = (msg, opts) => add('toast', msg, opts);
    toast.snackbar = (msg, opts) => add('snackbar', msg, opts);
    toast.dismiss = dismiss;
    toast.update = (id, patch) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch, left: patch.duration || x.left } : x)));
    toast.clear = () => setItems([]);
    // Shows `loading` until the promise settles, then success or error (alert). Returns the promise.
    toast.promise = (p, { loading, success, error }) => { const id = add('toast', loading, { persist: true });
      p.then((v) => add('toast', typeof success === 'function' ? success(v) : success, { id, persist: false }), (e) => add('toast', typeof error === 'function' ? error(e) : error, { id, persist: false, variant: 'alert' })); return p; };
    return toast;
  }, [add, dismiss]);
  const restore = () => { const el = back.current; back.current = null; if (el && el.focus && document.contains(el)) el.focus(); };
  const close = (t) => { const inside = region.current && region.current.contains(document.activeElement); dismiss(t.id); t.onDismiss && t.onDismiss(); if (inside) restore(); };
  // Hover handlers sit on each toast: the region itself has pointer-events: none (clicks pass through to the page).
  const item = (t) => h('li', { key: t.id, className: cx(t.kind === 'snackbar' ? 'md-toast md-snackbar' : 'md-toast', t.variant === 'alert' && 'is-alert'), tabIndex: -1, 'aria-atomic': true,
    onMouseEnter: () => setPaused(true), onMouseLeave: () => setPaused(false),
    onKeyDown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(t); } } },
    t.variant === 'alert' ? h('span', { className: 'md-live', 'aria-hidden': true }) : null,
    h('span', { className: 'md-toast-msg' }, t.msg),
    t.action ? h('button', { type: 'button', className: 'md-toast-action', onClick: () => { t.action.onClick && t.action.onClick(); close(t); } }, t.action.label) : null,
    h('button', { type: 'button', className: 'md-toast-close', 'aria-label': 'Dismiss', onClick: () => close(t) }, h(Icon, { name: 'x', size: 'sm' })));
  const polite = visible.filter((t) => t.variant !== 'alert'); const loud = visible.filter((t) => t.variant === 'alert');
  const regionEl = h('section', { ref: region, className: 'md-toasts', 'aria-label': `${label} (${hotkey})`, tabIndex: -1,
    onFocus: () => setPaused(true), onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); } },
    h('ol', { className: 'md-toast-list', 'aria-live': 'polite', 'aria-relevant': 'additions text' }, polite.map(item)),
    h('ol', { className: 'md-toast-list', 'aria-live': 'assertive', 'aria-relevant': 'additions text' }, loud.map(item)),
    toasts.length > max ? h('p', { className: 'md-toast-more' }, `+${toasts.length - max} more`) : null);
  return h(ToastCtx.Provider, { value: api }, children, mounted && typeof document !== 'undefined' ? createPortal(regionEl, document.body) : null);
}
export const useToast = () => { const t = React.useContext(ToastCtx); if (!t) throw new Error('useToast needs <ToastProvider>'); return t; };
/** Snackbar: one message at a time with an optional action, e.g. snackbar('Archived', { action: { label: 'Undo', onClick } }). */
export const useSnackbar = () => useToast().snackbar;
// A tooltip must be reachable by keyboard: a non-interactive child (Badge, Icon, text) is wrapped in a focusable span.
const FOCUSABLE = new Set(['a', 'button', 'input', 'select', 'textarea', 'summary', Button, IconButton, Link]);
const focusable = (el) => FOCUSABLE.has(el.type) || el.props.tabIndex != null;
export function Tooltip({ content, children, placement = 'top' }) {
  const child = React.Children.only(children);
  const id = React.useId(); const [open, setOpen] = React.useState(false); const timer = React.useRef();
  const show = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(true), 400); };
  const hide = () => { clearTimeout(timer.current); setOpen(false); };
  return h('span', { className: 'md-tip-wrap', onMouseEnter: show, onMouseLeave: hide, onFocus: () => setOpen(true), onBlur: hide, onKeyDown: (e) => e.key === 'Escape' && hide() },
    focusable(child) ? React.cloneElement(child, { 'aria-describedby': id }) : h('span', { className: 'md-tip-target', tabIndex: 0, 'aria-describedby': id }, child),
    h('span', { role: 'tooltip', id, className: cx('md-tip', 'md-tip-' + placement, open && 'is-open') }, content));
}
export function Menu({ label, icon = 'more', items, align = 'end' }) {
  const [open, setOpen] = React.useState(false); const id = React.useId(); const btn = React.useRef(); const list = React.useRef();
  React.useEffect(() => { if (!open) return; const first = list.current?.querySelector('[role=menuitem]:not([disabled])'); first && first.focus();
    const away = (e) => { if (!list.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', away); return () => document.removeEventListener('mousedown', away); }, [open]);
  const close = () => { setOpen(false); btn.current?.focus(); };
  const onKey = (e) => { const els = [...list.current.querySelectorAll('[role=menuitem]:not([disabled])')]; const i = els.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); els[(i + 1) % els.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); els[(i - 1 + els.length) % els.length].focus(); }
    if (e.key === 'Escape' || e.key === 'Tab') close(); };
  return h('span', { className: 'md-menu-wrap' },
    h('button', { ref: btn, type: 'button', className: 'md-iconbtn md-iconbtn-ghost', 'aria-label': label, title: label, 'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': id, onClick: () => setOpen(!open) }, h(Icon, { icon })),
    open ? h('div', { ref: list, id, role: 'menu', 'aria-label': label, className: cx('md-menu', 'md-menu-' + align), onKeyDown: onKey },
      items.map((it, i) => it.separator ? h('div', { key: i, role: 'separator', className: 'md-menu-sep' }) :
        h('button', { key: i, role: 'menuitem', type: 'button', tabIndex: -1, disabled: it.disabled, className: cx('md-menu-item', it.danger && 'is-danger'),
          onClick: () => { const fn = it.onClick || (it.onSelect && (deprecated('Menu item onSelect', 'onClick'), it.onSelect)); fn && fn(); close(); } }, it.icon ? h(Icon, { icon: it.icon, size: 'sm' }) : null, it.label))) : null);
}

/* ---------- Layout ---------- */
// Breakpoints (tokens): base < 600 (4 cols) · sm 600–904 (8 cols) · lg >= 905 (12 cols)
export function Container({ as = 'div', className, children }) { return h(as, { className: cx('md-container', className) }, children); }
export function Grid({ className, children }) { return h('div', { className: cx('md-grid', className) }, children); }
export function Col({ span = 4, sm, lg, className, children }) {
  const s = sm ?? Math.min(span * 2, 8); const l = lg ?? Math.min(s * 1.5, 12);
  return h('div', { className: cx('md-col', className), style: { '--s': span, '--s-sm': s, '--s-lg': l } }, children);
}
export function Stack({ direction = 'column', gap = 4, align, justify, wrap, as = 'div', className, children }) {
  return h(as, { className: cx('md-stack', className), style: { flexDirection: direction, gap: `var(--space-${gap})`, alignItems: align, justifyContent: justify, flexWrap: wrap ? 'wrap' : undefined } }, children);
}
// AppShell: bottom NavBar under 905px of its own width, Sidebar at 905px+. Uses container queries, so it also adapts inside panels.
export function AppShell({ items, value, defaultValue, onChange, title, onBack, actions, brand, children, className }) {
  const [s, set] = React.useState(defaultValue ?? items[0]?.id); const cur = value ?? s;
  const pick = (id) => { set(id); onChange && onChange(id); };
  return h('div', { className: cx('md-shell', className) },
    h('div', { className: 'md-shell-inner' },
      h('div', { className: 'md-shell-side' }, h(Sidebar, { items, value: cur, onChange: pick, header: brand })),
      h('div', { className: 'md-shell-main' }, h(TopBar, { title, onBack, actions, leading: brand ? h('div', { className: 'md-shell-brand' }, brand) : null }), h('main', { className: 'md-shell-content' }, children)),
      h('div', { className: 'md-shell-bottom' }, h(NavBar, { items, value: cur, onChange: pick }))));
}

/* ---------- Text, Link, Divider ---------- */
const TEXT_TAGS = { 'display-xl': 'div', 'display-l': 'div', 'display-m': 'div', 'headline-l': 'h1', 'headline-m': 'h2', title: 'h1', heading: 'h2', body: 'p', 'body-s': 'p', label: 'span', caption: 'span' };
// variant = a type style from the tokens. tone 'secondary' uses ink-2. Pick `as` for the right heading level; the style does not depend on the tag.
export function Text({ variant = 'body', as, tone, className, children, ...rest }) {
  return h(as || TEXT_TAGS[variant] || 'p', { ...rest, className: cx('md-text', 'md-text-' + variant, tone === 'secondary' && 'is-secondary', className) }, children);
}
export function Link({ href, external, className, children, ...rest }) {
  const ext = external ?? (typeof window !== 'undefined' && isExternal(href));
  return h('a', { href, ...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {}), ...rest, className: cx('md-link', className) },
    children, ext ? h(Icon, { name: 'external-link', size: 'sm', className: 'md-link-ext' }) : null, ext ? h('span', { className: 'md-visually-hidden' }, ' (opens in a new tab)') : null);
}
export function Divider({ orientation = 'horizontal', label, className }) {
  if (orientation === 'vertical') return h('span', { role: 'separator', 'aria-orientation': 'vertical', className: cx('md-divider-v', className) });
  return label ? h('div', { role: 'separator', className: cx('md-divider md-divider-label', className) }, h('span', null, label)) : h('hr', { className: cx('md-divider', className) });
}

/* ---------- Chip ---------- */
// Filter chip: onClick toggles (aria-pressed). onRemove adds a remove button. Static chip when neither is given.
export function Chip({ label, selected, onClick, onRemove, icon, disabled, className }) {
  const body = [icon ? h(Icon, { key: 'i', icon, size: 'sm' }) : null, h('span', { key: 'l' }, label)];
  return h('span', { className: cx('md-chip', selected && 'is-on', disabled && 'is-disabled', className) },
    onClick ? h('button', { type: 'button', className: 'md-chip-main', 'aria-pressed': !!selected, disabled, onClick }, body) : h('span', { className: 'md-chip-main' }, body),
    onRemove ? h('button', { type: 'button', className: 'md-chip-x', 'aria-label': `Remove ${label}`, disabled, onClick: onRemove }, h(Icon, { name: 'x', size: 'sm' })) : null);
}

/* ---------- Alert (inline message) ---------- */
export function Alert({ variant = 'info', title, children, onDismiss, className }) {
  const err = variant === 'error';
  return h('div', { role: err ? 'alert' : 'status', className: cx('md-alert', err && 'is-error', className) },
    h(Icon, { name: err ? 'triangle-alert' : 'info', className: 'md-alert-icon' }),
    h('div', { className: 'md-alert-text' }, title ? h('div', { className: 'md-alert-title' }, title) : null, children ? h('div', { className: 'md-alert-body' }, children) : null),
    onDismiss ? h(IconButton, { icon: 'x', label: 'Dismiss', variant: 'ghost', size: 'sm', onClick: onDismiss }) : null);
}

/* ---------- Accordion ---------- */
export function Accordion({ items, multiple, defaultOpen, className }) {
  const base = React.useId(); const [open, setOpen] = React.useState(() => new Set(defaultOpen ? [].concat(defaultOpen) : []));
  const refs = React.useRef({});
  const toggle = (id) => setOpen((s) => { const n = new Set(multiple ? s : []); if (s.has(id)) n.delete(id); else n.add(id); return n; });
  const onKey = (e, i) => { const k = { ArrowDown: 1, ArrowUp: -1 }[e.key]; const n = items.length; let t = null;
    if (k) t = (i + k + n) % n; if (e.key === 'Home') t = 0; if (e.key === 'End') t = n - 1;
    if (t !== null) { e.preventDefault(); refs.current[items[t].id]?.focus(); } };
  return h('div', { className: cx('md-accordion', className) }, items.map((it, i) => {
    const on = open.has(it.id);
    return h('div', { key: it.id, className: 'md-acc-item' },
      h('h3', { className: 'md-acc-head' }, h('button', { type: 'button', ref: (el) => (refs.current[it.id] = el), id: `${base}-b-${it.id}`, className: 'md-acc-btn', 'aria-expanded': on, 'aria-controls': `${base}-p-${it.id}`,
        onClick: () => toggle(it.id), onKeyDown: (e) => onKey(e, i) }, h('span', null, it.title), h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-acc-chev' }))),
      h('div', { role: 'region', id: `${base}-p-${it.id}`, 'aria-labelledby': `${base}-b-${it.id}`, hidden: !on, className: 'md-acc-panel' }, it.content));
  }));
}

/* ---------- Breadcrumb ---------- */
export function Breadcrumb({ items, label = 'Breadcrumb', className }) {
  return h('nav', { 'aria-label': label, className: cx('md-crumbs', className) }, h('ol', { className: 'md-crumbs-list' }, items.map((it, i) => {
    const last = i === items.length - 1;
    return h('li', { key: i, className: 'md-crumb' }, last || !it.href ? h('span', { 'aria-current': last ? 'page' : undefined, className: 'md-crumb-cur' }, it.label) : h('a', { href: it.href, className: 'md-link md-crumb-link' }, it.label),
      last ? null : h(Icon, { name: 'chevron-right', size: 'sm', className: 'md-crumb-sep' }));
  })));
}

/* ---------- Pagination ---------- */
function pageRange(page, count, sib) {
  const total = sib * 2 + 5; if (count <= total) return Array.from({ length: count }, (_, i) => i + 1);
  const l = Math.max(page - sib, 1), r = Math.min(page + sib, count); const showL = l > 2, showR = r < count - 1; const out = [];
  if (!showL) { for (let i = 1; i <= 3 + sib * 2; i++) out.push(i); out.push('…r', count); return out; }
  if (!showR) { out.push(1, '…l'); for (let i = count - (2 + sib * 2); i <= count; i++) out.push(i); return out; }
  out.push(1, '…l'); for (let i = l; i <= r; i++) out.push(i); out.push('…r', count); return out;
}
export function Pagination({ page, defaultPage = 1, pageCount, onChange, siblings = 1, label = 'Pagination', className }) {
  const [s, set] = React.useState(defaultPage); const cur = page ?? s;
  const go = (n) => { if (n < 1 || n > pageCount || n === cur) return; set(n); onChange && onChange(n); };
  return h('nav', { 'aria-label': label, className: cx('md-pager', className) },
    h(IconButton, { icon: 'chevron-left', label: 'Previous page', size: 'sm', disabled: cur <= 1, onClick: () => go(cur - 1) }),
    pageRange(cur, pageCount, siblings).map((p) => typeof p === 'string' ? h('span', { key: p, className: 'md-pager-gap', 'aria-hidden': true }, '…') :
      h('button', { key: p, type: 'button', className: 'md-pager-btn', 'aria-current': p === cur ? 'page' : undefined, 'aria-label': `Page ${p}`, onClick: () => go(p) }, p)),
    h(IconButton, { icon: 'chevron-right', label: 'Next page', size: 'sm', disabled: cur >= pageCount, onClick: () => go(cur + 1) }));
}

/* ---------- Popover (non-modal panel anchored to a button) ---------- */
export function Popover({ label, icon, trigger, children, align = 'start', className }) {
  const [open, setOpen] = React.useState(false); const id = React.useId(); const btn = React.useRef(); const panel = React.useRef();
  const close = () => { setOpen(false); btn.current?.focus(); };
  React.useEffect(() => { if (!open) return; const away = (e) => { if (!panel.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc); return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); }; }, [open]);
  const props = { ref: btn, type: 'button', 'aria-expanded': open, 'aria-controls': open ? id : undefined, 'aria-haspopup': 'dialog', onClick: () => setOpen(!open) };
  return h('span', { className: cx('md-pop-wrap', className) },
    icon ? h('button', { ...props, className: 'md-iconbtn md-iconbtn-ghost', 'aria-label': label, title: label }, h(Icon, { icon })) : h('button', { ...props, className: 'md-btn' }, trigger || label),
    open ? h('div', { ref: panel, id, role: 'dialog', 'aria-label': label, className: cx('md-pop', 'md-pop-' + align)}, children) : null);
}

/* ---------- Combobox (ARIA 1.2 editable combobox with list autocomplete) ---------- */
export function Combobox({ label, options, value, defaultValue, onChange, placeholder, hint, error, emptyText = 'No results', disabled, className, id: idProp }) {
  const auto = React.useId(); const id = idProp || auto; const lid = id + '-list';
  const [sel, setSel] = React.useState(defaultValue ?? null); const cur = value !== undefined ? value : sel;
  const chosen = options.find((o) => o.value === cur);
  const [text, setText] = React.useState(chosen ? chosen.label : ''); const [typed, setTyped] = React.useState(false);
  const [open, setOpen] = React.useState(false); const [active, setActive] = React.useState(-1);
  React.useEffect(() => { setText(chosen ? chosen.label : ''); setTyped(false); }, [cur]);
  const list = typed && text.trim() ? options.filter((o) => o.label.toLowerCase().includes(text.trim().toLowerCase())) : options;
  const reset = () => { setOpen(false); setActive(-1); setTyped(false); setText(chosen ? chosen.label : ''); };
  const choose = (o) => { if (!o || o.disabled) return; setSel(o.value); onChange && onChange(o.value); setText(o.label); setTyped(false); setOpen(false); setActive(-1); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) { setOpen(true); setActive(0); } else setActive((a) => Math.min(a + 1, list.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!open) { setOpen(true); setActive(list.length - 1); } else setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && open && active >= 0) { e.preventDefault(); choose(list[active]); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); reset(); }
  };
  return h(Field, { id, label, hint, error, className }, (desc) => h('div', { className: 'md-combo' },
    h('input', { id, type: 'text', role: 'combobox', autoComplete: 'off', 'aria-autocomplete': 'list', 'aria-expanded': open, 'aria-controls': lid, 'aria-activedescendant': open && active >= 0 ? `${id}-o-${active}` : undefined,
      'aria-invalid': error ? 'true' : undefined, 'aria-describedby': desc, className: 'md-input', placeholder, disabled, value: text,
      onChange: (e) => { setText(e.target.value); setTyped(true); setOpen(true); setActive(0); }, onKeyDown: onKey, onBlur: reset, onClick: () => setOpen(true), onFocus: (e) => e.target.select() }),
    h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-select-chev' }),
    open ? h('ul', { id: lid, role: 'listbox', 'aria-label': label, className: 'md-combo-list', onMouseDown: (e) => e.preventDefault() },
      list.length ? list.map((o, i) => h('li', { key: o.value, id: `${id}-o-${i}`, role: 'option', 'aria-selected': o.value === cur, 'aria-disabled': o.disabled || undefined,
        className: cx('md-combo-opt', i === active && 'is-active', o.value === cur && 'is-on'), onMouseEnter: () => setActive(i), onClick: () => choose(o) }, o.label, o.value === cur ? h(Icon, { name: 'check', size: 'sm' }) : null))
        : h('li', { role: 'presentation', className: 'md-combo-empty' }, emptyText)) : null,
    h('span', { className: 'md-visually-hidden', role: 'status', 'aria-live': 'polite' }, open ? (list.length ? `${list.length} option${list.length === 1 ? '' : 's'} available` : emptyText) : '')));
}

/* ---------- FileUpload ---------- */
const fmtSize = (b) => (b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`);
export function FileUpload({ label, accept, multiple, maxSize, hint, onChange, className }) {
  const auto = React.useId(); const id = auto; const inp = React.useRef(); const [files, setFiles] = React.useState([]); const [errs, setErrs] = React.useState([]); const [drag, setDrag] = React.useState(false);
  const ok = (f) => { if (maxSize && f.size > maxSize) return `${f.name} is larger than ${fmtSize(maxSize)}`;
    if (accept) { const rules = accept.split(',').map((x) => x.trim().toLowerCase()); const n = f.name.toLowerCase(); const t = (f.type || '').toLowerCase();
      if (!rules.some((r) => (r.startsWith('.') ? n.endsWith(r) : r.endsWith('/*') ? t.startsWith(r.slice(0, -1)) : t === r))) return `${f.name} is not an accepted file type`; }
    return null; };
  const take = (list) => { const incoming = [...list]; const bad = []; const good = [];
    incoming.forEach((f) => { const e = ok(f); if (e) bad.push(e); else good.push(f); });
    const next = multiple ? [...files, ...good] : good.slice(0, 1).concat(good.length ? [] : files); setErrs(bad); setFiles(next); onChange && onChange(next); };
  const remove = (i) => { const next = files.filter((_, j) => j !== i); setFiles(next); onChange && onChange(next); };
  return h('div', { className: cx('md-field', className) },
    label ? h('span', { className: 'md-field-label', id: id + '-l' }, label) : null,
    h('div', { className: cx('md-drop', drag && 'is-drag'), role: 'group', 'aria-labelledby': label ? id + '-l' : undefined,
      onDragOver: (e) => { e.preventDefault(); setDrag(true); }, onDragLeave: () => setDrag(false), onDrop: (e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files); } },
      h(Icon, { name: 'upload', className: 'md-drop-icon' }),
      h('div', { className: 'md-drop-text' }, 'Drop files here or ', h('button', { type: 'button', className: 'md-link md-drop-pick', onClick: () => inp.current.click() }, 'browse')),
      h('input', { ref: inp, id, type: 'file', accept, multiple, className: 'md-visually-hidden', tabIndex: -1, 'aria-label': label || 'Choose files', 'aria-describedby': hint ? id + '-h' : undefined, onChange: (e) => { take(e.target.files); e.target.value = ''; } })),
    hint ? h('div', { id: id + '-h', className: 'md-field-hint' }, hint) : null,
    errs.length ? h('ul', { className: 'md-drop-errs', role: 'alert' }, errs.map((e) => h('li', { key: e, className: 'md-field-hint is-error' }, e))) : null,
    files.length ? h('ul', { className: 'md-drop-files', 'aria-label': 'Selected files' }, files.map((f, i) => h('li', { key: f.name + i, className: 'md-drop-file' },
      h(Icon, { name: 'file', size: 'sm' }), h('span', { className: 'md-drop-name' }, f.name), h('span', { className: 'md-field-count' }, fmtSize(f.size)),
      h(IconButton, { icon: 'x', label: `Remove ${f.name}`, variant: 'ghost', size: 'sm', onClick: () => remove(i) })))) : null);
}

/* ---------- SiteHeader: website header with nav ---------- */
// Brand left, links inline at 905px+ of its own width, a menu button with a disclosure panel below that.
// links: [{ label, href, current }]. current sets aria-current="page". Escape or picking a link closes the panel.
export function SiteHeader({ brand, links = [], actions, label = 'Main', sticky = true, className }) {
  const [open, setOpen] = React.useState(false); const id = React.useId(); const btn = React.useRef();
  React.useEffect(() => { if (!open) return; const k = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, [open]);
  const list = (cls) => h('ul', { className: cls }, links.map((l) => h('li', { key: l.href + l.label },
    h('a', { href: l.href, className: 'md-site-link', 'aria-current': l.current ? 'page' : undefined, onClick: () => setOpen(false) }, l.label))));
  return h('header', { className: cx('md-site', sticky && 'is-sticky', open && 'is-open', className) },
    h('div', { className: 'md-site-bar' },
      brand ? h('div', { className: 'md-site-brand' }, brand) : null,
      links.length ? h('nav', { className: 'md-site-nav', 'aria-label': label }, list('md-site-list')) : null,
      h('div', { className: 'md-site-actions' }, actions,
        links.length ? h('button', { ref: btn, type: 'button', className: 'md-iconbtn md-iconbtn-ghost md-site-menu', 'aria-expanded': open, 'aria-controls': id,
          'aria-label': 'Menu', onClick: () => setOpen((o) => !o) }, h(Icon, { icon: open ? 'x' : 'menu' })) : null)),
    links.length ? h('nav', { id, className: 'md-site-panel', 'aria-label': label, hidden: !open }, list('md-site-panel-list')) : null);
}

/* ---------- Timeline ---------- */
// Ordered events (work history, releases). Newest first is the caller's choice. Dots are decoration; dates are text.
export function Timeline({ items, label, headingLevel = 3, className }) {
  return h('ol', { className: cx('md-timeline', className), 'aria-label': label },
    items.map((it, i) => h('li', { key: it.id ?? i, className: cx('md-tl-item', it.current && 'is-current') },
      h('span', { className: 'md-tl-dot', 'aria-hidden': true }),
      h('div', { className: 'md-tl-body' },
        it.meta ? h('p', { className: 'md-tl-meta' }, it.meta) : null,
        h('h' + headingLevel, { className: 'md-tl-title' }, it.title),
        it.subtitle ? h('p', { className: 'md-tl-sub' }, it.subtitle) : null,
        it.content ? h('div', { className: 'md-tl-content' }, it.content) : null))));
}

/* ---------- Theme ---------- */
// React binding for ./theme.js. fallback: preference used when nothing is saved (default 'dark').
export function useTheme({ fallback = 'dark' } = {}) {
  const sub = React.useCallback((f) => subscribeTheme(f, fallback), [fallback]);
  const snap = React.useSyncExternalStore(sub, () => themeSnapshot(fallback), () => fallback === 'light' ? 'light:light' : fallback + ':dark');
  const [preference, theme] = snap.split(':');
  return { preference, theme, setTheme: React.useCallback((p) => setTheme(p), []) };
}
