# Monodot Figma library: build spec

How to build the Monodot component library in Figma so it matches code one-to-one. Three documents work together:

| Document | Answers |
|---|---|
| [README.md](README.md) | How to import the tokens as Figma variables (done by `npm run figma`) |
| This page | File structure, naming, variant structure, auto layout rules, build order, QA |
| [library-components.md](library-components.md) | Generated checklist: every component set with its variant properties, states, text/boolean/swap properties and variant count |
| [component-spec.md](component-spec.md) | Measurements per component (padding, size, fills, radius) bound to variables |

Nothing here has been built or checked in a real Figma file (no Figma access from this repo).

## Plan needed

| Need | Figma plan | Source |
|---|---|---|
| Publish components, styles, variables as a library | Professional or higher (not Starter) | Figma plans and features |
| Dark + Light as modes in one collection | Professional: up to 10 modes per collection | same |
| Dev Mode, Code Connect | Professional or higher | same |
| Branching and merging | Organization or Enterprise only | same |

Professional: $12/editor/month billed yearly or $15 monthly on the pricing page (≈ ₹1,112–1,390 at ₹92.66/USD). Confirm on the page before buying: the copy read here was undated.

With Professional and no branching, work in a **copy** of the library file for big changes and paste back, or change in place and publish small, frequent updates.

## File structure

One file, **Monodot Library**. Pages in this order:

| Page | Contents |
|---|---|
| Cover | Name, version (`v0.5.0`), status, link to the docs site |
| Read me | Short rules from this page, how to switch modes, how to report a bug |
| Foundations | Variables (imported), 9 text styles + `-compact` styles, 3 effect styles, layout grid styles (4/8/12 columns from `component-spec.md` → Layout) |
| Icons | `Icon` set: 64 Lucide icons, 24 and 20 px, stroke 1.5 |
| Actions · Inputs · Navigation · Content · Feedback and overlays · Charts · Layout | One page per group, sets in the order of `library-components.md` |
| _Internal | Building blocks not for designers (`_Field`, `_FocusRing`, `_HitArea`, `_Spinner`, item components) |
| Playground | Example screens built only from library instances, both modes. Used for QA |

Components on _Internal start with `_` so they are not published as library assets.

## Naming

| Thing | Rule | Example |
|---|---|---|
| Component set | Code name, PascalCase, exactly | `Button`, `SegmentedControl` |
| Variant property | Code prop name, exactly | `variant`, `size`, `orientation` |
| Variant values | Code values, exactly, lowercase | `primary`, `sm`, `vertical` |
| On/off variant | Prop name, values `false` / `true` | `checked=true`, `selected=false` |
| Interaction state | Variant property `state` | `default`, `hover`, `pressed`, `focus`, `disabled`, `loading`, `error` |
| Boolean property | Prop name, shows/hides one layer | `dot`, `live`, `raised` |
| Text property | Prop name; `children` is `label` | `label`, `hint`, `title` |
| Instance swap | Prop name | `icon` (preferred values: Icon set) |
| Repeated child | `<Set>/Item` | `Tabs/Item`, `NavBar/Item` |
| Internal parts | `_<Set>/<Part>` | `_Button/Spinner` |
| Layers | What it is, not how it was made | `label`, `icon`, `container`, `indicator`; never `Frame 12` |

Property order in the panel: variant properties in code order, then `state`, then booleans, text, swaps.

Why exact code names: Dev Mode and Code Connect show the designer's choices as props; `variant=primary` needs no translation.

## Variant structure

1. Build the **default** variant first, fully bound to variables. Duplicate it for the others.
2. One variant per combination of variant properties × `state`. Counts are in `library-components.md` (Button = 4 variants × 2 sizes × 6 states = 48).
3. Sets over ~60 variants get slow to edit: split visual variants (keep) from states (move to interactive components). None exceed that today.
4. `focus` is a separate state with the focus ring layer visible; do not combine it with `hover`.
5. `disabled` = whole instance at `opacity/disabled` (40%). No other changes.
6. `loading` (Button only): label hidden, `_Button/Spinner` shown, width unchanged.
7. Optional props become **boolean** properties when they show/hide a layer (`dot`, `live`); **variants** when they change styling (`raised` on Card could be either: use boolean for shadow on/off).
8. Arrays (`items`, `options`, `tabs`) become a frame of `<Set>/Item` instances (3 by default). Designers duplicate or hide items.

## Auto layout rules

| Rule | Detail |
|---|---|
| Everything is auto layout | No groups, no absolute position except: Toggle thumb, Badge on NavBar/Sidebar items, focus ring, hit area |
| Bind spacing | Padding and gap use `space/*` or `component/*` variables. No typed numbers |
| Bind size | Fixed heights use component variables (`component/button/height-md` = 48) |
| Resizing | Controls: width **Hug**, height **Fixed**. Fields, Card, List, Table, Alert: width **Fill**. Text in buttons: **Auto width**; in fields and rows: **Fill** + truncate (1 line) or wrap (ListItem, Table) as in `docs/states.md` |
| Min width | Buttons: none (label decides). Inputs: 120. Dialog: max `component/dialog/max-width` |
| Focus ring | `_FocusRing` absolute layer, 2 px stroke `component/focus-ring/color`, 2 px outside (`component/focus-ring/offset`), hidden except `state=focus` |
| Hit area | `_HitArea` 44 × 44 transparent absolute layer on controls under 44 px (sm sizes, Toggle, Chip remove) |
| Icons | Instance of `Icon`, colour bound to the text colour variable of the parent |
| Long text test | Every component with a `label`/`title`: try 3 and 30 characters. Nothing overlaps; behaviour matches `docs/states.md` → Edge cases |
| Responsive | Fill-width components resize from 320 to 1200 without breaking |

## Variables, styles, modes

| Rule | Detail |
|---|---|
| Colour | Fills and strokes bind to **Monodot Theme** variables (`color/*`, `component/*`). Never Primitives, never hex |
| Type | Only the Monodot text styles. `label` and `caption` are uppercase via the style |
| Effects | `shadow/1`, `shadow/2` effect styles only |
| Modes | Components have no fixed mode. Set Dark/Light on the page or frame. Check every set in both before publishing |
| Red budget | Red variables only where `component-spec.md` → Shared rules allows (primary action, live dot, error/destructive, focus) |

## Prototype interactions

Use **interactive components**: on the `default` variant, "While hovering → `state=hover`", "While pressing → `state=pressed`". Toggle/Checkbox/Chip: "On click → `checked`/`selected` = opposite". Motion: `duration/fast` (160 ms), ease `cubic-bezier(0.2, 0, 0, 1)`.

## Descriptions and links

Each component set description: one line of purpose (from the docs site), "Code: `@studio/monodot-react` `<Button>`", and the docs page link (`c-Button.html` on the hosted docs site). Add accessibility notes from the docs page's Keyboard table where they affect design (e.g. Tabs: arrow keys move focus).

## Build order and checklist

Tick in `library-components.md` as you go.

### Phase 0: Foundations (½ day)
- [ ] Import variables (README route A). Check `color/bg` aliases `color/neutral/1000` in Dark
- [ ] Text styles: 9 + `-compact`, bound to `type/*` variables
- [ ] Effect styles `shadow/1`, `shadow/2`; layout grids 4/8/12
- [ ] `_FocusRing`, `_HitArea`, `_Spinner`, `_Field` (label + control + hint, hint=none/help/error)
- [ ] `Icon` set from `vendor/lucide-static-1.89.0` (the 64 icons in `packages/react/src/icons.js`), sizes md/sm

### Phase 1: Atoms (1 day)
- [ ] Text, Badge, Avatar, Divider, Link, Skeleton

### Phase 2: Actions and inputs (2 days)
- [ ] Button, IconButton, Chip
- [ ] Input, Textarea, Select, DateField, Combobox (uses `_Field`)
- [ ] Checkbox, RadioGroup, Toggle, Slider, SegmentedControl, FileUpload

### Phase 3: Navigation and content (2 days)
- [ ] Tabs, NavBar, TopBar, Sidebar, Breadcrumb, Pagination, SiteHeader
- [ ] Card, List, ListItem, Accordion, Table, Timeline, EmptyState

### Phase 4: Feedback, overlays, charts, layout (1½ days)
- [ ] Alert, Toast, Progress, Tooltip, Menu, Popover, Dialog, Sheet
- [ ] Charts: frames with sample data bound to `color/chart/*` (not data-driven; for layout only)
- [ ] AppShell: phone (NavBar) and desktop (Sidebar) variants

### Phase 5: QA and publish (½ day)
- [ ] Per set: property names and values match `library-components.md`
- [ ] Per set: no hex fills (Selection colors panel shows only variables)
- [ ] Per set: both modes, long-text test, resize test
- [ ] Playground page: rebuild 2 screens from `sites/portfolio` and the showcase AppShell from instances only
- [ ] Compare 5 sets against the docs site playground side by side (Button, Input, Tabs, Card, Dialog)
- [ ] Publish with description `Monodot vX.Y.Z` = the package version in `CHANGELOG.md`

About 7½ working days for one designer. Estimate, not measured.

## Keeping Figma and code in step

| When | Do |
|---|---|
| A token changes | `npm run figma`, re-import into the existing collections (README → Updating later) |
| A prop or variant changes in code | `npm run figma:library`; the diff of `library-components.md` lists what to change in Figma |
| A release ships | Publish the library with the same version number and paste the CHANGELOG section into the publish note |

Sources: [Figma plans and features](https://help.figma.com/hc/en-us/articles/360040328273) · [Figma pricing](https://www.figma.com/pricing/) · [Figma: component properties](https://help.figma.com/hc/en-us/articles/5579474826519-Explore-component-properties) · [Figma: interactive components](https://help.figma.com/hc/en-us/articles/360061175334-Create-interactive-components-with-variants) · Structure by reference to [Material 3 Design Kit](https://www.figma.com/community/file/1035203688168086460), [GitHub Primer](https://primer.style/) and [Shopify Polaris](https://polaris-react.shopify.com/) Figma libraries (property names mirror code props).
