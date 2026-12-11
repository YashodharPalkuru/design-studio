# Script template: <title>

Story id: `<id>` · Target: 6-7 min (930-1,085 words at 155 wpm) · Writer: ____ · Draft: v1, YYYY-MM-DD

Write narration **per scene**, in the order it will play. Each block below maps 1:1 to a storyboard scene, so moving from script to `stories/<id>.json` is copying, not rewriting. Skeleton, shares and sentence rules match the `bit-explorer-script` skill.

## Block format

```text
### <scene-id> · <Component> · section <section>        ← kebab-case id; Component from the storyboard schema
SAY:    Narration, written for the ear. Put {{cue-id}} just before the word an animation should land on.
SCREEN: ≤ 6 words. Labels the idea; never repeats the narration.
SHOW:   What moves (draw-on, count-up, highlight) and which ONE element gets the red accent.
CLAIMS: claim ids from stories/<id>.claims.json for every number, date and name in SAY or SCREEN
TURN:   (only where one happens) catch / question / number reveal / story beat
```

Storyboard equivalent of one block:

```json
{ "id": "count", "section": "mechanism", "component": "BigNumber",
  "narration": { "en": "The Intel 4004 had just {{count}}2,300 transistors.", "hi": "…", "te": "…" },
  "text": { "en": "transistors in the Intel 4004", "hi": "…", "te": "…" },
  "props": { "value": 2300, "at": "count" } }
```

Cue rules: ids are kebab-case (`t1947`, `gate`, `flow`); every `at` / `cue` in props must name a cue in the same scene's narration; hi/te keep the **same cue ids** (the schema rejects a mismatch). One scene per idea, 4-12 s (≈ 10-30 words).

## Retention map (fill before writing)

Something must turn every 60-90 s. Mark planned turns here; the read-aloud (`npm run bit:facts -- script <story>`) prints timestamps to check against.

| ~Time | Section | Turn (catch / question / reveal / story) | Scene id |
|---|---|---|---|
| 0:00-0:10 | cold open | concrete specific flipped by a paradox | |
| 0:45 | cold open | payoff promise stated | |
| 1:30 | primer / problem | "there was just one problem" | |
| 2:30 | mechanism | step 2 catch | |
| 3:30 | history | person + date + ironic detail | |
| 4:30 | twist | skeptic answered with data | |
| 5:30 | big picture | widened to the viewer's devices, bills, safety | |
| end | close | callback to the opening image | |

---

## 1. Cold open · `cold_open` · 0:00-0:45
Job: concrete, checkable specific flipped within 10 s. Stack stakes in 2-3 short beats. Withhold one element. State what the viewer will understand by the end.

### hook · Title · section cold_open
SAY:
SCREEN:
SHOW:
CLAIMS:
TURN: paradox at ~0:08

### stakes · BigNumber · section cold_open
SAY:
SCREEN:
SHOW:
CLAIMS:

### promise · Title · section cold_open
SAY: (By the end of this video, you'll know …)
SCREEN:
SHOW:
CLAIMS:

## 2. Primer · `primer` · ~10%
Job: exactly one prerequisite idea, anchored to a physical object. Introduce the running example.

### primer-1 · Diagram · section primer
SAY:
SCREEN:
SHOW:
CLAIMS:

## 3. Problem / old way · `problem` · ~10-15%
Job: why the naive approach fails. Two numbered problems, or "there was just one problem".

### problem-1 · Rows · section problem
SAY:
SCREEN:
SHOW:
CLAIMS:
TURN: just one problem

## 4. Mechanism · `mechanism` · ~30-35%
Job: 3-5 numbered steps on the running example. Each step: show it, name it, then the catch that forces the next step. Toy model with round numbers, solved once on screen.

### step-1 · Diagram · section mechanism
SAY: First, …
SCREEN:
SHOW:
CLAIMS:
TURN: catch →

### step-2 · Diagram · section mechanism
SAY: Second, …
SCREEN:
SHOW:
CLAIMS:
TURN: catch →

### step-3 · BigNumber · section mechanism
SAY: (toy model: state the number, then translate it)
SCREEN:
SHOW: count-up; arithmetic shown once
CLAIMS:

## 5. Human / history beat · `history` · 20-60 s, at ~35-55%
Job: who, when, what changed, one ironic or underdog detail. Gives a design choice its reason. The only place a person (Avatar/LowerThird) leads.

### history-1 · Timeline · section history
SAY:
SCREEN:
SHOW:
CLAIMS: (name + exact date)

## 6. Twist / complication · `twist` · ~60-75%
Job: a cost, limit or skeptic's objection answered with data. Callback to the withheld element.

### twist-1 · BarChart · section twist
SAY: (skeptic's objection) … (data)
SCREEN:
SHOW:
CLAIMS:

## 7. Bigger picture · `big_picture` · ~10%
Job: scale, what it enables, open questions. Widen to the viewer's own devices, bills, safety.

### big-1 · Breath · section big_picture
SAY:
SCREEN:
SHOW:
CLAIMS:

## 8. Close · `close` · last 30-45 s
Job: pay off the hook question; 2-3 sentence recap; callback to the opening image; short sting. No "like and subscribe" in narration.

### close-1 · Title · section close
SAY:
SCREEN:
SHOW:
CLAIMS:

## 9. Sources · `sources`
Generated, not written: `npm run bit:facts -- sources stories/<id>.json --write`. Same list goes in the description: `npm run bit:facts -- description stories/<id>.json`.

---

## Your take (required before voicing)
YouTube's inauthentic-content policy rewards a visible creative point of view. Write 2-4 sentences in your own voice (opinion, experience, why this matters to you) and place them in the close or big picture. A draft from the skill is not your take.

>

Word count: ____ (target 775-1,250) · Read aloud: done / cut 20%: done · Sign-off → `signoff.script`
