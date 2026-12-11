// Monodot React Native components. ESM, no JSX. Mirrors the web API: same prop names (label, variant, onChange, ...).
import * as React from 'react';
import { View, Text as RNText, Pressable, TextInput, Modal, Animated, StyleSheet, Linking } from 'react-native';
import Svg, { Path, Circle, Rect, Line, Polyline, Polygon, Ellipse } from 'react-native-svg';
import { useMonodot, alpha, useReducedMotion } from './theme.js';
import { ICONS, ALIASES } from './icons.js';

const h = React.createElement;
const SVG = { path: Path, circle: Circle, rect: Rect, line: Line, polyline: Polyline, polygon: Polygon, ellipse: Ellipse };
const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const HIT = 44; // minimum pointer/touch target (dp)
const slop = (size) => { const p = Math.max(0, Math.ceil((HIT - size) / 2)); return { top: p, bottom: p, left: p, right: p }; };

/* ---------- Text ---------- */
const TAGS = { 'display-xl': 'display-xl', 'display-l': 'display-l', 'display-m': 'display-m', 'headline-l': 'headline-l', 'headline-m': 'headline-m', title: 'title', heading: 'heading', body: 'body', 'body-s': 'body-s', label: 'label', caption: 'caption' };
export function Text({ variant = 'body', tone, style, children, ...rest }) {
  const { t, c, fonts, indic } = useMonodot(); const ty = t.type[TAGS[variant]];
  const dot = variant.startsWith('display'), mono = variant === 'label' || variant === 'caption';
  const headline = variant.startsWith('headline');
  const family = dot ? fonts.display : mono ? (indic ? fonts.sans : fonts.mono) : variant === 'heading' || headline ? fonts.sansMedium : fonts.sans;
  const heading = variant === 'title' || variant === 'heading' || headline;
  // Headlines use the phone (compact) size: this library targets phones.
  const size = headline ? ty['font-size-compact'] : ty['font-size']; const lh = headline ? ty['line-height-compact'] : ty['line-height'];
  return h(RNText, { accessibilityRole: heading ? 'header' : undefined, ...rest, style: [{ fontFamily: family, fontSize: size, lineHeight: indic ? size * 1.6 : lh, letterSpacing: indic ? 0 : ty['letter-spacing'], color: tone === 'secondary' ? c['ink-2'] : c.ink, textTransform: mono && !indic ? 'uppercase' : 'none' }, style] }, children);
}

/* ---------- Icon (Lucide subset, 1.5 stroke) ---------- */
export function Icon({ name, size = 24, color, label }) {
  const { c } = useMonodot(); const nodes = ICONS[ALIASES[name] || name] || [];
  return h(Svg, { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color || c.ink, strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', accessible: !!label, accessibilityLabel: label, accessibilityRole: label ? 'image' : undefined, importantForAccessibility: label ? 'yes' : 'no-hide-descendants' },
    nodes.map(([tag, attrs], i) => { const C = SVG[tag]; if (!C) return null; const p = {}; for (const k in attrs) p[camel(k)] = attrs[k]; return h(C, { key: i, ...p }); }));
}

/* ---------- Pressable surface with pressed overlay ---------- */
function Press({ style, overlay, disabled, children, small, ...rest }) {
  const { t } = useMonodot();
  return h(Pressable, { disabled, hitSlop: small ? slop(36) : undefined, ...rest, style: ({ pressed }) => [style, pressed && !disabled && { backgroundColor: alpha(overlay, t.opacity.pressed) }, disabled && { opacity: t.opacity.disabled }] }, children);
}

/* ---------- Button, IconButton ---------- */
// href: opens the URL (Linking) and is announced as a link.
export function Button({ variant = 'secondary', size = 'md', icon, loading, disabled, onPress, href, children, accessibilityLabel }) {
  const { t, c } = useMonodot(); const b = t.component.button; const sm = size === 'sm';
  // danger: destructive actions. Outlined in the error colour (accent), never filled like primary.
  const fill = variant === 'primary' ? b['bg-primary'] : variant === 'inverse' ? c.inverse : 'transparent';
  const fg = variant === 'primary' ? b['fg-primary'] : variant === 'inverse' ? c['on-inverse'] : variant === 'danger' ? c['accent-text'] : c.ink;
  const border = variant === 'secondary' ? b['border-secondary'] : variant === 'danger' ? c.accent : fill;
  const radius = variant === 'primary' && !sm ? b['radius-primary'] : b.radius;
  return h(Press, { accessibilityRole: href ? 'link' : 'button', accessibilityLabel, accessibilityState: { disabled: !!(disabled || loading), busy: !!loading }, disabled: disabled || loading, onPress: onPress || (href ? () => Linking.openURL(href) : undefined), small: sm, overlay: fg,
    style: { height: sm ? b['height-sm'] : b['height-md'], paddingHorizontal: variant === 'ghost' ? t.space[3] : sm ? t.space[4] : b['padding-x'], borderRadius: radius, borderWidth: 1, borderColor: variant === 'ghost' ? 'transparent' : border, backgroundColor: fill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: t.space[2] } },
  icon && !loading ? h(Icon, { name: icon, size: 20, color: fg }) : null, loading ? h(Text, { variant: 'label', style: { color: fg } }, '···') : null, h(Text, { variant: 'label', style: { color: fg } }, children));
}
export function IconButton({ icon, label, variant = 'secondary', size = 'md', disabled, onPress, href }) {
  const { t, c } = useMonodot(); const b = t.component['icon-button']; const dim = size === 'sm' ? b['size-sm'] : b.size; const primary = variant === 'primary';
  return h(Press, { accessibilityRole: href ? 'link' : 'button', accessibilityLabel: label, accessibilityState: { disabled: !!disabled }, disabled, onPress: onPress || (href ? () => Linking.openURL(href) : undefined), small: size === 'sm', overlay: primary ? c['on-accent'] : c.ink,
    style: { width: dim, height: dim, borderRadius: b.radius, borderWidth: 1, borderColor: variant === 'ghost' ? 'transparent' : primary ? c.accent : c['line-strong'], backgroundColor: primary ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' } },
  h(Icon, { name: icon, color: primary ? c['on-accent'] : c.ink }));
}

/* ---------- Input ---------- */
export function Input({ label, hint, error, disabled, style, ...rest }) {
  const { t, c } = useMonodot(); const i = t.component.input; const [focus, setFocus] = React.useState(false);
  return h(View, { style: { gap: t.space[2] } },
    label ? h(Text, { variant: 'label', tone: 'secondary' }, label) : null,
    h(TextInput, { accessibilityLabel: label, accessibilityHint: error || hint, editable: !disabled, placeholderTextColor: c['ink-2'], onFocus: () => setFocus(true), onBlur: () => setFocus(false), ...rest,
      style: [{ height: i.height, borderRadius: i.radius, paddingHorizontal: i['padding-x'], backgroundColor: i.bg, color: c.ink, fontSize: t.type.body['font-size'], borderWidth: focus ? 2 : 1, borderColor: error ? i['border-error'] : focus ? c.ink : i.border, opacity: disabled ? t.opacity.disabled : 1 }, style] }),
    error || hint ? h(Text, { variant: 'body-s', style: { color: error ? c['accent-text'] : c['ink-2'] }, accessibilityLiveRegion: error ? 'polite' : undefined }, (error ? '● ' : '') + (error || hint)) : null);
}

/* ---------- Toggle, Checkbox, RadioGroup, SegmentedControl ---------- */
// checked / defaultChecked / onCheckedChange: the web names, accepted here too (value / defaultValue / onChange still work).
export function Toggle({ label, value, checked, defaultValue, defaultChecked, onChange, onCheckedChange, disabled }) {
  const { t, c } = useMonodot(); const tg = t.component.toggle; const [s, set] = React.useState(defaultChecked ?? defaultValue ?? false); const ctl = checked ?? value; const on = ctl ?? s; const reduce = useReducedMotion();
  const x = React.useRef(new Animated.Value(on ? 1 : 0)).current;
  React.useEffect(() => { Animated.timing(x, { toValue: on ? 1 : 0, duration: reduce ? 0 : t.duration.instant, useNativeDriver: true }).start(); }, [on, reduce]);
  const travel = tg.width - 16 - 10;
  return h(Pressable, { accessibilityRole: 'switch', accessibilityLabel: label, accessibilityState: { checked: on, disabled: !!disabled }, disabled, hitSlop: slop(tg.height), onPress: () => { if (ctl === undefined) set(!on); onChange && onChange(!on); onCheckedChange && onCheckedChange(!on); },
    style: { width: tg.width, height: tg.height, borderRadius: 999, borderWidth: 1, borderColor: on ? tg['track-on'] : c['line-strong'], backgroundColor: on ? tg['track-on'] : tg['track-off'], justifyContent: 'center', opacity: disabled ? t.opacity.disabled : 1 } },
  h(Animated.View, { style: { position: 'absolute', left: 4, width: 16, height: 16, borderRadius: 8, backgroundColor: on ? tg['thumb-on'] : tg['thumb-off'], transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, travel] }) }] } }));
}
export function Checkbox({ label, description, value, checked, defaultValue, defaultChecked, onChange, onCheckedChange, disabled }) {
  const { t, c } = useMonodot(); const k = t.component.checkbox; const [s, set] = React.useState(defaultChecked ?? defaultValue ?? false); const ctl = checked ?? value; const on = ctl ?? s;
  return h(Pressable, { accessibilityRole: 'checkbox', accessibilityLabel: label, accessibilityState: { checked: on, disabled: !!disabled }, disabled, onPress: () => { if (ctl === undefined) set(!on); onChange && onChange(!on); onCheckedChange && onCheckedChange(!on); },
    style: { flexDirection: 'row', gap: t.space[3], alignItems: 'flex-start', minHeight: HIT, opacity: disabled ? t.opacity.disabled : 1 } },
  h(View, { style: { width: k.size, height: k.size, marginTop: 2, borderRadius: k.radius, borderWidth: 1.5, borderColor: on ? k['bg-checked'] : k.border, backgroundColor: on ? k['bg-checked'] : c.surface, alignItems: 'center', justifyContent: 'center' } }, on ? h(Icon, { name: 'check', size: 14, color: k.mark }) : null),
  h(View, null, h(Text, null, label), description ? h(Text, { variant: 'body-s', tone: 'secondary' }, description) : null));
}
export function RadioGroup({ label, options, value, defaultValue, onChange }) {
  const { t, c } = useMonodot(); const [s, set] = React.useState(defaultValue); const cur = value ?? s;
  return h(View, { accessibilityRole: 'radiogroup', accessibilityLabel: label, style: { gap: t.space[1] } }, label ? h(Text, { variant: 'label', tone: 'secondary' }, label) : null,
    options.map((o) => h(Pressable, { key: o.value, accessibilityRole: 'radio', accessibilityLabel: o.label, accessibilityState: { selected: cur === o.value, disabled: !!o.disabled }, disabled: o.disabled, onPress: () => { set(o.value); onChange && onChange(o.value); },
      style: { flexDirection: 'row', gap: t.space[3], alignItems: 'center', minHeight: HIT, opacity: o.disabled ? t.opacity.disabled : 1 } },
    h(View, { style: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: cur === o.value ? c.ink : c['line-strong'], backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' } }, cur === o.value ? h(View, { style: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.ink } }) : null),
    h(Text, null, o.label))));
}
export function SegmentedControl({ label, options, value, defaultValue, onChange }) {
  const { t } = useMonodot(); const sg = t.component.segmented; const [s, set] = React.useState(defaultValue ?? options[0]?.value); const cur = value ?? s;
  return h(View, { accessibilityRole: 'radiogroup', accessibilityLabel: label, style: { flexDirection: 'row', alignSelf: 'flex-start', padding: 4, gap: 4, borderRadius: sg.radius, backgroundColor: sg.bg } },
    options.map((o) => h(Pressable, { key: o.value, accessibilityRole: 'radio', accessibilityState: { selected: cur === o.value }, accessibilityLabel: o.label, hitSlop: slop(36), onPress: () => { set(o.value); onChange && onChange(o.value); },
      style: { paddingVertical: 10, paddingHorizontal: t.space[4], borderRadius: sg.radius, backgroundColor: cur === o.value ? sg['selected-bg'] : 'transparent' } }, h(Text, { variant: 'label', tone: cur === o.value ? undefined : 'secondary' }, o.label))));
}

/* ---------- Card, List, Badge, Chip, Avatar, Divider ---------- */
export function Card({ label, value, children, live, style }) {
  const { t, c } = useMonodot(); const k = t.component.card;
  return h(View, { style: [{ backgroundColor: k.bg, borderRadius: k.radius, padding: k.padding, gap: t.space[3] }, style] },
    label || live ? h(View, { style: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' } }, h(Text, { variant: 'label', tone: 'secondary' }, label), live ? h(View, { accessibilityLabel: 'Live', style: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent } }) : null) : null,
    value ? h(Text, { variant: 'display-l', adjustsFontSizeToFit: true, numberOfLines: 1, minimumFontScale: 0.4 }, value) : null, children);
}
export function List({ children, style }) { const { t } = useMonodot(); return h(View, { accessibilityRole: 'list', style: [{ backgroundColor: t.color.surface, borderRadius: t.component.list.radius, overflow: 'hidden' }, style] }, children); }
export function ListItem({ icon, title, subtitle, meta, onPress, last }) {
  const { t, c } = useMonodot(); const l = t.component.list;
  const body = [icon ? h(Icon, { key: 'i', name: icon }) : null, h(View, { key: 't', style: { flex: 1 } }, h(Text, null, title), subtitle ? h(Text, { variant: 'body-s', tone: 'secondary' }, subtitle) : null), meta ? h(Text, { key: 'm', variant: 'label', tone: 'secondary' }, meta) : null, onPress ? h(Icon, { key: 'c', name: 'chevron-right', size: 20, color: c['ink-2'] }) : null];
  const style = { minHeight: l['row-min-height'], paddingHorizontal: t.space[4], paddingVertical: t.space[3], flexDirection: 'row', alignItems: 'center', gap: t.space[4], borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: l.divider };
  return onPress ? h(Press, { accessibilityRole: 'button', onPress, overlay: c.ink, style }, body) : h(View, { style }, body);
}
export function Badge({ variant = 'neutral', children }) {
  const { t, c } = useMonodot(); const b = t.component.badge;
  const m = { neutral: [b.bg, c.ink, 'transparent'], outline: ['transparent', c.ink, c['line-strong']], accent: [c.accent, c['on-accent'], c.accent], inverse: [c.inverse, c['on-inverse'], c.inverse] }[variant];
  return h(View, { style: { alignSelf: 'flex-start', height: b.height, paddingHorizontal: t.space[2], borderRadius: b.radius, backgroundColor: m[0], borderWidth: 1, borderColor: m[2], justifyContent: 'center' } }, h(Text, { variant: 'caption', style: { color: m[1] } }, children));
}
export function Chip({ label, selected, onPress, onRemove, disabled }) {
  const { t, c } = useMonodot();
  return h(View, { style: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', height: 32, borderRadius: 999, borderWidth: 1, borderColor: selected ? c.inverse : c['line-strong'], backgroundColor: selected ? c.inverse : 'transparent', opacity: disabled ? t.opacity.disabled : 1 } },
    h(Pressable, { accessibilityRole: onPress ? 'button' : undefined, accessibilityState: { selected: !!selected, disabled: !!disabled }, accessibilityLabel: label, disabled: disabled || !onPress, onPress, hitSlop: slop(32), style: { paddingHorizontal: t.space[3], height: 32, justifyContent: 'center' } }, h(Text, { variant: 'body-s', style: { color: selected ? c['on-inverse'] : c.ink } }, label)),
    onRemove ? h(Pressable, { accessibilityRole: 'button', accessibilityLabel: `Remove ${label}`, disabled, onPress: onRemove, hitSlop: slop(28), style: { width: 28, height: 28, marginRight: 2, alignItems: 'center', justifyContent: 'center' } }, h(Icon, { name: 'x', size: 16, color: selected ? c['on-inverse'] : c.ink })) : null);
}
export function Avatar({ name = '', size = 'md' }) {
  const { t, c } = useMonodot(); const d = t.component.avatar[size]; const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return h(View, { accessible: true, accessibilityRole: 'image', accessibilityLabel: name || 'Avatar', style: { width: d, height: d, borderRadius: d / 2, backgroundColor: c['surface-2'], alignItems: 'center', justifyContent: 'center' } }, h(Text, { variant: 'label' }, ini || '·'));
}
export function Divider({ label }) {
  const { c, t } = useMonodot(); const line = { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: c.line };
  return h(View, { accessibilityRole: 'none', style: { flexDirection: 'row', alignItems: 'center', gap: t.space[3], marginVertical: t.space[4] } }, h(View, { style: line }), label ? h(Text, { variant: 'caption', tone: 'secondary' }, label) : null, label ? h(View, { style: line }) : null);
}

/* ---------- Feedback ---------- */
// variant 'neutral' (default) or 'error', like web. 'info' is the old name for 'neutral'.
export function Alert({ variant = 'neutral', title, children }) {
  const { t, c } = useMonodot(); const err = variant === 'error';
  return h(View, { accessibilityRole: 'alert', accessibilityLiveRegion: err ? 'assertive' : 'polite', style: { flexDirection: 'row', gap: t.space[3], padding: t.space[4], borderRadius: t.radius.md, backgroundColor: err ? c['accent-soft'] : c.surface } },
    h(Icon, { name: err ? 'triangle-alert' : 'info', color: err ? c['accent-text'] : c['ink-2'] }), h(View, { style: { flex: 1 } }, title ? h(Text, { style: { color: err ? c['accent-text'] : c.ink } }, title) : null, children ? h(Text, { variant: 'body-s', tone: err ? undefined : 'secondary' }, children) : null));
}
export function Progress({ value, max = 100, label }) {
  const { t } = useMonodot(); const p = t.component.progress; const pct = Math.max(0, Math.min(1, value / max));
  return h(View, { accessibilityRole: 'progressbar', accessibilityLabel: label, accessibilityValue: { min: 0, max, now: value }, style: { height: p.height, borderRadius: 999, backgroundColor: p.track, overflow: 'hidden' } }, h(View, { style: { width: `${pct * 100}%`, height: '100%', backgroundColor: p.fill } }));
}
export function Skeleton({ width = '100%', height = 16, style }) {
  const { c, t } = useMonodot(); const reduce = useReducedMotion(); const o = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => { if (reduce) return undefined; const a = Animated.loop(Animated.sequence([Animated.timing(o, { toValue: 0.5, duration: t.component.skeleton.duration / 2, useNativeDriver: true }), Animated.timing(o, { toValue: 1, duration: t.component.skeleton.duration / 2, useNativeDriver: true })])); a.start(); return () => a.stop(); }, [reduce]);
  return h(Animated.View, { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants', style: [{ width, height, borderRadius: t.radius.sm, backgroundColor: c['surface-2'], opacity: o }, style] });
}
export function EmptyState({ glyph = '0', title, body, action }) {
  const { t, c } = useMonodot();
  return h(View, { style: { alignItems: 'center', gap: t.space[3], padding: t.space[5] } }, h(Text, { variant: 'display-xl', style: { color: c['ink-3'] }, accessibilityElementsHidden: true }, glyph), h(Text, { variant: 'heading' }, title), body ? h(Text, { variant: 'body-s', tone: 'secondary', style: { textAlign: 'center' } }, body) : null, action || null);
}

/* ---------- Overlays, navigation ---------- */
export function Dialog({ open, onClose, onOpenChange, title, children, actions }) {
  const { t, c } = useMonodot(); const d = t.component.dialog; const ask = () => { onClose && onClose(); onOpenChange && onOpenChange(false); };
  return h(Modal, { visible: !!open, transparent: true, animationType: 'fade', onRequestClose: ask, accessibilityViewIsModal: true },
    h(Pressable, { accessible: false, onPress: ask, style: { flex: 1, backgroundColor: d.scrim, alignItems: 'center', justifyContent: 'center', padding: t.space[4] } },
      h(View, { accessibilityRole: 'alert', accessibilityLabel: title, style: { width: '100%', maxWidth: d['max-width'], backgroundColor: d.bg, borderRadius: d.radius, padding: t.space[5], gap: t.space[3] } },
        h(Text, { variant: 'heading' }, title), typeof children === 'string' ? h(Text, { tone: 'secondary' }, children) : children, actions ? h(View, { style: { flexDirection: 'row', justifyContent: 'flex-end', gap: t.space[2], flexWrap: 'wrap', marginTop: t.space[3] } }, actions) : null)));
}
export function Tabs({ tabs, value, defaultValue, onChange, label }) {
  const { t, c } = useMonodot(); const [s, set] = React.useState(defaultValue ?? tabs[0]?.id); const cur = value ?? s;
  return h(View, null, h(View, { accessibilityRole: 'tablist', accessibilityLabel: label, style: { flexDirection: 'row', gap: t.component.tabs.gap, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line } },
    tabs.map((x) => h(Pressable, { key: x.id, accessibilityRole: 'tab', accessibilityState: { selected: cur === x.id }, accessibilityLabel: x.label, hitSlop: { top: 8, bottom: 8, left: 4, right: 4 }, onPress: () => { set(x.id); onChange && onChange(x.id); }, style: { paddingVertical: t.space[3] } },
      h(Text, { variant: 'label', tone: cur === x.id ? undefined : 'secondary' }, x.label), cur === x.id ? h(View, { style: { position: 'absolute', bottom: -1, alignSelf: 'center', width: 4, height: 4, borderRadius: 2, backgroundColor: t.component.tabs.indicator } }) : null))),
  h(View, { accessibilityRole: 'tabpanel' }, tabs.find((x) => x.id === cur)?.content));
}
export function Link({ href, onPress, children }) {
  const { c } = useMonodot();
  return h(Pressable, { accessibilityRole: 'link', hitSlop: slop(24), onPress: onPress || (() => Linking.openURL(href)) }, h(Text, { style: { textDecorationLine: 'underline', color: c.ink } }, children));
}

/* ---------- Timeline ---------- */
export function Timeline({ items, label }) {
  const { t, c } = useMonodot();
  return h(View, { accessibilityRole: 'list', accessibilityLabel: label }, items.map((it, i) => h(View, { key: it.id ?? i, style: { flexDirection: 'row', gap: t.space[4], paddingBottom: i === items.length - 1 ? 0 : t.space[5] } },
    h(View, { style: { width: 8, alignItems: 'center' } },
      h(View, { style: { width: 8, height: 8, marginTop: 6, borderRadius: 4, borderWidth: 1, borderColor: it.current ? c.ink : c['ink-2'], backgroundColor: it.current ? c.ink : c.bg } }),
      i === items.length - 1 ? null : h(View, { style: { flex: 1, width: 1, marginTop: 4, borderLeftWidth: 1, borderStyle: 'dotted', borderColor: c['line-strong'] } })),
    h(View, { style: { flex: 1, gap: t.space[1] } },
      it.meta ? h(Text, { variant: 'caption', tone: 'secondary' }, it.meta) : null,
      h(Text, { variant: 'heading' }, it.title),
      it.subtitle ? h(Text, { variant: 'body-s', tone: 'secondary' }, it.subtitle) : null,
      it.content ?? null))));
}
