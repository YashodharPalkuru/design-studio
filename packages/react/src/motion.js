// Monodot motion: reduced-motion hook, page transition, loading patterns (delayed skeletons, busy regions).
// Durations and easings come from tokens (--duration-*, --ease-*, --motion-distance-*). See docs/motion.md.
import * as React from 'react';
import { Skeleton } from './monodot.js';
import { fwd, useMergedRef } from './react-util.js';

const h = React.createElement;
const cx = (...a) => a.filter(Boolean).join(' ');
const QUERY = '(prefers-reduced-motion: reduce)';

/** True when the user asked for less motion (OS setting). Server render: false. */
export function usePrefersReducedMotion() {
  return React.useSyncExternalStore(
    (f) => { if (typeof matchMedia !== 'function') return () => {}; const m = matchMedia(QUERY); m.addEventListener ? m.addEventListener('change', f) : m.addListener(f); return () => (m.removeEventListener ? m.removeEventListener('change', f) : m.removeListener(f)); },
    () => typeof matchMedia === 'function' && matchMedia(QUERY).matches,
    () => false);
}

/**
 * Page transition: when `transitionKey` changes (a route), the new page fades and rises by --motion-distance-md over --duration-base.
 * Reduced motion: no movement, the page appears at once. Moves focus to the page (or its first h1) so screen readers hear the new page.
 */
export const PageTransition = fwd(function PageTransition({ transitionKey, as = 'main', focusOnChange = true, className, children, ref: outer, ...rest }) {
  const ref = React.useRef(null); const mref = useMergedRef(ref, outer); const prev = React.useRef(transitionKey);
  React.useEffect(() => {
    if (prev.current === transitionKey) return; // first render, and StrictMode's second effect run
    prev.current = transitionKey;
    const el = ref.current; if (!el) return;
    el.classList.remove('is-entering'); void el.offsetWidth; el.classList.add('is-entering');
    if (focusOnChange) { const target = el.querySelector('h1') || el; if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
  }, [transitionKey]);
  return h(as, { ...rest, ref: mref, className: cx('md-page', className), onAnimationEnd: (e) => e.target === ref.current && ref.current.classList.remove('is-entering') }, children);
});

/**
 * Shows `fallback` (skeletons) only if loading lasts longer than `delay` ms, then keeps it at least `minDuration` ms,
 * so fast loads do not flash. Sets aria-busy, announces "Loading <label>" once and "<label> loaded" when it ends.
 */
export function useDelayedFlag(on, { delay = 300, minDuration = 500 } = {}) {
  const [show, setShow] = React.useState(false); const since = React.useRef(0);
  React.useEffect(() => {
    if (on) { const t = setTimeout(() => { since.current = Date.now(); setShow(true); }, delay); return () => clearTimeout(t); }
    if (!show) return;
    const t = setTimeout(() => setShow(false), Math.max(0, minDuration - (Date.now() - since.current))); return () => clearTimeout(t);
  }, [on]);
  return show;
}
export const LoadingRegion = fwd(function LoadingRegion({ loading, label = 'content', loadingText = `Loading ${label}`, loadedText = `${label.charAt(0).toUpperCase() + label.slice(1)} loaded`, fallback, delay = 300, minDuration = 500, className, children, ...rest }) {
  const show = useDelayedFlag(loading, { delay, minDuration });
  // Polite status both ways (APG: aria-busy + live region): silence after "Loading" leaves screen reader users waiting. Focus stays where it is.
  const [done, setDone] = React.useState(false); const was = React.useRef(loading);
  React.useEffect(() => { if (was.current && !loading) setDone(true); else if (loading) setDone(false); was.current = loading; }, [loading]);
  return h('div', { ...rest, className: cx('md-loading-region', className), 'aria-busy': loading || show || undefined },
    h('span', { className: 'md-visually-hidden', role: 'status' }, loading ? loadingText : done ? loadedText : ''),
    show ? fallback || h(SkeletonText, null) : loading ? null : children);
});

/** Paragraph placeholder: `lines` bars, the last one shorter. */
export const SkeletonText = fwd(function SkeletonText({ lines = 3, className, ...rest }) {
  return h('div', { ...rest, className: cx('md-skel-text', className), 'aria-hidden': true }, Array.from({ length: lines }, (_, i) => h(Skeleton, { key: i, height: 12, width: i === lines - 1 ? '60%' : '100%' })));
});
/** Card placeholder that matches Card: label, value, one line. */
export const SkeletonCard = fwd(function SkeletonCard({ className, ...rest }) {
  return h('div', { ...rest, className: cx('md-card md-skel-card', className), 'aria-hidden': true }, h(Skeleton, { height: 12, width: '40%' }), h(Skeleton, { height: 32, width: '70%' }), h(Skeleton, { height: 12, width: '90%' }));
});
