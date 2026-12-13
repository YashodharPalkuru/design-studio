# Video kit (YouTube)

`packages/video`: tokens, components and templates for YouTube videos, Shorts and thumbnails in any Design Studio brand. Built on [Remotion](https://www.remotion.dev) 4.0.549 (React → MP4/PNG), so it reuses the brand tokens, fonts, Indian number formatting and chart colours.

```bash
cd packages/video && npm ci
npm run studio                      # live preview + props panel (brand, mode, guides)
npm run render -- --brands monodot  # out/monodot/*.mp4, *.png, out/*.srt
npm run render -- --brands inkfold --only ThumbWords --scale 3   # 3840x2160 thumbnail
npm test                            # contrast, safe zones, type floors, frame maths, captions
```

`npm run sync` (run by studio, render and test) reads `dist/<brand>/react-native/tokens.*.js`, `brands/<brand>/video.json` and the brand's self-hosted fonts. Build tokens first (`npm run build` at the root). New brands work with no code change; add `brands/<brand>/video.json` only to tune them.

Published pieces: `@studio/video-core`, `video-math`, `video-geo`; review demos in [video-showcase.md](video-showcase.md). Channels (storyboards, voice, brand, avatar, sound) live in their own repos and use [video-platform](https://github.com/yashodharpalkuru/video-platform).

## Licence: Remotion

| Who | Licence | Cost (remotion.dev/license, checked 10 Dec 2026) |
|---|---|---|
| Individual, or company of up to 3 people (incl. commercial channel) | Free | ₹0 |
| Company of 4+ people, making videos by hand | Company: "Creators" seat | $25 per seat per month (≈ ₹2,320 at ₹92.66/$; GST may apply) |
| Company of 4+ people, automated/batch renders | Company: "Automators" | $0.01 per render, min $100/month (≈ ₹9,270) |

- A personal YouTube channel run by one person qualifies for the free licence.
- Using this kit for an employer with 4+ people needs a company licence.
- Remotion 5.0 (not released yet) will count contractors, freelancers and founders in the headcount.
- Remotion is source-available, not open source. Do not resell a modified Remotion.
- **Fallback if the licence ever stops fitting:** the tokens (`packages/video/tokens/video.json`) and this document are tool-neutral. Rebuild the same templates in Figma or Canva from them. The Remotion components are the only part tied to Remotion.

## Formats and safe zones

| Format | Size | Use | Text lives in |
|---|---|---|---|
| `landscape-1080` | 1920×1080 | Main video | Title safe: 5% inset (90%) |
| `landscape-4k` | 3840×2160 | Same layout ×2; YouTube gives 4K uploads a better codec, so 1080p viewers also see a sharper picture | Title safe |
| `vertical` | 1080×1920 | Shorts (up to 3 min) | Top 15%, bottom 33%, left 9%, right 18% kept clear of the Shorts UI |
| `square` | 1080×1080 | Community posts, LinkedIn | Title safe |
| `thumbnail` | 1280×720 design, export ×3 = 3840×2160 | Thumbnails (min 640 wide, up to 50 MB) | Avoid the bottom-right 20%×16% (duration badge) |

- Action safe: 3.5% inset (93%). Motion may reach it; text never does.
- End screen: the last 5 to 20 s of a video of 25 s or more, up to 4 elements. `EndScreen` keeps two video slots and the subscribe slot clear. You place the real elements in YouTube Studio.
- Shorts margins are conservative values from secondary sources. YouTube's own overlay file could not be downloaded from here. Check one real upload before putting anything near an edge.
- Turn on `guides` (props panel or `--guides`) to see every zone. See `out/<brand>/Safe-*.png`.

## Type: readable on a phone

Sizes are px at the 1080p reference. They scale with the frame (×2 at 4K; Shorts and square use the width).

| Token | px | Font role | Notes |
|---|---|---|---|
| `display-xl` / `display-l` | 176 / 128 | display | Titles, 2 to 6 words |
| `stat` | 220 | display, tabular | Shrinks to fit one line |
| `title` / `heading` | 96 / 72 | sans 500 | |
| `body`, `caption` | 56 | sans | Floor for anything the viewer must read |
| `code` | 44 | mono | Floor; break lines instead of going smaller |
| `label` | 40 | mono, uppercase | Absolute floor |
| `thumb-xl` | 252 (168 on 1280×720) | display | Floor 144 (96 on 1280×720) |

Why 56 px for reading: a 1920-wide frame in the YouTube portrait player is about 360 CSS px wide (×0.19), and full-screen landscape about 800 (×0.42). 56 px becomes about 10.5 and 23.5 px.

**Dot-matrix display faces (e.g. Doto, Monodot's display face before 0.6.0):** display sizes have a floor of 120 px, tracking 0 and line height at least 1.1. Below that the dots merge after YouTube compression. Use dot-matrix for numbers and short Latin titles only, never for Hindi or body text. The kit detects this from `dot-matrix-families` in the tokens, so with Monodot's current Space Grotesk display these rules are off.

**Softer dark:** Monodot dark video uses `#111111` ground and `#E8E8E8` ink (15:1), not pure white on pure black. Pure black and white bloom on phone OLED screens, and compression smears them. Set this per brand in `brands/<brand>/video.json`.

## Contrast

Tests fail below these levels, for every brand, mode and format:

| Pair | Minimum |
|---|---|
| Ink on background, captions (on a white and a black frame behind the box) | 7:1 |
| Secondary ink, accent text, on-accent | 4.5:1 |
| Every syntax colour on the code panel | 4.5:1 |

Colours that miss are nudged lighter or darker in place, keeping their hue. Brand files are not changed.

## Motion

Tokens are in ms. `frames(ms, fps)` rounds them to whole frames (at least 1). Durations at each frame rate:

| Token | ms | 24 fps | 30 fps | 60 fps |
|---|---|---|---|---|
| duration.quick / base / slow | 200 / 400 / 700 | 5 / 10 / 17 | 6 / 12 / 21 | 12 / 24 / 42 |
| intro (in, hold, out) | 700, 1200, 500 | 17, 29, 12 | 21, 36, 15 | 42, 72, 30 |
| lower third (in, hold, out) | 400, 4000, 300 | 10, 96, 7 | 12, 120, 9 | 24, 240, 18 |
| chapter (in, hold, out) | 500, 2500, 400 | 12, 60, 10 | 15, 75, 12 | 30, 150, 24 |
| dip transition (out, in) | 250, 250 | 6, 6 | 8, 8 | 15, 15 |
| wipe transition | 600 | 14 | 18 | 36 |
| stat count | 1200 | 29 | 36 | 72 |
| chart bar, stagger | 700, 120 | 17, 3 | 21, 4 | 42, 7 |

| Ease | cubic-bezier | Use |
|---|---|---|
| `enter` | 0.16, 1, 0.3, 1 | Things arriving |
| `exit` | 0.7, 0, 0.84, 0 | Things leaving |
| `move` | 0.65, 0, 0.35, 1 | Wipes, moves across the frame |
| `count` | 0.22, 1, 0.36, 1 | Number count-ups |

Rules:
1. Cut by default. Use a dip to mark a change of topic and a wipe for a change of section. No other transitions.
2. On-screen text holds for at least 1.5 s plus 0.3 s per word.
3. Code types on at 40 characters a second, and always finishes within 3.5 s so viewers have time to read it.
4. At 24 fps, avoid moves faster than 6 frames over large distances (they judder). Prefer 30 fps for screen recordings and 60 fps for scrolling code.

### Meaning-driven motion (video-core `meaning/`, prototype)

Motion comes from what the line says, not from a list of motion types. A run of scenes casts its objects once
(`cast`: a padlock, a wall, a key) and each scene lists `acts`: `{at, means, actor, to}`. `at` is a voice marker
(`@lock`), a spoken word (`~break`, `~you#2`, `~holds-0.2`) or seconds. The grammar turns each act into keyframes:

| Means | When the line... | Motion |
|---|---|---|
| reveal / hide | introduces or drops a thing | fades up from small and low / fades and sinks |
| grow / shrink | says more, bigger / less | small dip, swells past the target, settles |
| count | says a number | ticks to it, slowing at the end |
| become | says a thing changes | parts morph in a short left-to-right wave |
| travel | sends, moves, goes | eases out of rest, arrives on the word |
| join | adds, both, together | slides in and clicks |
| break / hold | breaks / still holds | strains (shake builds), snaps apart / firms up |
| stall | is too slow, too high | pushes toward the goal, gives out on the word, slides back |
| cause | so, because, makes | the cause moves first, the effect 0.18 s later |
| point | names one part | lifts a little and gets a short mark |

Rules: the hit is the start of the stressed word; one act in focus at a time (an act that overlaps the one before by
more than 0.15 s plays at half size and is reported, unless marked `ambient`); objects carry across scene cuts with a
0.7 s glide (`place`), never a cut and redraw; nothing moves on a timer. `MeaningStage` renders a run; `planRun` is
the pure planner (tests, storyboard checks). Review: `ShowcaseMeaning` (`npm run preview:meaning -- video wall|lock`),
four quantum scenes from the bit-explorer-studio draft. Voice files are local only (`public/showcase/meaning-local/`).

Real images are actors too: `kind: 'photo'` (a print card) or `'cutout'` (white sticker edge) with `media: {src, w, h, treatment?, focus?}`, `src` from the Media step's picks. `break` tears a photo along a seeded torn edge and pulls the halves apart; `point` underlines it; `become` hands over to a drawn actor (a cutout that turns into the lock). Preview: `npm run preview:meaning -- stills media`.

## Components

| Component | Purpose | Key props |
|---|---|---|
| `TitleCard` | Intro and section titles | `kicker`, `title`, `subtitle` |
| `LowerThird` | Name and role over footage | `name`, `role` |
| `ChapterMarker` | Chapter break with progress dots; match the chapter list in the description | `index`, `total`, `title` |
| `CodeBlock` | Highlighted code with type-on, line numbers and highlighted lines | `code`, `lang` (js/ts/py/java/sql/sh), `file`, `highlightLines`, `typeOn` |
| `Terminal` | Commands typing in and output lines appearing | `lines: [{cmd}|{out}]`, `title` |
| `Quote` | Pull quote with word-by-word reveal | `text`, `by` |
| `StatReveal` | Big count-up number (Indian grouping) | `value`, `from`, `format` (inr, inr-compact, percent, ms, x, number), `label`, `note` |
| `ChartReveal` | Horizontal bars, one in accent | `data`, `highlight`, `format`, `title` |
| `EndScreen` | Outro that leaves the end screen slots clear | `line`, `handle` |
| `Captions` | Burned-in captions (Shorts) | `cues: [{start, end, text}]` ms |
| `Dip`, `Wipe` | Transitions at a cut point | `at` (frames) |
| `Thumbnail` | 3 layouts: `words`, `number`, `code` | `words` (2 to 4), `accent`, `kicker`, `number`, `code`, `image` |

Wrap a composition in `<Brand brand="monodot" mode="dark">` and `<Stage>`. Text sizes fit the measured width of the loaded brand font, so the same template works for Doto, Fraunces or Newsreader.

## Code and terminal

- Syntax colours come from the brand's categorical chart colours, so code matches charts. Keywords are not red: Monodot keeps red as its one signal, so the accent marks highlighted lines only.
- At most 14 lines at 1080p. 16:9 fits about 58 characters per line; Shorts about 22. `CodeBlock` shrinks to fit, never below 44 px, and warns when a line is too long.
- Terminal: the dark panel in dark mode, the inverse colour in light mode.

## Captions (English and Hindi)

| Rule | Value |
|---|---|
| Lines | At most 2; 42 characters per line on 16:9, fewer on Shorts (worked out from width) |
| Reading speed | English 17 chars/s; Hindi 15 chars/s (assumed; check with a native viewer) |
| Shortest cue | 1 s |
| Box | Background at 80% opacity, radius 8; ink at 7:1 or more on any footage |
| Hindi | Noto Sans Devanagari (bundled, OFL), line height 1.6, no letter spacing |
| Line breaks | Prefer a break after punctuation, then balance the two lines |

- Long videos: upload the `.srt` (`out/SampleVideo.en.srt`) in YouTube Studio. Viewers can turn it off, YouTube can translate it, and it cannot collide with lower thirds.
- Shorts: burn captions in with `Captions`. They sit above the Shorts UI.
- `checkCues()` flags cues that are too fast, too short, too long, or overlapping. `toSrt()` and `toVtt()` export the same cues.

## Thumbnails

1. 2 to 4 words; the component warns outside that range. Put one accent word on the idea.
2. Text at 96 px or more on the 1280×720 design, at 7:1 contrast.
3. Keep text and faces out of the bottom-right corner.
4. Export at ×3 (3840×2160). JPG or PNG, under 50 MB.
5. Layouts: `words` (title and brand motif or your cut-out photo), `number` (one big number), `code` (title and a short snippet).
6. Check at small size: a thumbnail in the phone feed can be about 170 px wide. If you cannot read it there, cut words.

## Audio branding (guidance only; nothing is built)

| Item | Recommendation | Confidence |
|---|---|---|
| Loudness | Master to about −14 LUFS integrated, true peak −1 dBTP. YouTube turns louder audio down | Medium: YouTube does not publish its target; −14 is widely measured |
| Voice | Mono voice, high-pass at 80 Hz, light compression; voice clearly above music (music about −20 dB under voice) | High |
| Sting | One 1 to 2 s sound on `TitleCard`, the same every episode. Monodot: short clean synth "blip" in two notes; Inkfold: soft paper/wood tap; Lapisleaf: single soft piano or bell note | Taste |
| Music | Only tracks you have rights to. YouTube Audio Library tracks are free to use on YouTube; check each track's attribution rule | High |
| Transitions | No whooshes on cuts; at most a quiet tick on chapter markers | Taste |

## Not done / limits

- Nothing was uploaded or published. The samples were not checked on a real phone or in YouTube's player.
- Shorts safe margins are not YouTube's official numbers (see above).
- The Hindi reading speed and Hindi caption text need a native review.
- Audio: guidance only, no files.
- Remotion rendering is not part of CI. CI runs the unit tests only.
