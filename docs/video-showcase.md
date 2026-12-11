# video-core showcase

Review-only demos for the video kit in `packages/video` (not published, not channel content). A small storyboard runner (`src/showcase/`) renders the demo stories in English, Hindi or Telugu so every `@studio/video-core`, `video-math` and `video-geo` piece can be checked by eye. Channel content (presenter avatar, channel art, sound pack, thumbnails, script and fact tooling) lives in each channel's own repo; for Bit Explorer that is `bit-explorer-studio` (`brand/`, `archive/design-studio-bit-kit/`). Real videos use the video-platform storyboard engine (`vp`), not this runner.

Code: `packages/video/src/showcase/` · Stories: `src/showcase/stories/*.json` · Schema: `packages/video/schema/storyboard.schema.json`

```bash
cd packages/video && npm ci
npm run showcase:voice -- espeak --lang en,te   # placeholder voice (needs espeak-ng)
npm run showcase:render -- --lang en,te         # out/showcase/: demo-<lang>.mp4 + one still per scene
npm run preview:numbers / preview:motion / preview:math
npm run studio                                   # ShowcaseDemo composition; props {"lang":"te"}
npm test && npm run typecheck && npm run showcase:schema -- --check
```

## Tokens (`src/video-core/tokens.ts`)

| Group | Values |
|---|---|
| Colour | Monodot primitives only (test fails on drift). Light: bg `#F2F2F2`, ink `#000`, greys `#555/#8A8A8A`, accent `#D02A06`. Dark (video-softened): bg `#111`, ink `#E8E8E8`, accent text `#FF5438`. |
| Type (px @1080) | number 260 / 160, h1 112, h2 80, h3 60, body 56, caption 54, label 40, labelS 32. Floor 32. |
| Fonts | Inter (text), Space Mono (labels), **Space Grotesk 600 (big numbers, same as Monodot display)**, Noto Sans Devanagari/Telugu. `numberFace: 'doto'` brings back the dot-matrix Doto (still bundled). |
| Script | en 1.0×, lh 1.12 · hi 0.94×, lh 1.45–1.55 · te 0.90×, lh 1.5–1.6 |
| Space / radius / stroke | 0–192 (8-step) · 8/16/28/pill · 2/4/6/10 |
| Motion | durations 100–1400 ms, eases standard/enter/exit/draw, springs snappy/pop/gentle, stagger 90 ms, rise 40 px, camera push 3.5%, scene pad 150/300 ms |
| Grid | 12 col, 128 px margin, dot grid 36 px / r 2.4 |

**Font decision (Yash, 10 Dec 2026).** BigNumber uses Space Grotesk 600, tracking −0.03em, matching Monodot's display face (PR 15). Doto stays bundled as an option. Known issue carried from Monodot: Space Grotesk's ₹ touches a following 1 (₹1…); avoid ₹ prefixes on BigNumber or add a thin space. *Update: fixed. Bit now loads Monodot's patched Space Grotesk latin-ext file (see Numbers and maps below).*

## Components

| Component | Key props | Motion |
|---|---|---|
| Ground | variant dots/plain, drift | slow grid pan |
| Title | kicker, text, accent word(s), size | words rise through a mask, staggered |
| BigNumber | value, from, decimals, prefix/suffix, label | count-up, Space Grotesk (en-US grouping; hi/te Indian 1,00,000) |
| LowerThird | label, text | red bar wipes, text slides |
| Chip | text, tone neutral/accent/inverse | spring pop |
| Arrow | from, to, bend, tone, weight | path draws, head rides the tip |
| Timeline | events {at, label, sub, highlight, cue}, from/to, tickStep | axis draw → ticks → events in order or on cue |
| BarChart | bars {label, value, display, highlight}, scale linear/log | staggered grow, values fade in at the end |
| Diagram | nodes {id, label, x, y, shape, highlight}, edges {from, to, label, dashed} | nodes pop; edges draw border-to-border after both ends exist |
| PointerHand | x, y (fingertip), angle, size, tap | pops in, taps toward the target |
| Caption | text or timed words | current word turns red (Shorts only; long videos upload .srt) |
| Lanes / Rows / Breath | lanes, rows, text | slide along lanes / rise rows / pulsing dot + blur-in statement |

`at` on any component = a cue id (from `{{cue}}` in narration) or a delay in ms.

## Icons (`src/video-core/icons/library.ts`)

209 original line-art objects in 8 categories: electronics 36, computing 30, mechanical 35, civil 19, energy 17, transport 17, science 23, data 32. One style: 48 grid (live area 4–44), stroke 3, round caps and joins, no fills except dots, at most one red part. Drawn as code (a small part syntax in `library.ts`); gears and saw blades are generated.

| Use | How |
|---|---|
| In a scene | `{"component": "Icon", "props": {"name": "gear", "x": 960, "y": 540, "size": 200}}`: strokes draw in, dots fade in. `tone` ink/muted/accent/inverse, `accent: false` drops the red. |
| Inside parts | Diagram nodes (`icon`), Circuit/Pipes parts, Cutaway, Split, ZoomIn take icon names. The schema rejects unknown names. |
| Outside video | `node scripts/export-icons.mjs` → `out/showcase/icons/<category>/<name>.svg` + `sprite.svg` (ink = currentColor). |
| Review | Still `ShowcaseIcons` (props `page` 0–3, `mode`). |

## Diagram parts (`src/video-core/diagrams/parts.tsx`)

Frame coordinates in 1080-reference px. Each part draws in, then keeps moving.

| Part | Key props | Motion |
|---|---|---|
| Diagram (flowchart) | nodes add `shape: "diamond"` (decision) and `icon` | as before; edges meet the diamond's edges |
| Layers | layers [{label, sub, highlight}], x, y, w, depth, thick, explode | isometric slabs drop in bottom-up; gaps open at `explode` |
| SignalWave | kind sine/square/triangle/saw/pulse/noise/am/fm, compare, amp, cycles, speed, label | draws left → right, then scrolls |
| Circuit | paths [{points}], parts [{icon, x, y, label}], flow, speed | wires draw, red current dots travel |
| Pipes | same as Circuit | pipes draw, red fluid dashes travel |
| CrossSection | rings [{label, highlight}] outer → inner, shape circle/square | rings grow in, leaders draw to labels |
| Cutaway | title, parts [{icon, label, highlight}], open | hatched panel wipes away along a red cut line |
| Split | left/right {title, icon, value, text} | divider draws, before then after rise in |
| ZoomIn | icon, focus {dx, dy, r}, zoomIcon, to {x, y, r}, label | focus ring, dashed tangents, inset springs open |

Review reel: composition `ShowcaseParts` (9 × 4 s).

## Scene templates (`src/showcase/templates/scenes.tsx`)

Whole-scene layouts. Use them as a scene's `component`; the scene `text` goes to the prop in brackets. Sample: `src/showcase/stories/templates.json` (solar panels, en/hi/te), render stills with `node scripts/showcase-render.mjs --story src/showcase/stories/templates.json --stills-only`.

| Template | Component | Main props | Notes |
|---|---|---|---|
| Cold open | `ColdOpen` (text) | kicker, accent, icon, inverse | Ink panel wipes in, line rises word by word, red dot pulses |
| Hook | `Hook` (question) | promises[1-3] {text, cue}, icon, label | "In this video" list, items tick in on cues |
| How it works | `Steps` (title) | steps[2-4] {icon, label, sub, cue} | Arrows draw between cards; newest step is red |
| Myth vs fact | `MythFact` | myth, fact, icon, reveal (cue) | Myth struck through on `reveal`, fact slides in |
| Timeline | `Timeline` (title) | events | Existing component |
| Comparison | `Compare` | a, b {title, icon}, rows[1-5] {label, a, b, win} | Winner cell red with dot |
| Recap | `Recap` (title) | points[1-5] {text, icon, cue} | Ticks draw in |
| Outro | `Outro` (text) | next, handle, guides | Right half kept clear for YouTube end-screen elements (video + subscribe). End screen: last 5-20 s, video at least 25 s, max 4 elements |

Built-in words (Myth, Fact, Step, Recap, Up next, Subscribe, In this video) live in `templates/words.ts`; hi/te are drafts for native review. Every one can be overridden by a prop.

## Storyboard (`src/showcase/storyboard/schema.ts`, zod 4 → JSON Schema)

Per scene: `id`, `narration {en, hi, te}`, `text {en, hi, te}` (becomes the component's main text), `component`, `props` (typed per component), `layers` (extra components), `motion {enter, exit, camera}`, `duration` (minimum seconds), `captions`. Any prop string may be `{en, hi, te}`; the `lang` prop picks one. Validation fails if hi/te cue markers differ from en.

Voice anchors: write `{{cueId}}` in the narration just before the word. The marker is removed before TTS and captions; the cue's time becomes the frame where `at: "cueId"` elements start.

## Voice timing

All providers are normalised to `public/showcase/voice/<story>.<lang>.json`: per scene `{src, from, to, cues, words}`. `buildPlan` turns that into frames; `calculateMetadata` loads it, or estimates from reading speed (en 15, hi 13, te 12 chars/s) if missing.

| Route | Provider | Command |
|---|---|---|
| Character timestamps, one take | ElevenLabs `/with-timestamps` | `showcase:voice text` → send → `showcase:voice import --elevenlabs resp.json --audio …` |
| SSML `<mark>` timepoints | Google (Standard/WaveNet/Neural2, v1beta1), Azure bookmarks | `showcase:voice ssml` → send → `showcase:voice import --marks …` |
| Segment synthesis (exact by construction) | Sarvam, Indic Parler-TTS, Google Chirp 3 HD, any | render `<scene>-<k>.wav` per cue segment → `showcase:voice segments --dir …` |

## Motion presets and caption styles

Code: `packages/video/src/video-core/motion/` and `packages/video/src/video-core/captions/`. All timing comes from `tokens.ts` (`motion.duration`, `motion.ease`, `motion.spring`).

```bash
cd packages/video
npm run preview:motion                 # out/showcase/motion/: reel mp4, transition stills light+dark, caption stills (3 styles × en/hi/te × light/dark), Shorts mp4s, .srt/.vtt
npm run preview:motion -- --stills-only
npm run studio                     # ShowcaseMotion, ShowcaseCaptionsShort, ShowcaseCaptionsLandscape
```

### 10 signature moves

| # | Move | Kind | Use it for | Timing (tokens) |
|---|---|---|---|---|
| 1 | `dotWipe` | transition | Chapter change. Ground dots swell diagonally to solid ink, then shrink away. | 500 ms each side, `draw` ease |
| 2 | `iris` | transition | "Zoom into the idea". Scene closes to the red dot; next opens from it. | 450 ms, `draw` |
| 3 | `lineWipe` | transition | Topic switch inside a chapter. Red line sweeps and clears; second sweep lays the new scene. | 450 ms, `draw` |
| 4 | `pan` | transition | Next step of a sequence. Content slides 22% left/in from the right with a fade. | 450 ms, `exit`/`enter` |
| 5 | `zoomThrough` | transition | One level deeper. Push 1.6× and fade, next settles from 0.88×. | 400 ms, `exit`/`enter` |
| 6 | `Reveal` | move | Text and blocks rise through a mask (default entry). | `slow` 700 ms, `enter` |
| 7 | `PopIn` | move | Nodes, chips, icons. Scale 0.6→1 on the `pop` spring (small overshoot). | spring `pop` |
| 8 | `DrawOn` | move | Any SVG path draws on (`pathLength=1`, no measuring); solid or dashed. | `draw` 900 ms |
| 9 | `Spotlight` | move | Dim the frame to the ground colour except one box; red outline draws round it. `until` fades it out. | `slow` in, `base` out |
| 10 | `Mark` | move | Stress one word: red underline wipes in, or `kind="fill"` soft red behind it. | `slow`, `draw` |

Plus `Stagger` (gives children `at` = start + i × 90 ms). Every move takes `at` = cue id or ms, like the v1 components.

**In a storyboard:** `"motion": { "transition": "iris" }` on a scene sets how it hands over to the next scene (this scene's exit half and the next scene's entry half). Without it, v1 behaviour stays (`fade`/`cut`, `rise`). Transitions never overlap scenes: each half plays inside its own scene, and the cover moves (dot, iris, line) fully hide the frame at the cut. Rule of thumb: one signature transition per chapter; `fade` or `cut` inside a chapter.

### Caption styles

| Style | For | Look | Size @1080 | Lines × chars (en / hi / te) |
|---|---|---|---|---|
| `karaoke` | Shorts | Whole phrase shown; spoken word on a red pill, unspoken words grey | Inter 700, 76 px (hi 71, te 68) | 2 × 18 / 16 / 13 |
| `build` | Shorts | Words appear as spoken (left-aligned so nothing re-centres); newest word red | same | same |
| `standard` | Long videos | 2 lines, no highlight. Prefer uploading the `.srt` (same pages) | Inter 600, 54 px | 2 × 42 |

- **Words come from the voice timing** (`plan.words`, per scene). Real TTS with timestamps gives exact highlights; `estimate` spreads words by character share, so highlights drift until real voice is in.
- **Pages** break at sentence ends (`. ? ! ।`), pauses over 600 ms, 2.6 s (Shorts) / 6 s (standard), and at commas once half full. Two lines are balanced, preferring a break after punctuation. A page stays up 400 ms after its last word, or until the next page.
- **Fonts per language:** the theme's stack (Inter + Noto Sans Devanagari / Noto Sans Telugu, bundled). Indic size × `script.scale`, line height from `script`, no tracking. Line length counts grapheme clusters, so a Telugu conjunct counts once. Advance per grapheme measured in Chromium (`scripts/caption-measure.mjs`: en 0.47, hi 0.57, te 0.73 em at 700) plus ~12% margin.
- **Safe zones** (docs/video.md): Shorts captions sit inside left 9% / right 18%, bottom edge 3% above the 33% bottom keep-out. Landscape: inside the 5% title safe. `guides: true` on `ShowcaseCaptionsShort` shades the keep-out zones.
- **Contrast** (tested, both modes, box composited over pure white AND pure black footage): ink ≥ 7:1, grey unspoken words ≥ 4.5:1, red active word ≥ 4.5:1 (nudged in place if the box would push it under), white on red pill 5.2:1.
- **Storyboard:** `"captions": true` = `karaoke` on vertical, `standard` on landscape; or name a style. `planCues()` + `toSrt()`/`toVtt()` export the same pages as subtitle files (`npm run preview:motion` writes `demo-transistors.<lang>.srt/.vtt`).

### Tested / not tested (motion + captions)

| Tested | Not tested |
|---|---|
| `test/motion-captions.test.ts` (14): every transition untouched away from the cut and fully hidden at it; whole frames at 30/60 fps; dot cover has no gaps; move curves; schema accepts/rejects; safe-zone maths vs docs/video.md; contrast pairs both modes; type floors; grapheme counting; pagination, line fit for the demo in en/hi/te × 3 styles; SRT export, no overlaps, ends inside video | Real phone / YouTube Shorts player (UI overlay positions are secondary-source, see docs/video.md) |
| `tsc` strict, `showcase:schema --check`, full `npm test` | Highlight timing against a real TTS voice (estimate only) |
| Renders: reel (15 s, light), transition stills light + dark, caption stills 3 styles × en/hi/te × light/dark, karaoke Shorts en + te | Hindi/Telugu line breaks by a native reader; motion side by side with the reference channel |

## Numbers and maps

Five storyboard components for money, counts, units, scale and geography. Code: `src/video-core/data-viz/` (format, units, components, schema entries) and `src/video-core/maps/` (data, projection, `Map` component). Preview story: `src/showcase/stories/numbers-maps.json`. Stills: `node scripts/preview-numbers.mjs --lang en,te --mode light,dark` → `out/showcase/numbers/`.

![Number and map pieces, English, light](images/numbers/stills-en-light.png)
![Number and map pieces, Telugu, dark](images/numbers/stills-te-dark.png)

| Component | Key props | Motion |
|---|---|---|
| Counter | value, from, currency INR/USD, compact, system, decimals, kicker, label | count-up; unit locked to the final value (no K → M flip); width never jumps |
| BigReveal | value, currency, compact, kicker, label, compare, style roll/stamp | digits spin and land left → right, red underline draws, comparison line rises |
| UnitConvert | value, from, to (1–4 units), rate {value, asOf, source} for ₹ ↔ $ | source shows first; on `at` the arrow draws and targets count up; rate line with date |
| ScaleLadder | steps {label, value, display, sub, highlight, cue}, kind size/time/cost, layout stairs/squares, ratios | stairs: log-height columns with ×1,000 jumps; squares: area-true squares, view zooms out per step |
| Map | map india/us, highlight {id, tone, value, cue}, values (choropleth) + legend, zoom [{to, at}], markers {lon, lat, label, value, cue} | regions fill in turn, camera eases to the zoom target, markers pop with a ring; dot area ∝ value |

Region ids: ISO 3166-2 (`IN-TG`), the short code (`TG`, vehicle code `TS`) or the English name. The schema rejects unknown regions, length → mass conversions, and ₹ ↔ $ without a dated rate.

**Number formatting** (`format.ts`, pure, no Intl). Grouping defaults: ₹ → Indian (12,34,567), $ → western, otherwise en → western and hi/te → Indian. Digits stay Latin in all three languages. Compact: en `₹12.5 L`, `₹1.25 Cr`, `$4.2B`; hi `₹12.5 लाख`, `2.5 करोड़`; te `₹12.5 లక్షలు`, `1 కోటి` / `2 కోట్లు` (Telugu singular for exactly 1). Under 1 lakh (Indian) or 10,000 (western) numbers stay in full. English ₹ output matches Monodot's `formatINR` / `formatCompactINR` (a test checks). `sayNumber()` gives the long form for narration and claims sheets.

**₹ glyph.** Fontsource's Space Grotesk ₹ touches the next digit. `fonts.ts` now loads Monodot's patched latin-ext file (`packages/react/fonts`, PR 17) for Space Grotesk, so `₹1…` is spaced correctly in every Bit component, BigNumber included. `hairSpace` remains for unpatched fonts.

**Units** (`units.ts`). Exact SI factors (mi = 1609.344 m, lb = 0.45359237 kg, gal = 3.785411784 L, hp = 745.7 W), °C/°F/K with offsets, decimal (GB) and binary (GiB) data units, Julian year. Currency is never hard-coded: a rate goes in the storyboard with its date and source.

### Map source and the India boundary

| | Choice | Why |
|---|---|---|
| Data | Natural Earth 1:10m, tag v5.1.2, `ne_10m_admin_1_states_provinces` + `ne_10m_admin_0_countries_ind` | Public domain, no attribution required, commercial use allowed ([licence](https://github.com/nvkelso/natural-earth-vector/blob/master/LICENSE.md)). Has all 28 states + 8 UTs (Ladakh, DNH & DD merged) and 50 US states + DC. |
| India outline | Natural Earth's India point-of-view polygon (`_ind`) | Natural Earth v5 ships per-country worldviews; the India one follows India's official claim ([policy](https://www.naturalearthdata.com/about/disputed-boundaries-policy/)). |
| Disputed areas | Pakistan-administered "Azad Kashmir" → Jammu and Kashmir; Gilgit-Baltistan, Shaksgam and Aksai Chin → Ladakh | Admin-1 follows the de facto line; the build script assigns the rest the way Survey of India's 2019 political map does. |
| US | lower 48 + Alaska and Hawaii insets (d3 AlbersUsa layout) | Standard US layout viewers expect. |
| Not used | GADM; community India maps (datameet etc.); US Census TIGER | GADM's licence bars commercial use without permission. Community maps were not reviewed in depth (licence and boundary accuracy vary). TIGER is public domain but US-only, and its host is blocked from this sandbox. |

Why India's own outline: publishing a map of India whose external boundary differs from Survey of India's maps can be punished in India with up to six months' imprisonment and/or a fine ([Nyaaya summary](https://nyaaya.org/nyaaya-weekly/know-your-map-regulating-the-official-boundary-of-india/)). Our hi/te videos target Indian viewers and the channel owner is in India, so the India map always uses India's outline. Not legal advice; I am unsure how strictly this is applied to online video (confidence low). Natural Earth is a small-scale dataset: fine for explainers, not a substitute for Survey of India data where precision matters.

Rebuild the map data (only when changing source or simplification): `pip install -r scripts/maps/requirements.txt && python3 scripts/maps/build.py`. It downloads the two files from the Natural Earth GitHub mirror, simplifies with mapshaper (topology kept, ~5%), projects (conic equal-area for India, AlbersUsa for the US) and writes `src/video-core/maps/data/{india,us}.ts` (~50 KB each). Names (en/hi/te) come from `scripts/maps/names.json`, not Natural Earth (its Hindi names had errors, it has no Telugu). Runtime projection for markers (`projection.ts`) is the same maths; a test compares it with the build script's own points.

### What was tested (numbers and maps)

| Tested | Not tested |
|---|---|
| 11 new unit tests: grouping + parity with Monodot `india.js`, compact words en/hi/te, signs and locking, unit factors, schema accept/reject, both maps complete with 3-language names, Aksai Chin and Gilgit inside Ladakh, projection = build script, markers inside their state, ₹ font wiring | Native review of Hindi/Telugu unit words and state names (drafted by me) |
| `tsc` strict; existing demo story still validates; JSON Schema regenerated | Hindi render (schema-checked only); real phones and YouTube player |
| Stills en + te × light + dark for all nine preview scenes; preview video en + te (estimated timing, no voice) | Legal review of the India map; Survey of India data itself |

## Maths animation

`packages/video/src/video-math/`. Example story: `src/showcase/stories/math.json` (5 scenes, en/hi/te). Render: `npm run showcase:render -- --story src/showcase/stories/math.json`. Quick review reel: `ShowcaseMath`, `npm run preview:math`.

### Storyboard components

| Component | Use | Key props |
|---|---|---|
| `Equation` | Solve or rearrange step by step | `steps: [{tex, at, ms?, hints?}]`, `colors: {"x": "v1"}`, `answer: {at}`, `align: "="` |
| `Graph` | Axes, plots from typed formulas, guides, moving dot, camera | `x`, `y` ranges; `plots: [{fn: "2*x + 3"}]`, `lines`, `labels`, `dots: [{fn, from, to, readout: "x = {x}"}]`, `camera: [{at, x, y, zoom}]` (data units) |
| `Morph` | One shape turning into another | `steps: [{shape: circle/square/triangle/hexagon/star/diamond or d, tone, label}]` |
| `VectorPlane` | Grid bent by a matrix, basis vectors, area square | `steps: [{m: [a, b, c, d], at}]`, `vectors`, `showDet` |
| `Brace`, `Angle`, `Dimension` | Geometry marks (use as layers) | screen px points, TeX `label` |

Formulas (`tex`, `fn`) are plain strings: maths reads the same in every language. Bad `fn` fails schema validation.

### Rules

- One colour per quantity for the whole video: `v1`–`v4`. x is always `v1`. Red (`accent`) only for the answer or "look here".
- Equation steps: glyphs that appear in both steps glide, the rest fade. Keep one change per step. `hints: {"2B": "2212"}` turns + into − instead of fading.
- Give a scene room after its last cue: an answer box lands about 1.7 s after its step starts. Set `duration` if the last cue sits at the end of the narration.
- Use `camera: "static"` on maths scenes; the slow push fights the Graph camera.
- Sizes and strokes come from `MATH` in `colors.ts`: equation 120, formula 72, labels 64, small 56, ticks 44 (px at 1080); strokes map to `tokens.stroke` roles. Single-letter labels below 56 px don't read on a phone.
- Glyph font: `MATH.font` = `fira` (sans, default, matches Monodot) or `newcm` (classic serif TeX).

### Pieces

| File | What |
|---|---|
| `tex.ts` | TeX to glyph paths with MathJax 4 (Apache-2.0), tagged by TeX token |
| `match.ts` | Glyph pairing for step transforms |
| `morph.ts` | Resample + align outlines, lerp points (uses `@remotion/paths`) |
| `expr.ts` | Formula strings to functions (mathjs, Apache-2.0) |
| `linear.ts`, `camera-math.ts`, `plot.ts`, `marks-math.ts` | Pure maths, tested in Node |
| `rate.ts` | `smooth`, `rushInto`, `rushFrom`, `thereAndBack`, `wiggle` |
| `colors.ts` | `v1`–`v4`, ≥ 4.5:1 on both grounds |

Not done: 3D, physics, number line component, equation-to-shape morphs.
