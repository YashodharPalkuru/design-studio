// Monodot theme for React Native. Tokens are generated (see ../tokens); nothing here is hand-copied.
import * as React from 'react';
import { AccessibilityInfo } from 'react-native';
import dark from '../tokens/tokens.dark.js';
import light from '../tokens/tokens.light.js';

export const tokenSets = { dark: dark.tokens ?? dark, light: light.tokens ?? light };
// Font family names as registered in the app (Expo useFonts / react-native.config.js). RN cannot use variable fonts reliably: ship static instances.
// `dot` is the deprecated name of `display` (Doto until 0.3): a `fonts.dot` you pass still sets the display face.
export const defaultFonts = { display: 'SpaceGrotesk-SemiBold', sans: 'Inter-Regular', sansMedium: 'Inter-Medium', mono: 'SpaceMono-Regular' };
const INDIC = /^(hi|mr|te|ta|kn|ml|bn|gu|pa|or)\b/i;
const Ctx = React.createContext(null);

/** mode: 'dark' | 'light'. locale: BCP-47 ("hi-IN") switches labels to sentence case and taller lines for Indian scripts. */
export function MonodotProvider({ mode = 'dark', locale = 'en', fonts, children }) {
  const value = React.useMemo(() => {
    const t = tokenSets[mode]; const indic = INDIC.test(locale); const f = { ...defaultFonts, ...fonts }; if (fonts?.dot && !fonts.display) f.display = fonts.dot; f.dot = f.display;
    return { mode, t, c: t.color, r: t.radius, s: t.space, fonts: f, indic };
  }, [mode, locale, fonts]);
  return React.createElement(Ctx.Provider, { value }, children);
}
export function useMonodot() { const v = React.useContext(Ctx); if (!v) throw new Error('Wrap your app in <MonodotProvider>'); return v; }
/** "#rrggbb" + alpha -> "rgba(...)". Used for pressed overlays. */
export const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`; };
/** Follows the OS "reduce motion" setting. */
export function useReducedMotion() {
  const [r, set] = React.useState(false);
  React.useEffect(() => { let on = true; AccessibilityInfo.isReduceMotionEnabled?.().then((v) => on && set(!!v)); const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', set); return () => { on = false; sub?.remove?.(); }; }, []);
  return r;
}
