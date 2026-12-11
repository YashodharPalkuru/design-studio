// Generates the Figma component library checklist from the React types, so Figma property names
// match code prop names. Writes docs/figma/library-components.md (brand-agnostic).
// Usage: npm run figma:library          (write)
//        npm run figma:library -- --check   (fail if the committed file is stale)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { readComponentProps } from '../../scripts/lib/dts-props.mjs';

const OUT = 'docs/figma/library-components.md';
const PROPS = readComponentProps();

// Figma pages and the components on each (order = build order: atoms before what nests them).
const PAGES = [
  ['Actions', ['Button', 'IconButton', 'Link', 'Chip']],
  ['Inputs', ['Input', 'Textarea', 'Select', 'DateField', 'Combobox', 'Checkbox', 'RadioGroup', 'Toggle', 'Slider', 'SegmentedControl', 'FileUpload']],
  ['Navigation', ['Tabs', 'NavBar', 'TopBar', 'Sidebar', 'Breadcrumb', 'Pagination', 'SiteHeader']],
  ['Content', ['Text', 'Icon', 'Badge', 'Avatar', 'Divider', 'Card', 'List', 'ListItem', 'Accordion', 'Table', 'Timeline', 'EmptyState']],
  ['Feedback and overlays', ['Alert', 'Progress', 'Skeleton', 'Tooltip', 'Menu', 'Popover', 'Dialog', 'Sheet']],
  ['Charts', ['LineChart', 'AreaChart', 'BarChart', 'DonutChart', 'Sparkline']],
  ['Layout', ['AppShell']],
];
const NON_VISUAL = /^(on[A-Z]\w*|className|id|name|form|describedBy|href|target|rel|download|accept|maxSize|min|max|step|format|xFormat|rowKey|value|defaultValue|defaultChecked|defaultPage|page|defaultOpen|type|as|siblings|segments|loadingRows|x|data|series|columns|rows|required|maxLength|multiple|width|height|headingLevel|max|otherLabel|highlight|highlightSeries|xLabel|centerValue|checked|radius|spanString)$/;
const STATE_BOOLS = new Set(['disabled', 'loading', 'selected', 'checked', 'collapsed', 'open', 'current']);
const TEXTY = /^(string|React\.ReactNode)$/;
const SLOT = new Set(['actions', 'leading', 'trailing', 'trigger', 'brand', 'empty', 'action', 'header', 'footer', 'children', 'content']);
const TEXT_LABEL = { children: 'label' };

// States per component from docs/states.md (✓ = built, so it needs a Figma variant).
const statesMd = readFileSync('docs/states.md', 'utf8').split('\n');
const head = statesMd.find((l) => l.startsWith('| Component |')).split('|').slice(2, -1).map((s) => s.trim().toLowerCase());
const ALIAS = { Radio: 'RadioGroup' };
const EXTRA_STATES = { Checkbox: ['checked'], RadioGroup: ['checked'] };
const LABEL_CHILD = new Set(['Button', 'Link', 'Text']);
const states = {};
for (const l of statesMd) {
  const m = l.match(/^\| ([^|]+) \|(.*)\|$/); if (!m || m[1] === 'Component' || /^-+$/.test(m[1].trim())) continue;
  const cells = m[2].split('|').map((s) => s.trim());
  for (const raw of m[1].split(/,\s*/)) { const n = raw.replace(/`/g, '').trim(); states[ALIAS[n] || n] = ['default', ...head.filter((h, i) => cells[i]?.startsWith('✓'))]; }
}

function spec(name) {
  const props = PROPS[name] || [];
  const variants = []; const booleans = []; const texts = []; const swaps = []; const slots = []; const lists = [];
  for (const p of props) {
    if (p.deprecated || NON_VISUAL.test(p.name)) continue;
    if (p.inherited && !(p.name === 'placeholder' && /^(Input|Textarea)$/.test(name)) && p.name !== 'disabled') continue;
    if (name === 'Avatar' && p.name === 'src') { variants.push(['content', ['initials', 'photo']]); texts.push('initials'); continue; }
    if (name === 'Icon' && p.name === 'name') continue; // same as icon
    if (p.name === 'external' && name !== 'Link') continue; // only Link draws an arrow
    const lits = [...p.type.matchAll(/'([^']*)'/g)].map((m) => m[1]);
    if (p.type === 'IconSource' || p.type === 'IconName') { swaps.push(p.name); continue; }
    if (/^('[^']*'\s*\|\s*)*'[^']*'$/.test(p.type)) { variants.push([p.name, lits.length === 1 ? ['default', ...lits] : lits]); continue; }
    if (/\[\]$|\}\[\]\)?$/.test(p.type) && !/^(data|series|columns|rows|open)$/.test(p.name)) { lists.push(p.name); continue; }
    if (p.type === 'boolean' && STATE_BOOLS.has(p.name)) continue; // folded into "state"
    if (p.type === 'boolean' || /^'auto' \| boolean$/.test(p.type)) { if (!NON_VISUAL.test(p.name)) booleans.push(p.name); continue; }
    if (SLOT.has(p.name) && p.type === 'React.ReactNode' && name !== 'Button' && name !== 'Badge' && name !== 'Link' && name !== 'Text') { slots.push(p.name); continue; }
    if (TEXTY.test(p.type) && (!NON_VISUAL.test(p.name) || p.name === 'label')) texts.push(TEXT_LABEL[p.name] || p.name);
  }
  if (LABEL_CHILD.has(name)) texts.unshift('label');
  const st = (states[name] || ['default']).filter((s) => s !== 'empty' && !(s === 'error' && variants.some(([, v]) => v.includes('error'))));
  // boolean state props that exist in code but not in the matrix
  for (const b of ['disabled', 'loading', 'selected', 'checked', 'collapsed', 'current']) if (props.some((p) => p.name === b && p.type === 'boolean') && !st.includes(b)) st.push(b === 'collapsed' ? 'collapsed' : b);
  for (const x of EXTRA_STATES[name] || []) if (!st.includes(x)) st.push(x);
  // On/off is its own variant property (Figma convention: checked=true × state=hover), not a state value.
  for (const x of ['checked', 'selected', 'collapsed', 'current']) if (st.includes(x)) { st.splice(st.indexOf(x), 1); variants.push([x, ['false', 'true']]); }
  const count = variants.reduce((n, [, v]) => n * v.length, 1) * st.length;
  return { name, variants, state: st, booleans, texts: [...new Set(texts)], swaps, slots, lists, count };
}

const all = PAGES.flatMap(([page, list]) => list.map((n) => ({ page, ...spec(n) })));
let md = `# Figma library: component checklist (generated)

Generated by \`npm run figma:library\` from \`packages/react/src/*.d.ts\` and \`docs/states.md\`. Do not edit by hand. Rules for using it: [library.md](library.md). Measurements per component: [component-spec.md](component-spec.md).

Property names match React prop names, so a designer's \`variant=primary, size=sm\` is a developer's \`<Button variant="primary" size="sm">\`.

| | Count |
|---|---|
| Component sets | ${all.length} |
| Variants in total (variant properties × state) | ${all.reduce((n, c) => n + c.count, 0)} |
| Sets over 60 variants (split or move states to interactive components) | ${all.filter((c) => c.count > 60).map((c) => c.name).join(', ') || 'none'} |

Legend: **Variant** = Figma variant property (values). **state** = variant property built from the state matrix. **Bool** = boolean component property (shows/hides a layer). **Text** = text property. **Swap** = instance-swap property (preferred values: the Icon set). **Slot** = nested instance swap of any component. **List** = repeat a child component (\`<Set>/Item\`).
`;
for (const [page] of PAGES) {
  md += `\n## Page: ${page}\n\n| Done | Component set | Variant properties | state | Bool | Text | Swap / Slot / List | Variants |\n|---|---|---|---|---|---|---|---|\n`;
  for (const c of all.filter((x) => x.page === page)) {
    const v = c.variants.map(([n, vals]) => `\`${n}\`: ${vals.join(' / ')}`).join('<br>') || '–';
    const other = [...c.swaps.map((s) => `Swap \`${s}\``), ...c.slots.map((s) => `Slot \`${s}\``), ...c.lists.map((s) => `List \`${s}\` → \`${c.name}/Item\``)].join('<br>') || '–';
    md += `| [ ] | **${c.name}** | ${v} | ${c.state.join(' / ')} | ${c.booleans.map((b) => `\`${b}\``).join(', ') || '–'} | ${c.texts.map((b) => `\`${b}\``).join(', ') || '–'} | ${other} | ${c.count} |\n`;
  }
}
md += `\nNot in Figma as component sets: \`Grid\`, \`Col\`, \`Container\`, \`Stack\` (use auto layout and the layout grid styles), \`ToastProvider\` (build the \`Toast\` visual as \`Toast\` set on the Feedback page: variant \`variant\`: neutral / alert, Bool \`action\`).\n`;

if (process.argv.includes('--check')) {
  const cur = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  if (cur !== md) { console.error(`${OUT} is stale. Run npm run figma:library and commit.`); process.exit(1); }
  console.log(`${OUT} is current.`);
} else {
  writeFileSync(OUT, md);
  console.log(`wrote ${OUT}: ${all.length} sets, ${all.reduce((n, c) => n + c.count, 0)} variants`);
}
