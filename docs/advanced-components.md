# Advanced components (0.6.0)

Built by reference: each component follows a WAI-ARIA Authoring Practices (APG) pattern for roles and keys, and copies behaviour from 2 or 3 mature systems. No new runtime dependencies.

| Component | Import | APG pattern | Behaviour references | What we took |
|---|---|---|---|---|
| DataTable | `@studio/monodot-react/data-table` | [Grid (data grid)](https://www.w3.org/WAI/ARIA/apg/patterns/grid/), [Sortable table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/) | [TanStack Table](https://tanstack.com/table/latest), React Aria Table, GOV.UK table | Controlled-or-internal state and `manual` server mode (TanStack); one tab stop + arrow keys (APG); `aria-sort` on headers; numbers sort largest first on first click |
| Calendar, DatePicker, DateRangePicker | `@studio/monodot-react/dates` | [Date picker dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) | [React Aria DateRangePicker / RangeCalendar](https://react-spectrum.adobe.com/react-aria/DateRangePicker.html), GOV.UK date input | Text entry always allowed (picker optional); range = click start, click end, preview between (React Aria); PageUp/PageDown months, Shift for years (APG) |
| Toast queue, Snackbar | `@studio/monodot-react` (`useToast`, `useSnackbar`) | Live regions (`status` / `alert`) | [Radix Toast](https://www.radix-ui.com/primitives/docs/components/toast), [Material 3 Snackbar](https://m3.material.io/components/snackbar/guidelines), Sonner | F8 to reach the region and pause on hover/focus/hidden tab (Radix); one snackbar at a time, action keeps it ≥10s (M3); stack with a "+N more" count instead of dropping (Sonner) |
| CommandPalette | `@studio/monodot-react/command` | [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) inside [modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) | [cmdk](https://github.com/pacocoursey/cmdk), [Ariakit Combobox](https://ariakit.org/components/combobox), Linear/Raycast | Groups + ranked filter (prefix > word > substring > keyword > fuzzy, cmdk); focus stays in the input, `aria-activedescendant` (APG); ⌘K / Ctrl+K, ignores IME composition |
| CommandButton | `@studio/monodot-react/command` | Button with `aria-keyshortcuts` | Linear, GitHub search button | Opens the palette; shows the platform shortcut (⌘K or Ctrl+K) as a `kbd` hidden from screen readers |
| TreeView | `@studio/monodot-react/tree` | [Tree view](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) | [React Aria Tree](https://react-spectrum.adobe.com/react-aria/Tree.html), Ariakit, VS Code explorer | Roving tabindex, Right/Left open/close/parent, type-ahead, `*` expands siblings (APG); single/multiple/none selection (React Aria) |
| Field, Form, ErrorSummary | `@studio/monodot-react/forms` | Form labels and errors (WCAG 3.3.1, 3.3.3) | [GOV.UK error summary](https://design-system.service.gov.uk/components/error-summary/) and [error message](https://design-system.service.gov.uk/components/error-message/), React Hook Form | Summary on submit, takes focus, links jump to fields; label, hint, error, then the control, for every Monodot input; validate on submit, then live (GOV.UK). `Field` is also exported from the root |
| AmountInput, PhoneInput | `@studio/monodot-react/forms` | — | Razorpay/UPI app inputs, GOV.UK "don't break paste" | ₹ lakh/crore grouping while typing with a stable caret; +91 prefix; paste "+91 98765-43210" works; you store plain digits |
| PageTransition, LoadingRegion, Skeleton* | `@studio/monodot-react/motion` | WCAG 2.3.3, 2.2.2 | Material 3 motion, IBM Carbon motion | Tokens for duration, easing, distance; no movement under reduced motion; skeleton only after 300ms (see [motion.md](motion.md)) |

Links were current when written (Dec 2026); the build container could not open them, so they were not re-checked live.

## DataTable

```js
<DataTable caption="Invoices" columns={[
  { key: 'name', label: 'Invoice', sortable: true },
  { key: 'city', label: 'City', sortable: true, filter: 'select' },
  { key: 'amt', label: 'Amount', numeric: true, sortable: true, render: (r) => formatINR(r.amt) },
]} rows={rows} selectable rowLabel={(r) => r.name} bulkActions={(rs) => <Button size="sm">Export {rs.length}</Button>} maxHeight={480} />
```

| Feature | How |
|---|---|
| Sort | Header buttons; `aria-sort`; text uses numeric collation ("Item 2" before "Item 10"); empty values last; stable. Each change is announced ("Sorted by Amount, descending") |
| Filter | Search box (all `searchable` columns) + `filter: 'select'` per column; result count announced |
| Columns | "Columns" popover with checkboxes; the last visible column cannot be hidden |
| Pages | 10/25/50 rows, `Pagination`, "1–10 of 57" |
| Selection | Checkbox column; header is indeterminate when some are selected; selects all **filtered** rows; bulk bar with "Clear selection" (focus moves to the select-all checkbox). Rows are keyed by `id` or `rowKey`; rows without one fall back to their index in `rows` (same on every page and in `bulkActions`) with a development warning |
| States | `loading` (skeleton rows), `error` (string or element) + `onRetry`, empty (first use) vs no results (with "Clear filters", which returns focus to the search box) |
| Keyboard | Tab enters the grid once; arrows (mirrored in `dir="rtl"`), Home/End, Ctrl+Home/End, PageUp/PageDown; Space toggles a row checkbox; Tab leaves. When paged, the grid has `aria-rowcount` and rows `aria-rowindex`. `keyboardNavigation={false}` gives a plain table (better for read-only data with screen readers in browse mode) |
| Sticky header | `maxHeight` makes the body scroll under a sticky header; keyboard focus scrolls so the header never covers the focused cell |
| Phones | Below 600px **container** width each row becomes a card (first column as title, the rest as label/value). A bar above the cards keeps "Select all (n)" and a "Sort by" select (column and direction). `layout="table"` to keep the table |
| Server data | `manual` + `totalRows`; listen to `onSortChange`, `onQueryChange`, `onFiltersChange`, `onPageChange` |

## Dates (India first)

- A date is `'YYYY-MM-DD'` with no time zone. "Today" is the date in IST (UTC+05:30) on any device.
- Input is day first: 31/03/2027, 31-3-27, 31.03.2027 all work. Impossible dates (31/02) get "Enter a real date, like 31/03/2027".
- Weeks start on Sunday (CLDR for India); `weekStart={1}` for Monday.
- Presets: Today, Yesterday, Last 7 days, Last 30 days, This month, Last month, This financial year, Last financial year (1 April – 31 March).
- `locale="hi"`: Hindi month and day names, buttons, presets, messages; `lang="hi"` on the panel. Digits stay 0-9 (CLDR default for Hindi).
- Phones: one month in a bottom sheet over a scrim, with a handle (like `Sheet`); a tap on the scrim closes it. Desktop: two months side by side.
- Fields use the forms `Field` layout: label, format hint, error (alert icon, hidden "Error:"), then the inputs. The DD/MM/YYYY hint stays visible next to an error.
- The calendar sizes its day cells to its container, not the window (44px down to 33px; narrower boxes scroll sideways). Range inputs stack below about 22rem so the whole date shows.
- Previous/Next month at `min`/`max` are `aria-disabled` and keep focus; Escape always closes the popup. In right-to-left pages ArrowLeft/ArrowRight follow the reading direction.
- The range between start and end has `--line-strong` top and bottom edges: the fill alone is under 3:1.
- The popup is named from `label` even when it is JSX ("Choose date: <label>").
- Hindi preset labels and messages are a first pass; they still need review by a native speaker.

## TreeView and CommandPalette

- TreeView: the selected row has an ink bar on its inline-start edge and medium weight (`md-is-selected`), not only a fill. Long labels wrap instead of being cut off. With `selectionMode="none"` Enter on a parent opens or closes it, like a click. In right-to-left pages ArrowLeft opens and ArrowRight closes.
- CommandPalette: the active option (the `aria-activedescendant` target) gets the focus ring (`md-is-active-desc`) as well as the fill. The Enter that finishes an IME composition (Hindi or Telugu transliteration keyboards) does not run a command.

## Toasts

```js
const toast = useToast();
toast('Invoice saved');
toast('Payment failed', { variant: 'alert' });     // assertive live region
toast.snackbar('Invoice archived', { action: { label: 'Undo', onClick: undo } });
toast.promise(save(), { loading: 'Saving…', success: 'Saved', error: 'Could not save' });
```

Up to 3 toasts at once; more wait in a queue with a "+N more" count. The limit is the `ToastProvider` `max` prop; without it, the provider reads `--component-toast-max-visible` (3) from the page once, on mount. Durations work the same way (`duration`, `snackbarDuration`, else `--component-toast-duration` 4000 and `--component-snackbar-duration` 6000; a message with an action stays at least 10000). Timers pause while the pointer or focus is inside, and while the tab is hidden. F8 moves focus to the first (oldest) visible message; Escape dismisses the focused message. Focus then returns to where it was before F8, Tab or a click into the region.

While a modal `Dialog` or `Sheet` is open, the toast region moves inside it and is shown as a manual popover, so toasts stay above the backdrop and clickable. Escape on a focused toast closes the toast, not the dialog. A toast is at least 48px tall.

## Known limits

- DataTable: no column resizing, no virtualised rows (use `manual` paging above a few thousand rows), no editable cells.
- TreeView: no drag and drop, no lazy loading built in (load children, then pass new `items`).
- CommandPalette: flat commands; nested pages ("Go to › Project") are not built.
- Calendar: Gregorian only; no Indian national (Saka) calendar or Hindu lunar dates.
- React Native: AmountInput, PhoneInput, ErrorSummary, toasts, Calendar, DateRangePicker, SkeletonText. DataTable, TreeView and CommandPalette are web only (desktop patterns). Not run on a device.
