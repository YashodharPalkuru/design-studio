// 0.6.0: masks, dates (IST), forms, toast types, command scoring, tree, data table, motion. Server render + pure logic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup as r } from 'react-dom/server';
import * as M from '../src/monodot.js';
import * as F from '../src/forms.js';
import * as D from '../src/dates.js';
import * as C from '../src/command.js';
import * as T from '../src/tree.js';
import * as DT from '../src/datatable.js';
import * as MO from '../src/motion.js';
const h = React.createElement;

test('maskAmountIN: Indian grouping, one dot, 2 decimals, no leading zeros', () => {
  assert.deepEqual(F.maskAmountIN('100000'), { display: '1,00,000', value: '100000' });
  assert.deepEqual(F.maskAmountIN('₹ 1,23,45,678.999'), { display: '1,23,45,678.99', value: '12345678.99' });
  assert.deepEqual(F.maskAmountIN('0005.5.5'), { display: '5.55', value: '5.55' });
  assert.deepEqual(F.maskAmountIN('.5'), { display: '0.5', value: '0.5' });
  assert.deepEqual(F.maskAmountIN('12.5', { decimals: 0 }), { display: '12', value: '12' });
  assert.deepEqual(F.maskAmountIN(''), { display: '', value: '' });
});
test('maskPhoneIN: strips +91 / 0, 5+5 display, validation', () => {
  assert.deepEqual(F.maskPhoneIN('+91 98765-43210'), { display: '98765 43210', value: '9876543210' });
  assert.deepEqual(F.maskPhoneIN('09876543210'), { display: '98765 43210', value: '9876543210' });
  assert.deepEqual(F.maskPhoneIN('98765'), { display: '98765', value: '98765' });
  assert.equal(F.isMobileIN('9876543210'), true); assert.equal(F.isMobileIN('5876543210'), false); assert.equal(F.isMobileIN('987654321'), false);
});

test('todayIST is the India date whatever the machine zone', () => {
  assert.equal(D.todayIST(Date.UTC(2026, 11, 10, 18, 29)), '2026-12-10'); // 23:59 IST
  assert.equal(D.todayIST(Date.UTC(2026, 11, 10, 18, 30)), '2026-12-11'); // 00:00 IST
});
test('date maths: months clamp, leap years, FY, grid starts Sunday', () => {
  assert.equal(D.addMonths('2027-01-31', 1), '2027-02-28'); assert.equal(D.addMonths('2028-01-31', 1), '2028-02-29');
  assert.equal(D.addDays('2026-12-31', 1), '2027-01-01');
  assert.deepEqual(D.financialYear('2027-03-31'), { start: '2026-04-01', end: '2027-03-31', label: 'FY 2026-27' });
  const g = D.monthGrid('2026-12-10'); assert.equal(g.length, 6); assert.equal(g[0][0].date, '2026-11-29'); assert.equal(g[0][2].date, '2026-12-01');
  assert.equal(D.monthGrid('2026-12-10', 1)[0][0].date, '2026-11-30');
});
test('parseDateInput: day first, rejects impossible dates', () => {
  assert.equal(D.parseDateInput('31/03/2027'), '2027-03-31'); assert.equal(D.parseDateInput('1-4-27'), '2027-04-01'); assert.equal(D.parseDateInput('2027-03-31'), '2027-03-31');
  assert.equal(D.parseDateInput('29/02/2027'), null); assert.equal(D.parseDateInput('12/31/2027'), null); assert.equal(D.parseDateInput('tomorrow'), null);
});
test('formatDate in English and Hindi', () => {
  assert.equal(D.formatDate('2026-12-10'), '10 Dec 2026');
  assert.equal(D.formatDate('2026-12-10', { style: 'numeric' }), '10/12/2026');
  assert.equal(D.formatDate('2026-12-10', { style: 'long', locale: 'hi' }), 'गुरुवार, 10 दिसंबर 2026');
  assert.equal(D.formatDateRange('2026-12-01', '2026-12-10', { locale: 'en' }), '1 Dec 2026 – 10 Dec 2026');
});
test('range presets include financial years', () => {
  const p = Object.fromEntries(D.rangePresets('2026-12-10').map((x) => [x.id, [x.start, x.end]]));
  assert.deepEqual(p.last7, ['2026-12-04', '2026-12-10']); assert.deepEqual(p.lastMonth, ['2026-11-01', '2026-11-30']);
  assert.deepEqual(p.thisFY, ['2026-04-01', '2026-12-10']); assert.deepEqual(p.lastFY, ['2025-04-01', '2026-03-31']);
  assert.match(D.rangePresets('2026-12-10', 'hi')[2].label, /पिछले 7 दिन/);
});
test('Calendar renders an APG grid with one tab stop, today and selection', () => {
  const s = r(h(D.Calendar, { value: '2026-12-15', today: '2026-12-10' }));
  assert.match(s, /role="grid"/); assert.equal((s.match(/tabindex="0"/g) || []).length, 1);
  assert.match(s, /data-date="2026-12-15" tabindex="0"/); assert.match(s, /aria-current="date"/); assert.match(s, /aria-selected="true"/);
  assert.match(s, /aria-label="Tuesday, 15 December 2026"/);
  const hi = r(h(D.Calendar, { value: '2026-12-15', today: '2026-12-10', locale: 'hi' }));
  assert.match(hi, /lang="hi"/); assert.match(hi, /दिसंबर 2026/); assert.match(hi, /पिछला महीना/);
  const range = r(h(D.Calendar, { range: true, value: { start: '2026-12-08', end: '2026-12-11' }, today: '2026-12-10' }));
  assert.equal((range.match(/aria-selected="true"/g) || []).length, 4); assert.match(range, /aria-multiselectable="true"/);
  const min = r(h(D.Calendar, { value: '2026-12-15', min: '2026-12-12', today: '2026-12-10' }));
  assert.match(min, /data-date="2026-12-11"[^>]*aria-disabled="true"/);
});
test('DatePicker / DateRangePicker server render: labelled inputs, format hint', () => {
  const s = r(h(D.DatePicker, { label: 'Date of birth', value: '1990-05-21' }));
  assert.match(s, /<label class="md-field-label" for="[^"]+">Date of birth<\/label>/); assert.match(s, /value="21\/05\/1990"/); assert.match(s, /DD\/MM\/YYYY/); assert.match(s, /aria-haspopup="dialog"/);
  const rg = r(h(D.DateRangePicker, { label: 'Statement period', value: { start: '2026-04-01', end: '2026-12-10' }, locale: 'hi' }));
  assert.match(rg, /<legend/); assert.match(rg, /aria-label="शुरू की तारीख़"/); assert.match(rg, /value="10\/12\/2026"/);
});

test('Field wires label, hint, error and optional to the child', () => {
  const s = r(h(F.Field, { label: 'PAN', hint: 'As on your card', error: 'Enter your PAN', optional: true, id: 'pan' }, h('input', { className: 'md-input' })));
  assert.match(s, /<label class="md-field-label" for="pan">PAN<span class="md-field-optional"> \(optional\)<\/span><\/label>/);
  assert.match(s, /<input class="md-input" id="pan" aria-describedby="pan-error pan-hint" aria-invalid="true"\/>/);
  assert.match(s, /Error: <\/span>Enter your PAN/);
});
test('ErrorSummary links to fields; AmountInput and PhoneInput format', () => {
  const s = r(h(F.ErrorSummary, { errors: [{ id: 'amt', message: 'Enter an amount' }] }));
  assert.match(s, /role="alert"/); assert.match(s, /href="#amt"/); assert.match(s, /There is a problem/);
  assert.equal(r(h(F.ErrorSummary, { errors: [] })), '');
  const a = r(h(F.AmountInput, { label: 'Amount', value: '1234567.5' })); assert.match(a, /value="12,34,567.5"/); assert.match(a, /inputMode="decimal"/); assert.match(a, /aria-label="Amount, in rupees"/);
  const p = r(h(F.PhoneInput, { label: 'Mobile', value: '9876543210' })); assert.match(p, /value="98765 43210"/); assert.match(p, /type="tel"/); assert.match(p, /\+91/);
});
test('Form + useForm: no summary before submit, fields get ids and values', () => {
  function Demo() { const f = F.useForm({ initialValues: { name: '' }, validate: (v) => ({ name: !v.name && 'Enter your name' }), idPrefix: 'x' });
    return h(F.Form, { form: f }, h(M.Input, { label: 'Name', ...f.field('name') })); }
  const s = r(h(Demo)); assert.match(s, /<form novalidate="" class="md-form">/); assert.doesNotMatch(s, /There is a problem/); assert.match(s, /id="x-name"/);
});

test('Toast API shape and server render without a portal', () => {
  let api; function Grab() { api = M.useToast(); return null; }
  r(h(M.ToastProvider, null, h(Grab)));
  for (const k of ['snackbar', 'dismiss', 'update', 'clear', 'promise']) assert.equal(typeof api[k], 'function', k);
  assert.throws(() => r(h(Grab)), /needs <ToastProvider>/);
});

test('Command scoring: prefix beats word start beats substring beats fuzzy', () => {
  const s = (label, q, kw) => C.scoreCommand({ label, keywords: kw }, q);
  assert.ok(s('Settings', 'set') > s('Reset settings', 'set')); assert.ok(s('Reset settings', 'set') > s('Upset', 'set'));
  assert.ok(s('Upset', 'set') > s('Invoices', 'x', ['bills'])); assert.ok(s('New invoice', 'nwi') > 0); assert.equal(s('Logout', 'zz'), 0);
  assert.ok(s('Payments', 'bill', ['bill']) > 0);
  assert.equal(C.formatShortcut('mod+k', true), '⌘K'); assert.equal(C.formatShortcut('mod+shift+p', false), 'Ctrl+Shift+P');
  assert.equal(C.matchShortcut({ key: 'k', metaKey: false, ctrlKey: true, altKey: false, shiftKey: false }, 'mod+k', false), true);
  assert.equal(C.matchShortcut({ key: 'k', metaKey: true, ctrlKey: false, altKey: false, shiftKey: false }, 'mod+k', false), false);
  assert.equal(C.matchShortcut({ key: 'k', isComposing: true, ctrlKey: true }, 'mod+k', false), false);
});
test('CommandPalette renders a closed dialog; CommandButton shows the shortcut', () => {
  assert.match(r(h(C.CommandPalette, { commands: [{ label: 'Home' }] })), /^<dialog class="md-dialog md-cmd" aria-label="Command palette"><\/dialog>$/);
  assert.match(r(h(C.CommandButton, {})), /aria-keyshortcuts="Control\+K"/);
});

const tree = [{ id: 'src', label: 'src', children: [{ id: 'a', label: 'app.js' }, { id: 'lib', label: 'lib', children: [{ id: 'u', label: 'util.js' }] }] }, { id: 'r', label: 'README.md' }];
test('TreeView: APG roles, levels, one tab stop, expanded state', () => {
  const s = r(h(T.TreeView, { items: tree, label: 'Files', defaultExpanded: ['src'] }));
  assert.match(s, /role="tree" aria-label="Files"/); assert.equal((s.match(/role="treeitem"/g) || []).length, 4);
  assert.match(s, /data-id="src" tabindex="0" aria-level="1" aria-setsize="2" aria-posinset="1" aria-expanded="true"/);
  assert.match(s, /data-id="lib" tabindex="-1" aria-level="2"[^>]*aria-expanded="false"/); assert.match(s, /role="group"/);
  assert.deepEqual(T.visibleNodes(tree, new Set(['src', 'lib'])).map((v) => v.n.id), ['src', 'a', 'lib', 'u', 'r']);
});

const cols = [{ key: 'name', label: 'Name', sortable: true }, { key: 'city', label: 'City', filter: 'select', sortable: true }, { key: 'amt', label: 'Amount', numeric: true, sortable: true }];
const rows = [{ id: 1, name: 'Item 10', city: 'Pune', amt: 500 }, { id: 2, name: 'Item 2', city: 'Delhi', amt: 1500 }, { id: 3, name: 'item 1', city: 'Pune', amt: null }, { id: 4, name: 'Zed', city: 'Delhi', amt: 20 }];
test('processRows: numeric collation, nulls last, stable, filters, pages', () => {
  assert.deepEqual(DT.processRows(rows, cols, { sort: { key: 'name', dir: 'asc' } }).rows.map((x) => x.id), [3, 2, 1, 4]);
  assert.deepEqual(DT.processRows(rows, cols, { sort: { key: 'amt', dir: 'asc' } }).rows.map((x) => x.id), [4, 1, 2, 3]);
  assert.deepEqual(DT.processRows(rows, cols, { query: 'pune' }).rows.map((x) => x.id), [1, 3]);
  assert.deepEqual(DT.processRows(rows, cols, { filters: { city: 'Delhi' } }).rows.map((x) => x.id), [2, 4]);
  const p = DT.processRows(rows, cols, { page: 9, pageSize: 3 }); assert.equal(p.page, 2); assert.equal(p.pageCount, 2); assert.deepEqual(p.rows.map((x) => x.id), [4]);
});
test('DataTable server render: grid, aria-sort, select all, states', () => {
  const s = r(h(DT.DataTable, { caption: 'Payments', columns: cols, rows, selectable: true, defaultSort: { key: 'amt', dir: 'desc' } }));
  assert.match(s, /role="grid" aria-label="Payments"/); assert.match(s, /aria-sort="descending"/); assert.match(s, /aria-sort="none"/);
  assert.match(s, /aria-label="Select all rows"/); assert.match(s, /scope="row"/); assert.match(s, /1–4 of 4/);
  assert.match(s, /aria-label="Filter by City"/); assert.match(s, /<option value="Delhi">Delhi<\/option>/);
  assert.match(r(h(DT.DataTable, { caption: 'P', columns: cols, rows: [], emptyTitle: 'No payments yet' })), /No payments yet/);
  assert.match(r(h(DT.DataTable, { caption: 'P', columns: cols, rows, error: 'Server is down', onRetry: () => {} })), /role="alert"[^]*Server is down[^]*Try again/);
  const l = r(h(DT.DataTable, { caption: 'P', columns: cols, rows, loading: true })); assert.match(l, /aria-busy="true"/); assert.match(l, /md-skeleton/);
  const c = r(h(DT.DataTable, { caption: 'P', columns: cols, rows, layout: 'cards' })); assert.match(c, /md-dt-cards/); assert.match(c, /<dt>City<\/dt>/);
  assert.doesNotMatch(r(h(DT.DataTable, { caption: 'P', columns: cols, rows, keyboardNavigation: false })), /role="grid"/);
});

test('Motion: page transition and loading region render; reduced-motion hook is false on the server', () => {
  let rm; function G() { rm = MO.usePrefersReducedMotion(); return null; } r(h(G)); assert.equal(rm, false);
  assert.equal(r(h(MO.PageTransition, { transitionKey: '/a' }, 'x')), '<main class="md-page">x</main>');
  assert.match(r(h(MO.LoadingRegion, { loading: true, label: 'payments' }, 'x')), /aria-busy="true"[^]*Loading payments/);
  assert.match(r(h(MO.LoadingRegion, { loading: false }, 'Done')), /Done/);
  assert.equal((r(h(MO.SkeletonText, { lines: 3 })).match(/md-skeleton/g) || []).length, 3);
});

/* ---- Audit round 1 (core components) ---- */
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../src/monodot.css', import.meta.url), 'utf8');

test('S5/D10: one Field: forms re-exports the core Field; core Input renders label, hint, error, control', () => {
  assert.equal(F.Field, M.Field);
  const s = r(h(M.Input, { id: 'n', label: 'Name', hint: 'As on PAN', error: 'Enter your name' }));
  assert.match(s, /md-field-label[^]*id="n-hint"[^]*id="n-error" class="md-field-error"[^]*Error: [^]*<input[^>]*aria-describedby="n-error n-hint"/);
  assert.match(s, /As on PAN/); // the hint stays while the error shows
  assert.doesNotMatch(s, /is-error/);
});

test('D11: StringsProvider overrides built-in strings; defaults are English', () => {
  assert.equal(M.defaultStrings.dismiss, 'Dismiss');
  const s = r(h(M.StringsProvider, { strings: { back: 'वापस', live: 'लाइव', remove: (l) => l + ' हटाएं', inRupees: (l) => l + ', रुपये में' } },
    h(M.TopBar, { title: 'T', onBack() {} }), h(M.Card, { label: 'L', value: '1', live: true }), h(M.Chip, { label: 'Pune', onRemove() {} }), h(F.AmountInput, { label: 'Amount' })));
  assert.match(s, /aria-label="वापस"/); assert.match(s, /aria-label="लाइव"/); assert.match(s, /aria-label="Pune हटाएं"/); assert.match(s, /aria-label="Amount, रुपये में"/);
  // nested providers change only the keys they name
  const n = r(h(M.StringsProvider, { strings: { back: 'A' } }, h(M.StringsProvider, { strings: { live: 'B' } }, h(M.TopBar, { title: 'T', onBack() {} }), h(M.Card, { live: true }))));
  assert.match(n, /aria-label="A"/); assert.match(n, /aria-label="B"/);
});

test('D32/D33/A23/A24: Table empty copy and no region until it scrolls; Avatar without a name is hidden; heading levels', () => {
  const t = r(h(M.Table, { caption: 'P', columns: [{ key: 'a', label: 'A' }], rows: [] }));
  assert.match(t, /No data yet/); assert.doesNotMatch(t, /role="region"/); assert.doesNotMatch(t, /tabindex/i);
  assert.match(r(h(M.Avatar, {})), /aria-hidden="true"/); assert.doesNotMatch(r(h(M.Avatar, {})), /role="img"/);
  assert.match(r(h(M.Accordion, { headingLevel: 2, items: [{ id: 'a', title: 'T', content: 'c' }] })), /<h2 class="md-acc-head"/);
  assert.match(r(h(M.EmptyState, { title: 'x' })), /<h2/); assert.match(r(h(M.EmptyState, { title: 'x', headingLevel: 4 })), /<h4/);
});

test('A3/A20/A33: Pagination ends are aria-disabled; Slider aria-valuetext; Menu has no dangling aria-controls', () => {
  const p = r(h(M.Pagination, { pageCount: 5, defaultPage: 1 }));
  assert.match(p, /aria-disabled="true"[^>]*aria-label="Previous page"|aria-label="Previous page"[^>]*aria-disabled="true"/); assert.doesNotMatch(p, / disabled=""/);
  assert.match(r(h(M.Slider, { label: 'B', defaultValue: 5, format: (v) => v + ' km' })), /aria-valuetext="5 km"/);
  assert.doesNotMatch(r(h(M.Menu, { label: 'More', items: [{ label: 'A' }] })), /aria-controls/);
});

test('D30: AmountInput and PhoneInput render on the server without the useLayoutEffect warning', () => {
  const errs = []; const orig = console.error; console.error = (...a) => errs.push(a.join(' '));
  try { r(h(F.AmountInput, { label: 'A', value: '100' })); r(h(F.PhoneInput, { label: 'P' })); r(h(M.Card, { value: '1' })); } finally { console.error = orig; }
  assert.deepEqual(errs.filter((e) => /useLayoutEffect/.test(e)), []);
});

test('iOS Dynamic Type opt-in rule exists inside the iOS-only @supports block', () => {
  assert.match(css, /@supports \(font: -apple-system-body\) and \(-webkit-touch-callout: none\) \{\s*html\.md-dynamic-type \{ font: -apple-system-body; font-family: var\(--font-sans\); line-height: var\(--type-body-line-height\); \}/);
});

test('S20/S10: no undefined --danger-* tokens; card value fallbacks match the tokens; skeleton uses its token', () => {
  // Status tokens (--danger-*, --success-* ...) are used only with a fallback, so brands without them still render.
  for (const m of css.matchAll(/var\(--(danger|success|warning|info)(-text|-soft)?(?=[,)])(.)/g)) assert.equal(m[3], ',', `var(--${m[1]}${m[2] || ''}) needs a fallback`);
  assert.match(css, /--component-card-value-tracking, -0\.02\)/); assert.match(css, /--component-card-value-tabular, 1\)/);
  assert.match(css, /\.md-skeleton \{[^}]*var\(--component-skeleton-bg\)/);
});
