// Variable colours for maths scenes: one hue per quantity, kept for the whole video (x is always v1).
// Monodot's red accent stays reserved for "the answer / look here". Contrast >= 4.5:1 on bg and surface in both modes.
// Prototype values (11 Dec 2026): would move into Monodot tokens if adopted.
import type { Mode } from '../tokens.ts';

export const VAR_COLORS = {
  dark: { v1: '#F2A33A', v2: '#5B9BFF', v3: '#3FC28F', v4: '#C08CFF' },
  light: { v1: '#9A5A00', v2: '#2457C9', v3: '#11734F', v4: '#7337C9' },
} as const;
export type VarColor = keyof (typeof VAR_COLORS)['dark'];
export type MathTone = VarColor | 'ink' | 'ink2' | 'accent';

export function toneColor(tone: MathTone, mode: Mode, c: { ink: string; ink2: string; accentText: string }) {
  if (tone === 'ink') return c.ink; if (tone === 'ink2') return c.ink2; if (tone === 'accent') return c.accentText;
  return VAR_COLORS[mode][tone];
}
