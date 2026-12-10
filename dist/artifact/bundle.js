/* @ds-bundle: {"format":4,"namespace":"Monodot","components":[{"name":"Icon"},{"name":"Button"},{"name":"IconButton"},{"name":"Input"},{"name":"Textarea"},{"name":"Select"},{"name":"DateField"},{"name":"Checkbox"},{"name":"RadioGroup"},{"name":"Toggle"},{"name":"Slider"},{"name":"SegmentedControl"},{"name":"Tabs"},{"name":"NavBar"},{"name":"TopBar"},{"name":"Sidebar"},{"name":"Card"},{"name":"List"},{"name":"ListItem"},{"name":"Badge"},{"name":"Avatar"},{"name":"Table"},{"name":"Progress"},{"name":"Skeleton"},{"name":"EmptyState"},{"name":"Dialog"},{"name":"Sheet"},{"name":"ToastProvider"},{"name":"Tooltip"},{"name":"Menu"},{"name":"Grid"},{"name":"AppShell"},{"name":"Text"},{"name":"Link"},{"name":"Divider"},{"name":"Chip"},{"name":"Alert"},{"name":"Accordion"},{"name":"Breadcrumb"},{"name":"Pagination"},{"name":"Popover"},{"name":"Combobox"},{"name":"FileUpload"}]} */
(function () {
// Monodot React components. ESM source; no JSX, no build step needed.
// Peer: react@18 or 19. Styles: @studio/monodot-react/tokens.css + @studio/monodot-react/monodot.css.
var React = window.React;
var createPortal = window.ReactDOM.createPortal;

const ICONS = {"house":[["path",{"d":"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"}],["path",{"d":"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"}]],"search":[["path",{"d":"m21 21-4.34-4.34"}],["circle",{"cx":"11","cy":"11","r":"8"}]],"bell":[["path",{"d":"M10.268 21a2 2 0 0 0 3.464 0"}],["path",{"d":"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"}]],"sliders-horizontal":[["path",{"d":"M10 5H3"}],["path",{"d":"M12 19H3"}],["path",{"d":"M14 3v4"}],["path",{"d":"M16 17v4"}],["path",{"d":"M21 12h-9"}],["path",{"d":"M21 19h-5"}],["path",{"d":"M21 5h-7"}],["path",{"d":"M8 10v4"}],["path",{"d":"M8 12H3"}]],"user":[["path",{"d":"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}],["circle",{"cx":"12","cy":"7","r":"4"}]],"users":[["path",{"d":"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}],["path",{"d":"M16 3.128a4 4 0 0 1 0 7.744"}],["path",{"d":"M22 21v-2a4 4 0 0 0-3-3.87"}],["circle",{"cx":"9","cy":"7","r":"4"}]],"wifi":[["path",{"d":"M12 20h.01"}],["path",{"d":"M2 8.82a15 15 0 0 1 20 0"}],["path",{"d":"M5 12.859a10 10 0 0 1 14 0"}],["path",{"d":"M8.5 16.429a5 5 0 0 1 7 0"}]],"moon":[["path",{"d":"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"}]],"sun":[["circle",{"cx":"12","cy":"12","r":"4"}],["path",{"d":"M12 2v2"}],["path",{"d":"M12 20v2"}],["path",{"d":"m4.93 4.93 1.41 1.41"}],["path",{"d":"m17.66 17.66 1.41 1.41"}],["path",{"d":"M2 12h2"}],["path",{"d":"M20 12h2"}],["path",{"d":"m6.34 17.66-1.41 1.41"}],["path",{"d":"m19.07 4.93-1.41 1.41"}]],"battery-medium":[["path",{"d":"M10 14v-4"}],["path",{"d":"M22 14v-4"}],["path",{"d":"M6 14v-4"}],["rect",{"x":"2","y":"6","width":"16","height":"12","rx":"2"}]],"plus":[["path",{"d":"M5 12h14"}],["path",{"d":"M12 5v14"}]],"minus":[["path",{"d":"M5 12h14"}]],"check":[["path",{"d":"M20 6 9 17l-5-5"}]],"x":[["path",{"d":"M18 6 6 18"}],["path",{"d":"m6 6 12 12"}]],"chevron-right":[["path",{"d":"m9 18 6-6-6-6"}]],"chevron-left":[["path",{"d":"m15 18-6-6 6-6"}]],"chevron-down":[["path",{"d":"m6 9 6 6 6-6"}]],"chevron-up":[["path",{"d":"m18 15-6-6-6 6"}]],"arrow-left":[["path",{"d":"m12 19-7-7 7-7"}],["path",{"d":"M19 12H5"}]],"arrow-right":[["path",{"d":"M5 12h14"}],["path",{"d":"m12 5 7 7-7 7"}]],"menu":[["path",{"d":"M4 5h16"}],["path",{"d":"M4 12h16"}],["path",{"d":"M4 19h16"}]],"ellipsis":[["circle",{"cx":"12","cy":"12","r":"1"}],["circle",{"cx":"19","cy":"12","r":"1"}],["circle",{"cx":"5","cy":"12","r":"1"}]],"ellipsis-vertical":[["circle",{"cx":"12","cy":"12","r":"1"}],["circle",{"cx":"12","cy":"5","r":"1"}],["circle",{"cx":"12","cy":"19","r":"1"}]],"calendar":[["path",{"d":"M8 2v3"}],["path",{"d":"M16 2v3"}],["rect",{"x":"3","y":"3","width":"18","height":"18","rx":"2"}],["path",{"d":"M3 9h18"}]],"clock":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M12 6v6l4 2"}]],"info":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M12 16v-4"}],["path",{"d":"M12 8h.01"}]],"triangle-alert":[["path",{"d":"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{"d":"M12 9v4"}],["path",{"d":"M12 17h.01"}]],"circle-check":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"m16 9-5.5 5.5L8 12"}]],"trash-2":[["path",{"d":"M10 11v6"}],["path",{"d":"M14 11v6"}],["path",{"d":"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"}],["path",{"d":"M3 6h18"}],["path",{"d":"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"}]],"pencil":[["path",{"d":"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{"d":"m15 5 4 4"}]],"copy":[["rect",{"width":"14","height":"14","x":"8","y":"8","rx":"2","ry":"2"}],["path",{"d":"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]],"share-2":[["circle",{"cx":"18","cy":"5","r":"3"}],["circle",{"cx":"6","cy":"12","r":"3"}],["circle",{"cx":"18","cy":"19","r":"3"}],["line",{"x1":"8.59","x2":"15.42","y1":"13.51","y2":"17.49"}],["line",{"x1":"15.41","x2":"8.59","y1":"6.51","y2":"10.49"}]],"download":[["path",{"d":"M12 15V3"}],["path",{"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{"d":"m7 10 5 5 5-5"}]],"upload":[["path",{"d":"M12 3v12"}],["path",{"d":"m17 8-5-5-5 5"}],["path",{"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}]],"external-link":[["path",{"d":"M15 3h6v6"}],["path",{"d":"M10 14 21 3"}],["path",{"d":"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}]],"link":[["path",{"d":"m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13"}],["path",{"d":"m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11"}],["path",{"d":"m9 15 6-6"}]],"log-out":[["path",{"d":"m16 17 5-5-5-5"}],["path",{"d":"M21 12H9"}],["path",{"d":"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"}]],"log-in":[["path",{"d":"m10 17 5-5-5-5"}],["path",{"d":"M15 12H3"}],["path",{"d":"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"}]],"settings":[["path",{"d":"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"}],["circle",{"cx":"12","cy":"12","r":"3"}]],"lock":[["rect",{"width":"18","height":"11","x":"3","y":"11","rx":"2","ry":"2"}],["path",{"d":"M7 11V7a5 5 0 0 1 10 0v4"}]],"eye":[["path",{"d":"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}],["circle",{"cx":"12","cy":"12","r":"3"}]],"eye-off":[["path",{"d":"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49"}],["path",{"d":"M14.084 14.158a3 3 0 0 1-4.242-4.242"}],["path",{"d":"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"}],["path",{"d":"m2 2 20 20"}]],"mail":[["path",{"d":"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"}],["rect",{"x":"2","y":"4","width":"20","height":"16","rx":"2"}]],"phone":[["path",{"d":"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"}]],"map-pin":[["path",{"d":"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"}],["circle",{"cx":"12","cy":"10","r":"3"}]],"heart":[["path",{"d":"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"}]],"star":[["path",{"d":"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"}]],"bookmark":[["path",{"d":"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"}]],"camera":[["path",{"d":"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"}],["circle",{"cx":"12","cy":"13","r":"3"}]],"image":[["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2","ry":"2"}],["circle",{"cx":"9","cy":"9","r":"2"}],["path",{"d":"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}]],"mic":[["path",{"d":"M12 19v3"}],["path",{"d":"M19 10v2a7 7 0 0 1-14 0v-2"}],["rect",{"x":"9","y":"2","width":"6","height":"13","rx":"3"}]],"play":[["path",{"d":"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}]],"pause":[["rect",{"x":"14","y":"3","width":"5","height":"18","rx":"1"}],["rect",{"x":"5","y":"3","width":"5","height":"18","rx":"1"}]],"message-circle":[["path",{"d":"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"}]],"send":[["path",{"d":"M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"}],["path",{"d":"M20.7 3.3 9.34 14.66"}]],"filter":[["path",{"d":"M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"}]],"refresh-cw":[["path",{"d":"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}],["path",{"d":"M21 3v5h-5"}],["path",{"d":"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}],["path",{"d":"M8 16H3v5"}]],"house-plus":[["path",{"d":"M12.35 21H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v2.35"}],["path",{"d":"M14.8 12.4a1 1 0 0 0-.8-.4h-4a1 1 0 0 0-1 1v8"}],["path",{"d":"M15 18h6"}],["path",{"d":"M18 15v6"}]],"file":[["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}]],"folder":[["path",{"d":"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"}]],"credit-card":[["rect",{"width":"20","height":"14","x":"2","y":"5","rx":"2"}],["line",{"x1":"2","x2":"22","y1":"10","y2":"10"}],["path",{"d":"M6 14h2"}]],"indian-rupee":[["path",{"d":"m14 20-8-8h4c5.333 0 5.333-8 0-8"}],["path",{"d":"M6 4h12"}],["path",{"d":"M6 8h12"}]],"globe":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"}],["path",{"d":"M2 12h20"}]],"zap":[["path",{"d":"M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"}]]};
const ALIASES = {"home":"house","sliders":"sliders-horizontal","battery":"battery-medium","more":"ellipsis","alert":"triangle-alert","trash":"trash-2","edit":"pencil","logout":"log-out"};


const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');
// Deprecated prop aliases: still work, warn once in development. Removal planned for 1.0 (see CHANGELOG).
const warned = {};
const deprecated = (what, use) => { if (warned[what] || (typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'production')) return; warned[what] = 1; if (typeof console !== 'undefined') console.warn(`[monodot] ${what} is deprecated, use ${use}`); };
const omit = (o, keys) => { const r = {}; for (const k in o) if (!keys.includes(k)) r[k] = o[k]; return r; };

/* ---------- Icon: Lucide (pinned, vendored) at 1.5 stroke ---------- */
const iconNames = Object.keys(ICONS);
// icon: a built-in icon name (see icons.js) or any Lucide React component (lucide-react), drawn at Monodot's stroke.
// Every component that takes `icon` accepts both. `name` is kept on Icon as an alias for the string form.
function Icon({ name, icon, size, label, className }) {
  const src = icon ?? name; if (typeof src === 'string') { name = src; icon = undefined; } else icon = src;
  const cls = cx('md-icon', size === 'sm' && 'md-icon-sm', className);
  const a11y = { 'aria-hidden': label ? undefined : true, 'aria-label': label, role: label ? 'img' : undefined };
  if (icon) return h(icon, { className: cls, strokeWidth: 1.5, absoluteStrokeWidth: false, ...a11y });
  const nodes = ICONS[ALIASES[name] || name] || [];
  return h('svg', { className: cls, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', ...a11y },
    nodes.map(([tag, attrs], i) => h(tag, { key: i, ...attrs })));
}

/* ---------- Actions ---------- */
function Button(p) {
  const v = p.variant || 'secondary';
  return h('button', { type: 'button', ...omit(p, ['variant', 'size', 'icon', 'loading', 'className', 'children']),
    disabled: p.disabled || p.loading, 'aria-busy': p.loading || undefined,
    className: cx('md-btn', 'md-btn-' + v, p.size === 'sm' && 'md-btn-sm', p.className) },
  p.loading ? h('span', { className: 'md-spinner', 'aria-hidden': true }, h('i'), h('i'), h('i')) : p.icon ? h(Icon, { icon: p.icon, size: 'sm' }) : null, p.children);
}
function IconButton(p) {
  return h('button', { type: 'button', ...omit(p, ['icon', 'label', 'variant', 'size', 'className']), 'aria-label': p.label, title: p.label,
    className: cx('md-iconbtn', p.variant && 'md-iconbtn-' + p.variant, p.size === 'sm' && 'md-iconbtn-sm', p.className) }, h(Icon, { icon: p.icon }));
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
      onClick: () => { set(it.id); onChange && onChange(it.id); } }, h(Icon, { icon: it.icon }), h('span', { className: 'md-nav-dot' }))));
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
      h(Icon, { icon: it.icon }), h('span', { className: 'md-sidebar-label' }, it.label), it.badge ? h('span', { className: 'md-sidebar-badge' }, it.badge) : null)))),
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
    p.icon ? h(Icon, { key: 'i', icon: p.icon }) : null,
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
// loading: shows skeleton rows. rows empty + `empty`: shows a message row instead of an empty body.
function Table({ columns, rows, caption, rowKey = 'id', loading, loadingRows = 4, empty, className }) {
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
  const toast = React.useCallback((msg, opts = {}) => { if (opts.tone) { deprecated('useToast tone', 'variant'); opts = { variant: opts.tone, ...opts }; } const id = Math.random().toString(36).slice(2);
    setItems((xs) => [...xs.slice(-2), { id, msg, ...opts }]); if (!opts.persist) setTimeout(() => dismiss(id), opts.duration || duration); return id; }, [duration, dismiss]);
  const region = h('div', { className: 'md-toasts', role: 'status', 'aria-live': 'polite' },
    items.map((t) => h('div', { key: t.id, className: cx('md-toast', t.variant === 'alert' && 'is-alert') },
      t.variant === 'alert' ? h('span', { className: 'md-live', 'aria-hidden': true }) : null, h('span', { className: 'md-toast-msg' }, t.msg),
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
    h('button', { ref: btn, type: 'button', className: 'md-iconbtn md-iconbtn-ghost', 'aria-label': label, title: label, 'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': id, onClick: () => setOpen(!open) }, h(Icon, { icon })),
    open ? h('div', { ref: list, id, role: 'menu', 'aria-label': label, className: cx('md-menu', 'md-menu-' + align), onKeyDown: onKey },
      items.map((it, i) => it.separator ? h('div', { key: i, role: 'separator', className: 'md-menu-sep' }) :
        h('button', { key: i, role: 'menuitem', type: 'button', tabIndex: -1, disabled: it.disabled, className: cx('md-menu-item', it.danger && 'is-danger'),
          onClick: () => { const fn = it.onClick || (it.onSelect && (deprecated('Menu item onSelect', 'onClick'), it.onSelect)); fn && fn(); close(); } }, it.icon ? h(Icon, { icon: it.icon, size: 'sm' }) : null, it.label))) : null);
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

/* ---------- Text, Link, Divider ---------- */
const TEXT_TAGS = { 'display-xl': 'div', 'display-l': 'div', 'display-m': 'div', title: 'h1', heading: 'h2', body: 'p', 'body-s': 'p', label: 'span', caption: 'span' };
// variant = a type style from the tokens. tone 'secondary' uses ink-2. Pick `as` for the right heading level; the style does not depend on the tag.
function Text({ variant = 'body', as, tone, className, children, ...rest }) {
  return h(as || TEXT_TAGS[variant] || 'p', { ...rest, className: cx('md-text', 'md-text-' + variant, tone === 'secondary' && 'is-secondary', className) }, children);
}
function Link({ href, external, className, children, ...rest }) {
  const ext = external ?? (/^https?:\/\//.test(href || '') && typeof window !== 'undefined' && !String(href).startsWith(window.location.origin));
  return h('a', { href, ...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {}), ...rest, className: cx('md-link', className) },
    children, ext ? h(Icon, { name: 'external-link', size: 'sm', className: 'md-link-ext' }) : null, ext ? h('span', { className: 'md-visually-hidden' }, ' (opens in a new tab)') : null);
}
function Divider({ orientation = 'horizontal', label, className }) {
  if (orientation === 'vertical') return h('span', { role: 'separator', 'aria-orientation': 'vertical', className: cx('md-divider-v', className) });
  return label ? h('div', { role: 'separator', className: cx('md-divider md-divider-label', className) }, h('span', null, label)) : h('hr', { className: cx('md-divider', className) });
}

/* ---------- Chip ---------- */
// Filter chip: onClick toggles (aria-pressed). onRemove adds a remove button. Static chip when neither is given.
function Chip({ label, selected, onClick, onRemove, icon, disabled, className }) {
  const body = [icon ? h(Icon, { key: 'i', icon, size: 'sm' }) : null, h('span', { key: 'l' }, label)];
  return h('span', { className: cx('md-chip', selected && 'is-on', disabled && 'is-disabled', className) },
    onClick ? h('button', { type: 'button', className: 'md-chip-main', 'aria-pressed': !!selected, disabled, onClick }, body) : h('span', { className: 'md-chip-main' }, body),
    onRemove ? h('button', { type: 'button', className: 'md-chip-x', 'aria-label': `Remove ${label}`, disabled, onClick: onRemove }, h(Icon, { name: 'x', size: 'sm' })) : null);
}

/* ---------- Alert (inline message) ---------- */
function Alert({ variant = 'info', title, children, onDismiss, className }) {
  const err = variant === 'error';
  return h('div', { role: err ? 'alert' : 'status', className: cx('md-alert', err && 'is-error', className) },
    h(Icon, { name: err ? 'triangle-alert' : 'info', className: 'md-alert-icon' }),
    h('div', { className: 'md-alert-text' }, title ? h('div', { className: 'md-alert-title' }, title) : null, children ? h('div', { className: 'md-alert-body' }, children) : null),
    onDismiss ? h(IconButton, { icon: 'x', label: 'Dismiss', variant: 'ghost', size: 'sm', onClick: onDismiss }) : null);
}

/* ---------- Accordion ---------- */
function Accordion({ items, multiple, defaultOpen, className }) {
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
function Breadcrumb({ items, label = 'Breadcrumb', className }) {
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
function Pagination({ page, defaultPage = 1, pageCount, onChange, siblings = 1, label = 'Pagination', className }) {
  const [s, set] = React.useState(defaultPage); const cur = page ?? s;
  const go = (n) => { if (n < 1 || n > pageCount || n === cur) return; set(n); onChange && onChange(n); };
  return h('nav', { 'aria-label': label, className: cx('md-pager', className) },
    h(IconButton, { icon: 'chevron-left', label: 'Previous page', size: 'sm', disabled: cur <= 1, onClick: () => go(cur - 1) }),
    pageRange(cur, pageCount, siblings).map((p) => typeof p === 'string' ? h('span', { key: p, className: 'md-pager-gap', 'aria-hidden': true }, '…') :
      h('button', { key: p, type: 'button', className: 'md-pager-btn', 'aria-current': p === cur ? 'page' : undefined, 'aria-label': `Page ${p}`, onClick: () => go(p) }, p)),
    h(IconButton, { icon: 'chevron-right', label: 'Next page', size: 'sm', disabled: cur >= pageCount, onClick: () => go(cur + 1) }));
}

/* ---------- Popover (non-modal panel anchored to a button) ---------- */
function Popover({ label, icon, trigger, children, align = 'start', className }) {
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
function Combobox({ label, options, value, defaultValue, onChange, placeholder, hint, error, emptyText = 'No matches', disabled, className, id: idProp }) {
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
function FileUpload({ label, accept, multiple, maxSize, hint, onChange, className }) {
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

/* ---------- Theme ---------- */
// Sets <html data-theme>. Dark is the default. 'system' follows prefers-color-scheme and updates live.
const THEME_KEY = 'monodot-theme';
const themeSubs = new Set();
const prefersLight = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches;
const resolveTheme = (p) => (p === 'system' ? (prefersLight() ? 'light' : 'dark') : p === 'light' ? 'light' : 'dark');
const themeScript = "try{var t=localStorage.getItem('monodot-theme');if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}";
let themePref = null;
function getThemePreference() {
  if (themePref) return themePref;
  try { const v = localStorage.getItem(THEME_KEY); if (v === 'light' || v === 'dark' || v === 'system') return v; } catch (e) { /* no storage */ }
  return 'dark';
}
function setTheme(preference, { persist = true } = {}) {
  themePref = preference;
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', resolveTheme(preference));
  if (persist) { try { localStorage.setItem(THEME_KEY, preference); } catch (e) { /* no storage */ } }
  themeSubs.forEach((f) => f());
}
const subscribeTheme = (f) => {
  themeSubs.add(f);
  // Without themeScript the page starts dark; apply a saved preference once React mounts.
  if (typeof document !== 'undefined') { const want = resolveTheme(getThemePreference()); if (document.documentElement.getAttribute('data-theme') !== want) document.documentElement.setAttribute('data-theme', want); }
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null;
  const onSys = () => { if (getThemePreference() === 'system') setTheme('system', { persist: false }); };
  mq && mq.addEventListener && mq.addEventListener('change', onSys);
  return () => { themeSubs.delete(f); mq && mq.removeEventListener && mq.removeEventListener('change', onSys); };
};
const themeSnapshot = () => getThemePreference() + ':' + resolveTheme(getThemePreference());
function useTheme() {
  const snap = React.useSyncExternalStore(subscribeTheme, themeSnapshot, () => 'dark:dark');
  const [preference, theme] = snap.split(':');
  return { preference, theme, setTheme: React.useCallback((p) => setTheme(p), []) };
}

window.Monodot = Object.assign(window.Monodot || {}, { iconNames, Icon, Button, IconButton, Input, Textarea, Select, DateField, Checkbox, RadioGroup, Toggle, Slider, SegmentedControl, Tabs, NavBar, TopBar, Sidebar, Card, List, ListItem, Badge, Avatar, Table, Progress, Skeleton, EmptyState, Dialog, Sheet, ToastProvider, useToast, Tooltip, Menu, Container, Grid, Col, Stack, AppShell, Text, Link, Divider, Chip, Alert, Accordion, Breadcrumb, Pagination, Popover, Combobox, FileUpload, themeScript, getThemePreference, setTheme, useTheme });
})();
