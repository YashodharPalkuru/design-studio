/* Playground starting props per component. Classic script: runs in the docs site after React and the Monodot bundle.
   props: initial values (controls are built from the .d.ts; these only seed them).
   data: non-serialisable or structured props (shown in code as {name}).
   render(C, props, h, M): optional custom render (wrappers, triggers).
   Missing component = props table and examples only, no playground. */
(function () {
  var h = React.createElement;
  var opts = [{ value: 'auto', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }];
  var nav = [{ id: 'home', icon: 'house', label: 'Home' }, { id: 'search', icon: 'search', label: 'Search' }, { id: 'alerts', icon: 'bell', label: 'Alerts', badge: '3' }, { id: 'me', icon: 'user', label: 'Profile' }];
  var months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
  var series = [{ key: 'income', label: 'Income' }, { key: 'spend', label: 'Spend' }];
  var rows = months.map(function (m, i) { return { month: m, income: [82, 85, 85, 91, 94, 96][i] * 1000, spend: [61, 66, 58, 70, 64, 69][i] * 1000 }; });
  var F = {
    Button: { props: { children: 'Record', variant: 'primary', size: 'md', icon: '', loading: false, disabled: false } },
    IconButton: { props: { icon: 'plus', label: 'Add', variant: 'ghost', size: 'md' } },
    Icon: { props: { name: 'bell', size: 'md', label: '' } },
    Input: { props: { label: 'Full name', placeholder: 'Asha Rao', hint: 'As on your PAN card', error: '', disabled: false } },
    DateField: { props: { label: 'Date of birth', hint: '', error: '', disabled: false } },
    Textarea: { props: { label: 'Notes', placeholder: 'Anything we should know', maxLength: 140, hint: '', error: '' } },
    Select: { props: { label: 'Theme', placeholder: 'Choose', hint: '', error: '', disabled: false }, data: { options: opts } },
    Checkbox: { props: { label: 'Email me receipts', description: 'One email per payment', disabled: false } },
    RadioGroup: { props: { label: 'Theme', defaultValue: 'auto' }, data: { options: opts } },
    Toggle: { props: { label: 'Wi-Fi', defaultChecked: true, disabled: false } },
    Slider: { props: { label: 'Volume', min: 0, max: 100, step: 1, defaultValue: 40, disabled: false } },
    SegmentedControl: { props: { label: 'Range', defaultValue: 'week' }, data: { options: [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] } },
    Tabs: { props: { label: 'Account sections' }, data: { tabs: [{ id: 'a', label: 'Overview', content: 'Balance and recent activity.' }, { id: 'b', label: 'Statements', content: 'Monthly PDFs.' }, { id: 'c', label: 'Settings', content: 'Limits and alerts.' }] } },
    NavBar: { props: { label: 'Main', defaultValue: 'home' }, data: { items: nav } },
    TopBar: { props: { title: 'Settings' }, data: { onBack: function () {} } },
    Sidebar: { props: { label: 'Main', defaultValue: 'home', collapsed: false }, data: { items: nav } },
    Card: { props: { label: 'Steps today', value: '8,421', live: false, raised: false, children: '' } },
    List: { props: { label: 'Settings' }, render: function (C, p, h, M) { return h(C, p, h(M.ListItem, { icon: 'wifi', title: 'Wi-Fi', meta: 'Home', onClick: function () {} }), h(M.ListItem, { icon: 'bell', title: 'Notifications', subtitle: 'Sounds, badges', onClick: function () {} })); } },
    ListItem: { props: { icon: 'wifi', title: 'Wi-Fi', subtitle: 'Connected', meta: 'Home' }, data: { onClick: function () {} }, render: function (C, p, h, M) { return h(M.List, { label: 'Example' }, h(C, p)); } },
    Badge: { props: { children: 'Live', variant: 'accent', dot: true } },
    Avatar: { props: { name: 'Asha Rao', size: 'md', src: '' } },
    Table: { props: { caption: 'Monthly spend', loading: false, empty: 'No rows' }, data: { columns: [{ key: 'month', label: 'Month' }, { key: 'spend', label: 'Spend (₹)', numeric: true }], rows: rows.slice(0, 3).map(function (r) { return { id: r.month, month: r.month, spend: r.spend.toLocaleString('en-IN') }; }) } },
    Progress: { props: { label: 'Upload', value: 60, max: 100, variant: 'bar', segments: 10 } },
    Skeleton: { props: { width: 240, height: 16 } },
    EmptyState: { props: { glyph: '0', title: 'No recordings', body: 'Your recordings appear here.' } },
    Dialog: { props: { open: false, title: 'Delete recording?', children: 'This cannot be undone.' }, closes: 'open',
      render: function (C, p, h, M, set) { return h(React.Fragment, null, h(M.Button, { onClick: function () { set('open', true); } }, 'Open dialog'), h(C, Object.assign({}, p, { actions: h(M.Button, { variant: 'primary', onClick: function () { set('open', false); } }, 'Delete') }))); } },
    Sheet: { props: { open: false, title: 'Filters', children: 'Sheet content' }, closes: 'open',
      render: function (C, p, h, M, set) { return h(React.Fragment, null, h(M.Button, { onClick: function () { set('open', true); } }, 'Open sheet'), h(C, p)); } },
    Tooltip: { props: { content: 'Copy link', placement: 'top' }, render: function (C, p, h, M) { return h(C, p, h(M.IconButton, { icon: 'copy', label: 'Copy link' })); } },
    Menu: { props: { label: 'More actions', align: 'start' }, data: { items: [{ label: 'Rename', icon: 'pencil', onClick: function () {} }, { label: 'Share', icon: 'share-2', onClick: function () {} }, { separator: true }, { label: 'Delete', icon: 'trash-2', danger: true, onClick: function () {} }] } },
    Text: { props: { children: '08:42', variant: 'display-l', tone: '' } },
    Link: { props: { children: 'Read the guide', href: '#', external: false } },
    Divider: { props: { orientation: 'horizontal', label: 'or' } },
    Chip: { props: { label: 'Groceries', selected: false, icon: '', disabled: false }, data: { onClick: function () {} } },
    Alert: { props: { variant: 'neutral', title: 'Statement ready', children: 'Your November statement is available.' } },
    Accordion: { props: { multiple: false }, data: { items: [{ id: 'a', title: 'What is Monodot?', content: 'A minimal design system.' }, { id: 'b', title: 'Is it free?', content: 'Internal use only.' }] } },
    Breadcrumb: { props: { label: 'Breadcrumb' }, data: { items: [{ label: 'Home', href: '#' }, { label: 'Accounts', href: '#' }, { label: 'Savings' }] } },
    Pagination: { props: { pageCount: 12, defaultPage: 4, siblings: 1, label: 'Pagination' } },
    Popover: { props: { label: 'Filters', icon: 'filter', align: 'start', children: 'Popover content' } },
    Combobox: { props: { label: 'City', placeholder: 'Type to search', hint: '', error: '', emptyText: 'No matches', disabled: false }, data: { options: ['Hyderabad', 'Bengaluru', 'Chennai', 'Mumbai', 'Pune', 'Delhi'].map(function (c) { return { value: c.toLowerCase(), label: c }; }) } },
    FileUpload: { props: { label: 'Attach receipt', accept: 'image/*,.pdf', multiple: false, hint: 'PDF or image, up to 5 MB', maxSize: 5242880 } },
    SiteHeader: { props: { brand: 'Monodot', label: 'Main', sticky: false }, data: { links: [{ label: 'Work', href: '#', current: true }, { label: 'Writing', href: '#' }, { label: 'About', href: '#' }] } },
    Timeline: { props: { label: 'Work history', headingLevel: 3 }, data: { items: [{ id: 'a', title: 'Team lead', meta: '2022 – now', subtitle: 'Payments', current: true }, { id: 'b', title: 'Senior engineer', meta: '2018 – 2022', subtitle: 'Healthcare' }] } },
    AppShell: { props: { title: 'Home', defaultValue: 'home', brand: 'Monodot' }, data: { items: nav }, render: function (C, p, h) { return h('div', { style: { height: 360, overflow: 'hidden', border: '1px solid var(--line)', borderRadius: 12 } }, h(C, p, h('p', { style: { padding: 16 } }, 'Page content'))); } },
    LineChart: { props: { title: 'Income vs spend', palette: 'auto', area: false, zero: false, highlight: '', markers: 'auto', table: true, height: 220 }, data: { data: rows, x: 'month', series: series } },
    AreaChart: { props: { title: 'Income vs spend', palette: 'auto', zero: true, highlight: '', markers: 'auto', table: true, height: 220 }, data: { data: rows, x: 'month', series: series } },
    BarChart: { props: { title: 'Monthly spend', orientation: 'vertical', valueLabels: 'auto', palette: 'auto', table: true, height: 220 }, data: { data: rows, x: 'month', series: [series[1]] } },
    DonutChart: { props: { title: 'Spend by category', centerLabel: 'Total', centerValue: '₹69k', highlight: 'Rent', size: 180, table: true }, data: { data: [{ label: 'Rent', value: 28000 }, { label: 'Food', value: 14000 }, { label: 'Travel', value: 9000 }, { label: 'Bills', value: 8000 }, { label: 'Other', value: 10000 }] } },
    Sparkline: { props: { label: 'Balance, last 6 months', height: 40, area: true, highlightLast: true }, data: { data: [82, 85, 85, 91, 94, 96] } },
    // 0.6.0 entry points (forms, dates, command, tree, data-table, motion)
    AmountInput: { props: { label: 'Amount', hint: 'Up to ₹10,00,000', error: '', optional: false, decimals: 0, disabled: false } },
    Calendar: { props: { range: false, months: 1, locale: 'en', weekStart: 0, label: 'Choose a date' } },
    DateRangePicker: { props: { label: 'Statement period', hint: '', error: '', months: 1, locale: 'en', disabled: false } },
    CommandPalette: { props: { open: false, placeholder: 'Type a command or search', emptyText: 'No results', label: 'Command menu' }, closes: 'open',
      data: { commands: [{ label: 'New transfer', group: 'Actions', icon: 'plus', shortcut: 'mod+n' }, { label: 'Download statement', group: 'Actions', icon: 'download' }, { label: 'Settings', group: 'Go to', icon: 'settings' }] },
      render: function (C, p, h, M, set) { var q = Object.assign({}, p, { hotkey: false, onOpenChange: function (o) { set('open', o); } }); delete q.onClose; return h(React.Fragment, null, h(M.CommandButton, { onClick: function () { set('open', true); } }), h(C, q)); } },
    TreeView: { props: { label: 'Files', selectionMode: 'single' }, data: { items: [{ id: 'src', label: 'src', children: [{ id: 'app', label: 'App.tsx' }, { id: 'main', label: 'main.tsx' }] }, { id: 'readme', label: 'README.md' }], defaultExpanded: ['src'] } },
    DataTable: { props: { caption: 'Invoices', searchable: true, selectable: false, loading: false, layout: 'auto', defaultPageSize: 5 },
      data: { rowKey: 'id', columns: [{ key: 'name', label: 'Invoice', sortable: true }, { key: 'city', label: 'City', sortable: true, filter: 'select' }, { key: 'amount', label: 'Amount (₹)', numeric: true, sortable: true }],
        rows: ['Pune', 'Delhi', 'Chennai', 'Hyderabad', 'Mumbai', 'Pune', 'Delhi'].map(function (c, i) { return { id: i + 1, name: 'INV-' + (1041 + i), city: c, amount: [12500, 48000, 7300, 99000, 2150, 61000, 18400][i] }; }) } },
    LoadingRegion: { props: { loading: true, label: 'statement', delay: 300, minDuration: 500 },
      render: function (C, p, h, M) { return h(C, p, h(M.Card, { label: 'Balance', value: '₹1,24,500' })); } },
  };
  // Components that fill their container: the canvas stretches them instead of hugging.
  ['Input', 'DateField', 'Textarea', 'Select', 'Combobox', 'FileUpload', 'Slider', 'Tabs', 'Card', 'List', 'ListItem', 'Table', 'Progress', 'Alert', 'Accordion', 'Timeline', 'SiteHeader', 'AppShell', 'Sidebar', 'TopBar', 'NavBar', 'Divider', 'EmptyState', 'LineChart', 'AreaChart', 'BarChart', 'DonutChart', 'Sparkline', 'RadioGroup', 'SegmentedControl', 'AmountInput', 'DateRangePicker', 'DataTable', 'TreeView', 'LoadingRegion'].forEach(function (n) { if (F[n]) F[n].wide = true; });
  window.MonodotDocsFixtures = F;
})();
