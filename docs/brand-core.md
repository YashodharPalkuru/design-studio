# Brand core: one set of principles, two looks

Decided 12 Dec 2026. **Monodot** is the website look (neutral grey ground, UI components). **Videos** get a richer look:
several grounds, textures, real images, layouts. Both share one brand core, so a website, a thumbnail and a video
frame still read as one brand.

## Layers

| Layer | Holds | Changed by |
|---|---|---|
| **Core** | The principles below; the accent red `#D02A06`; ink; type families (Inter, Space Grotesk, Space Mono, Noto for Indic); type scale ratios; spacing; corner radius scale; stroke widths; motion easing | The owner only |
| **Web** (Monodot) | Neutral `#F2F2F2` / `#111111` grounds, UI components, states | Website work |
| **Video** (`@studio/video-core`) | Grounds (`grounds.ts`), textures, image treatments, layouts, character, video type sizes | Video work |

A layer may **add**, never **redefine** core. Tests enforce it.

## Principles

1. **One signal colour.** Red marks the one thing to look at. On the full-red `accent` ground the signal becomes ink.
2. **Palette only.** Every colour on screen is a core or layer token. Real images are treated into it (duotone,
   halftone, stipple, mono), unless they are logged as an exception.
3. **Three faces.** Inter for words, Space Grotesk for numbers, Space Mono for labels. Nothing else on screen.
4. **The dot.** The dot grid or a dot motif is present on every ground that has a texture.
5. **Content first.** Big, few, centred on the idea. Motion and texture only carry meaning or keep a hold alive;
   decoration that only moves pixels is a bug.
6. **Change with the story.** Videos change ground at section changes and never sit on one ground for long (video-platform
   variety gate). Websites stay calm on one ground.
7. **Same geometry.** Radius scale, stroke widths and spacing are shared, so cards, pills and icons look related everywhere.

## Checks

| Rule | Where it is enforced |
|---|---|
| Grounds change only background keys | `packages/video/test/grounds.test.ts` |
| Video colours are Monodot primitives | `packages/video/test/showcase.test.ts` |
| Readable on every ground and layer (bg, surface, surface2): ink 7, ink2/ink3/accent text 4.5 (phone viewing), lines and red graphics 3; red ground 3.5 for black | `packages/video/test/grounds.test.ts` |
| Textures quiet: dot contrast 1.15-1.45 | `packages/video/test/grounds.test.ts` |
| Variety: grounds, layouts, transitions | video-platform `vp variety` (Visuals stage) |
| Fake motion and empty panels | video-platform stills/render standard (`framing.maxEmptyPanel`, content-only pace) |
| Palette and font on rendered frames | planned (P1: palette sampler with media ledger exceptions) |
| Brand sheet per release | planned: one web page, one thumbnail, three video frames side by side |

## Grounds

See `packages/video/src/video-core/grounds.ts` for colours and a "use when" line each:
`light`, `paper`, `ink`, `accent`, `blueprint`, `deep`, `photo`. Videos have no light/dark mode: each scene picks a
ground, and the light or dark palette underneath is the ground's own (`base`). The old name `dark` still reads as `ink`.
`npm run preview:grounds` in `packages/video` renders one still per ground.
