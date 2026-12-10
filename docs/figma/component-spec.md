# Monodot component spec (Figma rebuild sheet)

Build each component as a Figma component set with auto layout, bound to variables. Names below are Figma variable names (`/`). Resolved values per mode: [REFERENCE.md](../../dist/monodot/figma/REFERENCE.md). Web source of truth: `packages/react/src/monodot.css`; if they disagree, the CSS wins and this sheet is out of date.

## Shared rules

| Rule | Figma build |
|---|---|
| Text styles | `label` and `caption` = Space Mono, Text case **Upper**. `body`, `body-s`, `heading`, `title` = Inter. Display numbers = Space Grotesk SemiBold 600 (`display-*`), tracking −3 / −2.5 / −2 % |
| Focus | Outside stroke `component/focus-ring/width` (2), colour `component/focus-ring/color`, 2px gap (`component/focus-ring/offset`). Rows and menu items: inside stroke instead |
| Hover | Fill `color/surface-2` (secondary/ghost/rows). Primary: same fill, +8% brightness. Inverse: 88% opacity. Desktop only |
| Pressed | Extra top layer filled with the current text colour at `opacity/pressed` (12%) |
| Disabled | Whole instance opacity `opacity/disabled` (40%) |
| Hit area | Controls under 44px (`component/hit/min`) get an invisible 44×44 frame around them for prototypes |
| Icons | Lucide, 24 (`size/icon`) or 20 (`size/icon-sm`), stroke 1.5, round caps, colour = text colour |
| Red budget | Red (`color/accent`, `color/accent-text`, `color/focus`) only for: primary action, live/recording dot, errors and destructive actions, focus ring. Selection states (toggle on, tabs, nav, sidebar, progress) use ink |
| Density | Variant `density=compact`: 36px controls, 44px rows. Touch screens keep 48px |
| Motion (prototype) | `duration/fast` 160ms for hover/colour, `duration/base` 240ms for enter; ease `cubic-bezier(0.2, 0, 0, 1)` |

## Actions

| Component | Auto layout | Size | Fill / stroke | Radius | Text | Variants | States |
|---|---|---|---|---|---|---|---|
| Button | Horizontal, centre, gap `space/2`, pad-x `component/button/padding-x` | H `component/button/height-md` (48); sm `component/button/height-sm` (36), pad-x `space/4` | secondary: none / 1px `component/button/border-secondary`. primary: `component/button/bg-primary`, text `component/button/fg-primary`. inverse: `color/inverse`, text `color/on-inverse`. ghost: no stroke, pad-x `space/3` | primary md: `component/button/radius-primary` (pill). All others: `component/button/radius` (8) | label | variant=primary/secondary/inverse/ghost; size=md/sm; icon=none/leading | default, hover, pressed, focus, disabled, loading (3 dots 4px, gap 3, current colour) |
| IconButton | Centre | `component/icon-button/size` (48); sm `component/icon-button/size-sm` (36) | default: 1px `color/line-strong`. ghost: no stroke. primary: `color/accent`, icon `color/on-accent` | `component/icon-button/radius` (pill) | — | variant=default/ghost/primary; size | as Button |
| Link | Horizontal, gap `space/1` | Hug | Text `color/ink`, underline 1px, offset 3 | — | inherits | external=yes (16px arrow icon) | hover: underline 2px; focus |
| Chip | Horizontal | H 32, pad-x `space/3`; remove "x" 28×28 | 1px `color/line-strong`. on: fill `color/inverse`, text `color/on-inverse` | pill | body-s | selected=on/off; removable | default, pressed, focus, disabled |

## Inputs

| Component | Auto layout | Size | Fill / stroke | Radius | Text | Variants | States |
|---|---|---|---|---|---|---|---|
| Field (wrapper) | Vertical, gap `space/2`: label → control → hint | Fill width | Label `color/ink-2`; hint `color/ink-2`; error hint `color/accent-text` with 4px dot | — | label (label), body-s (hint) | hint=none/help/error; counter (caption) | — |
| Input | Horizontal, pad-x `component/input/padding-x` | H `component/input/height` (48) | `component/input/bg` / 1px `component/input/border` | `component/input/radius` (8) | body; placeholder `color/ink-2` | — | default, focus (stroke `color/ink` + focus ring), error (stroke `component/input/border-error`), disabled |
| Textarea | As Input, pad-y `space/3` | Min H 96 | as Input | as Input | body | counter | as Input |
| Select / DateField | As Input + 20px chevron/calendar icon right 14, `color/ink-2` | 48 | as Input | as Input | body | — | as Input |
| Combobox | Input + list below (gap 4): pad `space/1`, max H 280 | Option min H `component/menu/item-height` (44) | List `color/surface` + `shadow/2`; active option `color/surface-2` | list `radius/md`, option `radius/sm` | body | — | open, option active, option disabled, empty |
| Checkbox | Horizontal, gap `space/3`, box top-aligned (+2) | Box `component/checkbox/size` (20) | off: `color/surface` / 1.5px `component/checkbox/border`. on: `component/checkbox/bg-checked`, check mark 2px `component/checkbox/mark` | `component/checkbox/radius` (6) | body + body-s description `color/ink-2` | checked | off, on, pressed (stroke `color/ink`), focus, disabled |
| Radio | As Checkbox | 20 | as Checkbox; on: 8px dot `color/on-inverse` | pill | as Checkbox | checked | as Checkbox |
| Toggle | Absolute thumb | `component/toggle/width` × `component/toggle/height` (48×28); thumb 16, inset 5, travels 20 | off: `component/toggle/track-off` / 1px `color/line-strong`, thumb `component/toggle/thumb-off`. on: `component/toggle/track-on`, thumb `component/toggle/thumb-on` | pill | — | on/off | off, on, pressed (90% brightness), focus, disabled |
| Slider | Track 4px + thumb; value readout Space Grotesk Bold 20/24 above | Thumb `component/slider/thumb` (20) with 4px `color/bg` ring | Track `component/slider/track`, fill `component/slider/fill`, thumb `color/ink` | pill | Doto value | — | default, focus, disabled |
| SegmentedControl | Horizontal, pad + gap `space/1` | Item pad 10 × `space/4` | `component/segmented/bg`; selected item `component/segmented/selected-bg` + `shadow/1`, text `color/ink`; others `color/ink-2` | `component/segmented/radius` (pill) | label | items 2–4 | selected, pressed, focus |
| FileUpload | Horizontal, gap `space/3`, pad `space/5` | Fill width | `color/surface` / 1px **dashed** `color/line-strong`; drag-over: `color/surface-2`, stroke `color/ink` | `radius/md` | body-s | file row: min H 44, `radius/sm` | idle, drag-over, with files, error |

## Navigation

| Component | Auto layout | Size | Fill / stroke | Radius | Text | Variants | States |
|---|---|---|---|---|---|---|---|
| Tabs | Horizontal, gap `component/tabs/gap` (24); 1px bottom `color/line` | Tab pad-y `space/3` | Text `color/ink-2`; selected `color/ink` + 4px dot `component/tabs/indicator` centred on the line | — | label | — | selected, pressed (70%), focus |
| NavBar (bottom) | Horizontal, pad + gap `space/1` | Item `component/nav/item-size` (56) min, pad-x `space/3`; icon + 4px dot, gap 2 | Bar `color/surface` + `shadow/1`; current item `color/surface-2`, text `color/ink`, dot `component/nav/indicator`; others `color/ink-2` | pill (bar and items) | — | items 3–5 | current, hover, pressed, focus |
| TopBar | Horizontal, gap `space/2`, pad-x `space/2` | Min H `component/topbar/height` (64) | none | — | heading (title, truncate) | back=yes/no; actions 0–3 IconButtons (ghost) | — |
| Sidebar | Vertical, gap `space/4`, pad `space/4` × `space/3` | W `component/sidebar/width` (248); collapsed `component/sidebar/width-collapsed` (80) | `color/surface`; item current/hover `color/surface-2`, current icon `component/sidebar/active-icon` | `radius/lg`; items pill | body (items), caption (badge) | collapsed=yes/no | item: current, hover, pressed, focus |
| Breadcrumb | Horizontal wrap, gap `space/1` | Link min H 24; separator 16px chevron `color/ink-3` | Links `color/ink-2`, current `color/ink` | — | body-s | — | — |
| Pagination | Horizontal, gap `space/1` | Button min 36×36, pad-x `space/2` | Text `color/ink-2`; current page `color/inverse` + `color/on-inverse`; gap "…" `color/ink-3` | pill | label | — | current, hover, pressed, focus |

## Content

| Component | Auto layout | Size | Fill / stroke | Radius | Text | Variants | States |
|---|---|---|---|---|---|---|---|
| Card | Vertical, gap `space/3`, pad `component/card/padding` (24; 16 on phones) | Fill | `component/card/bg`; raised: + `shadow/1` | `component/card/radius` (28) | label (head, `color/ink-2`), Space Grotesk display-l value, tracking −2 %, tabular figures (min `component/card/value-min-size`), body-s body | raised; live dot (8px `color/accent`) | — |
| List / ListItem | Rows: horizontal, gap `space/4`, pad `space/3` × `space/4` | Min H `component/list/row-min-height` (56) | List `color/surface`; divider 1px `component/list/divider` from x=56 | `component/list/radius` (16) | body title, body-s sub, label meta | leading icon/avatar; trailing meta/chevron/toggle | clickable: hover, pressed, focus (inside) |
| Accordion | As List; header row + panel pad 0 × `space/4` × `space/4` | Header min H 56 | `color/surface`; dividers `color/line`; chevron `color/ink-2` rotates 180° open | `radius/md` | body header, body-s panel `color/ink-2` | expanded | hover, pressed, focus |
| Table | Cells pad `space/3` × `component/table/cell-padding-x` | Fill | Wrapper `color/surface`; rows 1px `component/table/divider`; header text `component/table/header` | `radius/md` | caption (header), body-s (cells); numbers right-aligned, tabular | — | row hover `color/surface-2` |
| Badge | Horizontal, gap 6, pad-x `space/2` | H `component/badge/height` (24) | neutral `component/badge/bg`; outline 1px `color/line-strong`; accent `color/accent`/`color/on-accent`; inverse `color/inverse`/`color/on-inverse`; optional 6px dot | `component/badge/radius` (pill) | caption | variant ×4; dot | — |
| Avatar | Centre | `component/avatar/sm|md|lg` (32/40/64) | `color/surface-2`, initials `color/ink`; photo greyscale | pill | caption / label / heading by size | size; image/initials | — |
| Text | — | — | `color/ink`; secondary `color/ink-2` | — | one of the 9 styles | style ×9 | — |
| Divider | 1px `color/line`; labelled: line–caption–line, gap `space/3` | Fill | — | — | caption `color/ink-2` | horizontal, vertical, labelled | — |
| EmptyState | Vertical centre, gap `space/3`, pad `space/8` × `space/5` | Fill | Glyph Space Grotesk display-xl `color/ink-3` | — | heading title, body-s body (max ~36ch) + 1 Button | — | — |
| Icon | — | 24 / 20 | current colour | — | — | 64 Lucide icons | — |

## Feedback and overlays

| Component | Auto layout | Size | Fill / stroke | Radius | Text | Variants | States |
|---|---|---|---|---|---|---|---|
| Alert | Horizontal, gap `space/3`, pad `space/4` | Fill | `color/surface` + `shadow/1`; error: `color/accent-soft`, icon/title `color/accent-text`, body `color/ink` | `radius/md` | body 500 title, body-s body | info / error | — |
| Toast | Horizontal, gap `space/3`, pad `space/2` `space/2` `space/2` `space/4` | Min H 48, max W 480 | `component/toast/bg`, text `component/toast/fg` | `component/toast/radius` (16) | body-s; action = label underlined | action, close (32×32) | shows for `component/toast/duration` (4s) |
| Tooltip | Pad 6 × `space/2`, 8 from anchor | Hug | `component/tooltip/bg`, text `component/tooltip/fg` | `radius/sm` | caption | top / bottom | appears after `component/tooltip/delay` (400ms) |
| Menu | Vertical, pad `space/1`; 4 below anchor | Min W `component/menu/min-width` (200); item H `component/menu/item-height` (44), pad-x `space/3`, gap `space/3` | `color/surface` + `shadow/2`; item hover/focus `color/surface-2`; danger text `color/accent-text`; separator 1px `color/line` | `component/menu/radius` (16); items `radius/sm` | body | start / end aligned | item: hover, pressed, focus (inside), disabled, danger |
| Popover | Pad `space/4`; 4 below anchor | W 240–360 | `color/surface` + `shadow/2` | `radius/md` | body-s | start / end | — |
| Dialog | Vertical, gap `space/3`, pad `space/5`; actions right, gap `space/2` | W `component/dialog/max-width` (440) | `component/dialog/bg` + `shadow/2`; backdrop `component/dialog/scrim` | `component/dialog/radius` (28) | heading title, body text `color/ink-2` | ≤ 2 actions | enter: fade + 8px rise, `duration/base` |
| Sheet | As Dialog, bottom-anchored; handle 40×4 `component/sheet/handle` | W `component/sheet/max-width` (640) | as Dialog | top corners `radius/lg` | as Dialog | — | enter: 40px rise |
| Progress | Bar H `component/progress/height` (4) | Fill | Track `component/progress/track`, fill `component/progress/fill`. Dots: `component/progress/dot-size` (8), gap 6; done `color/ink-2`, current `color/ink` | pill | — | bar / indeterminate (30% segment) / dots | — |
| Skeleton | — | Any | `color/surface-2`, pulse to 50% over `component/skeleton/duration` | match content | — | line / block / circle | — |

## Layout

| Component | Spec |
|---|---|
| Grid | 4 cols, gap `space/4`, margin `space/4` (< 600) · 8 cols, gap `space/5`, margin `space/6` (600–904) · 12 cols (≥ 905, `breakpoint/md`). Max content 1200 |
| AppShell | < 905: content + floating NavBar 16 above bottom. ≥ 905: Sidebar left (inset `space/3`), no NavBar |
| Phone type | Below 600 use `-compact` text styles (display-xl 48/52, display-l 36/40, title 24/30) |
