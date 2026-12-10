# monodot for Figma (Tokens Studio)

1. Install the Tokens Studio for Figma plugin.
2. Settings → Token format → **W3C DTCG** (on).
3. Sync → Add new → **Local file/folder** (or paste this folder from your repo via GitHub sync), choose this folder.
4. Themes: **Dark** and **Light**. Apply "Styles & variables → Create variables" to turn them into Figma variables with two modes.

Status: structure and every reference are checked by `npm run figma`. **Not imported into Figma by us** (no Figma access here).

Web-only tokens (z-index, breakpoints, shadows with rings) are omitted or may need manual styles. Fonts: install Doto, Inter, Space Mono in Figma.
