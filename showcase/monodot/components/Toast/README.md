# Toast

Brief result message at the bottom of the screen.

- Wrap the app in `ToastProvider`; call `useToast()`. Announced politely to screen readers.
- 4s by default; max 3 stacked. Never for errors that need action (use inline errors).
