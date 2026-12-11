# Bit Explorer: script and fact templates

Order of use. Each step ends with a person's sign-off, recorded in the claims sheet `signoff` block (`npm run bit:check -- <story> --stage voice|upload` enforces it).

| Step | File | Output | Gate |
|---|---|---|---|
| 1 | [topic-checklist.md](topic-checklist.md) | one-line angle, go/no-go | `topic` |
| 2 | [research-notes.md](research-notes.md) | notes + sources, primary first | `research` |
| 3 | `npm run bit:facts -- init <story>` + [../stories/demo.claims.json](../stories/demo.claims.json) | `stories/<id>.claims.json` | every claim `verified` by a person |
| 4 | [script-template.md](script-template.md) | narration per scene with `{{cue}}`s, then the storyboard JSON | `script`, `storyboard` |
| 5 | `npm run bit:check -- <story>` | 0 errors | — |
| 6 | [quality-checklist.md](quality-checklist.md) | pass/fail per line, YouTube policy checks | all later gates |

The `anthropic-skills:bit-explorer-script` skill writes the first draft (claims, script, storyboard, checklist). These templates use the same skeleton, rules and 12 checks; the checker automates the ones a machine can check.
