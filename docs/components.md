# Component specs (all platforms)

Web components live in `packages/react`. Native teams build from this table plus `component.*` tokens. Native implementations are **not built yet**; mapping shows the closest platform control to wrap.

## Inventory (45 + 5 charts + 0.6.0 advanced)

| Component | Purpose | States | Key tokens | React Native | Flutter | SwiftUI | Compose |
|---|---|---|---|---|---|---|---|
| Button | Action. Max 1 `primary` per view | default, hover, pressed, focus, disabled, loading | `component.button.*` | Pressable | FilledButton/OutlinedButton | Button + custom style | Button / OutlinedButton |
| IconButton | Icon-only action; `label` required | same as Button | `component.icon-button.*` | Pressable | IconButton | Button(image) | IconButton |
| Input | Single-line text; `optional` adds "(optional)" | default, hover, focus, error, disabled | `component.input.*` | TextInput | TextField | TextField | OutlinedTextField |
| Textarea | Multi-line text + counter (`maxLength` shows 12/70 under it) | + count | `component.input.*` | TextInput multiline | TextField maxLines | TextEditor | OutlinedTextField |
| Select | Pick 1 of many (native picker) | default, focus, error | `component.input.*` | Picker / ActionSheet | DropdownMenu | Picker | ExposedDropdownMenu |
| DateField | **Deprecated**: native date input (browser format, often mm/dd/yyyy). Use `DatePicker` | default, focus, error | `component.input.*` | DateTimePicker | showDatePicker | DatePicker | DatePickerDialog |
| Checkbox | Multi-select, submitted later | off, on, focus, disabled | `component.checkbox.*` | Pressable + icon | Checkbox | Toggle(.checkbox) (macOS) / custom | Checkbox |
| RadioGroup | 1 of 2–5 visible options | off, on, focus, disabled | `component.checkbox.*` | custom | RadioListTile | Picker(.radioGroup) / custom | RadioButton |
| Toggle | Immediate on/off | off, on, focus, disabled | `component.toggle.*` | Switch (styled) | Switch | Toggle | Switch |
| Slider | Value in a range, live readout | default, focus, disabled | `component.slider.*` | @react-native-community/slider | Slider | Slider | Slider |
| SegmentedControl | 2–4 views of same content. As wide as its options; `fill` shares the full width | off, on, hover, focus, disabled (`disabled` or per option) | `component.segmented.*` | custom | SegmentedButton | Picker(.segmented) | SegmentedButton |
| Tabs | Peer sections, keyboard arrows | selected, hover, focus, disabled (per tab) | `component.tabs.*` | react-native-tab-view | TabBar | TabView(.page) / custom | TabRow |
| NavBar | Bottom app nav, 3–5 items | current, focus | `component.nav.*` | Bottom tabs (custom tabBar) | NavigationBar | TabView | NavigationBar |
| TopBar | Title, back, actions | — | `component.topbar.*` | Stack header | AppBar | NavigationStack toolbar | TopAppBar |
| Sidebar | Desktop/tablet nav, collapsible | current, hover, focus, collapsed | `component.sidebar.*` | Drawer | NavigationRail/Drawer | NavigationSplitView | NavigationRail |
| Card | Widget surface, dot value, live dot | default, raised | `component.card.*` | View | Card | custom | Card |
| List / ListItem | Grouped rows | default, pressed, focus | `component.list.*` | FlatList + Pressable | ListTile | List | ListItem |
| Badge | Short status label | neutral, outline, accent, inverse | `component.badge.*` | View + Text | Badge/Chip | Text + capsule | Badge |
| Avatar | Person; greyscale photo or initials. Without `name` it is decorative (hidden from screen readers) | sm, md, lg | `component.avatar.*` | Image | CircleAvatar | AsyncImage + clip | AsyncImage + clip |
| Table | Data; numbers right-aligned, tabular. A focusable, named region only while it scrolls | hover row | `component.table.*` | FlatList rows | DataTable | Table (macOS/iPad) | LazyColumn |
| Progress | Bar or dot segments; red marks the head | determinate, indeterminate | `component.progress.*` | View | LinearProgressIndicator | ProgressView | LinearProgressIndicator |
| Skeleton | Loading placeholder | pulse (off with reduced motion) | `component.skeleton.bg` | View + Animated | Shimmer/AnimatedOpacity | redacted(.placeholder) | placeholder modifier |
| EmptyState | Nothing to show + 1 action; `headingLevel` (default 2) | — | `font.display`, `ink-3` | View | Column | ContentUnavailableView | Column |
| Dialog | Blocking decision, ≤ 2 actions | open | `component.dialog.*` | Modal | AlertDialog | .alert / .sheet | AlertDialog |
| Sheet | Contextual panel from bottom | open | `component.sheet.*` | @gorhom/bottom-sheet | showModalBottomSheet | .sheet(detents) | ModalBottomSheet |
| Toast | Brief result; queue of 3, `toast.promise`. Shown above an open modal Dialog | neutral, alert, queued | `component.toast.*` | built (0.3.0) | SnackBar | custom overlay | Snackbar |
| Snackbar | One message with an action (Undo) | neutral, alert | `component.snackbar.*`, `component.toast.*` | built (0.3.0) | SnackBar(action) | custom overlay | Snackbar(actionLabel) |
| DataTable | Sort, filter, columns, pages, selection; cards on phones | loading, empty, no results, error, selected | `component.data-table.*`, `component.table.*` | — (web) | DataTable / PaginatedDataTable | Table | LazyColumn + custom |
| Calendar / DatePicker / DateRangePicker | Dates, IST today, DD/MM/YYYY, FY presets, Hindi | today, selected, range, disabled, error | `component.calendar.*` | built (0.3.0, range in a sheet) | showDateRangePicker | DatePicker(.graphical) | DateRangePicker |
| CommandPalette | ⌘K / Ctrl+K actions and search | open, filtered, empty, disabled item | `component.command.*` | — (web) | — | — | — |
| TreeView | Nested items (files, categories) | expanded, selected (bar + weight), disabled, focus | `component.tree.*` | — (web) | ExpansionTile / TreeView pkg | OutlineGroup / List(children:) | LazyColumn + custom |
| Field / Form / ErrorSummary | Label, hint, error wiring; summary on submit. `Field` is exported from the root and `/forms`; every input uses it | error, optional, count | `component.error-summary.*`, `component.input.*` | AmountInput, PhoneInput, ErrorSummary (0.3.0) | Form + TextFormField | Form | OutlinedTextField |
| AmountInput / PhoneInput | ₹ with lakh grouping; +91 mobile | default, focus, error | `component.input.*` | built (0.3.0) | TextField + formatter | TextField + formatter | VisualTransformation |
| PageTransition / LoadingRegion | Route change, delayed skeletons | entering, loading | `component.page-transition.*`, `motion.distance.*` | — (use navigator transitions) | PageRouteBuilder | .transition | AnimatedContent |
| Tooltip | Name of an icon control | hidden, shown | `component.tooltip.*` | — (use labels) | Tooltip | .help() (macOS) | PlainTooltip |
| Menu | Overflow actions | open, item focus, danger | `component.menu.*` | ActionSheet / context menu | PopupMenuButton | Menu | DropdownMenu |
| Text | Type styles from tokens, correct heading level | – | `type.*` | Text + style | Text + TextStyle | Text + font | Text + TextStyle |
| Link | Navigation text link; external opens new tab | hover, pressed, focus | `ink` | Text onPress / Linking | InkWell + Text | Link | ClickableText |
| Divider | Separator, optional label | horizontal, vertical, labelled | `line` | View | Divider | Divider | HorizontalDivider |
| Chip | Filter or tag; toggle or removable | default, selected, pressed, focus, disabled | `inverse` | Pressable | FilterChip | custom capsule | FilterChip |
| Alert | Inline message; error is assertive | info, error | `accent-soft`, `accent-text` | View + accessibilityRole alert | Container + Semantics | custom | Card + semantics |
| Accordion | Expand/collapse sections; `headingLevel` (default 3) | collapsed, expanded, focus | `surface`, `line` | custom + LayoutAnimation | ExpansionTile | DisclosureGroup | AnimatedVisibility |
| Breadcrumb | Location trail; last item current | – | `ink-2` | custom Text row | custom Row | custom | custom Row |
| Pagination | Page numbers, prev/next | current, disabled ends (`aria-disabled`, focus stays) | `inverse` | custom | custom | custom | custom |
| Popover | Non-modal panel by a button | closed, open | `surface`, `shadow-2` | Modal (transparent) | MenuAnchor / OverlayPortal | .popover | Popup |
| Combobox | Type to filter, pick one | closed, open, active option, empty, error | `component.input.*` | custom (TextInput + list) | Autocomplete / DropdownMenu editable | custom | ExposedDropdownMenu editable |
| FileUpload | Drop zone + file list, type/size checks | idle, drag, error | `line-strong`, `surface` | document-picker | file_picker | fileImporter | ActivityResultContracts |
| SiteHeader | Website header: brand, page links, actions; menu button below 905px | current, open, focus | `line`, `bg`, `component.topbar.height` | — (use app navigation) | — | — | — |
| Timeline | Ordered events: work history, releases | default, current | `line-strong`, `ink-2` | View list | custom Column | custom | custom Column |
| LineChart / AreaChart | Trend over time (`/charts`) | chart, table view | `chart.*` | react-native-svg (built) | fl_chart / CustomPainter | Swift Charts | Vico / Canvas |
| BarChart | Compare categories | chart, table view, highlight | `chart.*` | react-native-svg (built) | fl_chart | Swift Charts | Vico / Canvas |
| DonutChart | Parts of a whole, ≤6. Grey, largest first; `palette="categorical"` for hues | chart, table view, highlight | `chart.*` | react-native-svg (built) | fl_chart | Swift Charts (SectorMark) | Canvas |
| Sparkline | Word-sized trend | — | `chart.mono-1` | react-native-svg (built) | CustomPainter | Swift Charts | Canvas |
| Icon | Lucide, 24px, 1.5 stroke, round caps | sm 20, md 24 | `size.icon*` | lucide-react-native@1.89.0 (`strokeWidth={1.5}`) | vendored SVGs via flutter_svg | vendored SVGs (asset catalog) | vendored SVGs → Vector Drawables |

## 0.5.0 notes
- `Button` / `IconButton` with `href` render a link with the same look. Use a link for navigation, a button for actions. Disabled links drop `href` and set `aria-disabled`.
- `Text` `headline-l` (56/36px) and `headline-m` (40/30px): Inter Medium for words. `display-*` (Space Grotesk 600) stays for numbers and short codes.
- Icons: `brand-linkedin`, `brand-github`, `brand-x` (Tabler, MIT, 1.5 stroke). Only to link to the matching profile.
- `Tooltip` wraps a non-focusable child (Badge, Icon) in a focusable span; the closed bubble takes no space.
- `AppShell` shows `brand` in the top bar below 905px. `TopBar` takes `leading`.
- `Grid` inside `AppShell` (or a `Col`) uses the content width for its 4/8/12 columns; elsewhere the window width.

## 0.6.0 notes
See [advanced-components.md](advanced-components.md) (references, keyboard, limits), [motion.md](motion.md) and [content-writing.md](content-writing.md).

## Refs and extra props
Every component forwards `ref` (React 18 and 19) and passes `id`, `style`, `data-*`, `aria-*` and event handlers through. Both go to the same element:

| Component | `ref` and extra props go to |
|---|---|
| Input, Textarea, Select, Checkbox, Slider, Combobox, AmountInput, PhoneInput, DatePicker | the native control (so `react-hook-form`'s `register` works) |
| Button, IconButton | the `<button>`, or the `<a>` with `href` |
| Toggle | the switch `<button>`. With `name` it also renders a hidden input that submits `name=value` when on |
| Menu, Popover | the trigger button (extra props go on the wrapper) |
| Dialog, Sheet, CommandPalette | the `<dialog>` |
| DataTable, charts | the root; only plain attributes (id, style, title, data-*, aria-*), because their own `on*` props are callbacks |
| Everything else | the root element |

`className` and `style` merge with the component's own. Your `aria-describedby` on a field is kept and read before the error and hint.

## Breakpoints
One set everywhere: tokens `breakpoint.sm` 600px, `md` 905px, `lg` 1240px. `Col` props `span` (below 600, of 4) · `sm` (600+, of 8) · `md` (905+, of 12). The Tailwind preset uses the same `screens`. CSS media queries repeat the numbers (CSS cannot read variables there); `npm run check` fails if they drift.

## API names
| Pattern | Name |
|---|---|
| Choice controls (Tabs, SegmentedControl, RadioGroup, Pagination, Combobox, Slider, Toggle) | `value` / `defaultValue` / `onChange(value)` |
| Native-backed fields (Input, Textarea, Select, Checkbox) | `onChange(event)`, like the DOM. Checkbox and Toggle also take `onCheckedChange(checked)` |
| Overlays (Dialog, Sheet, CommandPalette) | `open` + `onOpenChange(open)`; `onClose` also works |
| Disclosure (Accordion) | `open` (ids) / `defaultOpen` / `onOpenChange(ids)` |
| Neutral vs error (Alert, Badge, toasts) | `neutral` / `error` (`alert` for toasts is the same as `error`) |
| Destructive action | `Button variant="danger"`, Menu item `danger` |

## Writing rules
Full guide with Hindi: [content-writing.md](content-writing.md).
- Labels: verb first, sentence case in code; CSS uppercases mono labels (Latin only).
- Errors: say how to fix ("Use 8 characters or more"), not "Invalid".
- Numbers: real values, units in `caption` style ("72%", "9 H LEFT").
