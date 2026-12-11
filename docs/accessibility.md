# Accessibility baseline: WCAG 2.2 AA

Every Monodot component, on every platform, must meet this list. `npm run check` enforces colour contrast automatically.

| Area | Rule | How Monodot meets it |
|---|---|---|
| Text contrast | 4.5:1 body, 3:1 for 24px+ | Contrast check script, 30 pairs per brand. `ink-3` is for disabled/decorative only |
| Non-text contrast | Control borders, focus, icons ≥ 3:1 | `line-strong`, `focus` checked |
| Colour alone | Never the only signal | Errors: red + alert icon + text with a hidden "Error: " prefix. Selected rows: ink bar + medium weight. Active option: focus ring. Live: red dot + label |
| Focus visible | Always visible, ≥ 2px | 2px `focus` ring, 2px offset, `:focus-visible` only |
| Focus not obscured (2.4.11) | Sticky bars must not cover focus | A sticky `SiteHeader` sets `scroll-padding-top` on `<html>` (header height + 8px). Visible toasts set `scroll-padding-bottom`. The DataTable sticky header row never covers the focused cell. While a modal Dialog is open, toasts render inside it, so they are never under the backdrop. If you build your own sticky bar, set `scroll-padding` yourself |
| Target size (2.5.8) | ≥ 24×24 CSS px; Monodot aims for 44–48 | Default 48px; compact density stays ≥ 36px and returns to 48px on touch screens. Small controls (sm buttons, tabs, sort headers, toggles) have a 44px hit area; on touch screens checkbox/radio rows, slider and tree rows are 44px. Inline text links are exempt (2.5.8 inline exception) |
| Keyboard | Everything reachable and operable | Native elements first; Tabs: arrows/Home/End; Menu: ArrowDown/ArrowUp on the button open it, then arrows, Home/End, type a letter, Esc; Tooltip: Esc closes it wherever focus is; Dialog: Esc, focus trapped by `<dialog>`. Buttons that reach an end (Pagination, calendar months) use `aria-disabled`, so focus stays on them |
| Names | Every control has an accessible name | `IconButton`, `Toggle`, `NavBar` items require `label` |
| Status messages | Announced without focus move | Toasts in an `aria-live="polite"` list (alerts: `aria-live="assertive"`) |
| Motion | Respect user setting | `prefers-reduced-motion` turns animation off. Indeterminate Progress and the Button spinner hold still |
| Text resize | 200% zoom, no loss | Flexible layouts; page zoom tested in CI (`e2e/zoom.spec.mjs`). Web type tokens are rem, so the browser's default font size setting scales text, and controls grow with it (tested at 200%). iOS Dynamic Type: add `class="md-dynamic-type"` to `<html>` to follow the iPhone text-size setting. Opt-in, iOS Safari only (macOS Safari is not affected). At the default setting body text is 17px, not 16px |
| Reflow | 320px wide, no 2-D scroll | Only `Table`, `DataTable` and the `Tabs` tab list may scroll horizontally. `Table` becomes a focusable, named region only while it scrolls; in DataTable the grid cells are the tab stop. DataTable becomes cards below 600px, with sort and select all kept. Tested in CI at 320px for every preview |
| Forced colours | Windows High Contrast | `forced-colors` rules give borders back |
| Dragging (2.5.7) | A non-drag alternative | Slider is keyboard-operable; sheets close by button and Esc |
| Language | Set `lang` | Needed for Indian-script rules and screen readers |
| Right-to-left | Works in `dir="rtl"` | Partly supported. Arrow keys follow the visual direction in Tabs, Calendar, DataTable and TreeView (`logicalKey`). Direction icons mirror. Select, Combobox and the DataTable search use logical properties. Some components still use physical `left/right`: check RTL pages by eye |

## Native platforms

| Platform | Do |
|---|---|
| iOS | Support Dynamic Type (scale `type.*` sizes), VoiceOver labels on icon buttons, 44pt min targets |
| Android | `contentDescription`, TalkBack order, font scale up to 200%, 48dp targets |
| React Native | `accessibilityRole`, `accessibilityLabel`, `accessibilityState={{checked}}` for Toggle/Checkbox |
| Flutter | `Semantics` widgets, `MediaQuery.textScaler` honoured, 48dp targets |

## Manual test before each release
Full steps and results table: `docs/testing/manual-test-pack.md`.

1. Keyboard only, full flow. 2. Screen reader: VoiceOver (macOS/iOS) and TalkBack or NVDA. 3. Zoom 200% and 320px width. 4. Dark + light. 5. Reduced motion on.
