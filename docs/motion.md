# Motion

Monodot moves little and quickly. Motion explains a change (something arrived, left, or moved); it never decorates.
References: Material 3 easing and duration tokens, IBM Carbon motion (productive vs expressive), WCAG 2.2 SC 2.3.3 Animation from Interactions and SC 2.2.2 Pause, Stop, Hide.

## Tokens

| Token | Value | Use |
|---|---|---|
| `duration.instant` | 80ms | Colour and opacity on hover, press |
| `duration.fast` | 160ms | Small things: chevrons, menus, popovers, date picker |
| `duration.base` | 240ms | Dialogs, sheets, toasts, page transition |
| `duration.slow` | 400ms | Large surfaces only. Rare |
| `ease.standard` | cubic-bezier(0.2, 0, 0, 1) | Moving or changing in place |
| `ease.enter` | cubic-bezier(0, 0, 0, 1) | Arriving: start fast, settle slowly |
| `ease.exit` | cubic-bezier(0.4, 0, 1, 1) | Leaving: start slowly, end fast |
| `motion.distance.sm / md / lg` | 4 / 8 / 16px | How far things travel. Most motion uses `md` |
| `component.page-transition.*` | 240ms, 8px, enter | Route change |
| `component.skeleton.duration` | 1600ms | Skeleton pulse |

CSS: `var(--duration-base)`, `var(--ease-enter)`, `var(--motion-distance-md)`. React Native: `t.duration.base`, `t.motion.distance.md`. Flutter/SwiftUI/Compose: generated constants.

## Rules

1. **Under 300ms** for anything the user waits on. 400ms only for big surfaces.
2. **Short distances.** Fade + 8px rise. No slides across the screen, no bounce, no scale above 1.
3. **Exit faster than enter.** Or remove at once; nobody waits for things to leave.
4. **One thing moves at a time.** Do not animate a list's items one by one.
5. **Never animate layout of text people are reading** (no width or height tweens on paragraphs).
6. **Loops must stop.** Spinners and skeletons only while loading; nothing loops for decoration.

## Reduced motion

`monodot.css` has a `prefers-reduced-motion: reduce` rule that cuts every Monodot animation and transition to 1ms. It matches Monodot elements only (classes starting `md-`, plus the class-less parts of Progress and the Button spinner); your own elements are not touched. Components also turn their own keyframes off (`animation: none`), so nothing moves at all:

| Pattern | Normal | Reduced motion |
|---|---|---|
| Page transition | fade + 8px rise, 240ms | appears at once |
| Dialog, sheet, date picker, toast | fade + short rise | appears at once |
| Skeleton | opacity pulse | static grey |
| Spinner (Button `loading`) | three dots blink | three solid dots; `aria-busy` still set |
| Progress, indeterminate | segment slides along the track | still segment in the middle of the track (not at the start, so it does not read as "30% done") |
| Tree chevron | rotates 160ms | snaps |

In code: `usePrefersReducedMotion()` (web) and `useReducedMotion()` (React Native) return `true` when the OS setting is on.

## Page transition

```js
import { PageTransition } from '@studio/monodot-react/motion';
<PageTransition transitionKey={location.pathname}>{routes}</PageTransition>
```

- Renders `<main class="md-page">`. On key change: fade + rise; focus moves to the new page's `h1` (or the page), so screen reader users hear the new page. Turn off with `focusOnChange={false}` if your router already does this.
- Does not use the View Transitions API (Safari support is recent and it animates snapshots). Safe to add later.

## Loading patterns

| Wait | Pattern | Component |
|---|---|---|
| < 300ms | Nothing. A flash of skeleton is worse than a short wait | `LoadingRegion` (`delay` 300ms) |
| 300ms – 2s | Skeleton in the shape of the content | `SkeletonText`, `SkeletonCard`, `DataTable loading` |
| Button action | Spinner in the button, button disabled | `Button loading` |
| > 2s or unknown | Skeleton + progress text, or `Progress` when you know the percentage | `Progress` |
| Background save | Toast when done (`toast.promise`) | `useToast` |

`LoadingRegion` shows the fallback only after `delay` (300ms), keeps it at least `minDuration` (500ms) so it does not flicker, sets `aria-busy`, and announces "Loading <label>" once and "<Label> loaded" when it ends (polite status; focus does not move). `loadingText` and `loadedText` replace both messages, for example in Hindi. Skeletons are `aria-hidden`.
