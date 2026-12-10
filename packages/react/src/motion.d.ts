import type * as React from 'react';
export declare function usePrefersReducedMotion(): boolean;
/** Fade + 8px rise when transitionKey changes; none under reduced motion. Focuses the new page's h1. */
export declare function PageTransition(p: React.HTMLAttributes<HTMLElement> & { transitionKey: React.Key; as?: string; focusOnChange?: boolean; children?: React.ReactNode }): React.ReactElement;
export declare function useDelayedFlag(on: boolean, o?: { delay?: number; minDuration?: number }): boolean;
/** Skeleton only after `delay` ms, kept for `minDuration` ms. aria-busy + polite "Loading …" / "… loaded" announcements. */
export declare function LoadingRegion(p: { loading: boolean; label?: string; /** Default `Loading ${label}`. */ loadingText?: string; /** Default `${Label} loaded`, said when loading ends. */ loadedText?: string; fallback?: React.ReactNode; delay?: number; minDuration?: number; className?: string; children?: React.ReactNode }): React.ReactElement;
export declare function SkeletonText(p: { lines?: number; className?: string }): React.ReactElement;
export declare function SkeletonCard(p: { className?: string }): React.ReactElement;
