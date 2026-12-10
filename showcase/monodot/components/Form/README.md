# Form patterns

`Field` wires label, hint, error and "(optional)" to any control. `useForm` + `Form` validate on submit and show an `ErrorSummary` that takes focus and links to each field.

- `AmountInput`: ₹ with lakh/crore grouping while you type; you get '250000'.
- `PhoneInput`: +91 fixed, shows 98765 43210, accepts pasted +91/0 prefixes.
- Mark optional fields, not required ones. Error text says how to fix it.
