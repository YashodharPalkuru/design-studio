// Monodot CommandPalette: Cmd+K (Mac) / Ctrl+K search for actions and pages.
// Behaviour: cmdk (filter + groups), WAI-ARIA APG Combobox with listbox popup inside a modal Dialog. Native <dialog> top layer.
import * as React from 'react';
import { Icon, useStrings } from './monodot.js';
import { fwd, useMergedRef } from './react-util.js';

const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');
export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || '');
/** 'mod+k' -> '⌘K' on Apple devices, 'Ctrl+K' elsewhere. */
export function formatShortcut(combo, mac = isMac()) {
  const parts = combo.split('+').map((p) => p.trim().toLowerCase());
  const map = mac ? { mod: '⌘', ctrl: '⌃', alt: '⌥', shift: '⇧' } : { mod: 'Ctrl', ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift' };
  return parts.map((p) => map[p] || p.toUpperCase()).join(mac ? '' : '+');
}
/** True when a keyboard event matches 'mod+k' (mod = Cmd on Apple, Ctrl elsewhere). Ignores IME composition. */
export function matchShortcut(e, combo, mac = isMac()) {
  if (e.isComposing) return false;
  const parts = combo.toLowerCase().split('+'); const key = parts.pop();
  const want = { meta: false, ctrl: false, alt: parts.includes('alt'), shift: parts.includes('shift') };
  if (parts.includes('mod')) want[mac ? 'meta' : 'ctrl'] = true; if (parts.includes('ctrl')) want.ctrl = true; if (parts.includes('meta')) want.meta = true;
  return String(e.key).toLowerCase() === key && e.metaKey === want.meta && e.ctrlKey === want.ctrl && e.altKey === want.alt && e.shiftKey === want.shift;
}

/** Score a command against a query. 0 = no match. Prefix > word start > substring > keyword > in-order letters. */
export function scoreCommand(cmd, query) {
  const q = query.trim().toLowerCase(); if (!q) return 1;
  const l = String(cmd.label).toLowerCase(); const kw = (cmd.keywords || []).join(' ').toLowerCase();
  if (l.startsWith(q)) return 100 - l.length / 100;
  if (l.split(/[\s/\-_.]+/).some((w) => w.startsWith(q))) return 80;
  if (l.includes(q)) return 60;
  if (kw.includes(q)) return 40;
  let i = 0; for (const ch of l) if (ch === q[i]) i++;
  return i === q.length ? 20 - (l.length - q.length) / 100 : 0;
}

export const CommandPalette = fwd(function CommandPalette({ commands, open: openProp, onOpenChange, onClose, hotkey = 'mod+k', placeholder, emptyText, label, className, ref: outer, ...rest }) {
  const S = useStrings(); placeholder = placeholder ?? S.commandPlaceholder; emptyText = emptyText ?? S.noResults; label = label ?? S.commandPalette;
  const [inner, setInner] = React.useState(false); const open = openProp !== undefined ? openProp : inner;
  // onClose: same as Dialog's (fires with onOpenChange(false)), so every overlay can be closed the same way.
  const setOpen = (v) => { if (openProp === undefined) setInner(v); onOpenChange && onOpenChange(v); if (!v && onClose) onClose(); };
  const [q, setQ] = React.useState(''); const [active, setActive] = React.useState(0);
  const dlg = React.useRef(null); const dref = useMergedRef(dlg, outer); const input = React.useRef(null); const back = React.useRef(null); const list = React.useRef(null);
  const id = React.useId(); const lid = id + '-list';
  React.useEffect(() => {
    if (!hotkey || typeof document === 'undefined') return;
    const k = (e) => { if (matchShortcut(e, hotkey)) { e.preventDefault(); setOpen(!open); } };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, [hotkey, open, openProp]);
  React.useEffect(() => {
    const d = dlg.current; if (!d) return;
    if (open && !d.open) { back.current = document.activeElement; setQ(''); setActive(0); d.showModal(); input.current && input.current.focus(); }
    if (!open && d.open) { d.close(); const b = back.current; if (b && b.focus && document.contains(b)) b.focus(); }
  }, [open]);
  // Matches, grouped in the order groups first appear; best match first inside a group.
  const groups = React.useMemo(() => {
    const out = []; const at = {};
    commands.forEach((c, i) => { const s = scoreCommand(c, q); if (!s) return; const g = c.group || ''; if (!(g in at)) { at[g] = out.length; out.push({ name: g, items: [] }); } out[at[g]].items.push({ c, s, i }); });
    out.forEach((g) => g.items.sort((a, b) => b.s - a.s || a.i - b.i));
    if (q.trim()) out.sort((a, b) => b.items[0].s - a.items[0].s);
    return out;
  }, [commands, q]);
  const flat = groups.flatMap((g) => g.items.map((x) => x.c));
  const enabled = flat.map((c, i) => (c.disabled ? -1 : i)).filter((i) => i >= 0);
  const act = Math.min(active, flat.length - 1);
  React.useEffect(() => { const el = list.current && list.current.querySelector('[data-active="true"]'); el && el.scrollIntoView && el.scrollIntoView({ block: 'nearest' }); }, [act, q]);
  const run = (c) => { if (!c || c.disabled) return; setOpen(false); setTimeout(() => c.onSelect && c.onSelect(), 0); };
  const step = (dir) => { if (!enabled.length) return; const pos = enabled.indexOf(act); const n = pos === -1 ? (dir > 0 ? 0 : enabled.length - 1) : (pos + dir + enabled.length) % enabled.length; setActive(enabled[n]); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    else if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); run(flat[act]); } // the Enter that ends an IME composition is not a command
  };
  let n = -1;
  return h('dialog', { ...rest, ref: dref, className: cx('md-dialog md-cmd', className), 'aria-label': label,
    onCancel: (e) => { e.preventDefault(); setOpen(false); }, onClick: (e) => { if (e.target === dlg.current) setOpen(false); } },
    open ? h('div', { className: 'md-cmd-body' },
      h('div', { className: 'md-cmd-search' }, h(Icon, { name: 'search', size: 'sm' }),
        h('input', { ref: input, className: 'md-cmd-input', type: 'text', role: 'combobox', 'aria-expanded': true, 'aria-controls': lid, 'aria-autocomplete': 'list', 'aria-label': label,
          'aria-activedescendant': flat[act] ? `${id}-o-${act}` : undefined, placeholder, value: q, autoComplete: 'off', spellCheck: false,
          onChange: (e) => { setQ(e.target.value); setActive(0); }, onKeyDown: onKey }),
        h('kbd', { className: 'md-kbd' }, 'Esc')),
      h('div', { ref: list, id: lid, role: 'listbox', 'aria-label': label, className: 'md-cmd-list', onMouseDown: (e) => e.preventDefault() },
        flat.length ? groups.map((g, gi) => h('div', { key: g.name || gi, role: g.name ? 'group' : 'presentation', 'aria-labelledby': g.name ? `${id}-g-${gi}` : undefined, className: 'md-cmd-group' },
          g.name ? h('div', { id: `${id}-g-${gi}`, role: 'presentation', className: 'md-cmd-group-label' }, g.name) : null,
          g.items.map(({ c }) => { n += 1; const i = n;
            return h('div', { key: c.id || c.label, id: `${id}-o-${i}`, role: 'option', 'aria-selected': i === act, 'aria-disabled': c.disabled || undefined, 'data-active': i === act,
              className: cx('md-cmd-item', i === act && 'is-active md-is-active-desc'), onMouseMove: () => !c.disabled && active !== i && setActive(i), onClick: () => run(c) },
              c.icon ? h(Icon, { icon: c.icon, size: 'sm' }) : null, h('span', { className: 'md-cmd-label' }, c.label),
              c.shortcut ? h('kbd', { className: 'md-kbd', 'aria-label': formatShortcut(c.shortcut).replace(/\+/g, ' ') }, formatShortcut(c.shortcut)) : null); })))
          : h('div', { className: 'md-cmd-empty' }, emptyText)),
      h('div', { className: 'md-visually-hidden', role: 'status', 'aria-live': 'polite' }, q ? (flat.length ? S.results(flat.length) : emptyText) : ''),
      h('div', { className: 'md-cmd-foot', 'aria-hidden': true }, h('span', null, h('kbd', { className: 'md-kbd' }, '↑'), h('kbd', { className: 'md-kbd' }, '↓'), S.toMove), h('span', null, h('kbd', { className: 'md-kbd' }, '↵'), S.toRun))) : null);
});

/** Button that shows the shortcut and opens the palette (for touch users and discoverability). */
export const CommandButton = fwd(function CommandButton({ onClick, label, shortcut = 'mod+k', className, ...rest }) {
  const S = useStrings();
  return h('button', { type: 'button', ...rest, className: cx('md-cmd-btn', className), onClick, 'aria-keyshortcuts': shortcut.replace('mod', isMac() ? 'Meta' : 'Control').replace(/\b\w/g, (c) => c.toUpperCase()) },
    h(Icon, { name: 'search', size: 'sm' }), h('span', null, label ?? S.search), h('kbd', { className: 'md-kbd', 'aria-hidden': true }, formatShortcut(shortcut)));
});
