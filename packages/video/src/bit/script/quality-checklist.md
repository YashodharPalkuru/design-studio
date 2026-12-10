# Quality checklist

Story: `<id>` · Stage: draft / voice / upload · Reviewer: ____ · Date: ____

Run `npm run bit:check -- stories/<id>.json --stage <stage> --target 5-8` first. **Auto** = the checker enforces it (codes in brackets); **Person** = only a human can judge it.

## A. Script (the `bit-explorer-script` skill's 12 checks)

| # | Check | How | Pass |
|---|---|---|---|
| 1 | Hook flips a concrete specific within 10 s and states the payoff by 0:45 | Person; Auto warns if the `cold_open` section runs past 45 s [COLD_OPEN_LONG] | |
| 2 | One running example survives from primer to close | Person | |
| 3 | Mechanism is numbered; each step ends with a catch or result | Person | |
| 4 | Something turns at least every 90 s | Person, with the read-aloud timestamps (`bit:facts -- script`) | |
| 5 | Human/history beat present, with name and date | Auto: `history` section exists [SECTION_MISSING]; Person: name + date | |
| 6 | Complication or skeptic answered with data | Auto: `twist` section exists; Person: the data | |
| 7 | Hook question paid off; ending calls back to the opening image | Person | |
| 8 | Every number in the claims sheet with a source; no `[VERIFY]` left before voicing | **Auto** [NUMBER_UNSOURCED, DATA_UNSOURCED, CLAIM_NO_SOURCE, MARKER_LEFT, CLAIM_UNVERIFIED] | |
| 9 | Word count fits 5-8 min at 155 wpm | **Auto** with `--target 5-8` [LENGTH_OFF_TARGET] | |
| 10 | ~55% short sentences; no banned words; US units | Auto [SHORT_SENTENCES, BANNED_WORD, ALL_CAPS, NARRATION_PARENS]; Person: units | |
| 11 | No line or distinctive phrase copied from the reference channels | Person | |
| 12 | Storyboard: every narration sentence covered, durations fit, one accent element per scene | Auto: schema + scene length [SCENE_TOO_LONG]; Person: accent count | |

## B. Facts

| Check | How | Pass |
|---|---|---|
| Every claim has ≥ 1 https source; headline numbers have a primary source | Auto [CLAIM_NO_SOURCE, SOURCE_NOT_HTTPS, NO_PRIMARY_SOURCE] | |
| Sources read within the last year | Auto [CHECK_STALE] | |
| No `confidence: low` claim is voiced | Auto at stage voice [LOW_CONFIDENCE] | |
| A person opened every source and set `verified` + `verifiedBy` | Auto checks the flag [CLAIM_UNVERIFIED]; the reading is the person's | |
| Simplifications are honest (e.g. "flipping billions of times a second" ≈ clock rate, not every transistor) | Person: read each claim's `notes` | |
| Sources card + description list every source | Auto [SOURCES_CARD_INCOMPLETE]; `bit:facts -- description` | |

## C. Languages and reading speed

| Check | How | Pass |
|---|---|---|
| hi/te present, translated, in Devanagari/Telugu script | Auto [UNTRANSLATED, WRONG_SCRIPT] | |
| Same numbers in en/hi/te (lakh/crore conversions right) | Auto [NUMBERS_DIFFER] | |
| hi/te not > 1.4× the en length | Auto [TRANSLATION_LONG] | |
| On-screen text ≤ 6 words and readable in the time on screen (≤ 3 words/s) | Auto [SCREEN_TEXT_LONG, SCREEN_TEXT_TOO_FAST] | |
| Voice pace ≤ 175 wpm (en) | Auto once voice timing exists [VOICE_TOO_FAST] | |
| Native speaker reviewed hi and te | Person → `signoff.translation-hi`, `signoff.translation-te` | |

## D. YouTube policy (checked 10 Dec 2026)

Sources: [Channel monetization policies](https://support.google.com/youtube/answer/1311392) · [Disclosing use of GenAI content](https://support.google.com/youtube/answer/14328491). Re-read both before the first upload; policies change.

| Policy (YouTube's words) | What we do | Pass |
|---|---|---|
| **Inauthentic content** (renamed from "repetitious content", 15 Jul 2025): not monetizable if it "looks like it's made with a template", e.g. "image slideshows, templated storylines, or scrolling text with minimal or no narrative" and "AI-generated content made with generic or unoriginal templates giving the impression of mass production". Allowed: "same intro and outro for your videos, but the bulk of your content is different". | Shared components and intro/outro are fine; every video has its own running example, mechanism, diagrams and **Yash's own take** (script template "Your take"). Person checks that no two videos share a storyline shape scene-for-scene. | |
| **Reused content**: allowed "if viewers can tell that there's a meaningful difference"; not allowed: "taking someone else's content, making minimal changes, and calling it your own original work". | No third-party clips, footage or narration. Charts redrawn from sourced data, never screenshots. Reference channels: structure only, no lines (check A11). | |
| **AI personas related to sensitive topics**: channels that "use AI-generated personas to deliver information on sensitive topics" can't monetize. | Engineering topics. If a video touches health, legal, finance or politics, the avatar does not present as an expert; cite named experts. | |
| **GenAI disclosure**: required for AI content "that seems realistic" (e.g. "making it appear as if someone gave advice that they did not actually give"); not required for "non-realistic content", "AI content that is … animated", "cloning one's own voice to create voice overs or dubs", or "using generative AI tools to create or improve a video outline, script, thumbnail, title, or infographic". Set in Studio → Attributes → "AI use". | Our visuals are non-realistic animation → no disclosure needed for them. Voice: own cloned voice needs none; **a stock AI narrator voice is not covered by an example on the page (unsure, ~60%)** → note "AI voice" in the description and decide "AI use" at the `disclosure` gate. | |

## E. Human sign-off gates

Recorded in the claims sheet `signoff` (`{ "by", "date", "note" }`). `--stage voice` requires the first six; `--stage upload` requires all.

| Gate id | Pipeline step (docs/bit-explorer.md) | Person confirms |
|---|---|---|
| `topic` | 1 Topic | It's ours, not a re-skin (topic checklist) |
| `research` | 2 Research | Every number has a source |
| `script` | 3 Script | Read aloud, cut 20%, own take added |
| `storyboard` | 4 Storyboard | Each scene adds something visual |
| `translation-hi` / `translation-te` | 5 Translate | Native speaker review |
| `voice` | 6 Voice | Listened through, pronunciations fixed |
| `stills` | 7 Still review | Text fits, no overlaps, conjuncts render |
| `final` | 8 Final render | Watched fully on a phone |
| `thumbnail` | 9 Thumbnail | Readable at 160 px wide |
| `disclosure` | 10 Upload | "AI use" decided, AI voice noted in description, sources in description |
