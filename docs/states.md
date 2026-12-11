# State matrix and edge cases

✓ built and tested · – not applicable · ✗ not built (gap). Source: `packages/react/src/monodot.css` and `e2e/`.

## States per component

| Component | Hover | Pressed | Focus | Disabled | Loading | Error | Empty | Selected |
|---|---|---|---|---|---|---|---|---|
| Button | ✓ | ✓ | ✓ | ✓ | ✓ spinner, `aria-busy` | – | – | – |
| IconButton | ✓ | ✓ | ✓ | ✓ (`disabled` or `aria-disabled`) | ✗ | – | – | – |
| Chip | ✓ | ✓ | ✓ | ✓ | – | – | – | ✓ `aria-pressed`, inverse fill |
| Input, Textarea | ✗ | – | ✓ | ✓ | ✗ | ✓ Field pattern (below) | – | – |
| Select | ✗ | – | ✓ | ✓ | ✗ | ✓ Field pattern | – | – |
| DateField (deprecated) | ✗ | – | ✓ | ✓ | ✗ | ✓ Field pattern | – | – |
| Combobox | ✓ option | ✓ | ✓ + active option ring | ✓ field and options | ✗ | ✓ Field pattern | ✓ `emptyText` ("No results") | ✓ check icon |
| Checkbox, Radio | ✗ | ✓ | ✓ | ✓ | – | ✗ | – | ✓ |
| Toggle | ✗ | ✓ | ✓ | ✓ | ✗ | – | – | ✓ |
| Slider | ✗ | – | ✓ | ✗ (native only, no style) | – | – | – | – |
| SegmentedControl | ✓ | ✓ | ✓ | ✓ group or per option | – | – | – | ✓ `line-strong` ring + fill |
| Tabs | ✓ | ✓ | ✓ | ✓ per tab (arrows skip it) | – | – | – | ✓ indicator |
| NavBar, Sidebar | ✓ | ✓ | ✓ | ✗ | – | – | – | ✓ `aria-current` |
| ListItem | ✓ | ✓ | ✓ | ✗ | – | – | – | – |
| Accordion | ✓ | ✓ | ✓ | ✗ | – | – | – | – |
| Pagination | ✓ | ✓ | ✓ (kept at the ends) | ✓ prev/next `aria-disabled` at the ends | – | – | – | ✓ current page, inverse fill |
| Menu | ✓ | ✓ | ✓ | ✓ | – | ✓ `danger` item | – | – |
| Table | ✓ row | – | ✓ scroll region, only while it scrolls | – | ✓ skeleton rows | – | ✓ `empty` ("No data yet") | – |
| DataTable | ✗ | ✓ sort | ✓ grid cell, kept clear of the sticky header | – | ✓ skeleton rows, "Loading rows" | ✓ `error` + "Try again" | ✓ empty vs no results ("Clear filters") | ✓ checkbox + row fill |
| Calendar, DatePicker, DateRangePicker | ✓ day, preset | ✓ | ✓ | ✓ days (struck through); month buttons `aria-disabled` at `min`/`max` | – | ✓ Field pattern, format hint stays | – | ✓ filled day; range band with `line-strong` edges |
| CommandPalette, CommandButton | ✓ | ✓ | ✓ input + active option ring | ✓ item | ✗ | – | ✓ `emptyText` ("No results") | – |
| TreeView | ✓ | ✓ | ✓ | ✓ | ✗ | – | – | ✓ bar + weight |
| Field, Form, ErrorSummary | – | – | ✓ summary takes focus on submit | via the control | – | ✓ label, hint, error, control; summary links | – | – |
| Progress | – | – | – | – | ✓ indeterminate (held still under reduced motion) | – | – | – |
| Card | – | – | – | – | ✗ (compose with Skeleton) | – | – | – |
| FileUpload | – | – | ✓ (moves to the next file after Remove) | ✗ | ✗ upload progress | ✓ per file, alert icon + "Error:" | ✓ list hidden | – |
| Alert | – | – | – | – | – | ✓ `error` | – | – |
| Toast | ✓ action, close | ✓ | ✓ F8 or Tab; focus returns | – | – | ✓ `alert` | – | – |
| Snackbar | ✓ action, close | ✓ | ✓ F8 or Tab; focus returns | – | – | ✓ `alert` | – | – |
| LoadingRegion | – | – | focus stays put | – | ✓ delayed skeleton, `aria-busy`, "Loading …" then "… loaded" | – | – | – |
| Dialog, Sheet, Popover | – | – | ✓ | – | ✗ | – | – | – |
| Tooltip | – | – | ✓ on focus; Escape closes it wherever focus is | – | – | – | – | – |

**Field pattern (all inputs):** label, hint, error, then the control. The error has an alert icon and a hidden "Error: " prefix, so colour is not the only cue. The hint stays while the error shows. The control's `aria-describedby` is the error, then the hint. Input, Textarea, Select, Combobox, AmountInput, PhoneInput and the date pickers use it. FileUpload lists its per-file errors under the drop area with the same icon and prefix.

**Selected (one recipe):** a fill alone is under 3:1, so a selected row also gets a 2px ink bar on its inline-start edge and medium weight. Class `md-is-selected`; tokens `component.selection.bar-width`, `bar-color`, `font-weight`. Used by TreeView. SegmentedControl uses a `line-strong` ring instead.

**Active option (one recipe):** in a listbox, DOM focus stays in the input, so the option Enter will pick (the `aria-activedescendant` target) gets the focus ring, inset. Class `md-is-active-desc`. Used by Combobox and CommandPalette.

**Gaps to know:** hover on form controls (Input, Select, Checkbox, Toggle) and on DataTable sort buttons and rows; disabled on Slider (no style), NavBar/Sidebar, ListItem, Accordion, CommandButton, range presets and Pagination page numbers; loading on IconButton, Input, Select, Combobox, FileUpload, CommandPalette and TreeView; sortable `Table` (use `DataTable`); tooltip on touch. Range presets show "selected" by fill and `aria-pressed` only (no bar yet). All are additive and need no breaking change.

## Edge cases

| Case | Rule | Where tested |
|---|---|---|
| Long labels | Button, Chip, Tab: single line, grow with content (keep ≤ 20 characters). TopBar title and CommandPalette items: ellipsis. ListItem, Table cells and TreeView labels: wrap. Card value: scales with its column, then shrinks to fit; it never wraps. | `Card values scale…`, `Card: a display value never wraps…`, `TreeView: … long labels wrap` |
| Large numbers | Display values: 7 characters is the design limit (`₹99,999`, `₹12.5 L`). Use `formatCompactINR` for lakh/crore. | Card test, `india-extra.test.mjs` |
| Many items | Combobox lists scroll at 280px; CommandPalette at `component.command.list-max-height`. Menu does not scroll: keep it short, and use a Combobox for long lists. Tabs scroll horizontally. Pagination collapses with an ellipsis that screen readers read as "Pages 5 to 18 skipped". Toasts: 3 visible, the rest queue with "+N more". | Pagination, Combobox, toast tests |
| No data | Table `empty` (default "No data yet"), DataTable empty (first use) vs no results, EmptyState (one action), Combobox `emptyText`. | Table render test |
| Slow data | Skeleton for layout, Progress for known duration, Button `loading` for actions, `LoadingRegion` to delay skeletons and announce start and end. | `LoadingRegion…` |
| Indian scripts | `lang` set on the page: labels lose uppercase and tracking, line height 1.6, Noto fallback. | `Indian scripts…` |
| Right-to-left | Partly supported. Arrow keys follow the reading direction in Tabs, Calendar, DataTable and TreeView (`logicalKey`). Direction icons mirror (breadcrumb, pager, back, chevrons, calendar month buttons). Select/Combobox chevron, DataTable search icon and list dividers use logical properties. Some components still use physical `left/right`; check RTL pages by eye. | `A14…`, `A15…`, `DataTable: RTL arrows…` |
| 200% zoom / text size | Layouts reflow. Controls use `min-height`, so they grow with larger text. Chart margins follow the rendered label size. Not tested with a screen magnifier. | `Default font size 200%…`, `Charts at 200% text size…` |
| Focus not obscured | A sticky `SiteHeader` sets `scroll-padding-top` on `<html>`; visible toasts set `scroll-padding-bottom`; the DataTable sticky header row never covers the focused cell. | `A6…`, `A8…`, `DataTable: sticky header…` |
| Toast during a modal | While a modal Dialog is open, toasts render inside it (top layer), so they stay visible and clickable. Escape on a focused toast closes the toast, not the dialog. | `S6…` |
| Forced colours | Borders become visible on controls. | `Forced colours…` |
| Reduced motion | Animations drop to 1ms. Indeterminate Progress shows a still segment; the Button spinner shows three solid dots. | `Reduced motion…` |
| Touch | Hit area ≥ 44px on small controls, including tabs and pager buttons. Hover styles only on hover devices. Tooltips do not appear on touch: never put essential information there. | `44px hit area`, `A30…` |
| Red budget | Red only for primary action, live indicator, error/destructive, focus ring. | `Red budget…` |
