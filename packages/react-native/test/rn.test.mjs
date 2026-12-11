import assert from 'node:assert/strict';
import * as React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import * as M from '../src/index.js';
import { announced } from 'react-native';
const h = React.createElement;
const render = (el, mode = 'dark', locale = 'en') => { let r; act(() => { r = TestRenderer.create(h(M.MonodotProvider, { mode, locale }, el)); }); return r; };
const find = (r, pred) => r.root.findAll((n) => typeof n.type === 'string' && pred(n.props));
const one = (r, pred) => { const x = find(r, pred); assert.equal(x.length, 1, `expected 1, got ${x.length}`); return x[0]; };
const flat = (s) => Object.assign({}, ...[].concat(s).flat(9).filter(Boolean));
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok  ', name); };

ok('every component renders in dark and light without throwing', () => {
  const cases = {
    Text: h(M.Text, { variant: 'title' }, 'Hi'), Icon: h(M.Icon, { name: 'home', label: 'Home' }), Button: h(M.Button, { variant: 'primary', icon: 'plus' }, 'Save'), IconButton: h(M.IconButton, { icon: 'plus', label: 'Add' }),
    Input: h(M.Input, { label: 'Name', error: 'Required' }), Toggle: h(M.Toggle, { label: 'Wi-Fi' }), Checkbox: h(M.Checkbox, { label: 'Agree', defaultValue: true }), RadioGroup: h(M.RadioGroup, { label: 'Plan', options: [{ value: 'a', label: 'A' }], defaultValue: 'a' }),
    SegmentedControl: h(M.SegmentedControl, { label: 'View', options: [{ value: 'd', label: 'Day' }, { value: 'w', label: 'Week' }] }), Card: h(M.Card, { label: 'Battery', value: '72%', live: true }),
    List: h(M.List, null, h(M.ListItem, { title: 'Row', onPress() {} })), Badge: h(M.Badge, { variant: 'accent' }, 'Live'), Chip: h(M.Chip, { label: 'Pune', onRemove() {}, onPress() {} }), Avatar: h(M.Avatar, { name: 'Yash P' }), Divider: h(M.Divider, { label: 'or' }),
    Alert: h(M.Alert, { variant: 'error', title: 'Failed' }, 'Retry'), Progress: h(M.Progress, { value: 40, label: 'Upload' }), Skeleton: h(M.Skeleton, {}), EmptyState: h(M.EmptyState, { title: 'Nothing here' }),
    Dialog: h(M.Dialog, { open: true, title: 'Delete?', onClose() {} }, 'Body'), Tabs: h(M.Tabs, { label: 'T', tabs: [{ id: 'a', label: 'One', content: h(M.Text, null, 'x') }] }), Link: h(M.Link, { href: 'https://example.com' }, 'Docs'),
  };
  for (const mode of ['dark', 'light']) for (const [k, el] of Object.entries(cases)) { try { render(el, mode); } catch (e) { throw new Error(`${k} (${mode}): ${e.message}`); } }
  assert.equal(Object.keys(cases).length, 22); // 23 exports: List and ListItem share a case
});
ok('Button: role, state, tokens, 44dp hit area on small', () => {
  const r = render(h(M.Button, { variant: 'primary', size: 'sm', loading: true }, 'Go'));
  const p = one(r, (x) => x.accessibilityRole === 'button'); assert.deepEqual(p.props.accessibilityState, { disabled: true, busy: true });
  assert.equal(flat(p.props.style).backgroundColor, '#d02a06'); assert.equal(flat(p.props.style).height, 36); assert.ok(p.props.hitSlop.top >= 4);
  const big = one(render(h(M.Button, { variant: 'primary' }, 'Go')), (x) => x.accessibilityRole === 'button'); assert.equal(flat(big.props.style).borderRadius, 999); assert.equal(flat(big.props.style).height, 48);
});
ok('Button disabled uses the opacity token', () => {
  const sec = one(render(h(M.Button, { disabled: true }, 'x')), (x) => x.accessibilityRole === 'button'); assert.equal(flat(sec.props.style).opacity, 0.4);
});
ok('Toggle ink-on (not red) in both modes, switch semantics', () => {
  for (const [mode, on] of [['dark', '#ffffff'], ['light', '#000000']]) { const s = one(render(h(M.Toggle, { label: 'T', defaultValue: true }), mode), (x) => x.accessibilityRole === 'switch'); assert.equal(flat(s.props.style).backgroundColor, on, mode); assert.equal(s.props.accessibilityState.checked, true); }
});
ok('Toggle press flips state and calls onChange', () => {
  let v; const r = render(h(M.Toggle, { label: 'T', onChange: (x) => (v = x) })); const s = one(r, (x) => x.accessibilityRole === 'switch'); act(() => s.props.onPress());
  assert.equal(v, true); assert.equal(one(r, (x) => x.accessibilityRole === 'switch').props.accessibilityState.checked, true);
});
ok('Input: label, hint/error wiring, error colour token', () => {
  const r = render(h(M.Input, { label: 'Name', error: 'Required' })); const i = one(r, (x) => x.accessibilityLabel === 'Name' && x.editable !== undefined);
  assert.equal(i.props.accessibilityHint, 'Required'); assert.equal(flat(i.props.style).borderColor, '#ff5438');
});
ok('Checkbox, Radio, Segmented, Tabs expose selection state', () => {
  assert.equal(one(render(h(M.Checkbox, { label: 'A', defaultValue: true })), (x) => x.accessibilityRole === 'checkbox').props.accessibilityState.checked, true);
  const rg = render(h(M.RadioGroup, { options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], defaultValue: 'a' })); act(() => one(rg, (x) => x.accessibilityLabel === 'B').props.onPress());
  assert.equal(one(rg, (x) => x.accessibilityLabel === 'B').props.accessibilityState.selected, true);
  const tb = render(h(M.Tabs, { tabs: [{ id: 'a', label: 'One', content: h(M.Text, null, 'first') }, { id: 'b', label: 'Two', content: h(M.Text, null, 'second') }] })); act(() => one(tb, (x) => x.accessibilityLabel === 'Two').props.onPress());
  assert.equal(one(tb, (x) => x.accessibilityLabel === 'Two').props.accessibilityState.selected, true); assert.ok(JSON.stringify(tb.toJSON()).includes('second'));
});
ok('Alert error is assertive; Dialog only renders when open; Progress value', () => {
  assert.equal(one(render(h(M.Alert, { variant: 'error', title: 'x' })), (x) => x.accessibilityRole === 'alert').props.accessibilityLiveRegion, 'assertive');
  assert.equal(find(render(h(M.Dialog, { open: false, title: 'x' })), (x) => x.accessibilityViewIsModal).length, 0);
  assert.equal(one(render(h(M.Progress, { value: 30 })), (x) => x.accessibilityRole === 'progressbar').props.accessibilityValue.now, 30);
});
ok('Text: label uppercases Latin; Indian locale drops uppercase and tracking', () => {
  const en = flat(one(render(h(M.Text, { variant: 'label' }, 'Save')), (x) => x.children !== undefined && x.style && flat(x.style).fontSize === 12).props.style);
  assert.equal(en.textTransform, 'uppercase'); assert.equal(en.fontFamily, 'SpaceMono-Regular');
  const hi = flat(one(render(h(M.Text, { variant: 'label' }, 'सहेजें'), 'dark', 'hi-IN'), (x) => x.style && flat(x.style).fontSize === 12).props.style);
  assert.equal(hi.textTransform, 'none'); assert.equal(hi.letterSpacing, 0); assert.equal(hi.fontFamily, 'Inter-Regular'); assert.equal(hi.lineHeight, 12 * 1.6);
});
ok('Icon draws SVG children from the Lucide subset at 1.5 stroke; labelled icons are exposed', () => {
  const s = one(render(h(M.Icon, { name: 'home', label: 'Home' })), (x) => x.viewBox === '0 0 24 24'); assert.equal(s.props.strokeWidth, 1.5); assert.equal(s.props.accessibilityLabel, 'Home');
  assert.ok(s.findAll((n) => n.type === 'Path').length > 0);
});
ok('0.5.0: link buttons, headline, brand icons, Timeline', () => {
  assert.equal(one(render(h(M.Button, { href: 'https://github.com/' }, 'GitHub')), (x) => x.accessibilityRole === 'link').props.accessibilityRole, 'link');
  const ib = one(render(h(M.IconButton, { icon: 'brand-linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/' })), (x) => x.accessibilityRole === 'link'); assert.equal(typeof ib.props.onPress, 'function');
  const hl = one(render(h(M.Text, { variant: 'headline-l' }, 'Hi')), (x) => x.accessibilityRole === 'header'); const st = flat(hl.props.style);
  assert.equal(st.fontSize, 36); assert.equal(st.fontFamily, 'Inter-Medium');
  for (const n of ['brand-linkedin', 'brand-github', 'brand-x']) assert.ok(one(render(h(M.Icon, { name: n })), (x) => x.viewBox === '0 0 24 24').findAll((k) => k.type === 'Path').length > 0, n);
  const tl = render(h(M.Timeline, { label: 'Work', items: [{ title: 'Lead', meta: '2024', current: true }, { title: 'Engineer' }] }));
  assert.equal(one(tl, (x) => x.accessibilityRole === 'list').props.accessibilityLabel, 'Work');
});
const rows = [{ m: 'Jul', a: 185000, b: 120500 }, { m: 'Aug', a: 185000, b: 98000 }, { m: 'Sep', a: 190000, b: 143000 }];
ok('0.5.0 charts: one accessible image each, chart tokens, highlight', () => {
  const S = [{ key: 'a', label: 'Income' }, { key: 'b', label: 'Spend' }];
  for (const mode of ['dark', 'light']) {
    const ln = render(h(M.LineChart, { title: 'Cash', data: rows, x: 'm', series: S, highlight: 'b' }), mode);
    const img = one(ln, (x) => x.accessibilityRole === 'image'); assert.match(img.props.accessibilityLabel, /^Cash\. Line chart\. Income: 185000 to 190000, high 190000 in Sep\./);
    const strokes = ln.root.findAll((n) => n.type === 'Path' && n.props.fill === 'none').map((n) => n.props.stroke);
    assert.ok(strokes.includes(mode === 'dark' ? '#d02a06' : M.tokenSets.light.color.chart.highlight));
    render(h(M.AreaChart, { title: 'A', data: rows, x: 'm', series: [S[0]] }), mode);
    const bar = render(h(M.BarChart, { title: 'B', data: rows, x: 'm', series: [S[1]], highlight: 'Sep' }), mode);
    assert.equal(bar.root.findAll((n) => n.type === 'Rect' && n.props.fill === M.tokenSets[mode].color.chart.highlight).length, 1);
    const d = render(h(M.DonutChart, { title: 'Assets', data: [{ label: 'MF', value: 3 }, { label: 'EPF', value: 1 }] }), mode);
    assert.match(one(d, (x) => x.accessibilityRole === 'image').props.accessibilityLabel, /Total 4\. MF 75%, EPF 25%\./);
    assert.match(one(render(h(M.Sparkline, { data: [1, 3, 2], label: 'Trend' }), mode), (x) => x.accessibilityRole === 'image').props.accessibilityLabel, /^Trend: 1 to 2, low 1, high 3$/);
  }
});
// 0.3.0
ok('AmountInput and PhoneInput mask as you type and report plain digits', () => {
  let got; const r = render(h(M.AmountInput, { label: 'Amount', onChange: (v) => { got = v; } }));
  const inp = one(r, (x) => x.accessibilityLabel === 'Amount' && 'onChangeText' in x);
  act(() => inp.props.onChangeText('1234567.891')); assert.equal(got, '1234567.89');
  assert.equal(one(r, (x) => x.accessibilityLabel === 'Amount' && 'onChangeText' in x).props.value, '12,34,567.89');
  assert.equal(inp.props.keyboardType, 'decimal-pad');
  const p = render(h(M.PhoneInput, { label: 'Mobile', value: '9876543210' })); assert.equal(one(p, (x) => x.accessibilityLabel === 'Mobile' && 'onChangeText' in x).props.value, '98765 43210');
});
ok('ErrorSummary: alert role, links, announces', () => {
  let pressed; const r = render(h(M.ErrorSummary, { errors: [{ id: 'amt', message: 'Enter an amount' }], onPressError: (id) => { pressed = id; } }));
  one(r, (x) => x.accessibilityRole === 'alert'); act(() => one(r, (x) => x.accessibilityRole === 'link').props.onPress()); assert.equal(pressed, 'amt');
  assert.ok(announced.some((s) => /There is a problem\. Enter an amount/.test(s)));
});
ok('Toasts: queue of max-visible, snackbar one at a time with action', () => {
  let api; function Grab() { api = M.useToast(); return null; }
  const r = render(h(M.ToastProvider, null, h(Grab)));
  act(() => { for (let i = 0; i < 5; i++) api('Msg ' + i, { persist: true }); });
  assert.equal(find(r, (x) => x.accessibilityLiveRegion === 'polite').length, 3);
  let undo = 0; act(() => { api.snackbar('Archived', { persist: true, action: { label: 'Undo', onPress: () => { undo++; } } }); api.snackbar('Second', { persist: true }); });
  assert.equal(find(r, (x) => x.accessibilityLiveRegion === 'polite').length, 4);
  act(() => r.root.findAll((n) => n.props.accessibilityRole === 'button' && n.findAll((m) => m.props.children === 'Undo').length > 0)[0].props.onPress());
  assert.equal(undo, 1); assert.ok(announced.includes('Archived. Undo available'));
});
ok('Calendar: labels, selection state, range in two taps, Hindi', () => {
  let v; const r = render(h(M.Calendar, { range: true, today: '2026-12-10', onChange: (x) => { v = x; } }));
  const day = (lbl) => one(r, (x) => x.accessibilityRole === 'button' && x.accessibilityLabel === lbl);
  act(() => day('Tuesday, 15 December 2026').props.onPress()); act(() => day('Tuesday, 8 December 2026').props.onPress());
  assert.deepEqual(v, { start: '2026-12-08', end: '2026-12-15' });
  const hi = render(h(M.Calendar, { value: '2026-12-10', today: '2026-12-10', locale: 'hi', min: '2026-12-05' }));
  const sel = one(hi, (x) => x.accessibilityLabel === 'गुरुवार, 10 दिसंबर 2026, आज'); assert.equal(sel.props.accessibilityState.selected, true);
  assert.equal(one(hi, (x) => x.accessibilityLabel === 'शुक्रवार, 4 दिसंबर 2026').props.accessibilityState.disabled, true);
});
ok('DateRangePicker: preset picks a range', () => {
  let v; const r = render(h(M.DateRangePicker, { label: 'Period', today: '2026-12-10', onChange: (x) => { v = x; } }));
  act(() => one(r, (x) => x.accessibilityLabel === 'Period: Choose dates').props.onPress());
  act(() => r.root.findAll((n) => n.props.accessibilityRole === 'button' && n.findAll((m) => m.props.children === 'Last 7 days').length > 0)[0].props.onPress());
  assert.deepEqual(v, { start: '2026-12-04', end: '2026-12-10' });
});
ok('0.4.0 components render in dark and light', () => {
  const cases = {
    Textarea: h(M.Textarea, { label: 'Note', maxLength: 70, value: 'hi' }), Sheet: h(M.Sheet, { open: true, title: 'Filters' }, h(M.Text, null, 'x')),
    Select: h(M.Select, { label: 'City', options: [{ value: 'p', label: 'Pune' }, { value: 'h', label: 'Hyderabad' }], defaultValue: 'h' }),
    Slider: h(M.Slider, { label: 'Budget', min: 0, max: 100, step: 5, defaultValue: 40, format: (v) => `₹${v}` }),
    Menu: h(M.Menu, { label: 'More', items: [{ label: 'Edit', icon: 'pencil' }, { separator: true }, { label: 'Delete', danger: true }] }),
    Accordion: h(M.Accordion, { items: [{ id: 'a', title: 'One', content: 'x' }], defaultOpen: 'a' }), Pagination: h(M.Pagination, { pageCount: 5 }),
    Stack: h(M.Stack, { gap: 2 }, h(M.Text, null, 'a')), TopBar: h(M.TopBar, { title: 'Home', onBack() {} }),
    NavBar: h(M.NavBar, { items: [{ id: 'h', icon: 'home', label: 'Home' }, { id: 's', icon: 'search', label: 'Search' }] }),
    DatePicker: h(M.DatePicker, { label: 'Due', value: '2026-12-11', today: '2026-12-11' }),
    Table: h(M.Table, { caption: 'Spend', columns: [{ key: 'k', label: 'Item' }, { key: 'v', label: 'Amount', numeric: true }], rows: [{ id: 1, k: 'Rent', v: '₹20,000' }] }),
  };
  for (const mode of ['dark', 'light']) for (const [k, el] of Object.entries(cases)) { try { render(el, mode); } catch (e) { throw new Error(`${k} (${mode}): ${e.message}`); } }
});
ok('Textarea counter follows a controlled reset', () => {
  let r; act(() => { r = TestRenderer.create(h(M.MonodotProvider, null, h(M.Textarea, { label: 'Note', maxLength: 70, value: 'hello' }))); });
  assert.ok(r.root.findAll((n) => n.props.children === '5/70').length >= 1);
  act(() => { r.update(h(M.MonodotProvider, null, h(M.Textarea, { label: 'Note', maxLength: 70, value: '' }))); });
  assert.ok(r.root.findAll((n) => n.props.children === '0/70').length >= 1);
});
ok('Select: sheet of radios, picks a value', () => {
  let v; const r = render(h(M.Select, { label: 'City', options: [{ value: 'p', label: 'Pune' }, { value: 'h', label: 'Hyderabad' }], onChange: (x) => { v = x; } }));
  act(() => one(r, (x) => x.accessibilityRole === 'button' && /City/.test(x.accessibilityLabel || '')).props.onPress());
  const radios = find(r, (x) => x.accessibilityRole === 'radio'); assert.equal(radios.length, 2);
  act(() => radios[1].props.onPress()); assert.equal(v, 'h');
});
ok('Slider: adjustable with increment/decrement and spoken value', () => {
  let v; const r = render(h(M.Slider, { label: 'Budget', step: 5, defaultValue: 40, format: (x) => `₹${x}`, onChange: (x) => { v = x; } }));
  const s = one(r, (x) => x.accessibilityRole === 'adjustable'); assert.equal(s.props.accessibilityValue.text, '₹40');
  act(() => s.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } })); assert.equal(v, 45);
  act(() => one(r, (x) => x.accessibilityRole === 'adjustable').props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } })); assert.equal(v, 40);
});
ok('Accordion: controlled open + onOpenChange; expanded state', () => {
  let got; const r = render(h(M.Accordion, { items: [{ id: 'a', title: 'One', content: 'x' }, { id: 'b', title: 'Two', content: 'y' }], open: ['a'], onOpenChange: (ids) => { got = ids; } }));
  const btns = find(r, (x) => x.accessibilityRole === 'button'); assert.equal(btns[0].props.accessibilityState.expanded, true);
  act(() => btns[1].props.onPress()); assert.deepEqual(got, ['b']);
});
ok('Danger button is outlined in the error colour; Toggle and Checkbox take the web names', () => {
  const b = one(render(h(M.Button, { variant: 'danger' }, 'Delete')), (x) => x.accessibilityRole === 'button'); const st = flat(b.props.style);
  assert.equal(st.backgroundColor, 'transparent'); assert.equal(st.borderColor, '#d02a06');
  let on; const tg = one(render(h(M.Toggle, { label: 'T', checked: false, onCheckedChange: (x) => { on = x; } })), (x) => x.accessibilityRole === 'switch');
  act(() => tg.props.onPress()); assert.equal(on, true);
  let ck; const cb = one(render(h(M.Checkbox, { label: 'C', defaultChecked: true, onCheckedChange: (x) => { ck = x; } })), (x) => x.accessibilityRole === 'checkbox');
  assert.equal(cb.props.accessibilityState.checked, true); act(() => cb.props.onPress()); assert.equal(ck, false);
});
ok('Dialog and Sheet: onOpenChange(false) with onClose', () => {
  for (const C of [M.Dialog, M.Sheet]) { const calls = []; const r = render(h(C, { open: true, title: 'X', onClose: () => calls.push('close'), onOpenChange: (o) => calls.push(o) }, h(M.Text, null, 'b')));
    act(() => r.root.findByType('Modal').props.onRequestClose()); assert.deepEqual(calls, ['close', false]); }
});
ok('Provider required', () => assert.throws(() => TestRenderer.create(h(M.Text, null, 'x')), /MonodotProvider/));
console.log(`${n} groups passed (stubbed react-native: structure and props only)`);
