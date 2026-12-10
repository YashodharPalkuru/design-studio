# Testing policy

Short rules for every change to Monodot. CI enforces the automated part; the manual pack covers what CI cannot.

## What runs on every PR

| Layer | Where | What it proves | Engines / devices |
|---|---|---|---|
| Contrast, chart colours | `npm run check` | Token pairs meet WCAG AA | n/a |
| Unit | `packages/*/test` | Render, props, formatting | Node |
| Interaction + axe | `e2e/interaction.spec.mjs` | Keyboard, focus, roles, WCAG 2.2 A/AA scan | Desktop Chromium, Firefox, WebKit; iPhone (WebKit) and Android (Chromium) emulation |
| Touch | `e2e/mobile.spec.mjs` | Real tap events, 24px targets (WCAG 2.5.8), 16px form text (no iOS zoom), no sideways scroll, axe on a phone | iPhone 15 (WebKit), Galaxy S24 360px (Chromium) |
| Zoom + spacing | `e2e/zoom.spec.mjs` | 200% zoom (640px), 400% reflow (320px), text-spacing override, no clipped text | Desktop Chromium, WebKit |
| Visual diff | `e2e/visual.spec.mjs` | Pixels match the approved baseline | Desktop Chromium (960 + 390px), iPhone WebKit |
| Screen readers, real phones | [manual-test-pack.md](manual-test-pack.md) | What users actually hear and feel | VoiceOver, TalkBack, NVDA, real Safari and Chrome |

Emulation is not a real device: it does not run iOS Safari's own engine build, the on-screen keyboard, native pickers or any screen reader. The manual pack exists for that.

## Rules

1. **CI green before merge.** Never skip, delete or loosen a test to get green. A real defect that cannot be fixed in the same PR goes on the "Known failures" list below and in the test's `KNOWN` list or `test.fail`, with a reason.
2. **Visual changes are reviewed as images.** Every PR gets one bot comment with a table of compared, changed and new screenshots and a link to a `visual-diffs` artifact (`expected`, `actual`, `diff` PNGs). If the change is intended, add the **`update-snapshots`** label: CI re-renders the baselines on its own runner, commits them to the branch and re-runs. Never commit baselines rendered on a laptop (fonts anti-alias differently).
3. **New component = new tests.** One interaction test (keyboard + roles), it appears in an axe test, a preview page (gets visual, touch and zoom checks automatically), and a row in the manual pack if it is an overlay or custom widget.
4. **Manual pack before each minor release**, and in any PR that changes Dialog, Combobox, Menu, Sheet, Tabs, Toast, Toggle, Slider, FileUpload or NavBar/AppShell. Commit results to `docs/testing/results/`.
5. **Say what was not tested.** The PR template asks for it.

## Baseline update flow

| Situation | Do |
|---|---|
| PR changes visuals on purpose | Add label `update-snapshots` → bot commits PNGs → CI re-runs → review the images in the bot's commit → merge |
| Baselines needed on a branch with no PR, or the label flow fails | Actions → CI → Run workflow → pick branch → tick `update_snapshots` |
| Two PRs both change visuals | Merge one, update the other from `main`, label it again |
| Locally | `VISUAL=1 npm run test:e2e` shows diffs, expect small font differences. Do not commit the results |

## Known failures

| Test | Problem | Owner | Since |
|---|---|---|---|
| `zoom.spec` 400% reflow, `KNOWN['NavBar@320']` | NavBar (5 items) needs about 328px; at 320px the page scrolls sideways by 8px | packages/react | 2026-12-10 |
| `zoom.spec` "Default font size 200%" (`test.fail`) | Type tokens are px. Users who raise the browser's default font size, or Android/iOS system text size, get no bigger text. Page zoom works, so WCAG 1.4.4 still passes | tokens (`brands/*/primitives.json`) | 2026-12-10 |

When one is fixed, its test fails with "known failure now passes". Remove its line here and in the test.

## Not covered (yet)

- Real iOS/Android devices and screen readers in CI. Options and ₹ prices: [device-cloud.md](device-cloud.md).
- Firefox visual baselines and Android visual baselines (Chromium phone width covers layout).
- JAWS, Dragon, Windows Magnifier (GOV.UK lists them; no licence or Windows machine assumed).
- Native libraries (SwiftUI, Compose, Flutter) on devices.

## References

| Pattern | Taken from |
|---|---|
| Label-triggered baseline update; baselines rendered only in CI's environment; HTML report artifact per job | Primer React (GitHub), [contributor-docs/testing.md](https://github.com/primer/react/blob/main/contributor-docs/testing.md) |
| Screen-reader and browser pairings; mobile first | [GOV.UK Service Manual](https://www.gov.uk/service-manual/technology/testing-with-assistive-technologies), [VA Design System](https://design.va.gov/accessibility/accessibility-testing-for-design-system-components) |
| Reflow 320px, text spacing values, target size 24px | WCAG 2.2: [1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html), [2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |
