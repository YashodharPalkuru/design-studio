# Bit Explorer video kit

Faceless explainer channel kit, built on the Monodot video kit (`packages/video`). One storyboard JSON renders in English, Hindi or Telugu; scene lengths follow the voice.

Code: `packages/video/src/bit/` · Sample: `src/bit/stories/demo.json` · Schema: `packages/video/schema/storyboard.schema.json`

```bash
cd packages/video && npm ci
npm run bit:voice -- espeak --lang en,te        # placeholder voice (needs espeak-ng); or import real TTS, see Voice
npm run bit:render -- --lang en,te              # out/bit/: bit-demo-<lang>.mp4, one still per scene, avatar sheets
npm run studio                                   # BitDemo composition; props {"lang":"te"}
npm test && npm run typecheck && npm run bit:schema -- --check
```

## What changed from the proof (kob-remotion)

The proof repo was not in this repo, project files or the connected Mac folders I could see, so the 6 scenes were rebuilt from the brief.

| Proof problem | v1 |
|---|---|
| 1. Grey SVG avatar | `Avatar`: original presenter, 12 poses, 6 expressions, 5 outfits, swappable looks (v2, see below), blended on a spring, breathing, blink, lip flap, one red detail. `src` switches to image mode (Open Peeps, Humaaans, own art). |
| 2. Plain 6 px timeline | `Timeline`: axis draws in and ends in an arrow, nice ticks + year labels, events with leader lines alternating above/below (collision → next level), highlight = red dot + pulse ring, events land on voice cues. |
| 3. Hard-coded px/colour/timing, no dark | `tokens.ts` (colour light+dark, type, space, radius, stroke, shadow, motion, grid). Components read tokens only. Light + dark tested. |
| 4. One-off scene functions | 14 props-driven components + a registry; scenes are data. |
| 5. Google Fonts at render | Fontsource woff2 copied to `public/fonts/bit/`, registered with `@remotion/fonts`. No network at render. |
| 6. No Devanagari/Telugu | Noto Sans Devanagari + Noto Sans Telugu in every stack; per-script size and line height; no caps or tracking on Indic. |
| 7. Hand-set frame numbers | `calculateMetadata` reads voice timing per language; `{{cue}}` markers in narration drive in-scene beats. |

The 6 proof scenes map to: Bars → `BarChart`, Timeline → `Timeline`, Lanes → `Lanes`, Rows → `Rows`, Breath → `Breath`, Person → `Avatar` (+ `LowerThird`).

## Tokens (`src/bit/tokens.ts`)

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
| Avatar | pose or poses [{pose, at}], expression or expressions [{expression, at}], outfit, look, talk, x, y, height, facing, src | gentle spring between poses, breathing, blink, lip flap on voice words. See Avatar v2 below |
| PointerHand | x, y (fingertip), angle, size, tap | pops in, taps toward the target |
| Caption | text or timed words | current word turns red (Shorts only; long videos upload .srt) |
| Lanes / Rows / Breath | lanes, rows, text | slide along lanes / rise rows / pulsing dot + blur-in statement |

`at` on any component = a cue id (from `{{cue}}` in narration) or a delay in ms.

## Avatar v2 (`src/bit/avatar/rig.ts`, `components/Avatar.tsx`)

One character, drawn in code (no AI art, nothing traced). Rig data is pure TypeScript, so tests check it.

| Part | Set | Notes |
|---|---|---|
| Poses (12) | idle, wave, point, pointUp, hold, explain, think, shrug, cheer, thumbsUp, oops, wow | v1 names still work. Two-bone arms and legs; bones can foreshorten (`u`, `f`) so think puts a hand on the chin. Front arms get a paper-coloured gap so they read on the black sweater. |
| Expressions (6) | neutral, smile, grin, curious, surprised, concerned | Brows, eyes, mouth as data (`FACES`). Each pose has a default face (`POSE_FACE`); `expression` or timed `expressions` override it. |
| Automatic | blink every 3.4 s (3 frames, not on stills), breathing, lip flap | `talk: "voice"` opens the mouth only while this scene's words are spoken (word times from the voice timing). `talk: true` flaps all the time. |
| Hands (5) | open, fist, point, thumb, palm | Thumb is drawn upright whatever the forearm angle. `PointerHand` is the same hand, standalone, for pointing at diagram parts. |
| Outfits (5) | casual (default, computing), lab (chemistry, materials, batteries, chips), site (civil, bridges, mining), workshop (mechanical, engines, electronics), space (aerospace) | One red detail each: badge, pen cap, helmet dot, apron dot, mission patch. |
| Looks | `bit` (default) + parts demo `crop`, `wavy`, `side` | A look = head shape, hair, glasses, beard, moustache. Poses, expressions, outfits and voice sync do not change when the look changes. |
| Image mode | `src` | Photo or illustration file in `public/` or https URL replaces the drawing. |

**Likeness (Yash, 10 Dec 2026).** The presenter will be a stylised drawing based on Yash's photos: a new entry in `LOOKS` (custom hair path allowed). The photos are reference only: never committed, published or uploaded.

Review: `npm run bit:avatars -- [--sheets poses,expressions,outfits,looks,hands] [--mode light,dark] [--look bit] [--reel]` → `out/bit/sheets/*.png`, `out/bit/avatar-reel-<mode>.mp4` (12 s, every pose, talking 2–9 s).

## Icons (`src/bit/icons/library.ts`)

209 original line-art objects in 8 categories: electronics 36, computing 30, mechanical 35, civil 19, energy 17, transport 17, science 23, data 32. One style: 48 grid (live area 4–44), stroke 3, round caps and joins, no fills except dots, at most one red part. Drawn as code (a small part syntax in `library.ts`); gears and saw blades are generated.

| Use | How |
|---|---|
| In a scene | `{"component": "Icon", "props": {"name": "gear", "x": 960, "y": 540, "size": 200}}`: strokes draw in, dots fade in. `tone` ink/muted/accent/inverse, `accent: false` drops the red. |
| Inside parts | Diagram nodes (`icon`), Circuit/Pipes parts, Cutaway, Split, ZoomIn take icon names. The schema rejects unknown names. |
| Outside video | `node scripts/bit-icons.mjs` → `out/bit/icons/<category>/<name>.svg` + `sprite.svg` (ink = currentColor). |
| Review | Still `BitIcons` (props `page` 0–3, `mode`). |

## Diagram parts (`src/bit/diagrams/parts.tsx`)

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

Review reel: composition `BitParts` (9 × 4 s).

## Scene templates (`src/bit/templates/scenes.tsx`)

Whole-scene layouts. Use them as a scene's `component`; the scene `text` goes to the prop in brackets. Sample: `src/bit/stories/templates.json` (solar panels, en/hi/te), render stills with `node scripts/bit-render.mjs --story src/bit/stories/templates.json --stills-only --no-avatars`.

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

## Thumbnail kit (`src/bit/thumbs/`)

`stories/thumbs.json` lists thumbnails; `npm run bit:thumbs` renders each x variant A/B x language at 3840 x 2160 into `out/bit/thumbs/` (`--only id`, `--lang`, `--variant`, `--guides` draws a fake duration badge, `--scale 1` for quick previews).

| Layout | Slots |
|---|---|
| `number` | number, text, kicker, avatar or icon |
| `question` | text, avatar (default pose wow, surprised) or icon; big red "?" |
| `object` | icon (huge), text, kicker; pair with a circle callout |
| `versus` | icon, icon2, labels, red VS disc |
| `split` | icon (before, muted on grey), icon2 (after), labels, red arrow |

Callouts (max 3): `circle` {x, y, r}, `arrow` {x, y} (target point), `badge` {x, y, text}. Variant A = paper ground; B = ink ground and mirrored layout (split is never mirrored: it would reverse before/after). Rules: 4 words or fewer, keep the bottom-right 300 x 120 clear (duration badge), check at 320 px wide before upload.

## Storyboard (`src/bit/storyboard/schema.ts`, zod 4 → JSON Schema)

Per scene: `id`, `narration {en, hi, te}`, `text {en, hi, te}` (becomes the component's main text), `component`, `props` (typed per component), `layers` (extra components), `motion {enter, exit, camera}`, `duration` (minimum seconds), `captions`. Any prop string may be `{en, hi, te}`; the `lang` prop picks one. Validation fails if hi/te cue markers differ from en.

Voice anchors: write `{{cueId}}` in the narration just before the word. The marker is removed before TTS and captions; the cue's time becomes the frame where `at: "cueId"` elements start.

## Voice timing

All providers are normalised to `public/bit/voice/<story>.<lang>.json`: per scene `{src, from, to, cues, words}`. `buildPlan` turns that into frames; `calculateMetadata` loads it, or estimates from reading speed (en 15, hi 13, te 12 chars/s) if missing.

| Route | Provider | Command |
|---|---|---|
| Character timestamps, one take | ElevenLabs `/with-timestamps` | `bit:voice text` → send → `bit:voice import --elevenlabs resp.json --audio …` |
| SSML `<mark>` timepoints | Google (Standard/WaveNet/Neural2, v1beta1), Azure bookmarks | `bit:voice ssml` → send → `bit:voice import --marks …` |
| Segment synthesis (exact by construction) | Sarvam, Indic Parler-TTS, Google Chirp 3 HD, any | render `<scene>-<k>.wav` per cue segment → `bit:voice segments --dir …` |

## Telugu voice comparison (task 6)

**Not tested by ear.** No signups or paid calls were allowed, and Hugging Face is blocked from this sandbox, so no real Telugu sample was generated. The demo uses espeak-ng only to prove the sync pipeline; it sounds robotic and is not a candidate. Prices from official pages on 10 Dec 2026; ₹ at **1 USD = ₹92.74** (Wise mid-market, 10 Dec 2026). GST not included. A 10-min Telugu video ≈ 7,500 characters.

| Provider | Telugu | Price | ₹ / 10-min video | Free | Timestamps | Commercial |
|---|---|---|---|---|---|---|
| ElevenLabs Eleven v3 / v4 | Yes (v3, v4; not Multilingual v2 / Flash) | $0.08 / 1K chars; Starter $6/mo (75K) | ₹56 | 10K chars/mo | Character-level (`/with-timestamps`) | Paid plans only; free = non-commercial + "elevenlabs.io" in title |
| Google Cloud TTS Chirp 3 HD te-IN | Yes | $30 / 1M | ₹21 | 1M chars/mo | Chirp 3 HD ignores `<mark>` → segments | Yes (paid API) |
| Azure Neural te-IN (ShrutiNeural, MohanNeural) | Yes | $15 / 1M (secondary source; Azure page hides prices) | ₹10 | 0.5M chars/mo | WordBoundary + bookmark events | Yes |
| Sarvam Bulbul v3 / v4 Flash | Yes (11 languages; te-IN code not seen on the page I read) | ₹30 / ₹20 per 10K chars | ₹23 / ₹15 | ₹100 credit | None in API response → segments | Yes (paid API) |
| AI4Bharat Indic Parler-TTS | Yes (Prakash, Lalitha recommended; Kiran) | Apache-2.0, self-host | GPU time only | — | None → segments | Yes |

**Recommendation (confidence: low until you listen).** Run one 60-second Telugu paragraph through Sarvam Bulbul v3, Google Chirp 3 HD and ElevenLabs v3, then pick by ear (pronunciation of English tech words in Telugu, numbers, pace). If Sarvam wins or ties, use it for hi/te (Indic-first, ₹ billing); keep ElevenLabs or Google for English. Main downside of segment-synthesis providers: prosody can reset at each `{{cue}}`, so use few cues per sentence.

Sources: [ElevenLabs API pricing](https://elevenlabs.io/pricing/api), [ElevenLabs languages](https://elevenlabs.io/docs/help-center/other/what-languages-do-you-support), [ElevenLabs publishing rights](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform), [ElevenLabs timestamps](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps), [Google TTS pricing](https://cloud.google.com/text-to-speech/pricing), [Chirp 3 HD](https://docs.cloud.google.com/text-to-speech/docs/chirp3-hd), [Azure Speech pricing](https://azure.microsoft.com/en-in/pricing/details/speech) (free tier; prices hidden) + [secondary price source](https://texttolab.com/blog/azure-text-to-speech-pricing), [Sarvam pricing](https://www.sarvam.ai/api-pricing), [Sarvam TTS API](https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert), [Indic Parler-TTS](https://huggingface.co/ai4bharat/indic-parler-tts), [USD/INR](https://wise.com/in/currency-converter/usd-to-inr-rate/history).

## Asset sources for a monetized channel (task 5)

Checked on the official pages, 10 Dec 2026. Not legal advice.

| Source | Licence | Credit | Watch out |
|---|---|---|---|
| unDraw | unDraw licence | No | No AI/ML training use; no redistribution in packs; no competing service; logos in art are trademarks. |
| Open Peeps | CC0 | No | — |
| Humaaans | CC0 | No | — |
| Storyset (Freepik) | Freepik terms | **Yes on free tier**; Premium removes it | No resale/stock collections; no use in trademarks/logos; animated content can't be the main element of a product for resale. |
| Lucide | ISC (Feather-derived icons MIT) | No on-screen credit; keep licence text in repo | Already vendored in this repo. |
| Phosphor | MIT | No on-screen credit; keep licence text | — |
| LottieFiles (public free animations) | Lottie Simple License | Optional | No compiling files into a competing service. Check each file; paid marketplace items differ. |
| Noto, Inter, Space Mono, Doto, Space Grotesk | SIL OFL 1.1 | No | Don't sell the font files alone. |

Rule for this channel: art you didn't make goes in `public/assets/<source>/` with a line in `NOTICE.md` (source, licence, URL, date); attribution-required items go in the description template.

Sources: [unDraw licence](https://undraw.co/license), [Open Peeps](https://www.openpeeps.com/), [Humaaans](https://www.humaaans.com/), [Storyset terms](https://storyset.com/terms), [Lucide licence](https://lucide.dev/license), [Phosphor licence](https://github.com/phosphor-icons/core/blob/main/LICENSE), [LottieFiles licence](https://lottiefiles.com/page/license), Fontsource package LICENSE files.

## Pipeline with human gates (task 4)

YouTube's YPP "inauthentic content" policy (renamed from "repetitious", 15 Jul 2025) makes mass-produced or template-looking videos ineligible; AI tools are fine if the final product shows your creative vision ([policy](https://support.google.com/youtube/answer/1311392)). So every step ends with a person's sign-off, recorded in the storyboard PR.

| # | Step | Output | Human gate (you) |
|---|---|---|---|
| 1 | Topic | 1-line angle + why now | Is it ours, not a re-skin of another video? |
| 2 | Research | sources list (primary first) | Every number has a source |
| 3 | Script (en) | narration with `{{cues}}` | Read aloud; cut 20% |
| 4 | Storyboard JSON | `stories/<id>.json` (schema-valid) | Each scene adds something visual; no slideshow scenes |
| 5 | Translate hi/te | narration + text in hi/te | **Native speaker review** (the demo's hi/te are drafts) |
| 6 | Voice per language | audio + timing JSON | Listen through; fix pronunciations (SSML/phonemes or respelling) |
| 7 | Still review | `bit:render --stills-only` (light + dark) | Text fits, no overlaps, Telugu conjuncts render |
| 8 | Final render | mp4 per language + .srt | Watch fully on a phone |
| 9 | Thumbnail | `ThumbNumber`/`ThumbWords` stills | Readable at 160 px wide |
| 10 | Upload | (manual) | Altered/synthetic content disclosure if needed; AI voice noted in description |

## Motion reference

Kind of Burgundy was named as the motion reference. I could not watch videos from this sandbox, so the motion grammar here comes from the brief (draw-on lines, count-ups, staggered rises, gentle pose changes, slow push-in) and not from studying that channel. Its art is not used. Worth one review pass side by side.

## What was tested

| Tested | Not tested |
|---|---|
| `npm test` (kit + 13 Bit tests: token drift vs Monodot, contrast, type floors, fonts present, schema valid/invalid, localize, plan, ElevenLabs + SSML adapters with synthetic data, geometry, avatar rig) | Any real TTS voice, in any language (no signups; HF blocked) |
| `tsc` strict over `src/bit` | ElevenLabs/Google/Azure/Sarvam responses against the live APIs |
| Renders: EN demo 33 s, TE demo 43 s (light, espeak placeholder voice; length follows the voice), stills light + dark, avatar sheets | YouTube player, real phone, Hindi render (text drafted, schema-checked only) |
| Telugu glyphs (conjuncts, ₹ via Inter latin-ext) visually in stills | Native-speaker review of hi/te text |

## Motion presets and caption styles

Code: `packages/video/src/bit/motion/` and `packages/video/src/bit/captions/`. All timing comes from `tokens.ts` (`motion.duration`, `motion.ease`, `motion.spring`). Kind of Burgundy is a reference for pace and restraint only; no art or exact moves are copied (I still could not watch it from the sandbox).

```bash
cd packages/video
npm run bit:motion                 # out/bit/motion/: reel mp4, transition stills light+dark, caption stills (3 styles × en/hi/te × light/dark), Shorts mp4s, .srt/.vtt
npm run bit:motion -- --stills-only
npm run studio                     # BitMotionReel, BitCaptionsShort, BitCaptionsLandscape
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
- **Fonts per language:** the theme's stack (Inter + Noto Sans Devanagari / Noto Sans Telugu, bundled). Indic size × `script.scale`, line height from `script`, no tracking. Line length counts grapheme clusters, so a Telugu conjunct counts once. Advance per grapheme measured in Chromium (`scripts/bit-caption-measure.mjs`: en 0.47, hi 0.57, te 0.73 em at 700) plus ~12% margin.
- **Safe zones** (docs/video.md): Shorts captions sit inside left 9% / right 18%, bottom edge 3% above the 33% bottom keep-out. Landscape: inside the 5% title safe. `guides: true` on `BitCaptionsShort` shades the keep-out zones.
- **Contrast** (tested, both modes, box composited over pure white AND pure black footage): ink ≥ 7:1, grey unspoken words ≥ 4.5:1, red active word ≥ 4.5:1 (nudged in place if the box would push it under), white on red pill 5.2:1.
- **Storyboard:** `"captions": true` = `karaoke` on vertical, `standard` on landscape; or name a style. `planCues()` + `toSrt()`/`toVtt()` export the same pages as subtitle files (`npm run bit:motion` writes `demo-transistors.<lang>.srt/.vtt`).

### Tested / not tested (motion + captions)

| Tested | Not tested |
|---|---|
| `test/bit-motion-captions.test.ts` (14): every transition untouched away from the cut and fully hidden at it; whole frames at 30/60 fps; dot cover has no gaps; move curves; schema accepts/rejects; safe-zone maths vs docs/video.md; contrast pairs both modes; type floors; grapheme counting; pagination, line fit for the demo in en/hi/te × 3 styles; SRT export, no overlaps, ends inside video | Real phone / YouTube Shorts player (UI overlay positions are secondary-source, see docs/video.md) |
| `tsc` strict, `bit:schema --check`, full `npm test` | Highlight timing against a real TTS voice (estimate only) |
| Renders: reel (15 s, light), transition stills light + dark, caption stills 3 styles × en/hi/te × light/dark, karaoke Shorts en + te | Hindi/Telugu line breaks by a native reader; motion side by side with the reference channel |

## Numbers and maps

Five storyboard components for money, counts, units, scale and geography. Code: `src/bit/data-viz/` (format, units, components, schema entries) and `src/bit/maps/` (data, projection, `Map` component). Preview story: `src/bit/stories/numbers-maps.json`. Stills: `node scripts/bit-numbers-preview.mjs --lang en,te --mode light,dark` → `out/bit/numbers/`.

![Number and map pieces, English, light](images/bit-numbers/stills-en-light.png)
![Number and map pieces, Telugu, dark](images/bit-numbers/stills-te-dark.png)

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

Rebuild the map data (only when changing source or simplification): `pip install -r scripts/bit-maps/requirements.txt && python3 scripts/bit-maps/build.py`. It downloads the two files from the Natural Earth GitHub mirror, simplifies with mapshaper (topology kept, ~5%), projects (conic equal-area for India, AlbersUsa for the US) and writes `src/bit/maps/data/{india,us}.ts` (~50 KB each). Names (en/hi/te) come from `scripts/bit-maps/names.json`, not Natural Earth (its Hindi names had errors, it has no Telugu). Runtime projection for markers (`projection.ts`) is the same maths; a test compares it with the build script's own points.

### What was tested (numbers and maps)

| Tested | Not tested |
|---|---|
| 11 new unit tests: grouping + parity with Monodot `india.js`, compact words en/hi/te, signs and locking, unit factors, schema accept/reject, both maps complete with 3-language names, Aksai Chin and Gilgit inside Ladakh, projection = build script, markers inside their state, ₹ font wiring | Native review of Hindi/Telugu unit words and state names (drafted by me) |
| `tsc` strict; existing demo story still validates; JSON Schema regenerated | Hindi render (schema-checked only); real phones and YouTube player |
| Stills en + te × light + dark for all nine preview scenes; preview video en + te (estimated timing, no voice) | Legal review of the India map; Survey of India data itself |

## Sound pack (`src/bit/audio/`)

Four UI sounds and three loopable music beds, **synthesised in code** (our own work, no licence to track). `npm run bit:audio` writes them to `public/bit/audio/` (48 kHz WAV, git-ignored, same bytes every run). `bit:render` and `studio` run it for you.

| Id | Kind | Length | Use |
|---|---|---|---|
| `click` | sfx | 60 ms | chip, row, list item appears |
| `tick` | sfx | 80 ms | timeline marks, counters |
| `pop` | sfx | 140 ms | node / badge / number lands |
| `whoosh` | sfx (stereo L→R) | 700 ms | scene change, camera move |
| `focus` | bed, 84 bpm, 45.7 s loop | | default under narration (pad + sparse pluck) |
| `curious` | bed, 100 bpm, 38.4 s loop | | setups, "how does this work?" |
| `build` | bed, 112 bpm, 34.3 s loop | | intro, outro, montage (kick + pulse) |

### Storyboard fields (optional; old storyboards are unchanged)

```json
{ "music": { "bed": "focus" },
  "scenes": [{ "id": "timeline", "sfx": [{ "sound": "tick", "at": "t1947" }], "music": "on" }] }
```

- `music.bed`: built-in id or a file in `public/`. Optional `under` (dB under voice, default −18), `open` (dB with no voice, −8), `duck` (true), `fadeIn` / `fadeOut` ms.
- `scene.sfx[]`: `sound` (id or file), `at` (voice cue id or ms from scene start), `gain` (dB). A cue that is not in the narration fails validation.
- `scene.music`: `on` (ducks under voice), `open` (no duck), `off` (muted, 300 ms ramps).
- Wiring: `audio/Soundtrack.tsx` (Remotion `<Audio>`, bed looped with a per-frame volume curve), rules in `audio/mix.ts`.

### Levels

| Stage | Target | How |
|---|---|---|
| Voice stem | −16 LUFS | `npm run bit:loudnorm -- --stem voice.wav` before `bit:voice import` |
| Bed stem | −16 LUFS, peak ≤ −1 dBFS | generator (own BS.1770 meter, matches ffmpeg `ebur128` to 0.1 LU) |
| SFX stem | peak −1 dBFS | generator |
| Bed under voice | −18 dB (≈ −34 LUFS) | ducking: 180 ms attack before words, 500 ms release, pauses < 700 ms stay ducked |
| Bed alone | −8 dB | title cards, breaths, montage |
| SFX in mix | −12 to −18 dB by sound | `LEVELS.sfx` in `mix.ts` |
| **Master (upload)** | **−14 LUFS integrated, ≤ −1 dBTP** | `npm run bit:loudnorm -- out/bit/bit-demo-en.mp4` (two-pass: measure, one linear gain, 4× oversampled limiter only if peaks need it; video stream copied) |

Why −14: YouTube turns loud uploads down to about −14 LUFS and does **not** turn quiet ones up ([Production Advice](https://productionadvice.co.uk/stats-for-nerds/); YouTube publishes no number, its [Stable volume](https://support.google.com/youtube/answer/16619284) page is qualitative). −1 dBTP leaves room for YouTube's re-encode; the script aims at −2 because AAC adds up to ~0.8 dB of overshoot (seen in testing). Check any file: `npm run bit:loudnorm -- --check file.mp4`.

### Third-party audio sources (checked 10 Dec 2026, official pages; not legal advice)

| Source | Licence | Credit | Monetised YouTube | Risk |
|---|---|---|---|---|
| **YouTube Audio Library** | YouTube's own terms, inside Studio | No for "Attribution not required" tracks; **yes** (description) for Creative Commons tracks | Yes, and "won't be claimed … through Content ID" | Lowest. Terms don't cover use **off** YouTube ([help](https://support.google.com/youtube/answer/3376882)) |
| **Sonniss GDC bundle** (2026) | Royalty-free, commercial, lifetime | Not required | Yes | Low. **AI/ML training prohibited** ([gdc.sonniss.com](https://gdc.sonniss.com/)). SFX only, no music |
| **Pixabay** | Pixabay Content License | Not required | Yes, inside a larger work; not standalone | Medium: Pixabay's own FAQ says Content ID **may still flag** legal use; tracks with a shield icon are registered and come with a certificate ([licence](https://pixabay.com/service/license/), [FAQ](https://pixabay.com/service/faq/)) |
| **Freesound** | Per file: CC0 / CC BY / CC BY-NC | CC0 no; BY yes | **CC0 only** for us (BY-NC bars earning) | Medium: uploads are user-submitted and moderated, not rights-verified ([FAQ](https://freesound.org/help/faq)) |

**Shortlist:** 1) our built-ins, 2) YouTube Audio Library ("Attribution not required" filter) for music, 3) Sonniss GDC for real-world SFX, 4) Pixabay / Freesound CC0 only when 1–3 lack it, with the download page saved. Rule: any third-party file goes in `public/assets/<source>/` with a `NOTICE.md` line (source, licence, URL, date); keep the licence PDF/screenshot for disputes.

Not verified: Pixabay's full licence text (summary only), Sonniss redistribution terms (full licence page blocked by this sandbox's proxy), whether YouTube Audio Library tracks may be used in videos also posted elsewhere.

## Channel branding (`src/bit/branding/`)

Remotion stills from Monodot tokens and the kit's own Avatar. `npm run bit:branding [-- --video]` → `out/bit/branding/` (light + dark, `-guides` versions show safe zones).

| Asset | Size | Spec ([YouTube help](https://support.google.com/youtube/answer/10456525)) | Composition |
|---|---|---|---|
| Banner | 2560×1440 | min 2048×1152, safe 1235×338 (= 1544×423 here), ≤ 6 MB | `BitBanner` |
| Profile picture | 800×800 | square, shown as a circle down to 98×98, ≤ 15 MB | `BitProfile` (concept `wow`, chosen 11 Dec 2026) |
| Watermark | 300×300 | square, ≥ 150×150, < 1 MB | `BitWatermark` (same concept) |
| End screen | 1920×1080, 20 s | last 5–20 s, video ≥ 25 s, ≤ 4 elements ([help](https://support.google.com/youtube/answer/6388789)) | `BitEndScreen` (slots for 2 videos + subscribe) |
| Playlist / series cover | 1280×720 | thumbnail spec | `BitPlaylistCover` (3 sample series) |
| Shorts cover | 1080×1920 | custom Shorts thumbnails rolled out to YPP creators Jul 2026 ([Tubefilter](https://www.tubefilter.com/2026/07/24/youtube-shorts-custom-thumbnails-neal-mohan-feature-update/)) | `BitShortsCover` |

Profile concepts (review set, `BitProfileConcept`, `--props='{"concept":"lens"}'`; `npm run bit:branding -- --concepts`): classic, signal, closeup, dots, glyph, lens, wow, space, orbit, scope, idea, split, wordmark. List and notes in `PROFILE_CONCEPTS` (`branding/specs.ts`). Default: `wow` (`PROFILE_DEFAULT`), picked by Yash on 11 Dec 2026.

Notes: phones show only the banner safe box, so the presenter is cropped inside it and the topic "orbit" is TV-only decoration. Custom playlist cover upload is **unsure** (≈ 60% not available; a 2024 report said playlists use a video's thumbnail): use the covers as the first video's thumbnail or a series title card. The presenter here is the v1 avatar on `main`; if the avatar v2 PR keeps `<Avatar>`'s props, branding picks it up with no change.

### Sound + branding: what was tested

| Tested | Not tested |
|---|---|
| `npm test`: 10 new tests (BS.1770 meter vs reference sine, SFX peaks/ends, bed loudness + seamless loop seam, WAV round trip, schema back-compat + cue checks, sfx frame placement, ducking curve, banner safe-area maths, end-screen slot layout) | **Listening.** Sounds were checked by meter and spectrogram only; nobody has heard them yet |
| Generated stems measured with ffmpeg `ebur128`: all beds −16.0 LUFS | Whether the beds feel good musically (simple synthesis, not a composer) |
| EN demo rendered with bed + 8 SFX + espeak placeholder voice; mastered −20.7 → −14.3 LUFS, TP −2.0 dBTP | Mix against a real TTS voice; YouTube player playback |
| `tsc` strict; all branding stills rendered light + dark, sizes under YouTube limits; profile checked at 98 px | Upload of any asset (nothing uploaded); banner on a real phone / TV |


## Script and fact tooling

Every number a viewer hears or reads must trace to a source a person has checked. Code: `packages/video/src/bit/factcheck/` (claims schema, number extractor, checker) and `scripts/bit-facts.mjs`. Templates: `packages/video/src/bit/script/` (topic checklist, research notes, script template, quality checklist incl. YouTube policy). Example: `src/bit/stories/demo.claims.json` for the demo storyboard.

```bash
cd packages/video
npm run bit:facts -- init   src/bit/stories/<id>.json     # stub claim per unsourced number ([VERIFY], confidence low)
npm run bit:check --        src/bit/stories/<id>.json     # stage draft: unverified = warning; exit 1 on errors
npm run bit:check --        src/bit/stories/<id>.json --stage voice --target 5-8   # before voicing: verified + 6 sign-offs
npm run bit:facts -- sources src/bit/stories/<id>.json --write   # add/refresh the Sources end-card scene
npm run bit:facts -- description src/bit/stories/<id>.json      # sources block for the YouTube description
npm run bit:facts -- script src/bit/stories/<id>.json            # read-aloud script with timestamps (gate 3)
```

**Claims sheet** (`stories/<id>.claims.json`, schema `schema/claims.schema.json`): per claim `id`, `text`, `kind`, `values` (numbers it covers), `phrases` (wording it covers when there's no digit, e.g. "billions of switches"), `scenes`, `sources [{url, title, publisher, type primary|secondary|tertiary, quote}]`, `checked` (date read), `confidence`, `verified` + `verifiedBy` (**a person, never an agent**). Optional `status` (research verdict, separate from the human flag), `ref` (research row id C1, C2…) and `onScreenCite` (≤ 6-word tag). Sheet-level `names` (model numbers like "Intel 4004" that aren't claims), `exempt` (numbers that aren't claims, with a reason) and `signoff` (gate → `{by, date}`).

**What `bit:check` checks**

| Area | Rule | Level |
|---|---|---|
| Sourcing | Every number in narration, on-screen text and props (incl. "billions", "twelve thousand", "1.2 M") matches a claim for that scene; BigNumber value, BarChart values and Timeline years too, plus Counter / BigReveal value, UnitConvert value and ₹↔$ rate (converted outputs are arithmetic, not claims; `asOf` and `source` are metadata), ScaleLadder step values, Map choropleth values and marker values | error |
| Claims | ≥ 1 https source; checked date not in the future; > 365 days old warns; no primary source = info | error / warn |
| Verification | `verified` false or `confidence: low` | warn at draft, **error at voice/upload** |
| Research status | Same values as the `bit-explorer-research` skill: WRONG / UNVERIFIED error; STALE and tertiary-only sources warn → error at voice; WEAK warns; ESTIMATE warns unless its scene says "about / roughly / around…" | error / warn |
| Placeholders | `[VERIFY]`, `TODO`, `TBD` in any language | warn at draft, error after |
| en/hi/te | hi has Devanagari, te has Telugu, not a copy of en; same numbers in all three (lakh/crore/अरब/కోట్ల converted); hi/te ≤ 1.4× en length | error / warn |
| Reading speed | Scene narration ≤ 15 s; main on-screen text ≤ 6 words; on-screen words ≤ 3 per second of scene; voice ≤ 175 wpm when timing exists | warn |
| Script | Banned words (skill rule 10) error; parentheses and ALL-CAPS in narration warn; short-sentence share reported; with `--target`: length 775-1,250 words and sections present | error / warn |
| Structure | Optional scene `section` (cold_open … close, sources); cold open ≤ 45 s | warn |
| End card | Sources scene lists every source of a used claim | warn |
| Gates | Sign-offs for the stage: voice = topic, research, script, storyboard, translation-hi, translation-te; upload = all 11 | error |

**Sources end card.** `Sources` has three variants. `evidence` (default): up to 3 sources shown as documents (publisher masthead, title, grey lines for the page) with the supporting `quote` swept by a soft red highlighter, `+N more sources` underneath; this follows the document-on-desk citation style common in journalism explainers (from memory of the genre, not studied frame by frame). `index`: big source count, primary count, sources grouped by publisher. `list`: the v1 numbered list. `Cite` is the in-video tag (`— SOURCE  INTEL`) for a hero number or chart, fed by the claim's `onScreenCite`. Source titles are citations, so the checker doesn't treat their years as claims.

**Demo result (10 Dec 2026).** 10 claims, 10 sources, 0 errors at draft. All `verified: false` on purpose: an agent found and read the pages, a person still has to. Open points recorded in the sheet: the A17 Pro "19 billion" is from press (Apple's newsroom page doesn't state it); the switch diagram has no device-physics source yet; "flipping billions of times a second" is a clock-rate simplification. Warnings left: timeline and bar chart carry more on-screen words than the estimated scene time allows (hold longer once voiced), the Breath line is 8 words.

**Skill alignment.** The `bit-explorer-script` skill's skeleton, sentence rules, banned words, 155 wpm and 12-point checklist are reused as is (quality checklist part A maps each to a checker code). The `bit-explorer-research` skill's statuses and tiers map onto the sheet (`status`; T1 → `primary`, T2 → `secondary`, T3 → `tertiary`, T4 never cited); its `research.md` stays the human-readable notes, the JSON sheet is what the checker reads. Two differences with the script skill: it names Doto for big numbers (the kit uses Space Grotesk since 10 Dec) and doesn't yet emit `stories/<id>.claims.json`; the skill should be updated to write this format and run `bit:check`.

**YouTube policy (read 10 Dec 2026).** [Monetization policies](https://support.google.com/youtube/answer/1311392): inauthentic content = "looks like it's made with a template" or "AI-generated content made with generic or unoriginal templates giving the impression of mass production"; reused content allowed only with a "meaningful difference"; AI personas can't monetize on sensitive topics. [GenAI disclosure](https://support.google.com/youtube/answer/14328491): only realistic content needs the "AI use" flag; animated/non-realistic content and cloning your own voice don't. A stock AI narrator voice isn't named either way (unsure, ~60% it needs no flag); decide at the `disclosure` gate.

## Maths animation

`packages/video/src/bit/math/`. Example story: `src/bit/stories/math.json` (5 scenes, en/hi/te). Render: `npm run bit:render -- --story src/bit/stories/math.json --no-avatars`. Quick review reel: `BitMathDemo`, `npm run bit:math`.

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

## GPS, device and space scenes (`src/bit/gps/`)

Built first in bit-explorer-studio for the "How GPS works" video, moved here so every Bit Explorer video can use them. 16:9 only; laid out on a 1920×1080 reference stage scaled to the frame. Every `*At` prop takes a voice cue id or milliseconds, like the rest of the kit; `dur` is the scene length in frames (default: the composition's).

| Component | What it shows | Key props |
|---|---|---|
| `Phone` | Realistic generic phone (graphite frame, black glass bezel, punch-hole, status bar); children render on the clipped display | x, y, w, h, time |
| `MapPhone` | Phone with a real street map (MapLibre + OpenStreetMap via OpenFreeMap, Monodot greys, no labels), red location dot with pulse | center, zoomFrom/To, accuracy (m, to scale), drift {at, dx, dy, label}, listenAt (signals arrive), sendAt/crossAt (outgoing signal crossed out), big/sub copy |
| `Globe` | Big 3D Earth (NASA Blue Marble, mono), slow push-in, optional red point | focus {lat, lng}, dotAt, distFrom/To, earthTexture |
| `Constellation` | Earth + 6 orbital planes at 55° + 30 GPS III satellites; one signal, then four links (the fix) | planesAt, satsAt, signalAt, fourAt, receiver |
| `GpsSatellite` / `SatMarker` | Procedural GPS III-style satellite (own work) for any three.js scene; camera-facing red ring marker | position, scale, target |

Pure maths in `gps/geo.ts` (phone geometry, metres per pixel, map style, orbit positions, visible satellites) is covered by `test/bit-gps.test.ts`.

Assets the consuming project serves from `public/`: the MapLibre worker (`vendor/maplibre/maplibre-gl-worker.mjs` and `maplibre-gl-shared.mjs`, copied from `node_modules/maplibre-gl/dist`) and the Earth texture (`assets/earth/blue-marble-mono-4096.jpg`, or pass `earthTexture`). Map data © OpenStreetMap contributors (ODbL): the attribution is drawn on screen and goes in the video description.

## Using the kit from another project

`@studio/video` is private and not released yet. Other projects link a sibling clone:

```bash
git clone https://github.com/YashodharPalkuru/design-studio.git   # next to the other repo
cd design-studio/packages/video && npm ci
# in the other project
npm install "@studio/video@file:../design-studio/packages/video"   # path relative to that package.json
```

```ts
import tokens from '@studio/video/bit/tokens';
import { fontFiles, loadBitFonts } from '@studio/video/bit/fonts';
import { BitProvider } from '@studio/video/bit/context';
import { MapPhone, Globe, Constellation } from '@studio/video/bit/gps';
```

Entry points (`exports` in package.json): `bit/tokens`, `bit/theme`, `bit/context`, `bit/fonts`, `bit/components`, `bit/motion`, `bit/data-viz`, `bit/diagrams`, `bit/maps`, `bit/math`, `bit/gps`. They point at TypeScript sources with `.ts` import extensions, so the consumer needs a bundler that compiles TS from the linked folder (Remotion's webpack does) and `allowImportingTsExtensions` + `allowJs` in its tsconfig.

Two things the consumer must do:

1. **One copy of React and Remotion.** The linked folder has its own `node_modules`. Alias `react`, `react-dom`, `remotion`, `@remotion/*`, `three`, `@react-three/fiber`, `maplibre-gl` to the consumer's copies in its webpack override (Remotion `Config.overrideWebpackConfig` and `bundle({ webpackOverride })`), and map the types the same way with tsconfig `paths`.
2. **Fonts.** Copy every file in `fontFiles` to `public/fonts/bit/`. Files come from `node_modules/@fontsource/<pkg>/files/`, or from `f.from` relative to `packages/video`. Then call `loadBitFonts()`.

Later: add `@studio/video` to `tools/release/lib.mjs` and release it to GitHub Packages like monodot-react. Consumers then pin a version instead of the `file:` link.
