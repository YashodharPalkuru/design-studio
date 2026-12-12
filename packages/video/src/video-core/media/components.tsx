// Real media in the brand: Photo, Cutout, Broll, Gif. Each takes a treatment (treatments.ts), a frame style and an
// optional credit line. Sources and licences are the channel's job (video-platform `vp media`): these components only
// draw a file that is already in the channel's public/ folder.
import React, { useId } from 'react';
import { Img, OffthreadVideo, Loop, staticFile, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { Gif as RemotionGif } from '@remotion/gif';
import tokens from '../tokens.ts';
import { useVideo, useStart, useProgress, useSpring, useCardColors, OnCard, type At } from '../context.tsx';
import { useBox, type Box } from '../components/layout.tsx';
import { treatment, duotoneTables, greyMatrix, type Treatment } from './treatments.ts';

/** A path in public/ (resolved with staticFile) or a full URL / data URL. */
export const mediaSrc = (src: string) => (/^(https?:|data:|blob:|\/)/.test(src) ? src : staticFile(src));

/** SVG filter for a treatment on the current ground. Returns the CSS `filter` value (or undefined for `none`). */
export function useTreatment(name: Treatment = 'mono'): { filter?: string; defs: React.ReactNode } {
  const t = useVideo(); const id = 'tr' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const def = treatment(name, t.c, t.mode);
  if (!def) return { filter: undefined, defs: null };
  const tab = duotoneTables(def.lo, def.hi);
  const defs = (
    <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
      <filter id={id} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix type="matrix" values={greyMatrix(def.contrast)} result="g" />
        {def.grain && <>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={3} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.35 0" result="n2" />
          <feBlend in="g" in2="n2" mode="multiply" result="g" />
        </>}
        <feComponentTransfer in="g" result="d">
          <feFuncR type="table" tableValues={tab.r} /><feFuncG type="table" tableValues={tab.g} /><feFuncB type="table" tableValues={tab.b} />
        </feComponentTransfer>
        <feComposite in="d" in2="SourceGraphic" operator="in" />
      </filter>
    </svg>
  );
  return { filter: `url(#${id})`, defs };
}

/** Slow push/pan over the clip's life. `in` = push in, `out` = pull back, `left`/`right` = pan. */
export type KenBurns = 'in' | 'out' | 'left' | 'right' | false | { from: { scale: number; x?: number; y?: number }; to: { scale: number; x?: number; y?: number } };
function useKenBurns(kb: KenBurns, start: number): React.CSSProperties {
  const frame = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  if (!kb) return {};
  const m = { in: { from: { scale: 1, x: 0 }, to: { scale: 1.12, x: 0 } }, out: { from: { scale: 1.12, x: 0 }, to: { scale: 1, x: 0 } }, left: { from: { scale: 1.1, x: 3 }, to: { scale: 1.1, x: -3 } }, right: { from: { scale: 1.1, x: -3 }, to: { scale: 1.1, x: 3 } } } as const;
  const k = typeof kb === 'string' ? m[kb] : kb;
  const p = interpolate(frame, [start, Math.max(start + 1, durationInFrames)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const v = (a = 0, b = 0) => a + (b - a) * p;
  return { transform: `scale(${v(k.from.scale, k.to.scale)}) translate(${v(k.from.x, k.to.x)}%, ${v((k.from as { y?: number }).y, (k.to as { y?: number }).y)}%)`, transformOrigin: 'center' };
}

/** How the media sits on the ground. card = surface tile with lift; sticker = white border, tilt, shadow; bleed = edge to edge. */
export type MediaFrame = 'none' | 'card' | 'sticker' | 'bleed';

function frameStyle(frame: MediaFrame, t: ReturnType<typeof useVideo>, rotate: number, cardSurface: string): React.CSSProperties {
  if (frame === 'card') return { background: cardSurface, padding: t.px(14), borderRadius: t.px(4), boxShadow: `0 ${t.px(3)}px ${t.px(6)}px rgba(0,0,0,0.18), 0 ${t.px(14)}px ${t.px(28)}px rgba(0,0,0,0.16)` };
  if (frame === 'sticker') return { background: '#FFFFFF', padding: t.px(12), borderRadius: t.px(6), boxShadow: '0 18px 40px rgba(0,0,0,0.28)', transform: `rotate(${rotate}deg)` };
  return {};
}

/** Credit line: small mono text on the media's corner, on a scrim so it reads on any image. */
export function Credit({ text, align = 'right' }: { text: string; align?: 'left' | 'right' }) {
  const t = useVideo();
  return (
    <div style={{ position: 'absolute', bottom: t.px(10), [align]: t.px(10), padding: `${t.px(4)}px ${t.px(10)}px`, background: t.c.bg, opacity: 0.88, borderRadius: t.px(4), ...t.text('labelS', { latin: true }), textTransform: 'none', letterSpacing: 0, color: t.c.ink2, maxWidth: '80%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{text}</div>
  );
}

type MediaProps = {
  src: string; treatment?: Treatment; frame?: MediaFrame; credit?: string; at?: At; box?: Box;
  /** object-fit; `contain` keeps the whole image (documents, maps). */
  fit?: 'cover' | 'contain';
  /** Focus point for cover crops, in % (50 50 = centre). */
  focus?: { x: number; y: number };
  kenBurns?: KenBurns; rotate?: number; alt?: string;
};

function MediaShell({ box, frame = 'none', rotate = 0, credit, at, children, defs }: { box?: Box; frame?: MediaFrame; rotate?: number; credit?: string; at?: At; children: React.ReactNode; defs: React.ReactNode }) {
  const t = useVideo(); const start = useStart(at, 0); const card = useCardColors();
  const b = useBox(frame === 'bleed' ? { x: 0, y: 0, w: t.width / t.px(1), h: t.height / t.px(1) } : box);
  const pop = useSpring(start, frame === 'sticker' ? 'pop' : 'gentle'); const fade = useProgress(start, tokens.motion.duration.slow, 'enter');
  const enter: React.CSSProperties = frame === 'sticker'
    ? { opacity: Math.min(1, pop * 1.5), transform: `scale(${0.85 + 0.15 * pop})` }
    : { opacity: fade, transform: `translateY(${(1 - fade) * t.px(tokens.motion.rise)}px)` };
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, ...enter }}>
      {defs}
      <div style={{ position: 'relative', width: '100%', height: '100%', boxSizing: 'border-box', ...frameStyle(frame, t, rotate, card.surface) }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: frame === 'card' || frame === 'sticker' ? t.px(2) : 0 }}>
          {children}
          {credit && <Credit text={credit} />}
        </div>
      </div>
    </div>
  );
}

/** A still photo, treated into the brand. Default: mono, card frame, gentle push in. */
function PhotoInner({ src, treatment: tr = 'mono', frame = 'card', credit, at, box, fit = 'cover', focus, kenBurns = 'in', rotate = -2, alt = '' }: MediaProps) {
  const start = useStart(at, 0); const { filter, defs } = useTreatment(tr); const kb = useKenBurns(kenBurns, start);
  return (
    <MediaShell box={box} frame={frame} rotate={rotate} credit={credit} at={at} defs={defs}>
      <Img src={mediaSrc(src)} alt={alt} style={{ width: '100%', height: '100%', objectFit: fit, objectPosition: focus ? `${focus.x}% ${focus.y}%` : 'center', filter, ...kb }} />
    </MediaShell>
  );
}

/**
 * A cut-out object or portrait (transparent PNG) with a sticker border and a soft drop shadow. The border follows the
 * shape (an SVG filter grows the alpha), so no mask file is needed.
 */
function CutoutInner({ src, treatment: tr = 'mono', border = 10, shadow = true, at, box, rotate = 0, alt = '' }: { src: string; treatment?: Treatment; border?: number; shadow?: boolean; at?: At; box?: Box; rotate?: number; alt?: string }) {
  const t = useVideo(); const start = useStart(at, 0); const b = useBox(box);
  const { filter, defs } = useTreatment(tr); const s = useSpring(start, 'pop');
  const w = t.px(border); const edge = '#FFFFFF';
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const ring = border > 0 ? `url(#cut${id})` : '';
  const drop = shadow ? ` drop-shadow(0 ${t.px(14)}px ${t.px(22)}px rgba(0,0,0,0.3))` : '';
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, opacity: Math.min(1, s * 1.5), transform: `scale(${0.8 + 0.2 * s}) rotate(${rotate}deg)` }}>
      {defs}
      {/* Treatment on the image; border and shadow on the wrapper so they stay white and soft. The border is the shape's
          alpha grown by `border`, then blurred and re-thresholded so curves and corners come out smooth (one filter pass). */}
      {border > 0 && (
        <svg width={0} height={0} style={{ position: 'absolute' }}>
          <filter id={`cut${id}`} x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
            <feMorphology in="SourceAlpha" operator="dilate" radius={(w * 0.85).toFixed(1)} result="grow" />
            <feGaussianBlur in="grow" stdDeviation={(w * 0.35).toFixed(1)} result="soft" />
            <feComponentTransfer in="soft" result="edge"><feFuncA type="linear" slope="8" intercept="-3.5" /></feComponentTransfer>
            <feFlood floodColor={edge} /><feComposite in2="edge" operator="in" result="ring" />
            <feMerge><feMergeNode in="ring" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </svg>
      )}
      <div style={{ width: '100%', height: '100%', filter: (ring + drop).trim() || undefined }}>
        <Img src={mediaSrc(src)} alt={alt} style={{ width: '100%', height: '100%', objectFit: 'contain', filter }} />
      </div>
    </div>
  );
}

/** Stock or archive footage, muted, treated. `loopSec` loops a short clip for the scene's length. */
function BrollInner({ src, treatment: tr = 'mono', frame = 'bleed', credit, at, box, startSec = 0, rate = 1, loopSec, rotate = 0 }: Omit<MediaProps, 'fit' | 'focus' | 'kenBurns' | 'alt'> & { startSec?: number; rate?: number; loopSec?: number }) {
  const { fps } = useVideoConfig(); const { filter, defs } = useTreatment(tr);
  const video = <OffthreadVideo src={mediaSrc(src)} muted startFrom={Math.round(startSec * fps)} playbackRate={rate} style={{ width: '100%', height: '100%', objectFit: 'cover', filter }} />;
  return (
    <MediaShell box={box} frame={frame} rotate={rotate} credit={credit} at={at} defs={defs}>
      {loopSec ? <Loop durationInFrames={Math.max(1, Math.round(loopSec * fps))}>{video}</Loop> : video}
    </MediaShell>
  );
}

/** An animated GIF (reaction, old film loop, UI capture), synced to the video frame. */
function GifInner({ src, treatment: tr = 'none', frame = 'card', credit, at, box, fit = 'cover', rotate = -2 }: Omit<MediaProps, 'focus' | 'kenBurns' | 'alt'>) {
  const t = useVideo(); const b = useBox(frame === 'bleed' ? undefined : box); const { filter, defs } = useTreatment(tr);
  const pad = frame === 'card' ? 2 * t.px(14) : frame === 'sticker' ? 2 * t.px(12) : 0;
  return (
    <MediaShell box={box} frame={frame} rotate={rotate} credit={credit} at={at} defs={defs}>
      <div style={{ width: '100%', height: '100%', filter }}>
        <RemotionGif src={mediaSrc(src)} width={Math.max(1, b.w - pad)} height={Math.max(1, b.h - pad)} fit={fit === 'contain' ? 'contain' : 'cover'} />
      </div>
    </MediaShell>
  );
}

/** Framed media (card, sticker) and cutouts sit in the card palette: on the red field they are white with ink-on-paper treatments. */
const InCard = ({ framed, children }: { framed: boolean; children: React.ReactNode }) => (framed ? <OnCard>{children}</OnCard> : <>{children}</>);
const framed = (f?: MediaFrame) => f === 'card' || f === 'sticker';

/** A still photo, treated into the brand. Default: mono, card frame, gentle push in. */
export const Photo = (p: React.ComponentProps<typeof PhotoInner>) => <InCard framed={framed(p.frame ?? 'card')}><PhotoInner {...p} /></InCard>;
/** A cut-out object or portrait (transparent PNG) with a sticker border and a soft drop shadow. */
export const Cutout = (p: React.ComponentProps<typeof CutoutInner>) => <InCard framed><CutoutInner {...p} /></InCard>;
/** Stock or archive footage, muted, treated. Default: full bleed. */
export const Broll = (p: React.ComponentProps<typeof BrollInner>) => <InCard framed={framed(p.frame ?? 'bleed')}><BrollInner {...p} /></InCard>;
/** An animated GIF synced to the video frame. Default: card frame. */
export const Gif = (p: React.ComponentProps<typeof GifInner>) => <InCard framed={framed(p.frame ?? 'card')}><GifInner {...p} /></InCard>;
