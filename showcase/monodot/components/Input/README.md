# Input

Single-line text field with a mono label above and helper or error text below.

- Height 48px, `radius-sm`, `surface` fill, 1px `line-strong` border (3:1+).
- Label always visible (no floating labels). Placeholder is an example, never the label.
- Error: border and message in `accent-text`, a red dot before the message, `aria-invalid`. Message says how to fix.
- Focus: 2px `focus` ring plus `ink` border.
- Consumer provides: `label`, optional `hint`, `error`, and normal input props.
