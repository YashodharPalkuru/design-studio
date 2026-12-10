/* @ds-bundle: {"format":4,"namespace":"Monodot","components":[{"name":"Icon"},{"name":"Button"},{"name":"IconButton"},{"name":"Input"},{"name":"Textarea"},{"name":"Select"},{"name":"DateField"},{"name":"Checkbox"},{"name":"RadioGroup"},{"name":"Toggle"},{"name":"Slider"},{"name":"SegmentedControl"},{"name":"Tabs"},{"name":"NavBar"},{"name":"TopBar"},{"name":"Sidebar"},{"name":"Card"},{"name":"List"},{"name":"ListItem"},{"name":"Badge"},{"name":"Avatar"},{"name":"Table"},{"name":"Progress"},{"name":"Skeleton"},{"name":"EmptyState"},{"name":"Dialog"},{"name":"Sheet"},{"name":"ToastProvider"},{"name":"Tooltip"},{"name":"Menu"},{"name":"Grid"},{"name":"AppShell"}]} */
(function () {
// Monodot React components. ESM source; no JSX, no build step needed.
// Peer: react@18 / react-dom@18. Styles: ./monodot.css + tokens.css from @studio/tokens.
var React = window.React;
var createPortal = window.ReactDOM.createPortal;

const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');
const omit = (o, keys) => { const r = {}; for (const k in o) if (!keys.includes(k)) r[k] = o[k]; return r; };

/* ---------- Icon: 24px grid, 1.5 stroke, round caps (Phosphor Light-compatible look) ---------- */
const P = {
  home: [['path', { d: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z' }]],
  search: [['circle', { cx: 11, cy: 11, r: 6 }], ['path', { d: 'm20 20-4.5-4.5' }]],
  bell: [['path', { d: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z' }], ['path', { d: 'M10 20.5a2 2 0 0 0 4 0' }]],
  sliders: [['path', { d: 'M4 7h10M18 7h2M4 17h4M12 17h8' }], ['circle', { cx: 16, cy: 7, r: 2 }], ['circle', { cx: 10, cy: 17, r: 2 }]],
  user: [['circle', { cx: 12, cy: 8, r: 4 }], ['path', { d: 'M4 20a8 8 0 0 1 16 0' }]],
  wifi: [['path', { d: 'M3 9a13 13 0 0 1 18 0M6 12.5a8.5 8.5 0 0 1 12 0M9 16a4 4 0 0 1 6 0' }], ['circle', { cx: 12, cy: 19, r: 0.6 }]],
  moon: [['path', { d: 'M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z' }]],
  battery: [['rect', { x: 3, y: 7, width: 16, height: 10, rx: 2 }], ['path', { d: 'M21 10.5v3' }]],
  plus: [['path', { d: 'M12 5v14M5 12h14' }]],
  minus: [['path', { d: 'M5 12h14' }]],
  check: [['path', { d: 'm5 12.5 4.5 4.5L19 7.5' }]],
  x: [['path', { d: 'M6 6l12 12M18 6 6 18' }]],
  'chevron-right': [['path', { d: 'm9 6 6 6-6 6' }]],
  'chevron-left': [['path', { d: 'm15 6-6 6 6 6' }]],
  'chevron-down': [['path', { d: 'm6 9 6 6 6-6' }]],
  menu: [['path', { d: 'M4 7h16M4 12h16M4 17h16' }]],
  more: [['circle', { cx: 6, cy: 12, r: 0.8 }], ['circle', { cx: 12, cy: 12, r: 0.8 }], ['circle', { cx: 18, cy: 12, r: 0.8 }]],
  calendar: [['rect', { x: 4, y: 5, width: 16, height: 15, rx: 2 }], ['path', { d: 'M4 10h16M8 3v4M16 3v4' }]],
  info: [['circle', { cx: 12, cy: 12, r: 8.5 }], ['path', { d: 'M12 11v5' }], ['circle', { cx: 12, cy: 8, r: 0.6 }]],
  alert: [['path', { d: 'M12 4 21 19H3z' }], ['path', { d: 'M12 10v4' }], ['circle', { cx: 12, cy: 16.5, r: 0.6 }]],
  trash: [['path', { d: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13' }]],
  edit: [['path', { d: 'M5 19h4L19 9l-4-4L5 15z' }]],
  logout: [['path', { d: 'M10 5H5v14h5M14 8l4 4-4 4M18 12H9' }]],
};
const iconNames = Object.keys(P);
function Icon({ name, size, label, className }) {
  return h('svg', { className: cx('md-icon', size === 'sm' && 'md-icon-sm', className), viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': label ? undefined : true, 'aria-label': label, role: label ? 'img' : undefined },
  (P[name] || []).map((x, i) => h(x[0], { key: i, ...x[1] })));
}

/* ---------- Actions ---------- */
function Button(p) {
  const v = p.variant || 'secondary';
  return h('button', { type: 'button', ...omit(p, ['variant', 'size', 'icon', 'loading', 'className', 'children']),
    disabled: p.disabled || p.loading, 'aria-busy': p.loading || undefined,
    className: cx('md-btn', 'md-btn-' + v, p.size === 'sm' && 'md-btn-sm', p.className) },
  p.loading ? h('span', { className: 'md-spinner', 'aria-hidden': true }, h('i'), h('i'), h('i')) : p.icon ? h(Icon, { name: p.icon, size: 'sm' }) : null, p.children);
}
function IconButton(p) {
  return h('button', { type: 'button', ...omit(p, ['icon', 'label', 'variant', 'size', 'className']), 'aria-label': p.label, title: p.label,
    className: cx('md-iconbtn', p.variant && 'md-iconbtn-' + p.variant, p.size === 'sm' && 'md-iconbtn-sm', p.className) }, h(Icon, { name: p.icon }));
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
function Input(p) {
  const auto = React.useId(); const id = p.id || auto;
  return h(Field, { id, label: p.label, hint: p.hint, error: p.error, className: p.className }, (desc) =>
    h('input', { ...omit(p, ['label', 'hint', 'error', 'className']), id, className: 'md-input', 'aria-invalid': p.error ? 'true' : undefined, 'aria-describedby': desc }));
}
function Textarea(p) {
  const auto = React.useId(); const id = p.id || auto;
  const [len, setLen] = React.useState(String(p.value ?? p.defaultValue ?? '').length);
  return h(Field, { id, label: p.label, hint: p.hint, error: p.error, className: p.className, count: p.maxLength ? `${len}/${p.maxLength}` : null }, (desc) =>
    h('textarea', { rows: 4, ...omit(p, ['label', 'hint', 'error', 'className']), id, className: 'md-input md-textarea', 'aria-invalid': p.error ? 'true' : undefined, 'aria-describedby': desc,
      onChange: (e) => { setLen(e.target.value.length); p.onChange && p.onChange(e); } }));
}
function Select(p) {
  const auto = React.useId(); const id = p.id || auto;
  return h(Field, { id, label: p.label, hint: p.hint, error: p.error, className: p.className }, (desc) =>
    h('div', { className: 'md-select' },
      h('select', { ...omit(p, ['label', 'hint', 'error', 'className', 'options', 'placeholder']), id, className: 'md-input', 'aria-invalid': p.error ? 'true' : undefined, 'aria-describedby': desc,
        defaultValue: p.value === undefined && p.defaultValue === undefined && p.placeholder ? '' : p.defaultValue },
        p.placeholder ? h('option', { value: '', disabled: true }, p.placeholder) : null,
        (p.options || []).map((o) => h('option', { key: o.value, value: o.value, disabled: o.disabled }, o.label))),
      h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-select-chev' })));
}
function DateField(p) { return h(Input, { type: 'date', ...p }); }
function Checkbox(p) {
  return h('label', { className: cx('md-check', p.disabled && 'is-disabled', p.className) },
    h('input', { type: 'checkbox', ...omit(p, ['label', 'description', 'className']), className: 'md-check-box' }),
    h('span', { className: 'md-check-text' }, h('span', null, p.label), p.description ? h('span', { className: 'md-check-desc' }, p.description) : null));
}
function RadioGroup({ label, name, options, value, defaultValue, onChange, className }) {
  const auto = React.useId(); const nm = name || auto;
  return h('fieldset', { className: cx('md-fieldset', className) }, label ? h('legend', { className: 'md-field-label' }, label) : null,
    options.map((o) => h('label', { key: o.value, className: cx('md-check', o.disabled && 'is-disabled') },
      h('input', { type: 'radio', name: nm, value: o.value, disabled: o.disabled, className: 'md-check-box md-radio',
        checked: value !== undefined ? value === o.value : undefined, defaultChecked: value === undefined ? defaultValue === o.value : undefined,
        onChange: () => onChange && onChange(o.value) }),
      h('span', { className: 'md-check-text' }, h('span', null, o.label), o.description ? h('span', { className: 'md-check-desc' }, o.description) : null))));
}
function Toggle(p) {
  const [s, set] = React.useState(!!p.defaultChecked); const on = p.checked != null ? p.checked : s;
  return h('button', { type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': p.label, disabled: p.disabled, className: cx('md-toggle', p.className),
    onClick: () => { if (p.checked == null) set(!on); p.onChange && p.onChange(!on); } });
}
function Slider(p) {
  const auto = React.useId(); const id = p.id || auto;
  const [v, setV] = React.useState(p.value ?? p.defaultValue ?? p.min ?? 0); const cur = p.value ?? v;
  const min = p.min ?? 0, max = p.max ?? 100, pct = ((cur - min) / (max - min)) * 100;
  return h('div', { className: cx('md-field', p.className) },
    h('div', { className: 'md-field-head' }, h('label', { className: 'md-field-label', htmlFor: id }, p.label), h('output', { className: 'md-slider-val', htmlFor: id }, (p.format || String)(cur))),
    h('input', { type: 'range', ...omit(p, ['label', 'format', 'className', 'value', 'defaultValue', 'onChange']), id, min, max, value: cur, className: 'md-slider', style: { '--pct': pct + '%' },
      onChange: (e) => { const n = Number(e.target.value); setV(n); p.onChange && p.onChange(n); } }));
}
function SegmentedControl({ label, options, value, defaultValue, onChange, className }) {
  const nm = React.useId(); const [s, set] = React.useState(defaultValue ?? options[0]?.value); const cur = value ?? s;
  return h('div', { role: 'radiogroup', 'aria-label': label, className: cx('md-seg', className) },
    options.map((o) => h('label', { key: o.value, className: cx('md-seg-item', cur === o.value && 'is-on') },
      h('input', { type: 'radio', name: nm, value: o.value, checked: cur === o.value, className: 'md-visually-hidden', onChange: () => { set(o.value); onChange && onChange(o.value); } }), o.label)));
}

/* ---------- Navigation ---------- */
function Tabs({ tabs, value, defaultValue, onChange, label, className }) {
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
function NavBar({ items, value, defaultValue, onChange, label, className }) {
  const [s, set] = React.useState(defaultValue ?? items[0]?.id); const cur = value ?? s;
  return h('nav', { className: cx('md-nav', className), 'aria-label': label || 'Main' },
    items.map((it) => h('button', { key: it.id, className: 'md-nav-item', 'aria-current': it.id === cur ? 'page' : undefined, 'aria-label': it.label, title: it.label,
      onClick: () => { set(it.id); onChange && onChange(it.id); } }, h(Icon, { name: it.icon }), h('span', { className: 'md-nav-dot' }))));
}
function TopBar({ title, onBack, actions, className }) {
  return h('header', { className: cx('md-topbar', className) },
    onBack ? h(IconButton, { icon: 'chevron-left', label: 'Back', variant: 'ghost', onClick: onBack }) : null,
    h('h1', { className: 'md-topbar-title' }, title), h('div', { className: 'md-topbar-actions' }, actions));
}
function Sidebar({ items, value, defaultValue, onChange, collapsed, header, footer, label, className }) {
  const [s, set] = React.useState(defaultValue ?? items[0]?.id); const cur = value ?? s;
  return h('nav', { className: cx('md-sidebar', collapsed && 'is-collapsed', className), 'aria-label': label || 'Sidebar' },
    header ? h('div', { className: 'md-sidebar-head' }, header) : null,
    h('ul', { className: 'md-sidebar-list' }, items.map((it) => h('li', { key: it.id },
      h('button', { className: 'md-sidebar-item', 'aria-current': it.id === cur ? 'page' : undefined, title: collapsed ? it.label : undefined,
        onClick: () => { set(it.id); onChange && onChange(it.id); } },
      h(Icon, { name: it.icon }), h('span', { className: 'md-sidebar-label' }, it.label), it.badge ? h('span', { className: 'md-sidebar-badge' }, it.badge) : null)))),
    footer ? h('div', { className: 'md-sidebar-foot' }, footer) : null);
}

/* ---------- Data display ---------- */
function Card(p) {
  return h('section', { className: cx('md-card', p.raised && 'md-card-raised', p.className) },
    p.label || p.live ? h('div', { className: 'md-card-head' }, h('span', { className: 'md-card-label' }, p.label), p.live ? h('span', { className: 'md-live', role: 'img', 'aria-label': 'Live' }) : null) : null,
    p.value != null ? h('div', { className: 'md-card-value' }, p.value) : null, p.children);
}
function List({ label, className, children }) { return h('ul', { className: cx('md-list', className), 'aria-label': label }, children); }
function ListItem(p) {
  const inner = [
    p.icon ? h(Icon, { key: 'i', name: p.icon }) : null,
    h('span', { key: 't', className: 'md-li-text' }, h('span', { className: 'md-li-title' }, p.title), p.subtitle ? h('span', { className: 'md-li-sub' }, p.subtitle) : null),
    p.meta ? h('span', { key: 'm', className: 'md-li-meta' }, p.meta) : null,
    p.trailing || null,
    p.onClick && !p.trailing ? h(Icon, { key: 'c', name: 'chevron-right', size: 'sm', className: 'md-chev' }) : null];
  return h('li', { className: 'md-li-wrap' }, p.onClick ? h('button', { type: 'button', className: 'md-li is-clickable', onClick: p.onClick }, ...inner) : h('div', { className: 'md-li' }, ...inner));
}
function Badge({ variant = 'neutral', dot, children, className }) {
  return h('span', { className: cx('md-badge', 'md-badge-' + variant, className) }, dot ? h('span', { className: 'md-badge-dot', 'aria-hidden': true }) : null, children);
}
function Avatar({ name = '', src, size = 'md', className }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return h('span', { className: cx('md-avatar', 'md-avatar-' + size, className), role: 'img', 'aria-label': name || 'Avatar' },
    src ? h('img', { src, alt: '' }) : h('span', { 'aria-hidden': true }, initials || '·'));
}
function Table({ columns, rows, caption, rowKey = 'id', className }) {
  return h('div', { className: cx('md-table-wrap', className), tabIndex: 0, role: 'region', 'aria-label': caption },
    h('table', { className: 'md-table' }, caption ? h('caption', { className: 'md-visually-hidden' }, caption) : null,
      h('thead', null, h('tr', null, columns.map((c) => h('th', { key: c.key, scope: 'col', className: c.numeric ? 'is-num' : undefined }, c.label)))),
      h('tbody', null, rows.map((r, i) => h('tr', { key: r[rowKey] ?? i }, columns.map((c) => h('td', { key: c.key, className: c.numeric ? 'is-num' : undefined }, c.render ? c.render(r) : r[c.key])))))));
}

/* ---------- Feedback ---------- */
function Progress({ value, max = 100, label, variant = 'bar', segments = 10, className }) {
  const indet = value == null; const pct = indet ? 0 : Math.max(0, Math.min(1, value / max));
  const common = { role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': indet ? undefined : value };
  if (variant === 'dots') {
    const on = Math.round(pct * segments);
    return h('div', { ...common, className: cx('md-progress-dots', className) }, Array.from({ length: segments }, (_, i) => h('span', { key: i, className: i < on ? 'is-on' : undefined })));
  }
  return h('div', { ...common, className: cx('md-progress', indet && 'is-indeterminate', className) }, h('span', { style: indet ? undefined : { width: pct * 100 + '%' } }));
}
function Skeleton({ width = '100%', height = 16, radius = 'var(--radius-sm)', className }) {
  return h('span', { className: cx('md-skeleton', className), 'aria-hidden': true, style: { width, height, borderRadius: radius } });
}
function EmptyState({ glyph = '0', title, body, action, className }) {
  return h('div', { className: cx('md-empty', className) }, h('div', { className: 'md-empty-glyph', 'aria-hidden': true }, glyph),
    h('h2', { className: 'md-empty-title' }, title), body ? h('p', { className: 'md-empty-body' }, body) : null, action || null);
}

/* ---------- Overlays ---------- */
function useDialog(open, onClose) {
  const ref = React.useRef(null);
  React.useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return { ref, onCancel: (e) => { e.preventDefault(); onClose && onClose(); }, onClick: (e) => { if (e.target === ref.current) onClose && onClose(); } };
}
function Dialog({ open, onClose, title, children, actions, className }) {
  const d = useDialog(open, onClose); const tid = React.useId();
  return h('dialog', { ...d, className: cx('md-dialog', className), 'aria-labelledby': tid },
    h('div', { className: 'md-dialog-body' }, h('h2', { id: tid, className: 'md-dialog-title' }, title), children,
      actions ? h('div', { className: 'md-dialog-actions' }, actions) : null));
}
function Sheet({ open, onClose, title, children, className }) {
  const d = useDialog(open, onClose); const tid = React.useId();
  return h('dialog', { ...d, className: cx('md-dialog md-sheet', className), 'aria-labelledby': tid },
    h('div', { className: 'md-dialog-body' }, h('span', { className: 'md-sheet-handle', 'aria-hidden': true }),
      h('div', { className: 'md-sheet-head' }, h('h2', { id: tid, className: 'md-dialog-title' }, title), h(IconButton, { icon: 'x', label: 'Close', variant: 'ghost', size: 'sm', onClick: onClose })), children));
}
const ToastCtx = React.createContext(null);
function ToastProvider({ children, duration = 4000 }) {
  const [items, setItems] = React.useState([]);
  const dismiss = React.useCallback((id) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const toast = React.useCallback((msg, opts = {}) => { const id = Math.random().toString(36).slice(2);
    setItems((xs) => [...xs.slice(-2), { id, msg, ...opts }]); if (!opts.persist) setTimeout(() => dismiss(id), opts.duration || duration); return id; }, [duration, dismiss]);
  const region = h('div', { className: 'md-toasts', role: 'status', 'aria-live': 'polite' },
    items.map((t) => h('div', { key: t.id, className: cx('md-toast', t.tone === 'alert' && 'is-alert') },
      t.tone === 'alert' ? h('span', { className: 'md-live', 'aria-hidden': true }) : null, h('span', { className: 'md-toast-msg' }, t.msg),
      t.action ? h('button', { className: 'md-toast-action', onClick: () => { t.action.onClick(); dismiss(t.id); } }, t.action.label) : null,
      h('button', { className: 'md-toast-close', 'aria-label': 'Dismiss', onClick: () => dismiss(t.id) }, h(Icon, { name: 'x', size: 'sm' })))));
  return h(ToastCtx.Provider, { value: toast }, children, typeof document !== 'undefined' ? createPortal(region, document.body) : null);
}
const useToast = () => { const t = React.useContext(ToastCtx); if (!t) throw new Error('useToast needs <ToastProvider>'); return t; };
function Tooltip({ content, children, placement = 'top' }) {
  const id = React.useId(); const [open, setOpen] = React.useState(false); const timer = React.useRef();
  const show = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(true), 400); };
  const hide = () => { clearTimeout(timer.current); setOpen(false); };
  return h('span', { className: 'md-tip-wrap', onMouseEnter: show, onMouseLeave: hide, onFocus: () => setOpen(true), onBlur: hide, onKeyDown: (e) => e.key === 'Escape' && hide() },
    React.cloneElement(React.Children.only(children), { 'aria-describedby': id }),
    h('span', { role: 'tooltip', id, className: cx('md-tip', 'md-tip-' + placement, open && 'is-open') }, content));
}
function Menu({ label, icon = 'more', items, align = 'end' }) {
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
    h('button', { ref: btn, type: 'button', className: 'md-iconbtn md-iconbtn-ghost', 'aria-label': label, title: label, 'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': id, onClick: () => setOpen(!open) }, h(Icon, { name: icon })),
    open ? h('div', { ref: list, id, role: 'menu', 'aria-label': label, className: cx('md-menu', 'md-menu-' + align), onKeyDown: onKey },
      items.map((it, i) => it.separator ? h('div', { key: i, role: 'separator', className: 'md-menu-sep' }) :
        h('button', { key: i, role: 'menuitem', type: 'button', tabIndex: -1, disabled: it.disabled, className: cx('md-menu-item', it.danger && 'is-danger'),
          onClick: () => { it.onSelect && it.onSelect(); close(); } }, it.icon ? h(Icon, { name: it.icon, size: 'sm' }) : null, it.label))) : null);
}

/* ---------- Layout ---------- */
// Breakpoints (tokens): base < 600 (4 cols) · sm 600–904 (8 cols) · lg >= 905 (12 cols)
function Container({ as = 'div', className, children }) { return h(as, { className: cx('md-container', className) }, children); }
function Grid({ className, children }) { return h('div', { className: cx('md-grid', className) }, children); }
function Col({ span = 4, sm, lg, className, children }) {
  const s = sm ?? Math.min(span * 2, 8); const l = lg ?? Math.min(s * 1.5, 12);
  return h('div', { className: cx('md-col', className), style: { '--s': span, '--s-sm': s, '--s-lg': l } }, children);
}
function Stack({ direction = 'column', gap = 4, align, justify, wrap, as = 'div', className, children }) {
  return h(as, { className: cx('md-stack', className), style: { flexDirection: direction, gap: `var(--space-${gap})`, alignItems: align, justifyContent: justify, flexWrap: wrap ? 'wrap' : undefined } }, children);
}
// AppShell: bottom NavBar under 905px of its own width, Sidebar at 905px+. Uses container queries, so it also adapts inside panels.
function AppShell({ items, value, defaultValue, onChange, title, onBack, actions, brand, children, className }) {
  const [s, set] = React.useState(defaultValue ?? items[0]?.id); const cur = value ?? s;
  const pick = (id) => { set(id); onChange && onChange(id); };
  return h('div', { className: cx('md-shell', className) },
    h('div', { className: 'md-shell-inner' },
      h('div', { className: 'md-shell-side' }, h(Sidebar, { items, value: cur, onChange: pick, header: brand })),
      h('div', { className: 'md-shell-main' }, h(TopBar, { title, onBack, actions }), h('main', { className: 'md-shell-content' }, children)),
      h('div', { className: 'md-shell-bottom' }, h(NavBar, { items, value: cur, onChange: pick }))));
}

window.Monodot = Object.assign(window.Monodot || {}, { iconNames, Icon, Button, IconButton, Input, Textarea, Select, DateField, Checkbox, RadioGroup, Toggle, Slider, SegmentedControl, Tabs, NavBar, TopBar, Sidebar, Card, List, ListItem, Badge, Avatar, Table, Progress, Skeleton, EmptyState, Dialog, Sheet, ToastProvider, useToast, Tooltip, Menu, Container, Grid, Col, Stack, AppShell });
})();
