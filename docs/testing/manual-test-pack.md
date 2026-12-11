# Manual test pack: screen readers and real phones (60 minutes)

Automation (Playwright, axe) cannot hear a screen reader or feel a phone. This pack covers that gap for the 10 riskiest components. Run it before each minor release and after any change to these components. Fill in the results table at the end and commit it as `docs/testing/results/<yyyy-mm-dd>.md`.

Order follows the GOV.UK and VA design systems' guidance: mobile screen readers first (most users), then desktop. Sources: [GOV.UK Service Manual](https://www.gov.uk/service-manual/technology/testing-with-assistive-technologies), [VA Design System](https://design.va.gov/accessibility/accessibility-testing-for-design-system-components).

## Setup (5 min)

1. On your laptop: `npm ci && npm ci --prefix packages/react && npm run build && npm run icons && npm run artifact && node e2e/server.mjs`.
2. Find the laptop's Wi-Fi IP (macOS: `ipconfig getifaddr en0`). Phone and laptop on the same Wi-Fi.
3. On the phone open `http://<laptop-ip>:4173/preview/<Component>`, e.g. `/preview/Dialog`.
4. Each preview shows the component twice (dark, then light). Test the **first** one. Glance at the second for contrast.
5. Write down device, OS version, browser version and screen reader version in the results header.

## Sessions

| # | Time | Device + browser | Screen reader | Components |
|---|---|---|---|---|
| A | 20 min | iPhone, Safari (latest iOS) | VoiceOver | All 10 |
| B | 15 min | Android phone, Chrome | TalkBack | All 10 |
| C | 12 min | Windows, Chrome or Firefox | NVDA (free) | 1–6 |
| D | 8 min | Mac, Safari | VoiceOver | 1–4 |

No Windows PC? Skip C and note it. A cloud Windows machine cannot pass NVDA audio well.

### Gestures

| Action | VoiceOver iOS | TalkBack | NVDA | VoiceOver macOS |
|---|---|---|---|---|
| Next / previous | Swipe right / left | Swipe right / left | Tab, or ↓ ↑ in browse mode | VO+→ / VO+← (VO = Ctrl+Option) |
| Activate | Double tap | Double tap | Enter / Space | VO+Space |
| Escape / back | Two-finger Z scrub | Back gesture | Esc | Esc |
| Adjust value | Swipe up / down | Swipe up / down (or volume keys) | ← → | VO+↑ ↓ (interact first) |

## The 10 components, highest risk first

Risk = custom ARIA widget or overlay, where screen readers differ most, and phone-only behaviour (on-screen keyboard, native pickers, back gesture).

**Touch** checks are done without a screen reader. **SR** checks with it on. "Hear" means the announcement should include these words; exact phrasing varies by screen reader.

| # | Component (`/preview/…`) | Why risky | Touch (screen reader off) | SR: do → expect |
|---|---|---|---|---|
| 1 | **Dialog** | Focus trap, focus return, background must be inert | Tap "Open dialog". Dialog fits the screen, page behind does not scroll. Tap Cancel: closes. | Activate "Open dialog" → hear "Delete recording?, dialog". Swipe through: only Cancel/Delete, never the page behind. Escape/back → closes, focus back on "Open dialog". |
| 2 | **Combobox** | `aria-activedescendant` is weakly supported on mobile screen readers | Tap field: keyboard opens, list shows. Type "u": 2 results. Tap Mumbai: field shows Mumbai, list closes. | Focus field → hear "City, combo box" (or "text field") and the value. Type "u" → results are reachable by swiping. Activate "Mumbai" → hear Mumbai as the new value. |
| 3 | **Menu** | Focus moves into a popup; must return | Tap "More actions": menu opens next to the button, not off-screen. Tap outside: closes. | Focus button → hear "More actions, button, collapsed" (menu popup). Activate → focus on "Edit, menu item". Swipe → Share, Delete (Delete not announced as anything but a menu item). Escape → closes, focus on button. |
| 4 | **Sheet** | Bottom overlay on phones; swipe/back gesture | Tap "Open sheet": slides up, checkboxes tappable, nothing hidden under the home bar. | Activate → hear "Filters, dialog". Reach both checkboxes and Close. Back/Escape → closes, focus on "Open sheet". |
| 5 | **Tabs** | Arrow-key pattern differs from swipe pattern | Tap "Settings": panel changes, selected tab is clear without colour. | Hear "Overview, tab, selected, 1 of 3". Activate "Logs" → hear selected; next swipe reaches "No logs". |
| 6 | **Toast** | Live region: must speak without moving focus | Tap "Show toast": visible above the bottom bar, not under the notch. Tap "With undo": Undo tappable. | Activate "Show toast" → hear "Saved" while focus stays on the button. "With undo" → hear "Recording deleted"; Undo reachable by swiping before it disappears. |
| 7 | **Toggle** | Custom `role="switch"` | Tap "Off": turns on; hit area feels big enough. Disabled ones do nothing. | Hear "Off, switch, off" (or "not selected"). Activate → hear "on". Disabled → hear "dimmed"/"disabled". |
| 8 | **Slider** | Value changes by swipe; formatted value | Drag the thumb: moves smoothly, page does not scroll sideways. | Hear "Brightness, 64%". Swipe up → value rises, new value spoken with %. |
| 9 | **FileUpload** | Native file picker differs per OS | Tap "Choose files": OS picker opens (Photos/Files on iOS, Files on Android). Pick a JPG: error shown, PNG/PDF accepted. | Hear "Documents" and the hint "PDF or PNG, up to 5 MB each". After a wrong file → error is spoken without moving focus. Remove button reachable, named "Remove <file>". |
| 10 | **NavBar** (and **AppShell**) | Bottom nav on phones; current-page state | Tap Search: becomes active; bar stays above the home indicator; labels not cut in Hindi or large text. | Hear "Main, navigation". Current item → "Home, current page" (or "selected"). Activate Search → it becomes current. |

Extra 2 minutes on each phone, screen reader off:
- **Large text:** iOS Settings → Accessibility → Display & Text Size → Larger Text max; Android Settings → Font size max. Reload `/preview/Input` and `/preview/NavBar`. iOS: the previews do not set `md-dynamic-type`, so text does **not** grow there; that is expected. Then open a page with `<html class="md-dynamic-type">` (or add the class in Safari Web Inspector): text grows with the setting, controls grow with it, and nothing clips at the largest Accessibility size. Android Chrome: text grows without a class. Record what you see.
- **Rotate to landscape** on `/preview/Dialog` and `/preview/Sheet`: nothing cut off.

## Results

Header: Date · Tester · iPhone model/iOS/Safari · Android model/version/Chrome · NVDA version · macOS version · Commit.

Mark each cell ✅ pass, ❌ fail (write what happened in Notes), ➖ not run.

| # | Component | A: VO iOS touch | A: VO iOS SR | B: Android touch | B: TalkBack SR | C: NVDA | D: VO macOS | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | Dialog | | | | | | | |
| 2 | Combobox | | | | | | | |
| 3 | Menu | | | | | | | |
| 4 | Sheet | | | | | | | |
| 5 | Tabs | | | | | | ➖ | |
| 6 | Toast | | | | | | ➖ | |
| 7 | Toggle | | | | | ➖ | ➖ | |
| 8 | Slider | | | | | ➖ | ➖ | |
| 9 | FileUpload | | | | | ➖ | ➖ | |
| 10 | NavBar / AppShell | | | | | ➖ | ➖ | |
| – | Large text | | n/a | | n/a | n/a | n/a | |
| – | Landscape | | n/a | | n/a | n/a | n/a | |

A ❌ becomes a GitHub issue with the label `accessibility`, the device row from the header, and the exact words the screen reader said.
