// Monodot theme helpers without React: safe to import from build configs, SSR code and inline scripts.
// Sets <html data-theme>. Dark is the default unless you pass fallback. 'system' follows prefers-color-scheme live.
const THEME_KEY = 'monodot-theme';
const themeSubs = new Set();
const prefersLight = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches;
const resolveTheme = (p) => (p === 'system' ? (prefersLight() ? 'light' : 'dark') : p === 'light' ? 'light' : 'dark');
/** Inline script for <head>: applies the saved preference (or fallback) before first paint. */
export function createThemeScript({ fallback = 'dark' } = {}) {
  const fb = ['dark', 'light', 'system'].includes(fallback) ? fallback : 'dark';
  return "try{var t=localStorage.getItem('monodot-theme')||'" + fb + "';if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}";
}
export const themeScript = createThemeScript();
let themePref = null;
export function getThemePreference(fallback = 'dark') {
  if (themePref) return themePref;
  try { const v = localStorage.getItem(THEME_KEY); if (v === 'light' || v === 'dark' || v === 'system') return v; } catch (e) { /* no storage */ }
  return fallback;
}
export function setTheme(preference, { persist = true } = {}) {
  themePref = preference;
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', resolveTheme(preference));
  if (persist) { try { localStorage.setItem(THEME_KEY, preference); } catch (e) { /* no storage */ } }
  themeSubs.forEach((f) => f());
}
/** For framework bindings (useTheme). Applies the saved preference once, then reports changes. */
export function subscribeTheme(f, fallback = 'dark') {
  themeSubs.add(f);
  if (typeof document !== 'undefined') { const want = resolveTheme(getThemePreference(fallback)); if (document.documentElement.getAttribute('data-theme') !== want) document.documentElement.setAttribute('data-theme', want); }
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null;
  const onSys = () => { if (getThemePreference(fallback) === 'system') { if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', resolveTheme('system')); themeSubs.forEach((g) => g()); } };
  mq && mq.addEventListener && mq.addEventListener('change', onSys);
  return () => { themeSubs.delete(f); mq && mq.removeEventListener && mq.removeEventListener('change', onSys); };
}
export function themeSnapshot(fallback = 'dark') { const p = getThemePreference(fallback); return p + ':' + resolveTheme(p); }
