# Changelog

Semantic versioning for `@studio/monodot-react` and the token package. Before 1.0, minor versions may change visuals or rename props; every rename keeps a deprecated alias for one minor version and warns once in development.

## 0.2.0 (2026-12-10)

### Changed (visual)
- **Red budget.** Red is used only for: the primary action, live/recording indicators, errors and destructive actions, and the focus ring. Toggle-on, active nav dot, tab indicator, active sidebar icon and progress steps are now ink (white in dark, black in light).
- Card values scale with their grid column, so dot-matrix numbers no longer clip on phones.
- Empty-state glyph on phones is 48px (was 56px, off-scale). Sidebar and menu labels are 16px (were 15px, off-scale).

### Added
- Pressed state on buttons, icon buttons, list rows, nav, sidebar, menu, segmented control, tabs.
- 44px hit area for small buttons, small icon buttons, toggle, segmented items, toast close and compact density.
- Hover styles apply only on devices that can hover.
- Tokens: `z-nav/tooltip/menu/toast`, `component-hit-min`, `component-spinner-*`, `component-skeleton-duration`, `component-progress-*`, `component-card-value-min-size`.
- Web CSS now reads component tokens (`--component-*`) and type tokens (`--type-*`); changing them in a brand re-skins the React components.
- Tests: Firefox and WebKit run the interaction and axe suites.

### Deprecated (removed in 1.0)
- `useToast(msg, { tone })` → `variant`.
- Menu item `onSelect` → `onClick`.
- `Icon name="x"` still works; `icon` now accepts a name or a Lucide component on every component (Button, IconButton, NavBar, Sidebar, ListItem, Menu, Icon).

### Fixed
- Error indicator dot no longer read aloud by screen readers.

## 0.1.0 (2026-12-10)
First release: tokens (7 targets), 29 React components, layout, docs, tests, CI.
