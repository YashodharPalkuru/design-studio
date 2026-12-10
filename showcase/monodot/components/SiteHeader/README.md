# SiteHeader

Header for websites (portfolio, docs, marketing). Brand left, page links, actions right. Below 905px of its own width the links move into a menu panel.

- 3 to 6 links. Mark the current page with `current: true` (sets `aria-current`).
- Put the theme toggle and one call to action in `actions`.
- For app screens use `AppShell` (sidebar / bottom nav) instead.
- Escape and picking a link close the menu; focus returns to the menu button.
