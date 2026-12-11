# @studio/video-core

Channel-agnostic building blocks for Remotion videos, from Design Studio. Published as `@<owner>/video-core` on GitHub Packages.

| Export | What |
|---|---|
| `tokens`, `buildTheme`, `VideoProvider`, `useVideo`, `useStart`, `useEnter` | Brand tokens, theme per frame size, provider with voice-cue timing |
| `loadFonts({ dir })`, `fontFiles`, `FONT_DIR`; `copyFonts()` from `/node` | Fonts (OFL texts shipped in `assets/fonts/bit/`; default public folder `fonts/bit`, moving to `fonts/video-core` in 0.3) |
| `Title`, `BigNumber`, `LowerThird`, `Chip`, `Arrow`, `Timeline`, `BarChart`, `Diagram`, `Lanes`, `Rows`, `Sources`, `Cite`... | Components |
| `Reveal`, `PopIn`, `DrawOn`, `SceneTransition`... | Motion presets and transitions |
| `Icon`, `ICONS` (209), `Layers`, `Circuit`, `Pipes`, `Cutaway`, `Split`, `ZoomIn`... | Icons and diagram parts |
| `Counter`, `BigReveal`, `UnitConvert`, `ScaleLadder`, `formatNumber`, `convertValue`, `rateLine` | Numbers: any ISO currency (`CURRENCY_SYMBOL`), rate per 1 `rate.base` (default USD), Indian grouping for Indic languages only |
| `RegionMap`, `MAPS`, `registerMap` | Region maps: India and US built in, add your own |
| `Captions`, `paginate`, `planCues` | Burned-in captions and SRT cues |

Brand: `VideoProvider` takes `colors` (palette) and `fonts` (families: `sans`, `mono`, `number`, `script` per language), inherited by nested providers:
`<VideoProvider mode="dark" colors={{ bg: '#000' }} fonts={{ sans: 'Lexend', script: { ta: 'Noto Sans Tamil' } }}>`. Load extra fonts yourself (`@remotion/fonts`).

```bash
npm i @studio/video-core@npm:@<owner>/video-core remotion@4.0.549 @remotion/fonts@4.0.549
```
```ts
import { copyFonts } from '@studio/video-core/node'; copyFonts('public');   // once, before bundling
import { VideoProvider, loadFonts, Title } from '@studio/video-core';
```

Deprecated aliases (removed in 0.3): `BitProvider`, `useBit`, `loadBitFonts`, `buildBitTheme`, `BitTheme`.
Maths: `@studio/video-math`. Storyboard engine, avatar and channel content are not in this package.
