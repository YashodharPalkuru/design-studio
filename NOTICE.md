# Third-party notices

| Component | Licence | Where |
|---|---|---|
| Space Grotesk, Inter, Space Mono | SIL Open Font License 1.1 | Self-hosted woff2 subsets from Fontsource 5.3.1 in `packages/react/fonts/`, with `OFL-*.txt`. Ship those licence files with the fonts. Unmodified (subset files as published), so no Reserved Font Name issue. |
| Fraunces, Figtree, DM Mono (Inkfold brand) | SIL Open Font License 1.1 | Self-hosted woff2 subsets from Fontsource 5.3.1 in `brands/inkfold/fonts/`, with `OFL-*.txt`. Unmodified. |
| Noto Sans family | SIL Open Font License 1.1 | Fallback only for Indian scripts; not bundled. |
| Lucide icons 1.89.0 | ISC; Feather-derived icons MIT | Vendored in `vendor/lucide-static-1.89.0/` with LICENSE; 64 built into `packages/react/src/icons.js`. Keep the licence text in source/notices. No UI attribution needed. |
| Tabler Icons 3.57.0 (brand-linkedin, brand-github, brand-x) | MIT | Vendored in `vendor/tabler-icons-3.57.0/` with LICENSE; built into `packages/react/src/icons.js`. Keep the licence text in notices. |
| React, React DOM | MIT | Peer dependency. |
| Remotion 4.0.549 (`remotion`, `@remotion/*`) | Remotion License: free for individuals and companies of up to 3 people; company licence otherwise | Dependency of `packages/video` only (not of any published package). Source-available, not open source. See `packages/video/node_modules/remotion/LICENSE.md` and docs/video.md. |
| MathJax 4.1.3 (`@mathjax/src`, `@mathjax/mathjax-newcm-font`, `@mathjax/mathjax-fira-font`) | Apache License 2.0 | Dependency of `packages/video` only (`@studio/video-math`, `src/video-math/`). Glyph outlines from the New Computer Modern font data are drawn as SVG paths into rendered video; no font files are shipped. |
| mathjs 15.3.0 | Apache License 2.0 | Dependency of `packages/video` only: parses plot formulas in maths storyboards (`src/video-math/expr.ts`). |
| Noto Sans Devanagari | SIL Open Font License 1.1 | Fontsource 5.3.2 woff2 (400, 600; Devanagari subset) in `packages/video/fonts/`, with `OFL-NotoSansDevanagari.txt`. Unmodified. For Hindi captions and titles in video. |
| Inter, Space Mono, Doto, Space Grotesk, Noto Sans Telugu, Noto Sans Devanagari, Ramabhadra, Tiro Telugu (`@studio/video-core` fonts) | SIL Open Font License 1.1 | npm `@fontsource/*` 5.3.x (each package ships its LICENSE); `packages/video/scripts/sync-brands.mjs` copies the woff2 files into `public/fonts/video-core/` (not committed). Unmodified. Rendered video contains pixels, not font files. |
| zod 4.6.7, @remotion/fonts, @remotion/zod-types | MIT; Remotion License | `packages/video` only. |
| espeak-ng (optional, placeholder voice) | GPL-3.0 | Not bundled or linked: `packages/video/scripts/showcase-voice.mjs` calls the system binary if installed. Its audio is a pipeline test, not for upload. |
| Style Dictionary | Apache-2.0 | Build tool only. |
| Playwright, axe-core | Apache-2.0, MPL-2.0 | Test tools; not in any package. The built docs site (`docs-site/`, not committed) copies `axe.min.js` unmodified with its licence (`assets/axe.LICENSE.txt`) for the playground's accessibility check. |

All tokens, components, icons in `packages/react` and docs here are original to this repository. The only third-party logos are the LinkedIn, GitHub and X marks (via Tabler); they are trademarks of their owners and are for linking to the matching profile only.
