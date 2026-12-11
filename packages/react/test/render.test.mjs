// Smoke test: every component renders on the server without throwing, with key a11y attributes.
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as M from '../src/monodot.js';
const h = React.createElement;
const cases = {
  Button: h(M.Button, { variant: 'primary', loading: true }, 'Save'),
  IconButton: h(M.IconButton, { icon: 'plus', label: 'Add' }),
  Input: h(M.Input, { label: 'Name', error: 'Required' }),
  Textarea: h(M.Textarea, { label: 'Note', maxLength: 70 }),
  Select: h(M.Select, { label: 'City', placeholder: 'Choose', options: [{ value: 'hyd', label: 'Hyderabad' }] }),
  DateField: h(M.DateField, { label: 'Date' }),
  Checkbox: h(M.Checkbox, { label: 'Agree' }),
  RadioGroup: h(M.RadioGroup, { label: 'Plan', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], defaultValue: 'a' }),
  Toggle: h(M.Toggle, { label: 'Wi-Fi', defaultChecked: true }),
  Slider: h(M.Slider, { label: 'Volume', defaultValue: 40 }),
  SegmentedControl: h(M.SegmentedControl, { label: 'View', options: [{ value: 'd', label: 'Day' }, { value: 'w', label: 'Week' }] }),
  Tabs: h(M.Tabs, { label: 'Sections', tabs: [{ id: 'a', label: 'One', content: 'x' }, { id: 'b', label: 'Two', content: 'y' }] }),
  NavBar: h(M.NavBar, { items: [{ id: 'h', icon: 'home', label: 'Home' }] }),
  TopBar: h(M.TopBar, { title: 'Settings', onBack: () => {} }),
  Sidebar: h(M.Sidebar, { items: [{ id: 'h', icon: 'home', label: 'Home' }] }),
  Card: h(M.Card, { label: 'Battery', value: '72%', live: true }),
  List: h(M.List, null, h(M.ListItem, { title: 'Row', onClick: () => {} })),
  Badge: h(M.Badge, { variant: 'accent', dot: true }, 'Live'),
  Avatar: h(M.Avatar, { name: 'Yash P' }),
  Table: h(M.Table, { caption: 'T', columns: [{ key: 'a', label: 'A' }, { key: 'n', label: 'N', numeric: true }], rows: [{ id: 1, a: 'x', n: 3 }] }),
  Progress: h('div', null, h(M.Progress, { value: 40, label: 'Upload' }), h(M.Progress, { value: 3, max: 10, variant: 'dots', label: 'Steps' })),
  Skeleton: h(M.Skeleton, {}),
  EmptyState: h(M.EmptyState, { title: 'Nothing here' }),
  Dialog: h(M.Dialog, { open: false, title: 'Delete?' }, 'Body'),
  Sheet: h(M.Sheet, { open: false, title: 'Filters' }),
  Tooltip: h(M.Tooltip, { content: 'Hi' }, h('button', null, 'x')),
  Menu: h(M.Menu, { label: 'More', items: [{ label: 'Edit' }] }),
  Layout: h(M.Container, null, h(M.Grid, null, h(M.Col, { span: 4, md: 6 }, 'a'), h(M.Col, { span: 2 }, h(M.Stack, { direction: 'row', gap: 2 }, 'b')))),
  AppShell: h(M.AppShell, { title: 'Home', items: [{ id: 'h', icon: 'home', label: 'Home' }, { id: 's', icon: 'sliders', label: 'Settings' }] }, 'content'),
  ToastProvider: h(M.ToastProvider, null, h('span', null, 'app')),
  Text: h(M.Text, { variant: 'title' }, 'Hi'),
  Link: h(M.Link, { href: 'https://example.com/x', external: true }, 'Docs'),
  Divider: h(M.Divider, { label: 'or' }),
  Chip: h(M.Chip, { label: 'Hyderabad', selected: true, onClick: () => {}, onRemove: () => {} }),
  Alert: h(M.Alert, { variant: 'error', title: 'Payment failed' }, 'Try again'),
  Accordion: h(M.Accordion, { items: [{ id: 'a', title: 'One', content: 'x' }], defaultOpen: 'a' }),
  Breadcrumb: h(M.Breadcrumb, { items: [{ label: 'Home', href: '/' }, { label: 'Page' }] }),
  Pagination: h(M.Pagination, { pageCount: 20, defaultPage: 10 }),
  Popover: h(M.Popover, { label: 'Info', children: 'x' }),
  Combobox: h(M.Combobox, { label: 'City', options: [{ value: 'h', label: 'Hyderabad' }], defaultValue: 'h' }),
  FileUpload: h(M.FileUpload, { label: 'Documents', accept: '.pdf', maxSize: 1048576, hint: 'PDF up to 1 MB' }),
};
const checks = { Toggle: 'role="switch"', Tabs: 'role="tablist"', Input: 'aria-invalid="true"', Progress: 'role="progressbar"', Menu: 'aria-haspopup="menu"', Avatar: 'aria-label="Yash P"', IconButton: 'aria-label="Add"', Tooltip: 'role="tooltip"', Layout: '--s-lg:6', AppShell: 'md-shell', Alert: 'role="alert"', Breadcrumb: 'aria-current="page"', Pagination: 'aria-current="page"', Combobox: 'role="combobox"', Link: 'noopener', Accordion: 'aria-expanded="true"' };
let fail = 0;
for (const [name, el] of Object.entries(cases)) {
  try { const html = renderToStaticMarkup(el); if (checks[name] && !html.includes(checks[name])) throw new Error('missing ' + checks[name]); console.log('ok  ', name); }
  catch (e) { fail++; console.log('FAIL', name, e.message); }
}
console.log(`${Object.keys(cases).length - fail}/${Object.keys(cases).length} passed`); process.exit(fail ? 1 : 0);
