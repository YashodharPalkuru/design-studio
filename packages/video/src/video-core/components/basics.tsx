// Ground, Title, BigNumber, LowerThird, Chip, Caption.
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo, useEnter, useProgress, useSpring, useStart, type At } from '../context.tsx';
import { INDIAN_GROUPING_LANGS } from '../data-viz/format.ts';
import { Positioned, words, type Box } from './layout.tsx';

/** Dot-grid ground. Dots fade in from the centre outwards; `drift` slowly pans the grid. */
export function Ground({ variant = 'dots', drift = true, tone = 'bg' }: { variant?: 'dots' | 'plain'; drift?: boolean; tone?: 'bg' | 'surface' }) {
  const t = useVideo(); const frame = useCurrentFrame();
  const sp = t.px(tokens.grid.dot.spacing); const r = t.px(tokens.grid.dot.radius);
  const off = drift ? (frame * t.px(0.25)) % sp : 0;
  return (
    <AbsoluteFill style={{ background: tone === 'surface' ? t.c.surface : t.c.bg }}>
      {variant === 'dots' && (
        <AbsoluteFill style={{
          backgroundImage: `radial-gradient(circle, ${t.c.dot} ${r}px, transparent ${r + 0.8}px)`,
          backgroundSize: `${sp}px ${sp}px`, backgroundPosition: `${sp / 2 - off}px ${sp / 2}px`,
        }} />
      )}
    </AbsoluteFill>
  );
}

/** Kicker label + headline. Words rise in one by one; `accent` word(s) turn red. */
export function Title({ kicker, text, accent, size = 'h1', align = 'left', at, box }: { kicker?: string; text: string; accent?: string | string[]; size?: 'h1' | 'h2' | 'h3'; align?: 'left' | 'center'; at?: At; box?: Box }) {
  const t = useVideo(); const start = useStart(at, 150); const frame = useCurrentFrame();
  const style = t.text(size); const k = useEnter(start);
  const list = words(text, accent);
  return (
    <Positioned box={box} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: align === 'center' ? 'center' : 'flex-start', textAlign: align, gap: t.space(4) }}>
      {kicker && <div style={{ ...t.text('label'), color: t.c.accentText, ...k }}>{kicker}</div>}
      <div style={{ ...style, color: t.c.ink, maxWidth: t.px(1500), display: 'flex', flexWrap: 'wrap', justifyContent: align === 'center' ? 'center' : 'flex-start', columnGap: '0.28em' }}>
        {list.map((w, i) => {
          const s = start + t.ms(200) + i * t.ms(tokens.motion.stagger);
          const p = t.ease.enter(Math.min(1, Math.max(0, (frame - s) / t.ms(tokens.motion.duration.slow))));
          return (
            <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: '0.12em', marginBottom: '-0.12em' }}>
              <span style={{ display: 'inline-block', transform: `translateY(${(1 - p) * 105}%)`, color: w.accent ? t.c.accentText : undefined }}>{w.w}</span>
            </span>
          );
        })}
      </div>
    </Positioned>
  );
}

/** Count-up number (Doto by default). value counts from `from`; label sits under it. */
export function BigNumber({ value, from = 0, decimals = 0, prefix = '', suffix = '', label, accent = true, size = 'number', at, box, align = 'left' }: { value: number; from?: number; decimals?: number; prefix?: string; suffix?: string; label?: string; accent?: boolean; size?: 'number' | 'numberS'; at?: At; box?: Box; align?: 'left' | 'center' }) {
  const t = useVideo(); const start = useStart(at, 100);
  const p = useProgress(start, tokens.motion.duration.count, 'standard');
  const n = from + (value - from) * p;
  const locale = t.lang === 'en' ? 'en-US' : INDIAN_GROUPING_LANGS.has(t.lang) ? `${t.lang}-IN` : t.lang; // Indian grouping (1,00,000) for Indic languages; digits stay Latin.
  const txt = new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals, numberingSystem: 'latn' }).format(n);
  const e = useEnter(start); const l = useEnter(start + t.ms(300));
  return (
    <Positioned box={box} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: align === 'center' ? 'center' : 'flex-start', gap: t.space(3) }}>
      <div style={{ ...t.text(size), color: accent ? t.c.accentText : t.c.ink, whiteSpace: 'nowrap', ...e }}>{prefix}{txt}{suffix}</div>
      {label && <div style={{ ...t.text('h3'), color: t.c.ink2, maxWidth: t.px(1200), textAlign: align, ...l }}>{label}</div>}
    </Positioned>
  );
}

/** Lower third: accent bar wipes in, then label + line slide in. */
export function LowerThird({ label, text, at, box }: { label?: string; text: string; at?: At; box?: Box }) {
  const t = useVideo(); const start = useStart(at, 200);
  const bar = useProgress(start, tokens.motion.duration.base, 'standard');
  const body = useProgress(start + t.ms(150), tokens.motion.duration.slow, 'enter');
  const b = box ?? { x: tokens.grid.margin, y: 760, w: 1100, h: 200 };
  return (
    <Positioned box={b} style={{ display: 'flex', alignItems: 'stretch', gap: t.space(3) }}>
      <div style={{ width: t.px(tokens.stroke.bold), background: t.c.accent, transform: `scaleY(${bar})`, transformOrigin: 'top' }} />
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.space(1), opacity: body, transform: `translateX(${(1 - body) * -t.px(24)}px)` }}>
        {label && <div style={{ ...t.text('label'), color: t.c.ink2 }}>{label}</div>}
        <div style={{ ...t.text('h3'), color: t.c.ink }}>{text}</div>
      </div>
    </Positioned>
  );
}

/** Pill chip with a status dot. Pops in on a spring. */
export function Chip({ text, tone = 'neutral', at, x, y }: { text: string; tone?: 'neutral' | 'accent' | 'inverse'; at?: At; x?: number; y?: number }) {
  const t = useVideo(); const start = useStart(at, 0); const s = useSpring(start, 'pop');
  const bg = tone === 'accent' ? t.c.accent : tone === 'inverse' ? t.c.ink : t.c.surface;
  const fg = tone === 'neutral' ? t.c.ink : tone === 'accent' ? t.c.onAccent : t.c.bg;
  const dot = tone === 'neutral' ? t.c.accent : fg;
  const pos: React.CSSProperties = x != null || y != null ? { position: 'absolute', left: t.px(x ?? 0), top: t.px(y ?? 0) } : {};
  return (
    <div style={{ ...pos, display: 'inline-flex', alignItems: 'center', gap: t.space(2), padding: `${t.space(2)}px ${t.space(4)}px`, borderRadius: t.px(tokens.radius.pill), background: bg, color: fg, boxShadow: tone === 'neutral' ? t.shadow.lift : 'none', transform: `scale(${s})`, opacity: Math.min(1, s * 1.5), transformOrigin: 'left center' }}>
      <span style={{ width: t.px(14), height: t.px(14), borderRadius: '50%', background: dot }} />
      <span style={{ ...t.text('label'), textTransform: t.latin ? 'uppercase' : undefined }}>{text}</span>
    </div>
  );
}

/** Burned-in caption (Shorts / social cut-downs). Multi-script; current word turns red when word times are given. */
export function Caption({ text, words: timed, box }: { text: string; words?: Array<{ text: string; start: number; end: number }>; box?: Box }) {
  const t = useVideo(); const frame = useCurrentFrame(); const sec = frame / t.fps;
  const o = interpolate(frame, [0, t.ms(tokens.motion.duration.fast)], [0, 1], { extrapolateRight: 'clamp' });
  const b = box ?? { x: 260, y: 880, w: 1400, h: 140 };
  const list = timed?.length ? timed : words(text).map((w) => ({ text: w.w, start: -1, end: -1 }));
  return (
    <Positioned box={b} style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', opacity: o }}>
      <div style={{ ...t.text('caption'), color: t.c.ink, background: t.mode === 'dark' ? 'rgba(17,17,17,0.9)' : 'rgba(255,255,255,0.92)', padding: `${t.space(1)}px ${t.space(3)}px`, borderRadius: t.px(tokens.radius.sm), textAlign: 'center', maxWidth: '100%' }}>
        {list.map((w, i) => <span key={i} style={{ color: w.start >= 0 && sec >= w.start && sec < w.end ? t.c.accentText : undefined }}>{w.text}{i < list.length - 1 ? ' ' : ''}</span>)}
      </div>
    </Positioned>
  );
}
