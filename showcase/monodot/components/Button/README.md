# Button

Action with an uppercase mono label; red `primary` is the one signal per view.

Shape (decided 2026-12-10, "Mix"): primary at 48px is a **pill**; secondary, inverse, ghost and every `sm` button use **8px** corners (`radius-sm`). Toggles, NavBar and IconButton stay round.

| Variant | Use | Tokens |
|---|---|---|
| `primary` | The single most important action. Max one per screen. | `accent`, `on-accent` |
| `secondary` (default) | Everything else. | `line-strong` border, `ink` |
| `inverse` | Strong emphasis when red would mean danger/record. | `inverse`, `on-inverse` |
| `ghost` | Low-stakes: Skip, Later. | `ink`, no border |
| `danger` | Destructive actions: Delete, Remove. Outlined, never filled like primary. | `accent` border, `accent-text` |

- Sizes: `md` 48px (default, touch), `sm` 36px (dense desktop).
- Label: verb, 1 to 2 words, UPPERCASE via CSS. Write it in sentence case in code.
- Icon optional, left, 20px, 1.5 stroke.
- Focus: 2px `focus` ring, 2px offset. Disabled: `opacity-disabled`.
- Don't: two primary buttons side by side, gradients, shadows.
