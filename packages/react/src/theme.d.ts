export type ThemePreference = 'dark' | 'light' | 'system';
export type Theme = 'dark' | 'light';
/** Inline script for <head> (before CSS paints): applies the saved preference, else `fallback` (default 'dark'). */
export declare function createThemeScript(opts?: { fallback?: ThemePreference }): string;
/** createThemeScript() with the dark default. */
export declare const themeScript: string;
export declare function getThemePreference(fallback?: ThemePreference): ThemePreference;
export declare function setTheme(preference: ThemePreference, opts?: { persist?: boolean }): void;
export declare function subscribeTheme(onChange: () => void, fallback?: ThemePreference): () => void;
export declare function themeSnapshot(fallback?: ThemePreference): string;
