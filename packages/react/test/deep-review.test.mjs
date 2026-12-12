// Regression tests for the December 2026 deep review: refs, extra props, server rendering, Textarea counter, Toggle forms,
// breakpoint names, Stack gap, Alert/Accordion/Dialog API names, danger Button. Browser behaviour is in e2e/deep-review.spec.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import * as M from '../src/monodot.js';
import * as Forms from '../src/forms.js';
import * as Dates from '../src/dates.js';
import * as Charts from '../src/charts.js';
import * as Cmd from '../src/command.js';
import * as Tree from '../src/tree.js';
import * as Motion from '../src/motion.js';
import * as DT from '../src/datatable.js';

const h = React.createElement;
const html = (el) => renderToString(el);
const FWD = Symbol.for('react.forward_ref');
const NO_DOM = ['StringsProvider', 'ToastProvider'];

test('every component forwards refs (React 18 drops ref without forwardRef)', () => {
  const mods = { M, Forms, Dates, Charts, Cmd, Tree, Motion, DT };
  const missing = [];
  for (const [mod, x] of Object.entries(mods)) for (const [name, C] of Object.entries(x)) {
    if (!/^[A-Z]/.test(name) || NO_DOM.includes(name) || typeof C === 'string' || (typeof C === 'object' && !C.$$typeof)) continue;
    if (!(C && C.$$typeof === FWD)) missing.push(`${mod}.${name}`);
  }
  assert.deepEqual(missing, []);
});

// One minimal render of each component, with extra props that must reach the DOM.
const opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
const CASES = {
  Icon: [M.Icon, { name: 'plus' }], Button: [M.Button, { children: 'Go' }], IconButton: [M.IconButton, { icon: 'x', label: 'Close' }],
  Field: [M.Field, { label: 'F', children: h('input') }], Input: [M.Input, { label: 'I' }], Textarea: [M.Textarea, { label: 'T' }], Select: [M.Select, { label: 'S', options: opts }],
  Checkbox: [M.Checkbox, { label: 'C' }], RadioGroup: [M.RadioGroup, { label: 'R', options: opts }], Toggle: [M.Toggle, { label: 'Wifi' }], Slider: [M.Slider, { label: 'Sl' }],
  SegmentedControl: [M.SegmentedControl, { label: 'Sc', options: opts }], Tabs: [M.Tabs, { label: 'T', tabs: [{ id: 'a', label: 'A', content: 'x' }] }],
  NavBar: [M.NavBar, { items: [{ id: 'h', icon: 'home', label: 'Home' }] }], TopBar: [M.TopBar, { title: 'T' }], Sidebar: [M.Sidebar, { items: [{ id: 'h', icon: 'home', label: 'Home' }] }],
  Card: [M.Card, { label: 'L', value: '1' }], List: [M.List, {}], ListItem: [M.ListItem, { title: 'Row' }], Badge: [M.Badge, { children: 'b' }], Avatar: [M.Avatar, { name: 'Y P' }],
  Table: [M.Table, { caption: 'T', columns: [{ key: 'a', label: 'A' }], rows: [] }], Progress: [M.Progress, { value: 2, label: 'P' }], Skeleton: [M.Skeleton, {}],
  EmptyState: [M.EmptyState, { title: 'E' }], Dialog: [M.Dialog, { open: false, title: 'D' }], Sheet: [M.Sheet, { open: false, title: 'S' }],
  Tooltip: [M.Tooltip, { content: 'tip', children: h('button', null, 'b') }], Menu: [M.Menu, { label: 'More', items: [] }],
  Container: [M.Container, {}], Grid: [M.Grid, {}], Col: [M.Col, {}], Stack: [M.Stack, {}], AppShell: [M.AppShell, { title: 'A', items: [{ id: 'h', icon: 'home', label: 'Home' }] }],
  Text: [M.Text, { children: 't' }], Link: [M.Link, { href: '/x', children: 'x' }], Divider: [M.Divider, {}], Chip: [M.Chip, { label: 'c' }], Alert: [M.Alert, { children: 'a' }],
  Accordion: [M.Accordion, { items: [{ id: 'a', title: 'A', content: 'x' }] }], Breadcrumb: [M.Breadcrumb, { items: [{ label: 'Home' }] }], Pagination: [M.Pagination, { pageCount: 3 }],
  Popover: [M.Popover, { label: 'P' }], Combobox: [M.Combobox, { label: 'C', options: opts }], FileUpload: [M.FileUpload, { label: 'F' }],
  SiteHeader: [M.SiteHeader, { links: [{ label: 'A', href: '/a' }] }], Timeline: [M.Timeline, { items: [{ title: 'T' }] }],
  ErrorSummary: [Forms.ErrorSummary, { errors: [{ id: 'a', message: 'm' }] }], Form: [Forms.Form, { form: { values: {}, summary: [], submitCount: 0 } }],
  AmountInput: [Forms.AmountInput, { label: 'A' }], PhoneInput: [Forms.PhoneInput, { label: 'P' }],
  Calendar: [Dates.Calendar, { today: '2026-12-11' }], DatePicker: [Dates.DatePicker, { label: 'D', today: '2026-12-11' }], DateRangePicker: [Dates.DateRangePicker, { label: 'R', today: '2026-12-11' }],
  LineChart: [Charts.LineChart, { title: 'L', data: [{ m: 'a', v: 1 }], x: 'm', series: [{ key: 'v', label: 'V' }] }], DonutChart: [Charts.DonutChart, { title: 'D', data: [{ label: 'a', value: 1 }] }],
  BarChart: [Charts.BarChart, { title: 'B', data: [{ m: 'a', v: 1 }], x: 'm', series: [{ key: 'v', label: 'V' }] }], Sparkline: [Charts.Sparkline, { data: [1, 2], label: 'S' }],
  CommandButton: [Cmd.CommandButton, {}], TreeView: [Tree.TreeView, { label: 'T', items: [{ id: 1, label: 'a' }] }],
  PageTransition: [Motion.PageTransition, { transitionKey: 1 }], LoadingRegion: [Motion.LoadingRegion, { loading: false }], SkeletonText: [Motion.SkeletonText, {}], SkeletonCard: [Motion.SkeletonCard, {}],
  DataTable: [DT.DataTable, { caption: 'T', columns: [{ key: 'a', label: 'A' }], rows: [{ id: 1, a: 'x' }] }],
};
// Closed dialogs (Dialog, Sheet) still render the <dialog>. CommandPalette renders nothing until opened.

test('id, data-*, aria-* and style reach the component (main element or root)', () => {
  const bad = [];
  for (const [name, [C, p]] of Object.entries(CASES)) {
    let out = '';
    try { out = html(h(C, { ...p, id: 'x-' + name, 'data-testid': 't-' + name, 'aria-roledescription': 'r-' + name, style: { outlineColor: 'red' } })); } catch (e) { bad.push(`${name}: ${e.message}`); continue; }
    // DateRangePicker: id is the base of its two input ids (like DatePicker's id goes to its input), so it is not on the fieldset.
    const miss = [name === 'DateRangePicker' ? 'id="x-DateRangePicker-s"' : `id="x-${name}"`, `data-testid="t-${name}"`, `aria-roledescription="r-${name}"`, 'outline-color:red'].filter((s) => !out.includes(s));
    if (miss.length) bad.push(`${name}: ${miss.join(', ')}`);
  }
  assert.deepEqual(bad, []);
});

test('Input, Select, Textarea, AmountInput, DatePicker keep the caller aria-describedby before their own', () => {
  for (const [C, p] of [[M.Input, {}], [M.Select, { options: opts }], [M.Textarea, {}], [Forms.AmountInput, {}], [Dates.DatePicker, { today: '2026-12-11' }], [M.Combobox, { options: opts }]]) {
    const out = html(h(C, { ...p, id: 'f', label: 'L', hint: 'H', 'aria-describedby': 'mine' }));
    assert.match(out, /aria-describedby="mine f-hint/, C.displayName);
  }
});

test('external links render the same on the server and the first client render (no hydration mismatch)', () => {
  for (const el of [h(M.Link, { href: 'https://github.com' }, 'gh'), h(M.Button, { href: 'https://github.com' }, 'gh'), h(M.IconButton, { href: 'https://github.com', icon: 'github', label: 'GitHub' })]) {
    const out = html(el); assert.match(out, /target="_blank"/); assert.match(out, /rel="noopener noreferrer"/); assert.match(out, /opens in a new tab/);
  }
  assert.doesNotMatch(html(h(M.Link, { href: '/about' }, 'a')), /target=/);
  assert.doesNotMatch(html(h(M.Link, { href: 'https://github.com', external: false }, 'a')), /target=/);
});

test('Textarea counter follows a controlled value (a reset shows 0)', () => {
  assert.match(html(h(M.Textarea, { label: 'B', maxLength: 100, value: '', onChange() {} })), />0\/100</);
  assert.match(html(h(M.Textarea, { label: 'B', maxLength: 100, value: 'hello', onChange() {} })), />5\/100</);
  assert.match(html(h(M.Textarea, { label: 'B', maxLength: 100, defaultValue: 'abc' })), />3\/100</);
});

test('Toggle: id and extra props on the switch; with name it adds a form value only when on', () => {
  const off = html(h(M.Toggle, { id: 'wifi', name: 'wifi', 'aria-describedby': 'd' }));
  assert.match(off, /<button[^>]*id="wifi"[^>]*aria-describedby="d"/); assert.match(off, /<input type="hidden" name="wifi" disabled="" value="on"\/>/);
  const on = html(h(M.Toggle, { label: 'W', name: 'wifi', value: 'yes', defaultChecked: true }));
  assert.match(on, /<input type="hidden" name="wifi" value="yes"\/>/);
  assert.doesNotMatch(html(h(M.Toggle, { label: 'W' })), /type="hidden"/);
});

test('Col md (905px+) is the breakpoint name; lg still works', () => {
  assert.match(html(h(M.Col, { span: 2, sm: 4, md: 6 })), /--s-lg:6/);
  assert.match(html(h(M.Col, { span: 2, sm: 4, lg: 9 })), /--s-lg:9/);
  assert.match(html(h(M.Col, { span: 2, sm: 5 })), /--s-lg:8/); // 7.5 rounds: a span must be a whole number
});

test('Stack gap outside the space scale falls back to step 4', () => {
  assert.match(html(h(M.Stack, { gap: 10 })), /gap:var\(--space-4\)/);
  assert.match(html(h(M.Stack, { gap: 0 })), /gap:var\(--space-0\)/);
});

test('API names: Alert neutral, Button danger, Accordion open, IconButton title', () => {
  assert.match(html(h(M.Alert, { variant: 'neutral' }, 'x')), /role="status"/);
  assert.match(html(h(M.Button, { variant: 'danger' }, 'Delete')), /class="md-btn md-btn-danger"/);
  assert.match(html(h(M.Button, { variant: 'success' }, 'Approve')), /class="md-btn md-btn-success"/);
  for (const v of ['success', 'warning', 'info', 'danger']) assert.match(html(h(M.Badge, { variant: v, dot: true }, v)), new RegExp(`md-badge md-badge-${v}`));
  const acc = html(h(M.Accordion, { open: ['b'], items: [{ id: 'a', title: 'A', content: 'x' }, { id: 'b', title: 'B', content: 'y' }] }));
  assert.equal((acc.match(/aria-expanded="true"/g) || []).length, 1);
  assert.match(html(h(M.IconButton, { icon: 'x', label: 'Close' })), /title="Close"/);
  assert.doesNotMatch(html(h(M.IconButton, { icon: 'x', label: 'Close', title: null })), /title=/);
  // Tooltip: no native title on the IconButton, and its text is not read twice (it equals the label).
  const tip = html(h(M.Tooltip, { content: 'Close' }, h(M.IconButton, { icon: 'x', label: 'Close' })));
  assert.doesNotMatch(tip, /<button[^>]*title=/); assert.doesNotMatch(tip, /<button[^>]*aria-describedby=/);
  const tip2 = html(h(M.Tooltip, { content: 'Saves a copy' }, h('button', { 'aria-describedby': 'own' }, 'Save')));
  assert.match(tip2, /aria-describedby="own [^"]+"/);
});
