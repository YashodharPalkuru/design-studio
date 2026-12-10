# NavBar

Floating pill navigation with icon-only items and a red dot under the current one.

- 3 to 5 items. Icons only, each with `aria-label` and `title`.
- Current item: `ink` icon, `surface-2` pill, 4px `accent` dot. Others: `ink-2`.
- Place 16px above the bottom safe area on mobile; top-left vertical rail on desktop (assumption, not built).
- Consumer provides `items` `[{id, icon, label}]`, `value` or `defaultValue`, `onChange`.
