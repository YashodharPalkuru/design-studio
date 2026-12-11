# Monodot

Monodot is a minimal, monochrome design system with one red signal colour and a tight grotesk display face (Space Grotesk) for numbers. It is the first system in this design studio. It borrows **principles** from Nothing OS and similar minimal systems; it is an original system and uses none of Nothing's names, logos or proprietary fonts.

**Status:** v1 draft for review · Dark is the primary theme, light is full parity.

## 1. Principles

| # | Principle | In practice |
|---|---|---|
| 1 | **Monochrome first** | UI is black, white and greys. Colour comes from content (photos, charts), not chrome. |
| 2 | **One signal** | Red (`accent`) is a budget: only the primary action, a live/recording dot, errors and destructive actions, and the focus ring. Toggle-on, active nav, tab indicator and progress are ink (white in dark, black in light). Never decoration. |
| 3 | **Type is the ornament** | Big tight-tracked numbers and uppercase mono labels carry the personality. No illustrations, gradients or glows. |
| 4 | **Whitespace over lines** | Separate with space and surface contrast (`surface` on `bg`). Hairlines only inside lists. |
| 5 | **Raw and honest** | Show the structure: grids, dots, plain labels. Short words, real values ("72%", not "Good"). |
| 6 | **Restrained motion** | Motion explains a state change, then stops. No loops, no bounce. |
| 7 | **Undersell, over-deliver** | Fewer options, each done well. If in doubt, remove it. |

Sources for 1–7: monochrome base and "disciplined minimalism plus one bold accent" ([madegooddesigns](https://madegooddesigns.com/nothing-brand-guidelines/)); no colour in the UI layer, dot-matrix for display only, uppercase mono labels ([shadcn.io design reference](https://www.shadcn.io/design/nothing)); "undersell and over-deliver", rawness and transparency, avoid overwhelming choice ([Wallpaper* interview with Nothing's design team](https://www.wallpaper.com/tech/nothing-design-team-interview)).

## 2. Colour

Dark is primary (pure black for OLED). Light uses a soft grey `bg` so white cards lift without shadows. Red `#D02A06` is Monodot's own warm red. It was moved slightly away from the commonly observed Nothing red (about `#D71921`): a warmer hue at the same brightness (OKLab ΔE 2.5, a small but visible shift).

| Token | Dark | Light | Use | Contrast (dark / light) |
|---|---|---|---|---|
| `bg` | #000000 | #F2F2F2 | Page | — |
| `surface` | #111111 | #FFFFFF | Cards, inputs | — |
| `surface-2` | #1E1E1E | #E8E8E8 | Hover, toggle off, wells | — |
| `ink` | #FFFFFF | #000000 | Primary text, icons | 18.9 / 21.0 on surface |
| `ink-2` | #A6A6A6 | #555555 | Secondary text, placeholder | 6.9+ / 6.1+ on any ground |
| `ink-3` | #6E6E6E | #8A8A8A | **Disabled/decorative only** | 3.7 / 3.5 ⚠ fails 4.5 |
| `line` | #262626 | #DEDEDE | List dividers (decorative) | — |
| `line-strong` | #6B6B6B | #7A7A7A | Control borders, slider/progress tracks | 3.5 / 3.8 on bg (meets 3:1) |
| `accent` | #D02A06 | #D02A06 | Red fills | — |
| `on-accent` | #FFFFFF | #FFFFFF | Text on red | 5.2 |
| `accent-text` | #FF5438 | #D02A06 | Red text/icons, errors | 6.6+ / 4.7+ |
| `accent-soft` | #2A0F0B | #FDEFEC | Error wash | accent-text on it 5.8 / 4.6 |
| `inverse` / `on-inverse` | #FFF / #000 | #000 / #FFF | Inverted button, toast | 21 |
| `focus` | #FF5438 | #D02A06 | Focus ring 2px + 2px offset | 3:1+ |
| `scrim` | 64% black | 40% black | Behind sheets | — |

Rules: red never carries meaning alone (pair with a dot, icon or word). No second accent. Status success/warning is intentionally absent (assumption): use an icon + text in `ink`.

## 3. Typography

| Role | Font | Licence | Why |
|---|---|---|---|
| Display | **Space Grotesk** 600 | SIL OFL 1.1 · self-hosted (Fontsource 5.3.1) | Geometric grotesk with character, tight tracking. Numbers and short codes. Replaced the dot-matrix Doto (too close to Nothing). |
| Text | **Inter** | SIL OFL 1.1 · self-hosted | Neutral grotesk, excellent at small sizes. |
| Label | **Space Mono** | SIL OFL 1.1 · self-hosted | Uppercase mono labels give the "technical" voice. |

Fonts are files in this system (`fonts/`, Latin + Latin Extended, OFL texts included); the page makes no Google Fonts request. Space Grotesk's ₹ is widened by 70 units in Monodot's copy so "₹1" does not touch; apps on unpatched fonts use `formatINR(…, { hairSpace: true })`.

Alternatives (all OFL): JetBrains Mono / IBM Plex Mono (labels), Doto / Silkscreen (dot-matrix display, dropped). Not used: Ndot, NType, Lettera (proprietary to Nothing / Lineto).

| Style | Font | Size / line | Weight | Use |
|---|---|---|---|---|
| `display-xl` | Space Grotesk | 72 / 72, −0.03em | 600 | Clock, hero stat. One per screen. |
| `display-l` | Space Grotesk | 48 / 52, −0.025em | 600 | Splash, empty-state title |
| `display-m` | Space Grotesk | 32 / 36, −0.02em | 600 | Widget values |
| `headline-l` | Inter | 56 / 60 (36 / 40 on phones) | 500 | Hero and page headline in words |
| `headline-m` | Inter | 40 / 44 (30 / 36 on phones) | 500 | Section headline in words |
| `title` | Inter | 28 / 34 | 400 | Page title |
| `heading` | Inter | 20 / 28 | 500 | Section heading |
| `body` | Inter | 16 / 24 | 400 | Default |
| `body-s` | Inter | 14 / 20 | 400 | Secondary |
| `label` | Space Mono | 12 / 16, +0.08em, UPPER | 400 | Buttons, fields, nav |
| `caption` | Space Mono | 11 / 14, +0.06em, UPPER | 400 | Meta, units |

Text sizes are rem on the web (16px = 1rem), so a reader's browser or OS text size scales Monodot; controls grow with their text (`min-height`).

Rules: display never for sentences: big words use `headline-*`. Max two weights of Inter (400, 500). No bold titles.

## 4. Spacing and grid

4px base. Tokens `space-0`…`space-9` = 0, 4, 8, 12, 16, 24, 32, 48, 64, 96.

| Breakpoint | Columns | Gutter / margin |
|---|---|---|
| < 600px | 4 | `space-4` (16) |
| 600–904px | 8 | `space-6` (32) |
| ≥ 1240px | 12 | `space-6`, max content 1200px |

Default card padding `space-5`; gap between cards `space-3`; between sections `space-7`.

## 5. Radius, elevation, motion

| Radius | Value | Use |
|---|---|---|
| `radius-0` | 0 | Full-bleed media |
| `radius-sm` | 8 | Inputs, chips |
| `radius-md` | 16 | Lists, small cards |
| `radius-lg` | 28 | Widgets/cards, sheets, dialogs |
| `radius-pill` | 999 | Buttons, toggles, nav |

| Elevation | Dark | Light | Use |
|---|---|---|---|
| `shadow-0` | none | none | Default: surface contrast only |
| `shadow-1` | 1px #262626 ring | soft 2px + 1px ring | Card on same-colour ground, nav |
| `shadow-2` | ring + 48px dark blur | 32px soft blur | Menus, sheets, dialogs |

| Motion | Value | Use |
|---|---|---|
| `duration-instant` | 80ms | Toggle, press |
| `duration-fast` | 160ms | Hover, focus, colour |
| `duration-base` | 240ms | Sheets, expand |
| `duration-slow` | 400ms | Page transitions (rare) |
| `ease-standard` | cubic-bezier(0.2, 0, 0, 1) | Enter, move |
| `ease-exit` | cubic-bezier(0.4, 0, 1, 1) | Leave |

Honour `prefers-reduced-motion`: drop transitions to 0.

## 6. Iconography

**Decided: Lucide at 1.5 stroke** (ISC licence). Vendored and pinned: lucide-static 1.89.0 (2,506 SVGs) is kept in the repo, so no runtime download.

| Item | Value |
|---|---|
| Set | Lucide, outline, 24px grid, round caps, `currentColor` |
| Stroke | 1.5 (Lucide default is 2) |
| Shipped in `Icon` | 64 named icons, generated from the vendored copy |
| Any other Lucide icon | Pass a lucide-react component: `<Icon icon={Wifi} />` (stroke forced to 1.5) |
| Gap filler | Tabler (MIT) at 1.5 stroke, only if Lucide lacks an icon |
| Brand marks | `brand-linkedin`, `brand-github`, `brand-x` from Tabler 3.57.0 (MIT), 1.5 stroke. Only to link to that profile. |

Why Lucide: highest weighted score across style fit, coverage, active releases, downloads and community (Lucide 4.58, Tabler 4.35, Phosphor 3.77). Rules: outline only (no filled except the active red dot).

## 7. Components

67 components (incl. 5 charts), plus layout. Version 0.7.0: the 0.6 advanced set plus the December audit and deep-review fixes. Each component preview shows dark and light side by side.

| Group | Components |
|---|---|
| Actions | Button, IconButton, Link, Chip |
| Forms | Input, Textarea, Select, Combobox, FileUpload, Checkbox, RadioGroup, Toggle, Slider, SegmentedControl |
| Form building | Form, Field, ErrorSummary, AmountInput (₹, lakh/crore grouping), PhoneInput (+91) |
| Dates | Calendar, DatePicker, DateRangePicker (weeks start Sunday, IST today, `YYYY-MM-DD` values). DateField is deprecated: use DatePicker. |
| Navigation | Tabs, NavBar, TopBar, Sidebar, SiteHeader (websites), Breadcrumb, Pagination, Accordion, TreeView, CommandPalette + CommandButton (⌘K) |
| Data display | Card, List, ListItem, Badge, Avatar, Table, DataTable (sort, filter, select, paging; cards under 600px), Timeline |
| Charts | LineChart, AreaChart, BarChart, DonutChart, Sparkline: grey + one red highlight (donuts grey by default, `palette="categorical"` to opt in), Table view, direct labels, dash/marker/pattern so colour is never alone |
| Feedback | Progress (bar + dots), Skeleton, SkeletonText, SkeletonCard, LoadingRegion, EmptyState, Toast (queue, max 3, actions ≥10s), Alert |
| Motion | PageTransition (honours reduced motion) |
| Overlays | Dialog, Sheet, Tooltip, Menu, Popover |
| Foundations | Icon (64 Lucide icons + 3 brand marks), Text, Divider |
| Layout | AppShell (bottom NavBar under 905px, Sidebar above; brand in the top bar on phones), Container, Grid + Col (4/8/12 columns; inside AppShell by content width), Stack |

Responsive by default: fluid components, 4/8/12-column grid at 600px and 905px, display text steps down below 600px, safe areas respected.

Button and IconButton take `href` to render links; Button `variant="danger"` is for destructive actions. Every component forwards `ref` and passes extra props (id, style, data-*, aria-*, events) to its main element. Beyond React: React Native 0.4.0 (core, charts, the 0.6 advanced set and the deep-review parity set, tested against a stub), Flutter, SwiftUI and Jetpack Compose (written, **not compiled**). Indian formatting helpers (₹, lakh/crore, IST) and chart colours ship in the package. See the repo's `docs/`.

Words: every built-in string is in `defaultStrings`; wrap the app in `StringsProvider` to translate or reword them. Field errors sit above the control, with the hint kept.

Density: add `data-density="compact"` to a container for 36px desktop controls (returns to 48px on touch screens). Indian scripts: set `lang` and labels drop uppercase and tracking automatically. Components work with React 18 and 19, exposed as `window.Monodot`; classes are prefixed `md-`.

## 8. Voice

Short. Lowercase-sentence UI copy, UPPERCASE only via the label style. Numbers over adjectives. No exclamation marks, no emoji.

## 9. Licences and legal hygiene

| Item | Licence / status | What to do when shipping |
|---|---|---|
| Space Grotesk, Inter, Space Mono | SIL OFL 1.1 | Free for commercial use. If you self-host or bundle the font files, include each font's OFL.txt. Don't sell the fonts on their own or rename a modified font with its reserved name. |
| Lucide icons | ISC (parts from Feather, MIT) | Keep Lucide's licence text in your app's open-source notices (NOTICE / About screen). Already in the repo's NOTICE.md. |
| React 18 | MIT | Same: list in open-source notices. |
| Starter icons, components, tokens, cover | Original to this system | No third-party restrictions. |
| Third-party trademarks | Not used | Never use another company's name, logo, wordmark, product names or proprietary fonts in a product built on Monodot. |
| Colour #D02A06 | General colour, not known to be a registered colour mark (unsure, medium confidence). Deliberately differs from Nothing's observed red. | Fine in a different overall identity. Don't pair it with lookalike hardware motifs, wallpapers or widgets copied from any brand. |
| Name "Monodot" | Internal name, not trademark-searched | Search the trademark registry before using it publicly or as a product name. |

Not legal advice. For a commercial launch, a short review by an IP lawyer is cheap insurance.

## Assumptions (please review)

1. Dark is the primary theme.
2. Red is `#D02A06` (changed from `#D71921`, a warmer hue at the same brightness); brighter `#FF5438` for red text on black.
3. No success/warning colours; monochrome + icon + text instead.
4. Buttons "Mix" (decided): primary is a pill; secondary, inverse, ghost and small buttons use 8px.
5. Fonts are self-hosted files (Latin + Latin Extended); Indian scripts fall back to Noto Sans (OFL; see the repo's docs/typography-indian-scripts.md).
6. NavBar is a floating bottom pill; the desktop equivalent is Sidebar (AppShell switches at 905px).
7. Toggle-on is ink, not red (decided, red budget).

## Page source

This file is the README of the Monodot design-system page (artifact, private): https://claude.ai/artifact/GHahFZ6QbR8k7y1rrG4KW1. It was copied here on 11 Dec 2026 so the repo holds the full text. `components/bundle.*` are generated by `npm run artifact`. `design-system.json` is the page metadata. To rebuild the page elsewhere, use this folder plus `packages/react/fonts`.
