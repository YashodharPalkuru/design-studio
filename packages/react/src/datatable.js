// Monodot DataTable: sort, filter, column visibility, pagination, row selection, loading/empty/error states,
// keyboard grid navigation, sticky header, and a card layout on narrow containers (phones).
// State model: TanStack Table (controlled or internal state, `manual` for server-side data). Keyboard: WAI-ARIA APG Data Grid
// (one tab stop, arrows move between cells, Home/End, Ctrl+Home/End, PageUp/PageDown). Sort semantics: aria-sort on the header.
import * as React from 'react';
import { Icon, Button, Pagination, Skeleton, Popover, logicalKey, useStrings } from './monodot.js';
import { fwd, useMergedRef, domProps } from './react-util.js';

const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');
let warnedKey = false;
const warnKey = () => { if (warnedKey || (typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'production')) return; warnedKey = true; if (typeof console !== 'undefined') console.warn('[monodot] DataTable: rows need a unique `id` or `rowKey`; falling back to the row index.'); };
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Default comparison: numbers as numbers, text with numeric collation ("Item 2" before "Item 10"). Empty values last. */
export function compareValues(a, b) {
  const ea = a == null || a === '', eb = b == null || b === '';
  if (ea || eb) return ea && eb ? 0 : ea ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}
const valueOf = (c, r) => (c.sortValue ? c.sortValue(r) : c.accessor ? c.accessor(r) : r[c.key]);
const textOf = (c, r) => { const v = c.filterValue ? c.filterValue(r) : valueOf(c, r); return v == null ? '' : String(v); };

/** Sort + filter + paginate without React (also used for tests and server code). */
export function processRows(rows, columns, { sort, query, filters = {}, page = 1, pageSize = 10 }) {
  let out = rows;
  const q = (query || '').trim().toLowerCase();
  if (q) out = out.filter((r) => columns.some((c) => c.searchable !== false && textOf(c, r).toLowerCase().includes(q)));
  for (const k in filters) { const want = filters[k]; if (want == null || want === '') continue; const c = columns.find((x) => x.key === k); if (c) out = out.filter((r) => textOf(c, r) === String(want)); }
  if (sort && sort.key && sort.dir) { const c = columns.find((x) => x.key === sort.key); if (c) { const m = sort.dir === 'desc' ? -1 : 1; out = out.map((r, i) => [r, i]).sort((x, y) => (c.compare ? c.compare(valueOf(c, x[0]), valueOf(c, y[0])) : compareValues(valueOf(c, x[0]), valueOf(c, y[0]))) * m || x[1] - y[1]).map((x) => x[0]); } }
  const total = out.length; const pageCount = Math.max(1, Math.ceil(total / pageSize)); const p = Math.min(Math.max(1, page), pageCount);
  return { rows: out.slice((p - 1) * pageSize, p * pageSize), filtered: out, total, pageCount, page: p };
}

function useControlled(prop, initial, onChange) {
  const [inner, setInner] = React.useState(initial); const v = prop !== undefined ? prop : inner;
  return [v, (x) => { if (prop === undefined) setInner(x); onChange && onChange(x); }];
}

export const DataTable = fwd(function DataTable(props) {
  const S = useStrings();
  const { columns, rows = [], rowKey = 'id', caption, loading, error, onRetry, emptyTitle = S.noData, emptyBody, noResultsTitle = S.noMatchingRows,
    selectable, bulkActions, searchable = true, searchLabel = S.filterRows, pageSizes = [10, 25, 50], maxHeight, layout = 'auto', cardBreakpoint = 600,
    manual, totalRows, keyboardNavigation = true, toolbar, className } = props;
  const [sort, setSort] = useControlled(props.sort, props.defaultSort || null, props.onSortChange);
  const [query, setQuery] = useControlled(props.query, '', props.onQueryChange);
  const [filters, setFilters] = useControlled(props.filters, {}, props.onFiltersChange);
  const [page, setPage] = useControlled(props.page, 1, props.onPageChange);
  const [pageSize, setPageSize] = useControlled(props.pageSize, props.defaultPageSize || pageSizes[0], props.onPageSizeChange);
  const [hidden, setHidden] = useControlled(props.hiddenColumns, props.defaultHiddenColumns || [], props.onHiddenColumnsChange);
  const [selected, setSelected] = useControlled(props.selected, [], props.onSelectedChange);
  const id = React.useId(); const wrap = React.useRef(null); const wrapRef = useMergedRef(wrap, props.ref); const grid = React.useRef(null);
  const [narrow, setNarrow] = React.useState(false);
  React.useEffect(() => { if (layout !== 'auto' || typeof ResizeObserver === 'undefined' || !wrap.current) return; const ro = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < cardBreakpoint)); ro.observe(wrap.current); return () => ro.disconnect(); }, [layout, cardBreakpoint]);
  const cards = layout === 'cards' || (layout === 'auto' && narrow);
  const cols = columns.filter((c) => !hidden.includes(c.key));
  // Rows without a key fall back to their index in `rows`, the same on every page, filter and in bulkActions.
  const srcIndex = React.useMemo(() => new Map(rows.map((r, i) => [r, i])), [rows]);
  const keyOf = (r) => { const k = typeof rowKey === 'function' ? rowKey(r) : r[rowKey]; if (k != null) return k; warnKey(); return srcIndex.get(r); };
  const res = manual ? { rows, filtered: rows, total: totalRows ?? rows.length, pageCount: Math.max(1, Math.ceil((totalRows ?? rows.length) / pageSize)), page } : processRows(rows, columns, { sort, query, filters, page, pageSize });
  const filtering = !!(query && query.trim()) || Object.values(filters).some((v) => v != null && v !== '');
  const selSet = new Set(selected);
  const allKeys = res.filtered.map(keyOf); const onCount = allKeys.filter((k) => selSet.has(k)).length;
  const toggleRow = (k) => setSelected(selSet.has(k) ? selected.filter((x) => x !== k) : [...selected, k]);
  const toggleAll = () => setSelected(onCount === allKeys.length ? selected.filter((k) => !allKeys.includes(k)) : [...new Set([...selected, ...allKeys])]);
  const [status, setStatus] = React.useState('');
  const dirText = (c, d) => S.sortDirection(!!c.numeric, d === 'asc');
  const applySort = (next) => { setSort(next); setPage(1); const c = next && columns.find((x) => x.key === next.key);
    setStatus(c ? S.sortedBy(c.label, next.dir === 'asc') : S.sortRemoved); };
  const cycleSort = (c) => applySort(!sort || sort.key !== c.key ? { key: c.key, dir: c.numeric ? 'desc' : 'asc' } : sort.dir === (c.numeric ? 'desc' : 'asc') ? { key: c.key, dir: c.numeric ? 'asc' : 'desc' } : null);
  React.useEffect(() => { if (!loading && !error) setStatus(filtering ? S.rowsFound(res.total) : ''); }, [res.total, filtering, loading, error]);

  // Keyboard grid: active cell { r, c }, r = 0 is the header row.
  const [active, setActive] = React.useState({ r: 0, c: 0 }); const wantFocus = React.useRef(false);
  const nCols = cols.length + (selectable ? 1 : 0); const nRows = res.rows.length + 1;
  const act = { r: Math.min(active.r, nRows - 1), c: Math.min(active.c, nCols - 1) };
  React.useEffect(() => {
    if (!wantFocus.current || !grid.current) return; wantFocus.current = false;
    const cell = grid.current.querySelector(`[data-cell="${act.r}-${act.c}"]`); if (!cell) return;
    const inner = cell.querySelector(FOCUSABLE); (inner || cell).focus();
    // Keep the focused cell clear of the sticky header row (WCAG 2.4.11).
    const sc = cell.closest('.md-dt-scroll'); const th = grid.current.tHead;
    if (act.r > 0 && sc && th) { const d = cell.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientTop - th.offsetHeight; if (d < 0) sc.scrollTop += d; }
  });
  const move = (r, c) => { setActive({ r: Math.max(0, Math.min(nRows - 1, r)), c: Math.max(0, Math.min(nCols - 1, c)) }); wantFocus.current = true; };
  const onGridKey = (e) => {
    if (!keyboardNavigation) return;
    const t = e.target; if (t.matches('input[type=text], input:not([type]), select, textarea')) return;
    const { r, c } = act; const ctrl = e.ctrlKey || e.metaKey; const k = logicalKey(e); // RTL: ArrowLeft moves to the visual left
    const map = { ArrowRight: [r, c + 1], ArrowLeft: [r, c - 1], ArrowDown: [r + 1, c], ArrowUp: [r - 1, c], Home: ctrl ? [0, 0] : [r, 0], End: ctrl ? [nRows - 1, nCols - 1] : [r, nCols - 1], PageDown: [r + 5, c], PageUp: [r - 5, c] };
    if (map[k]) { e.preventDefault(); move(...map[k]); }
  };
  const cellProps = (r, c) => keyboardNavigation ? {
    'data-cell': `${r}-${c}`, tabIndex: r === act.r && c === act.c ? 0 : -1,
    onFocus: (e) => { if (act.r !== r || act.c !== c) setActive({ r, c }); if (e.target === e.currentTarget) { const inner = e.currentTarget.querySelector(FOCUSABLE); if (inner) inner.focus(); } },
  } : {};
  // Controls inside cells are not separate tab stops: the grid has one tab stop (APG).
  React.useEffect(() => { if (!keyboardNavigation || !grid.current) return; grid.current.querySelectorAll('[data-cell] ' + FOCUSABLE.split(', ').join(', [data-cell] ')).forEach((el) => { const cell = el.closest('[data-cell]'); el.tabIndex = cell && cell.getAttribute('tabindex') === '0' ? 0 : -1; if (cell && cell.getAttribute('tabindex') === '0') cell.tabIndex = -1; }); });
  // Buttons that remove themselves ("Clear selection", "Clear filters") hand focus to the next sensible control (WCAG 2.4.3).
  const refocus = React.useRef(null);
  React.useEffect(() => { const sel = refocus.current; if (!sel || !wrap.current) return; refocus.current = null; const el = wrap.current.querySelector(sel); if (el) el.focus(); });

  const indet = (el) => { if (el) el.indeterminate = onCount > 0 && onCount < allKeys.length; };
  const selectCol = (r, k, labelText) => h(r === 0 ? 'th' : 'td', { key: '__sel', scope: r === 0 ? 'col' : undefined, className: 'md-dt-sel', ...cellProps(r, 0) },
    // The label makes a 44px touch target around the 20px box.
    h('label', { className: 'md-dt-hit' }, h('input', { type: 'checkbox', className: 'md-check-box', 'aria-label': labelText, checked: r === 0 ? onCount > 0 && onCount === allKeys.length : selSet.has(k),
      ref: r === 0 ? indet : undefined, onChange: () => (r === 0 ? toggleAll() : toggleRow(k)) })));
  const ariaSort = (c) => (sort && sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : c.sortable ? 'none' : undefined);
  const from = res.total ? (res.page - 1) * pageSize + 1 : 0; const to = Math.min(res.page * pageSize, res.total);
  const paged = !loading && !error && res.rows.length > 0 && res.rows.length < res.total; // APG: rows not all in the DOM
  const head = h('thead', null, h('tr', { 'aria-rowindex': paged ? 1 : undefined },
    selectable ? selectCol(0, null, S.selectAllRows) : null,
    cols.map((c, ci) => h('th', { key: c.key, scope: 'col', 'aria-sort': ariaSort(c), className: cx(c.numeric && 'is-num'), style: c.width ? { width: c.width } : undefined, ...cellProps(0, ci + (selectable ? 1 : 0)) },
      c.sortable ? h('button', { type: 'button', className: 'md-dt-sort', onClick: () => cycleSort(c) }, c.label,
        h(Icon, { name: sort && sort.key === c.key ? (sort.dir === 'asc' ? 'arrow-up' : 'arrow-down') : 'arrow-up-down', size: 'sm', className: cx('md-dt-sort-icon', !(sort && sort.key === c.key) && 'is-idle') })) : c.label))));
  const span = nCols;
  let body;
  if (loading) body = Array.from({ length: Math.min(pageSize, props.loadingRows || 5) }, (_, i) => h('tr', { key: 'sk' + i, 'aria-hidden': true }, Array.from({ length: span }, (_, j) => h('td', { key: j }, h(Skeleton, { height: 14, width: j === 0 && selectable ? 20 : '70%' })))));
  else if (error) body = h('tr', null, h('td', { colSpan: span, className: 'md-dt-state' }, h('div', { className: 'md-dt-msg', role: 'alert' }, h(Icon, { name: 'alert' }), h('span', null, typeof error === 'string' || React.isValidElement(error) ? error : S.loadError), onRetry ? h(Button, { size: 'sm', onClick: onRetry, icon: 'refresh-cw' }, S.tryAgain) : null)));
  else if (!res.rows.length) body = h('tr', null, h('td', { colSpan: span, className: 'md-dt-state' }, h('div', { className: 'md-dt-msg' },
    h('strong', null, filtering ? noResultsTitle : emptyTitle), !filtering && emptyBody ? h('span', null, emptyBody) : null,
    filtering ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setQuery(''); setFilters({}); setPage(1); refocus.current = '.md-dt-search input, .md-dt-filter select'; } }, S.clearFilters) : null)));
  else body = res.rows.map((row, ri) => { const k = keyOf(row); const r = ri + 1;
    return h('tr', { key: k, 'aria-rowindex': paged ? from + ri + 1 : undefined, 'aria-selected': selectable ? selSet.has(k) : undefined, className: cx(selSet.has(k) && 'is-sel') },
      selectable ? selectCol(r, k, S.selectRow(props.rowLabel ? props.rowLabel(row) : r)) : null,
      cols.map((c, ci) => h(ci === 0 && props.rowHeader !== false ? 'th' : 'td', { key: c.key, scope: ci === 0 && props.rowHeader !== false ? 'row' : undefined, className: cx(c.numeric && 'is-num', ci === 0 && 'md-dt-rowhead'), ...cellProps(r, ci + (selectable ? 1 : 0)) }, c.render ? c.render(row) : valueOf(c, row)))); });

  const cardList = () => loading ? h('ul', { id: id + '-t', className: 'md-dt-cards', 'aria-busy': true }, Array.from({ length: 3 }, (_, i) => h('li', { key: i, className: 'md-dt-card', 'aria-hidden': true }, h(Skeleton, { height: 16, width: '60%' }), h(Skeleton, { height: 14, width: '80%' }))))
    : error || !res.rows.length ? h('table', { className: 'md-table md-dt-table' }, h('tbody', null, body))
    : h('ul', { id: id + '-t', className: 'md-dt-cards', 'aria-label': caption }, res.rows.map((row, ri) => { const k = keyOf(row); const [first, ...rest] = cols;
      return h('li', { key: k, className: cx('md-dt-card', selSet.has(k) && 'is-sel') },
        h('div', { className: 'md-dt-card-head' }, selectable ? h('label', { className: 'md-dt-hit' }, h('input', { type: 'checkbox', className: 'md-check-box', 'aria-label': `Select ${props.rowLabel ? props.rowLabel(row) : 'row ' + (ri + 1)}`, checked: selSet.has(k), onChange: () => toggleRow(k) })) : null,
          h('span', { className: 'md-dt-card-title' }, first.render ? first.render(row) : valueOf(first, row))),
        h('dl', { className: 'md-dt-card-fields' }, rest.map((c) => h('div', { key: c.key, className: 'md-dt-card-field' }, h('dt', null, c.label), h('dd', { className: c.numeric ? 'is-num' : undefined }, c.render ? c.render(row) : valueOf(c, row))))));
    }));

  const filterCols = columns.filter((c) => c.filter === 'select');
  const optionsFor = (c) => c.filterOptions || [...new Set(rows.map((r) => textOf(c, r)).filter(Boolean))].sort(compareValues).map((v) => ({ value: v, label: v }));
  // Card layout has no header row, so sorting and select-all move to a bar above the cards (WCAG 1.4.10: no loss of function).
  const sortCols = cols.filter((c) => c.sortable);
  const cardBar = cards && !loading && !error && res.total > 0 && (selectable || sortCols.length) ? h('div', { className: 'md-dt-cardbar' },
    selectable ? h('label', { className: 'md-check' }, h('input', { type: 'checkbox', className: 'md-check-box md-dt-selall', checked: onCount > 0 && onCount === allKeys.length, ref: indet, onChange: toggleAll }),
      h('span', { className: 'md-check-text' }, h('span', null, S.selectAll(allKeys.length)))) : null,
    sortCols.length ? h('label', { className: 'md-dt-size md-dt-sortby' }, h('span', null, S.sortBy), h('span', { className: 'md-select' },
      h('select', { className: 'md-input', value: sort && sort.dir ? `${sort.key}:${sort.dir}` : '', onChange: (e) => { const [key, dir] = e.target.value.split(':'); applySort(key ? { key, dir } : null); } },
        h('option', { value: '' }, S.originalOrder), sortCols.flatMap((c) => (c.numeric ? ['desc', 'asc'] : ['asc', 'desc']).map((d) => h('option', { key: c.key + d, value: `${c.key}:${d}` }, `${c.label}, ${dirText(c, d)}`)))),
      h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-select-chev' }))) : null) : null;
  // id, style, data-* and aria-* reach the root (DataTable's own on* props are callbacks, not DOM events).
  return h('div', { ...domProps(props), ref: wrapRef, className: cx('md-dt', cards && 'is-cards', className) },
    h('div', { className: 'md-dt-toolbar' },
      searchable ? h('div', { className: 'md-dt-search' }, h(Icon, { name: 'search', size: 'sm' }), h('input', { type: 'search', className: 'md-input', 'aria-label': searchLabel, placeholder: searchLabel, 'aria-controls': id + '-t', value: query, onChange: (e) => { setQuery(e.target.value); setPage(1); } })) : null,
      filterCols.map((c) => h('div', { key: c.key, className: 'md-select md-dt-filter' }, h('select', { className: 'md-input', 'aria-label': S.filterBy(c.label), value: filters[c.key] ?? '', onChange: (e) => { setFilters({ ...filters, [c.key]: e.target.value }); setPage(1); } },
        h('option', { value: '' }, S.allValues(c.label)), optionsFor(c).map((o) => h('option', { key: o.value, value: o.value }, o.label))), h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-select-chev' }))),
      h('div', { className: 'md-dt-tools' }, toolbar || null,
        columns.some((c) => c.hideable !== false) ? h(Popover, { label: S.columns, icon: 'columns-3', align: 'end' }, h('fieldset', { className: 'md-fieldset md-dt-cols' }, h('legend', { className: 'md-field-label' }, S.showColumns),
          columns.filter((c) => c.hideable !== false).map((c) => h('label', { key: c.key, className: 'md-check' }, h('input', { type: 'checkbox', className: 'md-check-box', checked: !hidden.includes(c.key), disabled: !hidden.includes(c.key) && cols.length === 1,
            onChange: () => setHidden(hidden.includes(c.key) ? hidden.filter((x) => x !== c.key) : [...hidden, c.key]) }), h('span', { className: 'md-check-text' }, h('span', null, c.label)))))) : null)),
    selectable && selected.length ? h('div', { className: 'md-dt-bulk', role: 'region', 'aria-label': S.selection }, h('span', null, S.selected(selected.length)), bulkActions ? bulkActions(rows.filter((r) => selSet.has(keyOf(r)))) : null,
      h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setSelected([]); refocus.current = '.md-dt-selall, .md-dt-table thead input, .md-dt-cards input, [data-cell][tabindex="0"]'; } }, S.clearSelection)) : null,
    cardBar, cards ? cardList() : h('div', { className: 'md-dt-scroll', tabIndex: keyboardNavigation ? -1 : 0, // grid mode: the cells are the tab stop (Firefox would make the scroller one too)
       role: keyboardNavigation ? undefined : 'region', 'aria-label': keyboardNavigation ? undefined : caption, style: maxHeight ? { maxHeight } : undefined },
      h('table', { ref: grid, id: id + '-t', role: keyboardNavigation ? 'grid' : undefined, 'aria-rowcount': paged ? res.total + 1 : undefined, 'aria-label': caption, 'aria-busy': loading || undefined, 'aria-multiselectable': keyboardNavigation && selectable ? true : undefined,
        className: 'md-table md-dt-table', onKeyDown: onGridKey }, caption ? h('caption', { className: 'md-visually-hidden' }, caption) : null, head, h('tbody', null, body))),
    !loading && !error && res.total > 0 ? h('div', { className: 'md-dt-foot' },
      h('span', { className: 'md-dt-count' }, S.range(from, to, res.total)),
      pageSizes.length > 1 ? h('label', { className: 'md-dt-size' }, h('span', null, S.rowsPerPage), h('span', { className: 'md-select' }, h('select', { className: 'md-input', value: pageSize, onChange: (e) => { setPageSize(Number(e.target.value)); setPage(1); } }, pageSizes.map((n) => h('option', { key: n, value: n }, n))), h(Icon, { name: 'chevron-down', size: 'sm', className: 'md-select-chev' }))) : null,
      res.pageCount > 1 ? h(Pagination, { page: res.page, pageCount: res.pageCount, onChange: setPage, label: S.pages(caption || S.table) }) : null) : null,
    h('div', { className: 'md-visually-hidden', role: 'status', 'aria-live': 'polite' }, loading ? S.loadingRows : status));
});
