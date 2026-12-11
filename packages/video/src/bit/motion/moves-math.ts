// Pure maths behind moves.tsx, so tests can check the curves without a browser.

/** Mask rise: % of its own height a line sits below its slot at progress p (0..1). 105 = fully hidden incl. descenders. */
export const maskRise = (p: number) => (1 - Math.min(1, Math.max(0, p))) * 105;

/** PopIn scale from a 0..1(+overshoot) spring: starts at 0.6 so it reads as a pop, not a zoom from nothing. */
export const popScale = (s: number) => 0.6 + 0.4 * s;

/** Spotlight dim amount: in progress p, out progress q. */
export const spotlightDim = (p: number, q: number) => Math.max(0, Math.min(1, p) * (1 - Math.min(1, q)));

/** The 10 signature moves, for docs and the reel. */
export const MOVES = [
  { name: 'dotWipe', kind: 'transition', use: 'Chapter change' },
  { name: 'iris', kind: 'transition', use: 'Zoom into the idea (closes to the red dot)' },
  { name: 'lineWipe', kind: 'transition', use: 'Topic switch inside a chapter' },
  { name: 'pan', kind: 'transition', use: 'Next step in a sequence' },
  { name: 'zoomThrough', kind: 'transition', use: 'One level deeper' },
  { name: 'Reveal', kind: 'move', use: 'Text and blocks enter' },
  { name: 'PopIn', kind: 'move', use: 'Nodes, chips, icons appear' },
  { name: 'DrawOn', kind: 'move', use: 'Lines, arrows, outlines' },
  { name: 'Spotlight', kind: 'move', use: 'Point at one part of a busy frame' },
  { name: 'Mark', kind: 'move', use: 'Stress one word' },
] as const;
