# @studio/video-core

Channel-agnostic building blocks for Remotion videos, from Design Studio. Published as `@<owner>/video-core` on GitHub Packages.

| Export | What |
|---|---|
| `tokens`, `buildTheme`, `VideoProvider`, `useVideo`, `useStart`, `useEnter` | Brand tokens, theme per frame size, provider with voice-cue timing |
| `loadFonts`, `fontFiles`; `copyFonts()` from `/node` | Fonts (OFL texts shipped in `assets/fonts/bit/`) |
| `Title`, `BigNumber`, `LowerThird`, `Chip`, `Arrow`, `Timeline`, `BarChart`, `Diagram`, `Lanes`, `Rows`, `Sources`, `Cite`... | Components |
| `Reveal`, `PopIn`, `DrawOn`, `SceneTransition`... | Motion presets and transitions |
| `Icon`, `ICONS` (209), `Layers`, `Circuit`, `Pipes`, `Cutaway`, `Split`, `ZoomIn`... | Icons and diagram parts |
| `Counter`, `BigReveal`, `UnitConvert`, `ScaleLadder`, `RegionMap`, `MAPS` | Numbers and India/US maps |
| `Captions`, `paginate`, `planCues` | Burned-in captions and SRT cues |

Brand: pass `colors` to `VideoProvider` to override the palette (`<VideoProvider mode="dark" colors={{ bg: '#000' }}>`).

```bash
npm i @studio/video-core@npm:@<owner>/video-core remotion@4.0.549 @remotion/fonts@4.0.549
```
```ts
import { copyFonts } from '@studio/video-core/node'; copyFonts('public');   // once, before bundling
import { VideoProvider, loadFonts, Title } from '@studio/video-core';
```

Deprecated aliases (removed in 0.3): `BitProvider`, `useBit`, `loadBitFonts`, `buildBitTheme`, `BitTheme`.
Maths: `@studio/video-math`. Storyboard engine, avatar and channel content are not in this package.
