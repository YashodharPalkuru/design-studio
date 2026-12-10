# Figma tokens

`npm run figma` writes `dist/figma/<brand>/` in the Tokens Studio for Figma format (W3C DTCG): sets `core`, `semantic-dark`, `semantic-light`, `component`, plus themes **Dark** and **Light**. The script fails if any `{reference}` does not resolve (156 checked for Monodot).

Import: install Tokens Studio, turn on W3C DTCG format, add the folder as a local or GitHub source, pick a theme, then create Figma variables from it.

Verified: structure and references (script). **Not verified:** importing into Figma itself (no Figma access in this environment). Web-only tokens (z-index, breakpoints) are left out; shadows may need to be recreated as styles.
