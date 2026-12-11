# @studio/video (workspace)

YouTube video kit for every Design Studio brand, built on Remotion 4.0.549. This folder builds three published packages and holds the studio and review demos. Channel code (storyboards, avatar, brand, sound, thumbnails, fact-check) lives in each channel's repo. Full guide: [docs/video.md](../../docs/video.md).

| Path | What |
|---|---|
| `tokens/video.json` | Formats, safe zones, video type scale, contrast floors, frame-based motion, caption rules |
| `src/core/` | Pure JS (no React): theme builder, colour/contrast, motion (`frames`, `bezier`, `envelope`), syntax highlighter, captions (wrap, check, SRT/VTT) |
| `src/components/` | Remotion components: `Brand`, `Stage`, `TitleCard`, `LowerThird`, `ChapterMarker`, `CodeBlock`, `Terminal`, `Quote`, `StatReveal`, `ChartReveal`, `EndScreen`, `Captions`, `Dip`, `Wipe`, `Thumbnail` |
| `src/compositions/` | Samples: `SampleVideo` (16:9, 41 s; also 4K and 24 fps), `SampleShort` (9:16, Hindi captions), `SampleSquare`, 3 thumbnails, safe-zone frames |
| `scripts/` | `sync-brands.mjs` (brand tokens + fonts → `src/generated`, `public/fonts`), `render.mjs`, `frames.mjs` (contact-sheet stills) |
| `fonts/` | Noto Sans Devanagari 400/600 (OFL) for Hindi |
| `src/video-core/` | **`@studio/video-core`** (published): tokens, theme, `VideoProvider`, fonts, components, motion, icons, diagrams, numbers, maps, captions. Must not import `src/showcase` or `src/video-math` (`test/boundaries.test.mjs`). [README](README.video-core.md) |
| `src/video-math/` | **`@studio/video-math`** (published): equations, graphs, morph, vectors, marks. Imports the core only through its index. [README](README.video-math.md) |
| `src/video-geo/` | **`@studio/video-geo`** (published): `Phone`, MapLibre `MapPhone`, three.js `Globe` / `Constellation` / `EarthZoom`, satellites. Imports the core only through its index. [README](README.video-geo.md) |
| `scripts/build-lib.mjs` | `npm run build:lib` → `dist/video-core`, `dist/video-math`, `dist/video-geo` (what the release tooling packs) |
| `src/showcase/` | Review demos (not published): a small storyboard runner (en/hi/te), scene templates, demo stories, motion/maths/caption/icon/parts reels. Guide: [docs/video-showcase.md](../../docs/video-showcase.md) |
| `schema/storyboard.schema.json` | JSON Schema of the showcase storyboard (`npm run showcase:schema`) |

```bash
npm ci
npm test
npm run studio
npm run render -- --brands monodot,inkfold [--only SampleShort] [--mode light] [--scale 3] [--guides]
npm run showcase:voice -- espeak --lang en,te && npm run showcase:render -- --lang en,te   # showcase demo
```

Chromium: Remotion downloads its own headless shell on first render. Set `REMOTION_BROWSER=/path/to/chrome-headless-shell` to use one you have.

Licence: Remotion is free for individuals and companies of up to 3 people; larger companies need a company licence. See docs/video.md.
