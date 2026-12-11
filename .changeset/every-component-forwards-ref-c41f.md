---
"@studio/monodot-react": minor
---

Added: every component forwards `ref` (React 18 too) to its main element (the native control for form fields, the trigger for Menu and Popover, the <dialog> for Dialog and Sheet, else the root) and passes `id`, `style`, `data-*`, `aria-*` and event handlers to the same element. DataTable and charts pass the plain attributes (id, style, title, data-*, aria-*). Input, Select, Textarea, Combobox, AmountInput, PhoneInput and DatePicker keep your `aria-describedby` and read it before the error and hint.
