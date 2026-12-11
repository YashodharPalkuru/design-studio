# Platform rules

One look, native behaviour. Tokens are shared; interaction follows each platform.

| Topic | Web | Mobile (iOS / Android) | Desktop app (Tauri / Electron) |
|---|---|---|---|
| Navigation | `AppShell` switches automatically: Sidebar ≥ 905px, bottom NavBar below | NavBar (3–5 items) at bottom, 16px above safe area | Sidebar (collapsible to 80px rail) |
| Back | Browser back + TopBar back | Android system back must work; iOS edge-swipe | Alt+← / Cmd+[ |
| Density | Default (48px) | Default only | `data-density="compact"` (36px) allowed |
| Hover | Hover states on | None; use pressed state (`opacity.pressed`) | Hover states on |
| Overlays | Dialog; Sheet for filters on narrow screens | Sheet preferred over Dialog | Dialog; menus on right-click |
| Feedback | Toast | Toast + haptic (light) on success/toggle | Toast; system notification for background tasks |
| Keyboard | Tab order, shortcuts optional | External keyboard support | Shortcuts required for main actions; show in Menu |
| Safe areas | `env(safe-area-inset-*)` | Required (notch, home indicator) | Window title bar: leave 32px drag region |
| Text input | Native inputs | Native keyboards; set `inputMode`/`keyboardType`; native date picker | Native inputs |
| Shadows | `shadow.*` tokens | Not used: surface contrast + 1px `line` border | `shadow.*` tokens |
| Motion | CSS with `duration.*`, `ease.*` | Platform springs allowed, durations from tokens | Same as web |
| Theme | `data-theme` on `<html>`; follow `prefers-color-scheme` on first load | Follow system dark/light | Follow OS |

## Grid

Use `Container`, `Grid` + `Col`, `Stack` from `@studio/monodot-react`. Inside `AppShell` (and inside a `Col`) the column count follows the content width, so the sidebar can't push a 12-column layout into 650px; standalone pages follow the window. Display type steps down below 600px (`type.*.font-size-compact` tokens for native).

| Width | Columns | Margin | Gutter |
|---|---|---|---|
| < 600 | 4 | 16 | 16 |
| 600–904 | 8 | 32 | 24 |
| 905–1239 | 12 | 32 | 24 |
| ≥ 1240 | 12 | auto (`component.container.max-width` 1200 includes the 32px margins: 1136 content) | 24 |

## Recommended stacks
| Target | Stack | Tokens file |
|---|---|---|
| Web app | React + `@studio/monodot-react` | `web/tokens.css` (+ Tailwind preset optional) |
| Mobile | React Native (primary), Flutter (alternative) | `react-native/tokens.*.ts` / `flutter/*.dart` |
| Native | SwiftUI / Jetpack Compose when needed | `ios/*.swift` / `android/*.kt` |
| Desktop | Tauri (smaller, ~10 MB) or Electron (larger, more mature), reusing web components | `web/tokens.css` |
