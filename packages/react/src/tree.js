// Monodot TreeView: files, folders, nested navigation. WAI-ARIA APG Tree View pattern (roving tabindex, type-ahead, * expands siblings).
// Behaviour cross-checked with React Aria Tree and Ariakit. Nodes: [{ id, label, icon?, meta?, children?, disabled? }]; navigate with onAction.
import * as React from 'react';
import { Icon, logicalKey } from './monodot.js';
import { fwd, useMergedRef } from './react-util.js';

const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');

/** Visible nodes in order, with depth and parent, for the current expanded set. */
export function visibleNodes(nodes, expanded, depth = 1, parent = null, out = []) {
  nodes.forEach((n, i) => { out.push({ n, depth, parent, pos: i + 1, size: nodes.length }); if (n.children && expanded.has(n.id)) visibleNodes(n.children, expanded, depth + 1, n.id, out); });
  return out;
}
const toSet = (x) => new Set(x || []);

export const TreeView = fwd(function TreeView({ items, label, expanded: expProp, defaultExpanded, onExpandedChange, selected: selProp, defaultSelected, onSelectedChange, selectionMode = 'single', onAction, className, ref: outer, ...rest }) {
  const [expIn, setExpIn] = React.useState(() => toSet(defaultExpanded)); const expanded = expProp ? toSet(expProp) : expIn;
  const [selIn, setSelIn] = React.useState(() => toSet(defaultSelected)); const selected = selProp ? toSet(selProp) : selIn;
  const vis = visibleNodes(items, expanded);
  const [focus, setFocus] = React.useState(null); const cur = vis.find((v) => v.n.id === focus) ? focus : (vis.find((v) => selected.has(v.n.id)) || vis[0] || {}).n?.id;
  const root = React.useRef(null); const rootRef = useMergedRef(root, outer); const want = React.useRef(false); const typed = React.useRef({ s: '', t: 0 });
  React.useEffect(() => { if (!want.current || !root.current) return; want.current = false; const el = root.current.querySelector(`[data-id="${CSS.escape(String(cur))}"]`); el && el.focus(); });
  const setExp = (next) => { if (!expProp) setExpIn(next); onExpandedChange && onExpandedChange([...next]); };
  const toggle = (id, open) => { const s = new Set(expanded); (open ?? !s.has(id)) ? s.add(id) : s.delete(id); setExp(s); };
  const select = (n, additive) => {
    if (n.disabled || selectionMode === 'none') return;
    let s; if (selectionMode === 'multiple') { s = new Set(selected); s.has(n.id) ? s.delete(n.id) : s.add(n.id); } else s = new Set([n.id]);
    if (!selProp) setSelIn(s); onSelectedChange && onSelectedChange([...s]);
  };
  const go = (id) => { setFocus(id); want.current = true; };
  const onKey = (e) => {
    const i = vis.findIndex((v) => v.n.id === cur); if (i < 0) return; const v = vis[i]; const n = v.n; const has = !!(n.children && n.children.length);
    const k = logicalKey(e); let handled = true; // ArrowRight/Left swap in RTL: "expand" points along the reading direction
    if (k === 'ArrowDown') { if (vis[i + 1]) go(vis[i + 1].n.id); }
    else if (k === 'ArrowUp') { if (vis[i - 1]) go(vis[i - 1].n.id); }
    else if (k === 'ArrowRight') { if (has && !expanded.has(n.id)) toggle(n.id, true); else if (has) go(n.children[0].id); }
    else if (k === 'ArrowLeft') { if (has && expanded.has(n.id)) toggle(n.id, false); else if (v.parent != null) go(v.parent); }
    else if (k === 'Home') go(vis[0].n.id);
    else if (k === 'End') go(vis[vis.length - 1].n.id);
    else if (k === 'Enter') { select(n); if (has && selectionMode === 'none') toggle(n.id); onAction && !n.disabled && onAction(n); } // same as a click
    else if (k === ' ' && selectionMode !== 'none') select(n, true);
    else if (k === '*') { const sibs = (v.parent == null ? items : findNode(items, v.parent).children).filter((x) => x.children && x.children.length); const s = new Set(expanded); sibs.forEach((x) => s.add(x.id)); setExp(s); }
    else if (k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now(); typed.current = { s: (now - typed.current.t < 500 ? typed.current.s : '') + k.toLowerCase(), t: now };
      const q = typed.current.s; const order = [...vis.slice(i + (q.length === 1 ? 1 : 0)), ...vis.slice(0, i + (q.length === 1 ? 1 : 0))];
      const hit = order.find((x) => String(x.n.label).toLowerCase().startsWith(q)); if (hit) go(hit.n.id);
    } else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  };
  const render = (nodes, depth) => nodes.map((n, i) => {
    const has = !!(n.children && n.children.length); const open = has && expanded.has(n.id); const sel = selected.has(n.id);
    return h('li', { key: n.id, role: 'treeitem', 'data-id': n.id, tabIndex: n.id === cur ? 0 : -1, 'aria-level': depth, 'aria-setsize': nodes.length, 'aria-posinset': i + 1,
      'aria-expanded': has ? open : undefined, 'aria-selected': selectionMode === 'none' ? undefined : sel, 'aria-disabled': n.disabled || undefined, className: 'md-tree-item',
      onFocus: (e) => { if (e.target === e.currentTarget && focus !== n.id) setFocus(n.id); },
      onClick: (e) => { e.stopPropagation(); setFocus(n.id); if (has && e.target.closest('.md-tree-twisty')) return toggle(n.id); select(n, e.metaKey || e.ctrlKey); if (has && selectionMode === 'none') toggle(n.id); onAction && !n.disabled && onAction(n); } },
      h('div', { className: cx('md-tree-row', sel && 'is-sel md-is-selected', n.disabled && 'is-disabled'), style: { '--md-tree-depth': depth - 1 } },
        has ? h('span', { className: cx('md-tree-twisty', open && 'is-open'), 'aria-hidden': true }, h(Icon, { name: 'chevron-right', size: 'sm' })) : h('span', { className: 'md-tree-twisty', 'aria-hidden': true }),
        n.icon !== null ? h(Icon, { icon: n.icon || (has ? (open ? 'folder-open' : 'folder') : 'file'), size: 'sm' }) : null,
        h('span', { className: 'md-tree-label' }, n.label),
        n.meta ? h('span', { className: 'md-tree-meta' }, n.meta) : null),
      open ? h('ul', { role: 'group', className: 'md-tree-group' }, render(n.children, depth + 1)) : null);
  });
  return h('ul', { ...rest, ref: rootRef, role: 'tree', 'aria-label': label, 'aria-multiselectable': selectionMode === 'multiple' || undefined, className: cx('md-tree', className), onKeyDown: onKey }, render(items, 1));
});
function findNode(nodes, id) { for (const n of nodes) { if (n.id === id) return n; const f = n.children && findNode(n.children, id); if (f) return f; } return null; }
