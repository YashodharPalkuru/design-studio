---
"@studio/monodot-react": patch
---

Changed: tokens.css sets `color-scheme` per theme (dark / light), so native scrollbars, select menus, date pickers and autofill follow the theme. Text styles read their `--type-*-font-family` tokens (same fonts in Monodot; a brand can now set a family per style). `Stack gap` outside 0–9 warns and uses step 4. IconButton inside Tooltip shows one tooltip and is not read twice; Tooltip keeps the child's own aria-describedby. Media queries use 599.98px everywhere (no gap at fractional widths) and `npm run check` fails when a CSS or JS breakpoint drifts from the tokens.
