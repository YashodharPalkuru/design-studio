# State matrix and edge cases

✓ built and tested · – not applicable · ✗ not built (gap). Source: `packages/react/src/monodot.css` and `e2e/`.

## States per component

| Component | Hover | Pressed | Focus | Disabled | Loading | Error | Empty |
|---|---|---|---|---|---|---|---|
| Button | ✓ | ✓ | ✓ | ✓ | ✓ spinner, `aria-busy` | – | – |
| IconButton | ✓ | ✓ | ✓ | ✓ | ✗ | – | – |
| Chip | ✗ | ✓ | ✓ | ✓ | – | – | – |
| Input, Textarea | ✗ | – | ✓ | ✓ | ✗ | ✓ message + dot | – |
| Select, DateField | ✗ | – | ✓ | ✓ | ✗ | ✓ | – |
| Combobox | ✓ option | ✓ | ✓ | ✓ | ✗ | ✓ | ✓ `emptyText` |
| Checkbox, Radio | ✗ | ✓ | ✓ | ✓ | – | ✗ | – |
| Toggle | ✗ | ✓ | ✓ | ✓ | ✗ | – | – |
| Slider | ✗ | – | ✓ | ✗ | – | – | – |
| SegmentedControl | ✗ | ✓ | ✓ | ✗ | – | – | – |
| Tabs | ✗ | ✓ | ✓ | ✗ | – | – | – |
| NavBar, Sidebar | ✓ | ✓ | ✓ | ✗ | – | – | – |
| ListItem | ✓ | ✓ | ✓ | ✗ | – | – | – |
| Accordion | ✓ | ✓ | ✓ | ✗ | – | – | – |
| Pagination | ✓ | ✓ | ✓ | ✓ prev/next at ends | – | – | – |
| Menu | ✓ | ✓ | ✓ | ✓ | – | ✓ `danger` item | – |
| Table | ✓ row | – | ✓ scroll region | – | ✓ skeleton rows | – | ✓ `empty` |
| Progress | – | – | – | – | ✓ indeterminate | – | – |
| Card | – | – | – | – | ✗ (compose with Skeleton) | – | – |
| FileUpload | – | – | ✓ | ✗ | ✗ upload progress | ✓ per file | ✓ list hidden |
| Alert | – | – | – | – | – | ✓ `error` | – |
| Toast | – | – | ✓ | – | – | ✓ `alert` | – |
| Dialog, Sheet, Popover | – | – | ✓ | – | ✗ | – | – |
| Tooltip | – | – | ✓ on focus | – | – | – | – |

**Gaps to know:** hover on form controls, disabled on Slider/Segmented/Tabs/ListItem, loading on IconButton/Input/Select/Combobox/FileUpload, sortable Table, tooltip on touch. All are additive and need no breaking change.

## Edge cases

| Case | Rule | Where tested |
|---|---|---|
| Long labels | Button, Chip, Tab: single line, grow with content (keep ≤ 20 characters). TopBar title: ellipsis. ListItem and Table cells: wrap. Card value: scales down in its column, then wraps. | `Card values scale…` |
| Large numbers | Dot-matrix values: 6 characters is the design limit. Use `formatCompactINR` for lakh/crore. | Card test |
| Many items | Menu and Combobox scroll at 280px. Tabs scroll horizontally. Pagination collapses with ellipsis. | Pagination, Combobox tests |
| No data | Table `empty`, EmptyState (one action), Combobox `emptyText`. | Table render test |
| Slow data | Skeleton for layout, Progress for known duration, Button `loading` for actions. | – |
| Indian scripts | `lang` set on the page: labels lose uppercase and tracking, line height 1.6, Noto fallback. | `Indian scripts…` |
| Right-to-left | Layout uses logical properties for the grid and containers; most components still use physical `left/right`. **Not supported yet.** | – |
| 200% zoom / text spacing | Layouts reflow; fixed-height controls (48px) do not grow with text spacing. Not tested with a screen magnifier. | – |
| Forced colours | Borders become visible on controls. | `Forced colours…` |
| Reduced motion | Animations drop to 1ms. | `Reduced motion…` |
| Touch | Hit area ≥ 44px on small controls. Hover styles only on hover devices. Tooltips do not appear on touch: never put essential information there. | `44px hit area` |
| Red budget | Red only for primary action, live indicator, error/destructive, focus ring. | `Red budget…` |
