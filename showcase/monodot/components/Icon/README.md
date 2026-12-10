# Icon

Lucide icons (v1.89.0, pinned and kept in the repo) drawn at Monodot's 1.5 stroke, round caps, outline only.

- 64 built in by `name` (e.g. `house`, `search`, `bell`, `settings`, `indian-rupee`). Older names (`home`, `more`, `edit`…) still work.
- Any of Lucide's ~1,600+ icons: pass a `lucide-react` component as `icon`; Monodot sets the stroke to 1.5.
- Colour from `currentColor`: `ink` default, `ink-2` secondary, `accent-text` alert. Sizes 24px (default) and 20px (`size="sm"`).
- Active nav state = red dot, not a filled icon (Lucide is outline only).
- Decorative icons are `aria-hidden`; pass `label` when the icon carries meaning alone.
- Licence: ISC (+ MIT for Feather-derived icons). Keep the licence in source; no on-screen credit needed.
