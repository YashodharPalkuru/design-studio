# Accessibility baseline: WCAG 2.2 AA

Every Monodot component, on every platform, must meet this list. `npm run check` enforces colour contrast automatically.

| Area | Rule | How Monodot meets it |
|---|---|---|
| Text contrast | 4.5:1 body, 3:1 for 24px+ | Contrast check script, 30 pairs per brand. `ink-3` is for disabled/decorative only |
| Non-text contrast | Control borders, focus, icons ≥ 3:1 | `line-strong`, `focus` checked |
| Colour alone | Never the only signal | Errors: red + dot + text. Live: red dot + label |
| Focus visible | Always visible, ≥ 2px | 2px `focus` ring, 2px offset, `:focus-visible` only |
| Focus not obscured (2.4.11) | Sticky bars must not cover focus | Add `scroll-padding-top: 64px` when TopBar is sticky |
| Target size (2.5.8) | ≥ 24×24 CSS px; Monodot aims for 44–48 | Default 48px; compact density stays ≥ 36px and returns to 48px on touch screens. Small controls (sm buttons, tabs, sort headers, toggles) have a 44px hit area; on touch screens checkbox/radio rows, slider and tree rows are 44px. Inline text links are exempt (2.5.8 inline exception) |
| Keyboard | Everything reachable and operable | Native elements first; Tabs: arrows/Home/End; Menu: arrows/Esc; Dialog: Esc, focus trapped by `<dialog>` |
| Names | Every control has an accessible name | `IconButton`, `Toggle`, `NavBar` items require `label` |
| Status messages | Announced without focus move | Toasts in an `aria-live="polite"` list (alerts: `aria-live="assertive"`) |
| Motion | Respect user setting | `prefers-reduced-motion` turns animation off |
| Text resize | 200% zoom, no loss | Flexible layouts; page zoom tested in CI (`e2e/zoom.spec.mjs`). Web type tokens are rem, so the browser's default font size setting scales text, and controls grow with it (tested at 200%). iOS Safari applies the iPhone text-size setting to web pages only if the app opts in (`font: -apple-system-body` on `html`); Monodot does not do that for you |
| Reflow | 320px wide, no 2-D scroll | Only `Table` may scroll horizontally (in a focusable region). Tested in CI at 320px for every preview |
| Forced colours | Windows High Contrast | `forced-colors` rules give borders back |
| Dragging (2.5.7) | A non-drag alternative | Slider is keyboard-operable; sheets close by button and Esc |
| Language | Set `lang` | Needed for Indian-script rules and screen readers |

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
