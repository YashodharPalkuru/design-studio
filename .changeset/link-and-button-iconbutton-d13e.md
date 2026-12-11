---
"@studio/monodot-react": patch
---

Fixed: `Link`, and `Button` / `IconButton` with `href`, render the same on the server and the first client render, so server-rendered pages (Next.js) no longer get a hydration error on external links. An absolute URL to the page's own origin turns back into a normal link after mount.
