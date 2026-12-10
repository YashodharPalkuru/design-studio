import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { fitText } from '@remotion/layout-utils';
import { brands, sharedFonts } from '../generated/brands.js';
import { videoTokens } from '../generated/video-tokens.js';
import { buildTheme } from '../core/theme.js';
import { easings, envelope, frames, progress } from '../core/motion.js';

const ThemeCtx = createContext(null);
export const useTheme = () => useContext(ThemeCtx);
export const EASE = easings(videoTokens.motion);
export const M = videoTokens.motion;

/** Frames for a ms token at the current fps. */
export const useMs = () => { const { fps } = useVideoConfig(); return (ms) => frames(ms, fps); };
export const useEnvelope = (pattern, opts) => { const { fps } = useVideoConfig(); return useMemo(() => envelope(pattern, fps, EASE, opts), [fps, pattern, opts?.hold]); };
export { progress };

const loaded = new Set();
function useFonts(brand) {
  const [handle] = useState(() => delayRender(`fonts ${brand.id}`));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const list = [...brand.fonts, ...sharedFonts].filter((f) => !loaded.has(f.file));
    Promise.all(list.map(async (f) => {
      const face = new FontFace(f.family, `url(${staticFile(f.file)})`, { weight: f.weight, style: f.style, ...(f.unicodeRange ? { unicodeRange: f.unicodeRange } : {}) });
      await face.load(); document.fonts.add(face); loaded.add(f.file);
    })).then(() => { setReady(true); continueRender(handle); }, (e) => { console.error(e); setReady(true); continueRender(handle); });
  }, [brand, handle]);
  return ready;
}

/**
 * Largest font size (<= max) at which every word fits `width` on its own line.
 * Text measured with the loaded brand font, so dot-matrix and serif faces both fit.
 */
export function fitWords(text, style, width, max) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const per = words.map((w) => fitText({ text: w, withinWidth: width, fontFamily: style.fontFamily, fontWeight: style.fontWeight, letterSpacing: style.letterSpacing, textTransform: style.textTransform }).fontSize);
  return Math.floor(Math.min(max ?? style.fontSize, ...per) * 0.98);
}
/** Font size (<= max) at which the whole string fits one line of `width`. */
export function fitLine(text, style, width, max) {
  const { fontSize } = fitText({ text: String(text), withinWidth: width, fontFamily: style.fontFamily, fontWeight: style.fontWeight, letterSpacing: style.letterSpacing, fontVariantNumeric: style.fontVariantNumeric, textTransform: style.textTransform });
  return Math.floor(Math.min(max ?? style.fontSize, fontSize * 0.98));
}

/** Wraps a composition: resolves the brand theme for this frame size and loads its fonts. */
export function Brand({ brand: id = 'monodot', mode, format, children }) {
  const { width, height } = useVideoConfig();
  const brand = brands[id] || brands.monodot;
  const ready = useFonts(brand);
  const theme = useMemo(() => buildTheme({ brand, videoTokens, mode, format: format || { width, height, reference: width > height ? 'height' : 'width' } }), [brand, mode, format, width, height]);
  return <ThemeCtx.Provider value={theme}>{ready ? children : null}</ThemeCtx.Provider>;
}

/** Background + brand motif. guides: draw safe zones (for layout checks, never in a real render). */
export function Stage({ children, guides = false, tone = 'bg' }) {
  const t = useTheme(); const c = t.color;
  const bg = tone === 'surface' ? c.surface : c.bg;
  const dot = t.px(28);
  const motif = t.motif === 'dot-grid'
    ? { backgroundImage: `radial-gradient(${c.ink}14 ${Math.max(1, t.px(2.2))}px, transparent ${Math.max(1.5, t.px(2.6))}px)`, backgroundSize: `${dot}px ${dot}px`, backgroundPosition: `${dot / 2}px ${dot / 2}px` }
    : {};
  return (
    <AbsoluteFill style={{ background: bg, color: c.ink, fontFamily: t.font.sans }}>
      <AbsoluteFill style={motif} />
      {t.motif === 'rule' && <div style={{ position: 'absolute', left: t.safe.title.x, right: t.safe.title.x, top: t.safe.title.y - t.px(20), height: Math.max(1, t.px(2)), background: c.line }} />}
      {children}
      {guides && <Guides />}
    </AbsoluteFill>
  );
}

export function Guides() {
  const t = useTheme(); const s = t.safe; const w = Math.max(2, t.px(3));
  const box = (r, color, label, dashed) => (
    <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height, border: `${w}px ${dashed ? 'dashed' : 'solid'} ${color}` }}>
      <span style={{ ...t.type.label, fontFamily: t.font.mono, fontSize: t.px(26), letterSpacing: '0.04em', position: 'absolute', left: t.px(8), ...(dashed === 'bottom' ? { bottom: t.px(4) } : { top: t.px(4) }), color }}>{label}</span>
    </div>
  );
  const end = t.tokens.safe['end-screen'];
  return (
    <AbsoluteFill>
      {box(s.action, '#22c55e', 'action safe 93%', 'bottom')}
      {box(s.title, '#3b82f6', 'title safe 90%')}
      {t.frame.vertical && box(s.content, '#f59e0b', 'shorts: clear of YouTube UI')}
      {!t.frame.vertical && t.frame.id === 'thumbnail' && box(s.timestamp, '#ef4444', 'timestamp')}
      {!t.frame.vertical && t.frame.id !== 'thumbnail' && ['video-1', 'video-2', 'subscribe'].map((k) => box({ x: end[k][0] * t.frame.width, y: end[k][1] * t.frame.height, width: end[k][2] * t.frame.width, height: end[k][3] * t.frame.height }, '#a855f7', `end screen: ${k}`, true))}
    </AbsoluteFill>
  );
}

/** Text that rises and fades in at `delay` frames. */
export function Rise({ delay = 0, dur, distance, children, style, exitAt, exitDur }) {
  const f = useCurrentFrame(); const t = useTheme(); const ms = useMs();
  const d = dur ?? ms(M.duration.base);
  const p = progress(f, delay, d, EASE.enter);
  const out = exitAt == null ? 0 : progress(f, exitAt, exitDur ?? ms(M.duration.quick), EASE.exit);
  const dist = t.px(distance ?? M.distance.rise);
  return <div style={{ ...style, opacity: p * (1 - out), transform: `translateY(${(1 - p) * dist - out * dist * 0.5}px)` }}>{children}</div>;
}

export const Label = ({ children, color, style }) => { const t = useTheme(); return <div style={{ ...t.type.label, color: color || t.color.ink2, ...style }}>{children}</div>; };
