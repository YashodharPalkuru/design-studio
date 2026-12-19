# @studio/video-core

Channel-agnostic building blocks for Remotion videos, from Design Studio. Published as `@<owner>/video-core` on GitHub Packages.

| Export | What |
|---|---|
| `tokens`, `buildTheme`, `VideoProvider`, `useVideo`, `useStart`, `useEnter` | Brand tokens, theme per frame size, provider with voice-cue timing |
| `loadFonts({ dir })`, `fontFiles`, `FONT_DIR`; `copyFonts()` from `/node` | Fonts (OFL texts shipped in `assets/fonts/video-core/`; default public folder `fonts/video-core` since 0.2; `copyFonts(publicDir, dir)` and `loadFonts({ dir })` take another) |
| `grounds`, `GROUND_NAMES`, `resolveGround`, `groundMode`, `Ground` | Scene grounds: `light`, `paper`, `ink`, `accent`, `blueprint`, `deep`, `photo`, each with a texture (dots, grid, circuit, none) and a "use when" line. `<VideoProvider ground="paper">` sets the palette and background (default `light`). Videos have no light/dark mode: the ground is the only colour choice, per scene (old name `dark` still reads as `ink`); `<Ground />` draws the ground's texture (`grain` adds paper noise). A ground never changes the brand core (see docs/brand-core.md) |
| `OnCard`, `useCardColors`, `cardGround` | Card content palette. On the red `accent` ground cards are white with dark text; elsewhere a card keeps the ground's palette |
| `Photo`, `Cutout`, `Broll`, `Gif`, `Credit`, `treatment`, `TREATMENTS` | Real media in the brand. Treatments `none`, `mono`, `duotone`, `accent`, `print` (grain), `invert` map every image onto two brand colours. Frames `card`, `sticker`, `bleed`; Ken Burns `in`/`out`/`left`/`right`; credit line on a scrim. Files come from the channel's public/ folder (video-platform `vp media` sources and licences them). Preview: `npm run preview:media` |
| `MediaSplit`, `FullBleed`, `PortraitQuote`, `Callouts`, `Compare`, `CardRow`, `PhotoTimeline`, `PinBoard`, `Media` | Whole-scene layouts that combine real media and words: image + words, full-bleed with scrim, cutout portrait + quote, numbered pins with leader lines, A vs B, cards with depth, dated thumbnails on an axis, map with photo pins. `Media` picks Photo/Cutout/Broll/Gif from a `MediaSpec`. Preview: `npm run preview:layouts` |
| `Annotate`, `HandLabel`, `Puppet`, `Headline`, `Grade` | The made-by-a-person layer. `Annotate` draws a marker circle, underline, arrow, box, bracket, cross, tick or scribble at a cue (seeded wobble: repeatable, never identical). `HandLabel` is a short note in the marker handwriting face (Caveat, OFL; `theme.font.hand`, override with `fonts.hand`). `Puppet` moves any child like a paper cutout (`slide`, `drop`, `pop`, `flip`, `swing`), with a paper shadow and a 12-a-second stop-motion wobble. `Headline` brings words in one at a time; `*starred*` words switch to the accent serif italic in the accent colour. `Grade` adds grain, vignette and a tint (`warm`, `cool`, `sepia`, `noir`); wrap the media in it so type and the accent keep their colours. Transitions `whip`, `push`, `tear` join the set. Font: Instrument Serif (OFL), `theme.font.serif`, override with `fonts.serif`. Preview: `npm run preview:rich` |
| `Parallax`, `LineChart`, `Pictogram` | Depth and data. `Parallax` stacks 2-4 image layers (far first; nearer ones are cutouts) and pushes or pans the camera for the whole scene, far layers slightly soft. `LineChart` draws a line on (monotone curve: never dips below the axis), round ticks, one highlighted point. `Pictogram` fills a grid of icons one by one ("7 in 10"). Preview: `npm run preview:rich` |
| `Character`, `PointerHand`, `POSES`, `OUTFITS`, `EXPRESSIONS`, `PRESENTER_LOOKS` | The presenter: a full drawn figure with 12 poses (`idle`, `wave`, `point`, `pointUp`, `hold`, `explain`, `think`, `shrug`, `cheer`, `thumbsUp`, `oops`, `wow`), 6 expressions (default follows the pose), 5 outfits (`casual`, `lab`, `site`, `workshop`, `space`), swappable looks (hair, glasses, beard), blinking, lip flap from the voice (`talk="voice"`), a speech bubble (`say`), pose changes at a cue (`then`), and `sprites` to swap in a channel's own illustrated poses. `PointerHand` is the hand alone, for pointing at a diagram. Preview: `npm run preview:rich poses outfits presenter` |
| `Title`, `BigNumber`, `LowerThird`, `Chip`, `Arrow`, `Timeline`, `BarChart`, `Diagram`, `Lanes`, `Rows`, `Sources`, `Cite`... | Components |
| `Reveal`, `PopIn`, `DrawOn`, `SceneTransition`... | Motion presets and transitions |
| `Icon`, `ICONS` (209), `registerIcons`, `iconNames`, `Layers`, `Circuit`, `Pipes`, `Cutaway`, `Split`, `ZoomIn`... | Icons and diagram parts. `registerIcons(index)` adds a channel's own icons and wordless diagrams (e.g. `assets/index.json` from video-platform `vp asset save`); `Icon` then draws them like kit icons, wide boxes (diagrams) at the video stroke |
| `Counter`, `BigReveal`, `UnitConvert`, `ScaleLadder`, `formatNumber`, `convertValue`, `rateLine` | Numbers: any ISO currency (`CURRENCY_SYMBOL`), rate per 1 `rate.base` (default USD), Indian grouping for Indic languages only |
| `RegionMap`, `MAPS`, `registerMap` | Region maps: India and US built in, add your own. India uses the Government of India outline; register another map for a different border view |
| `Captions`, `paginate`, `planCues` | Burned-in captions and SRT cues |
| `StyleScene`, `SCENE_CATALOG`, `sceneOf`, `STYLE_LOOKS` from `/styles` | The style library: 27 styles with 2-6 signature scenes each (129 in all), for a whole video or one guest shot. Painted, Line Art, Tiny World (lowpoly-world) and Pixel Quest (pixel-diorama) have four each; the last two are real 3D (three.js) with a low sun or moon, soft shadows, fog and lit practicals. `<StyleScene scene="orbit-view/zoom-to-site" props={{ title, sub, items, values, label, images, palette }} />` loads the kit fonts and draws the scene; `SCENE_CATALOG` says what each scene fits, its shot intents and its length. Preview: `npm run preview:styles [-- --video]` |

Brand: `VideoProvider` takes `colors` (palette) and `fonts` (families: `sans`, `mono`, `number`, `script` per language), inherited by nested providers:
`<VideoProvider ground="ink" colors={{ accent: '#E5301C' }} fonts={{ sans: 'Lexend', script: { ta: 'Noto Sans Tamil' } }}>`. Load extra fonts yourself (`@remotion/fonts`).

```bash
npm i @studio/video-core@npm:@<owner>/video-core remotion@4.0.549 @remotion/fonts@4.0.549
```
```ts
import { copyFonts } from '@studio/video-core/node'; copyFonts('public');   // once, before bundling
import { VideoProvider, loadFonts, Title } from '@studio/video-core';
```

Languages: en, hi, te built in; `registerScript(lang, { family, latin, scale, lineHeight, bodyLineHeight, advance, maxCps })` adds another script (load its font yourself). Any other code uses Latin metrics.
Maths: `@studio/video-math`. Storyboard engine, avatar and channel content are not in this package.
