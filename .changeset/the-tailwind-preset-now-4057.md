---
"@studio/monodot-react": minor
---

Breaking: the token build's Tailwind preset (`dist/<brand>/web/tailwind.preset.js`, not in the npm package) now sets `screens` from the breakpoint tokens (sm 600, md 905, lg 1240) instead of Tailwind's defaults (640/768/1024; xl and 2xl are gone), so `md:` matches Monodot's Grid, Col and AppShell. Check pages that use Tailwind responsive classes.
