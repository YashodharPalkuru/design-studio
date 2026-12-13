---
"@studio/video-core": minor
"@studio/video-geo": minor
"@studio/video-math": minor
---

Removed: video light/dark mode. VideoProvider and buildTheme take a ground only (default light); the mode prop is gone. Channel kits that passed mode="dark" pass ground="ink". Showcase stories and demos use ground; preview scripts render one set.
