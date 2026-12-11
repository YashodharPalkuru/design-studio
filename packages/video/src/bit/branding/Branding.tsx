// @BitExplorer channel art as Remotion stills: banner, profile picture, watermark, end screen, playlist covers, Shorts cover.
// Monodot tokens only (src/bit/tokens.ts); presenter = the kit's own Avatar. Layout numbers are real pixels of each canvas.
// Render all: npm run bit:branding  ->  out/bit/branding/
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { BitProvider, useBit } from '../context.tsx';
import { loadBitFonts } from '../fonts.ts';
import { fontStacks } from '../theme.ts';
import { Avatar, Ground } from '../components/index.ts';
import type { PoseName, Expression, Outfit } from '../avatar/rig.ts';
import tokens from '../tokens.ts';
import { BANNER, CHANNEL, END_SCREEN, SHORTS, type Rect } from './specs.ts';
export { SERIES } from './specs.ts';

type Mode = 'light' | 'dark';

function useFonts() {
  const [h] = useState(() => delayRender('Bit branding fonts'));
  useEffect(() => { loadBitFonts().then(() => continueRender(h), (e) => { console.error(e); continueRender(h); }); }, [h]);
}

/** Wrap a still: fonts, theme, ground. */
export function Frame({ mode, children, ground = 'dots' }: { mode: Mode; children: React.ReactNode; ground?: 'dots' | 'plain' }) {
  useFonts();
  return (
    <BitProvider mode={mode} lang="en">
      <Ground drift={false} variant={ground} />
      {children}
    </BitProvider>
  );
}

const grotesk = `'${tokens.family.number.grotesk}', '${tokens.family.sans}', sans-serif`;

/** Wordmark: the red signal dot + "Bit Explorer" in Space Grotesk (Monodot display face). size = cap height-ish px. */
export function Wordmark({ size, x, y, color }: { size: number; x: number; y: number; color?: string }) {
  const t = useBit();
  return (
    <div style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: size * 0.32, fontFamily: grotesk, fontWeight: 700, fontSize: size, letterSpacing: '-0.035em', lineHeight: 1, color: color ?? t.c.ink, whiteSpace: 'nowrap' }}>
      <span style={{ width: size * 0.42, height: size * 0.42, borderRadius: '50%', background: t.c.accent, flex: 'none', transform: `translateY(${size * 0.04}px)` }} />
      <span>Bit<span style={{ color: t.c.ink2, fontWeight: 500 }}> Explorer</span></span>
    </div>
  );
}

function Label({ children, x, y, size = 32, color, style }: { children: React.ReactNode; x: number; y: number; size?: number; color?: string; style?: React.CSSProperties }) {
  const t = useBit();
  return <div style={{ position: 'absolute', left: x, top: y, fontFamily: t.font.label, fontSize: size, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.2, color: color ?? t.c.ink2, whiteSpace: 'nowrap', ...style }}>{children}</div>;
}

/**
 * The presenter cropped to head and shoulders, filling an S x S box centred on (cx, cy) in canvas px.
 * Avatar works in 1080-reference units, so convert through the theme scale.
 */
export function Bust({ cx, cy, size, pose = 'idle', y0 = 128, y1 = 470, clip, expression, outfit, facing, badge = true }: { cx: number; cy: number; size: number; pose?: PoseName; y0?: number; y1?: number; clip?: Rect; expression?: Expression; outfit?: Outfit; facing?: 'left' | 'right'; badge?: boolean }) {
  const t = useBit();
  const k = size / (y1 - y0); // px per avatar unit (viewBox is 400 x 820)
  const H = 820 * k, top = cy - size / 2 - y0 * k;
  const ox = clip?.x ?? 0, oy = clip?.y ?? 0;
  const fig = <Avatar pose={pose} expression={expression} outfit={outfit} facing={facing} x={(cx - ox) / t.s} y={(top + H - oy) / t.s} height={H / t.s} at={-5000} badge={badge} />;
  // clip: crop the figure to a box (e.g. the banner safe area) so nothing hangs outside it.
  return clip ? <div style={{ position: 'absolute', left: clip.x, top: clip.y, width: clip.w, height: clip.h, overflow: 'hidden', borderRadius: 28 }}>{fig}</div> : fig;
}

/** Full figure standing on (cx, feetY), height h, canvas px. */
function Figure({ cx, feetY, h, pose = 'idle', facing = 'right' }: { cx: number; feetY: number; h: number; pose?: PoseName; facing?: 'left' | 'right' }) {
  const t = useBit();
  return <Avatar pose={pose} x={cx / t.s} y={feetY / t.s} height={h / t.s} facing={facing} at={-5000} badge />;
}

function Guide({ r, label, color }: { r: Rect; label: string; color?: string }) {
  const t = useBit();
  return (
    <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, outline: `3px dashed ${color ?? t.c.accent}`, outlineOffset: -3 }}>
      <div style={{ position: 'absolute', left: 8, top: 6, fontFamily: t.font.label, fontSize: 22, color: color ?? t.c.accent, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
    </div>
  );
}

const Hair = ({ x1, y1, x2, y2, color, w = 3, dash }: { x1: number; y1: number; x2: number; y2: number; color: string; w?: number; dash?: string }) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" />
);

// ---------------- Banner 2560 x 1440 ----------------

/** Topics that orbit the banner on TV / wide desktop. Cropped away on phones, by design. */
const ORBIT = [
  { t: 'transistors', x: 190, y: 250 }, { t: 'packets', x: 760, y: 170 }, { t: 'GPS', x: 1500, y: 210 }, { t: 'caches', x: 2140, y: 300 },
  { t: 'batteries', x: 260, y: 1160 }, { t: 'satellites', x: 980, y: 1250 }, { t: 'compilers', x: 1700, y: 1200 }, { t: 'UPI', x: 2260, y: 1110 },
];

export function Banner({ mode = 'light', guides = false }: { mode?: Mode; guides?: boolean }) {
  return <Frame mode={mode}><BannerBody guides={guides} /></Frame>;
}
function BannerBody({ guides }: { guides: boolean }) {
  const t = useBit(); const s = BANNER.safe;
  const hub = { x: s.x + s.w - 280, y: s.y + s.h / 2 };
  return (
    <>
      {/* TV-only diagram: hairlines from each topic to the presenter. Purely decorative. */}
      <svg width={BANNER.width} height={BANNER.height} style={{ position: 'absolute', inset: 0 }}>
        {ORBIT.map((o, i) => <Hair key={i} x1={o.x + 40} y1={o.y + 22} x2={hub.x} y2={hub.y} color={t.c.line} w={3} dash="2 14" />)}
        {ORBIT.map((o, i) => <circle key={`d${i}`} cx={o.x + 40} cy={o.y + 22} r={9} fill={i === 2 ? t.c.accent : t.c.lineStrong} />)}
      </svg>
      {ORBIT.map((o, i) => <Label key={i} x={o.x + 64} y={o.y} size={34} color={t.c.ink3}>{o.t}</Label>)}
      {/* Safe area: everything that must read on a phone. */}
      <div style={{ position: 'absolute', left: s.x, top: s.y, width: s.w, height: s.h, background: t.c.bg, borderRadius: 28 }} />
      <Label x={s.x + 40} y={s.y + 58} size={34} color={t.c.accentText}>{CHANNEL.handle}</Label>
      <Wordmark size={150} x={s.x + 34} y={s.y + 118} />
      <div style={{ position: 'absolute', left: s.x + 40, top: s.y + 300, fontFamily: t.font.sans, fontWeight: 500, fontSize: 52, color: t.c.ink, letterSpacing: '-0.01em' }}>{CHANNEL.tagline}.</div>
      <div style={{ position: 'absolute', left: s.x + 40, top: s.y + 374, display: 'flex', gap: 22, fontSize: 30, color: t.c.ink2 }}>
        {CHANNEL.langs.map((l, i) => <span key={l} style={{ fontFamily: fontStacks(i === 0 ? 'en' : i === 1 ? 'hi' : 'te').sans, fontWeight: 500 }}>{l}{i < 2 ? '  ·' : ''}</span>)}
      </div>
      <Bust cx={hub.x} cy={hub.y + 40} size={s.h} pose="explain" y0={110} y1={560} clip={s} />
      {guides && <>
        <Guide r={BANNER.tv} label="TV: whole image" color={t.c.ink3} />
        <Guide r={BANNER.desktop} label="Desktop: full-width strip" color={t.c.ink2} />
        <Guide r={BANNER.safe} label="Safe on every device (text + logo)" />
      </>}
    </>
  );
}

// ---------------- Profile picture 800 x 800 (+ watermark 300 x 300) ----------------

export type ProfileVariant = 'light' | 'red' | 'dark';
export function Profile({ variant = 'light', circle = false }: { variant?: ProfileVariant; circle?: boolean }) {
  return <Frame mode={variant === 'dark' ? 'dark' : 'light'} ground="plain"><ProfileBody variant={variant} circle={circle} /></Frame>;
}
function ProfileBody({ variant, circle }: { variant: ProfileVariant; circle: boolean }) {
  const t = useBit();
  const W = t.width; // square
  const bg = variant === 'red' ? t.c.accent : t.c.bg;
  return (
    <AbsoluteFill style={{ background: circle ? 'transparent' : bg }}>
      <AbsoluteFill style={{ borderRadius: circle ? '50%' : 0, overflow: 'hidden', background: bg }}>
        {/* Head and shoulders, nudged up so the circle crop keeps the chin and badge. */}
        <Bust cx={W / 2} cy={W * 0.56} size={W * 0.98} pose="idle" y0={40} y1={450} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

// ---------------- End screen 1920 x 1080, 20 s ----------------

export function EndScreen({ mode = 'light', guides = false, next = 'Watch next', series = 'From the series' }: { mode?: Mode; guides?: boolean; next?: string; series?: string }) {
  return <Frame mode={mode}><EndBody guides={guides} next={next} series={series} /></Frame>;
}
function EndBody({ guides, next, series }: { guides: boolean; next: string; series: string }) {
  const t = useBit(); const S = END_SCREEN.slots;
  const slot = (r: Rect, label: string) => (
    <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: 20, background: t.c.surface, boxShadow: t.shadow.lift, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 28, top: 24, fontFamily: t.font.label, fontSize: 28, letterSpacing: '0.08em', textTransform: 'uppercase', color: t.c.ink3 }}>{label}</div>
    </div>
  );
  return (
    <>
      <Label x={128} y={150} size={36} color={t.c.accentText}>{CHANNEL.handle}</Label>
      <div style={{ position: 'absolute', left: 124, top: 200, fontFamily: t.font.sans, fontWeight: 700, fontSize: 112, letterSpacing: '-0.03em', lineHeight: 1.02, color: t.c.ink, width: 760 }}>{next}</div>
      <div style={{ position: 'absolute', left: 128, top: 330, fontFamily: t.font.sans, fontWeight: 500, fontSize: 48, color: t.c.ink2, width: 860, lineHeight: 1.3 }}>{CHANNEL.tagline}.</div>
      {slot(S.video1, next)}
      {slot(S.video2, series)}
      <div style={{ position: 'absolute', left: S.subscribe.x, top: S.subscribe.y, width: S.subscribe.w, height: S.subscribe.h, borderRadius: '50%', background: t.c.surface, boxShadow: t.shadow.lift }} />
      <Label x={S.subscribe.x + S.subscribe.w + 28} y={S.subscribe.y + S.subscribe.h / 2 - 20} size={32} color={t.c.ink2}>Subscribe</Label>
      <Figure cx={760} feetY={1000} h={560} pose="point" />
      {guides && <>
        <Guide r={S.video1} label="YouTube element: video" />
        <Guide r={S.video2} label="YouTube element: playlist" />
        <Guide r={S.subscribe} label="Subscribe" />
      </>}
    </>
  );
}

// ---------------- Playlist / series cover 1280 x 720 ----------------


export function PlaylistCover({ mode = 'light', kicker = 'Series', title = 'Inside your phone', count = '01', pose = 'explain' }: { mode?: Mode; kicker?: string; title?: string; count?: string; pose?: PoseName }) {
  return <Frame mode={mode}><CoverBody kicker={kicker} title={title} count={count} pose={pose} /></Frame>;
}
function CoverBody({ kicker, title, count, pose }: { kicker: string; title: string; count: string; pose: PoseName }) {
  const t = useBit();
  return (
    <>
      <div style={{ position: 'absolute', right: 0, top: 0, width: 470, height: 720, background: t.c.surface2 }} />
      <div style={{ position: 'absolute', right: 40, top: 22, fontFamily: grotesk, fontWeight: 700, fontSize: 200, lineHeight: 1, letterSpacing: '-0.04em', color: t.c.bg }}>{count}</div>
      <Figure cx={1045} feetY={720 + 40} h={560} pose={pose} facing="left" />
      <Label x={72} y={84} size={28} color={t.c.accentText}>{kicker}</Label>
      <div style={{ position: 'absolute', left: 68, top: 130, width: 690, fontFamily: t.font.sans, fontWeight: 700, fontSize: 92, lineHeight: 1.02, letterSpacing: '-0.035em', color: t.c.ink }}>{title}</div>
      <Wordmark size={44} x={72} y={600} />
    </>
  );
}

// ---------------- Shorts cover 1080 x 1920 ----------------

export function ShortsCover({ mode = 'light', kicker = 'In 60 seconds', title = 'Why chips need billions of switches', accent = 'billions', guides = false }: { mode?: Mode; kicker?: string; title?: string; accent?: string; guides?: boolean }) {
  return <Frame mode={mode}><ShortsBody kicker={kicker} title={title} accent={accent} guides={guides} /></Frame>;
}
function ShortsBody({ kicker, title, accent, guides }: { kicker: string; title: string; accent: string; guides: boolean }) {
  const t = useBit(); const s = SHORTS.safe;
  return (
    <>
      <Label x={s.x + 8} y={s.y + 20} size={40} color={t.c.accentText}>{kicker}</Label>
      <div style={{ position: 'absolute', left: s.x, top: s.y + 84, width: s.w, fontFamily: t.font.sans, fontWeight: 700, fontSize: 118, lineHeight: 1.02, letterSpacing: '-0.035em', color: t.c.ink }}>
        {title.split(' ').map((w, i) => <span key={i} style={{ color: w.replace(/[^\w]/g, '') === accent ? t.c.accentText : undefined }}>{w} </span>)}
      </div>
      <Figure cx={660} feetY={s.y + s.h + 30} h={760} pose="explain" />
      <Wordmark size={50} x={s.x + 8} y={s.y + s.h - 70} />
      {guides && <Guide r={s} label="Shorts safe (UI overlays outside)" />}
    </>
  );
}
