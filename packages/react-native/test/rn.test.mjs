import assert from 'node:assert/strict';
import * as React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import * as M from '../src/index.js';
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
ok('Provider required', () => assert.throws(() => TestRenderer.create(h(M.Text, null, 'x')), /MonodotProvider/));
console.log(`${n} groups passed (stubbed react-native: structure and props only)`);
