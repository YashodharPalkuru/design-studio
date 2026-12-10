# AppShell

App frame that shows a bottom NavBar below 905px of its own width and a Sidebar at 905px and wider.

- Uses container queries, so it adapts to the space it is given (also inside split views and panels).
- Content area reserves space for the floating NavBar and the bottom safe area.
- Consumer provides `items` (3 to 5), `title`, optional `actions`, `brand` and `children`.
- Inside, lay content out with `Container`, `Grid` + `Col` and `Stack`.
