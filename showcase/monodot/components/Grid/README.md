# Grid

Responsive 4 / 8 / 12-column layout, with `Container`, `Col` and `Stack`.

| Width | Columns | Gap | Container padding |
|---|---|---|---|
| < 600px | 4 | 16px | 16px |
| 600–904px | 8 | 24px | 32px |
| ≥ 905px | 12 | 24px | 32px, max 1200px |

- `Col span` = columns at phone size; `sm` and `lg` override (defaults scale up: span×2, then ×1.5).
- `Stack` = flex row or column with a `space-*` gap. Use it for most layouts; use Grid for page-level structure.
- Display type (`display-xl`, `display-l`, `title`, card values) steps down below 600px.
