// 0.5.0 additions: link buttons, headline text, tooltip focus, AppShell brand, SiteHeader, Timeline, charts, theme module.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup as r } from 'react-dom/server';
import * as M from '../src/monodot.js';
import * as C from '../src/charts.js';
import * as G from '../src/chart-geom.js';
import * as T from '../src/theme.js';
import { formatCompactINR } from '../src/india.js';
const h = React.createElement;

test('Button and IconButton with href render links', () => {
  const a = r(h(M.Button, { href: '/work', variant: 'primary' }, 'See work'));
  assert.match(a, /^<a href="\/work" class="md-btn md-btn-primary">/); assert.doesNotMatch(a, /type=/);
  const ext = r(h(M.Button, { href: 'https://github.com/x', icon: 'brand-github' }, 'GitHub'));
  assert.match(ext, /target="_blank"/); assert.match(ext, /rel="noopener noreferrer"/); assert.match(ext, /opens in a new tab/);
  const dis = r(h(M.Button, { href: '/x', disabled: true }, 'Soon'));
  assert.doesNotMatch(dis, /href=/); assert.match(dis, /aria-disabled="true"/); assert.match(dis, /role="link"/);
  const ib = r(h(M.IconButton, { href: 'https://www.linkedin.com/in/x', icon: 'brand-linkedin', label: 'LinkedIn' }));
  assert.match(ib, /^<a /); assert.match(ib, /aria-label="LinkedIn \(opens in a new tab\)"/);
  assert.match(r(h(M.Button, null, 'Go')), /^<button type="button"/);
});

test('Brand icons render as stroked SVG', () => {
  for (const n of ['brand-linkedin', 'brand-github', 'brand-x', 'linkedin', 'github']) {
    const s = r(h(M.Icon, { icon: n })); assert.match(s, /<path/); assert.match(s, /stroke-width="1.5"/); assert.doesNotMatch(s, /M0 0h24v24H0z/);
  }
});

test('Text headline variants use sans classes and heading tags', () => {
  assert.equal(r(h(M.Text, { variant: 'headline-l' }, 'Hi')), '<h1 class="md-text md-text-headline-l">Hi</h1>');
  assert.equal(r(h(M.Text, { variant: 'headline-m', as: 'h3' }, 'Hi')), '<h3 class="md-text md-text-headline-m">Hi</h3>');
});

test('Tooltip makes a non-focusable child focusable, leaves buttons alone', () => {
  assert.match(r(h(M.Tooltip, { content: 'Beta' }, h(M.Badge, null, 'B'))), /<span class="md-tip-target" tabindex="0" aria-describedby="[^"]+"><span class="md-badge/);
  assert.doesNotMatch(r(h(M.Tooltip, { content: 'Add' }, h(M.IconButton, { icon: 'plus', label: 'Add' }))), /tabindex/);
  assert.doesNotMatch(r(h(M.Tooltip, { content: 'x' }, h('button', null, 'x'))), /tabindex/);
});

test('AppShell shows brand in the top bar for phones; TopBar leading', () => {
  const s = r(h(M.AppShell, { title: 'Home', brand: h('b', null, 'YP'), items: [{ id: 'a', icon: 'home', label: 'Home' }] }));
  assert.match(s, /md-topbar-leading"><div class="md-shell-brand"><b>YP<\/b>/);
  assert.doesNotMatch(r(h(M.TopBar, { title: 'x', onBack: () => {}, leading: 'L' })), /md-topbar-leading/);
});

test('SiteHeader: nav with current page, collapsed menu button', () => {
  const s = r(h(M.SiteHeader, { brand: 'YP', links: [{ label: 'Work', href: '#work', current: true }, { label: 'About', href: '#about' }] }));
  assert.match(s, /^<header class="md-site is-sticky">/);
  assert.match(s, /<nav class="md-site-nav" aria-label="Main">/);
  assert.match(s, /aria-current="page">Work</);
  assert.match(s, /aria-expanded="false"/); assert.match(s, /<nav id="[^"]+" class="md-site-panel" aria-label="Main" hidden="">/);
  assert.doesNotMatch(r(h(M.SiteHeader, { brand: 'YP' })), /md-site-menu/);
});

test('Timeline: ordered list, heading level, current dot', () => {
  const s = r(h(M.Timeline, { label: 'Work', headingLevel: 4, items: [{ title: 'Lead', meta: '2024 - now', current: true }, { title: 'Engineer', subtitle: 'Acme' }] }));
  assert.match(s, /^<ol class="md-timeline" aria-label="Work">/); assert.match(s, /<h4 class="md-tl-title">Lead<\/h4>/); assert.match(s, /md-tl-item is-current/);
});

const rows = [{ m: 'Jul', income: 185000, spend: 120500 }, { m: 'Aug', income: 185000, spend: 98000 }, { m: 'Sep', income: 190000, spend: 143000 }];
const series = [{ key: 'income', label: 'Income' }, { key: 'spend', label: 'Spend' }];

test('LineChart / AreaChart: figure, caption, summary, direct labels, table switch', () => {
  const s = r(h(C.LineChart, { title: 'Cash flow', data: rows, x: 'm', series, format: formatCompactINR }));
  assert.match(s, /^<figure class="md-chart">/); assert.match(s, /<figcaption class="md-chart-title">Cash flow/);
  assert.match(s, /role="img" aria-label="Line chart\. Income: ₹1.85 L to ₹1.9 L, high ₹1.9 L in Sep\./);
  assert.match(s, /class="md-chart-direct">Income</); assert.match(s, /aria-pressed="false"/);
  assert.match(s, /stroke-dasharray="6 4"/);
  assert.match(r(h(C.AreaChart, { title: 'a', data: rows, x: 'm', series })), /fill-opacity="0.12"/);
  assert.match(r(h(C.LineChart, { title: 'h', data: rows, x: 'm', series, highlight: 'spend' })), /var\(--chart-highlight\)/);
  const five = ['a', 'b', 'c', 'd', 'e'].map((k) => ({ key: k, label: k.toUpperCase() }));
  const s5 = r(h(C.LineChart, { title: 'many', data: [{ m: 1, a: 1, b: 2, c: 3, d: 4, e: 5 }], x: 'm', series: five }));
  assert.match(s5, /md-chart-legend/); assert.match(s5, /var\(--chart-cat-5\)/);
});

test('BarChart: highlight one category, value labels, horizontal, patterns for 2+ series', () => {
  const s = r(h(C.BarChart, { title: 'Spend', data: rows, x: 'm', series: [series[1]], highlight: 'Sep' }));
  assert.equal((s.match(/var\(--chart-highlight\)/g) || []).length, 1); assert.match(s, /md-chart-value is-highlight/); assert.match(s, /Highlighted: Sep\./);
  assert.match(r(h(C.BarChart, { title: 'h', data: rows, x: 'm', series: [series[1]], orientation: 'horizontal' })), /md-chart-cat/);
  const g = r(h(C.BarChart, { title: 'g', data: rows, x: 'm', series }));
  assert.match(g, /<pattern/); assert.match(g, /md-chart-legend/);
});

test('DonutChart: folds into Other, percentages, accessible name', () => {
  const data = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((l, i) => ({ label: l, value: 10 - i }));
  const s = r(h(C.DonutChart, { title: 'Mix', data }));
  assert.match(s, /aria-label="Donut chart\. Total 52\. A 19\.2%/); assert.match(s, /md-donut-name">Other</); assert.match(s, /var\(--chart-other\)/);
  assert.equal((s.match(/class="md-donut-name"/g) || []).length, 6);
  const hl = r(h(C.DonutChart, { title: 'x', data: data.slice(0, 3), highlight: 'B' }));
  assert.equal((hl.match(/var\(--chart-highlight\)/g) || []).length, 2); // slice + legend swatch
});

test('Sparkline: accessible name with range', () => {
  const s = r(h(C.Sparkline, { data: [3, 5, 4, 8], label: 'Net worth' }));
  assert.match(s, /role="img" aria-label="Net worth: 3 to 8, low 3, high 8"/);
});

test('chart geometry', () => {
  assert.deepEqual(G.niceTicks(0, 190000, 4), [0, 50000, 100000, 150000, 200000]);
  assert.deepEqual(G.niceTicks(-3, 7, 4), [-5, -2.5, 0, 2.5, 5, 7.5]);
  assert.deepEqual(G.niceTicks(5, 5), [0, 2, 4, 6]);
  const y = G.spreadLabels([100, 101, 102], 14, 0, 200); assert.ok(y[1] - y[0] >= 14 && y[2] - y[1] >= 14);
  const d = G.donutSlices([{ label: 'a', value: 1 }, { label: 'b', value: 3 }]); assert.equal(d.total, 4); assert.ok(Math.abs(d.slices[1].a1 - Math.PI * 2) < 1e-9);
  assert.equal(G.labelStride(Array(12).fill('Sep'), 120), 4);
  assert.equal(G.linePath([[0, 1], [1, null], [2, 3]]), 'M0 1M2 3');
});

test('theme module is React-free; createThemeScript fallback', () => {
  assert.match(T.createThemeScript({ fallback: 'system' }), /\|\|'system'/);
  assert.equal(T.themeScript, M.themeScript);
  assert.doesNotThrow(() => new Function(T.createThemeScript({ fallback: 'light' })));
  assert.equal(T.getThemePreference('system'), 'system');
});
