// Thumbnail kit: 5 layouts with slots, callouts and A/B variants. Rendered at 1920 x 1080, exported at scale 2 (3840 x 2160,
// YouTube's recommended size). Variant A = paper ground; B = ink ground, mirrored layout (for A/B "Test & compare").
// Keep text to 4 words or fewer. Bottom-right 300 x 120 stays clear: YouTube draws the duration badge there.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { loadBitFonts } from '../../video-core/fonts.ts';
import tokens from '../../video-core/tokens.ts';
import { BitProvider, useBit } from '../../video-core/context.tsx';
import { Ground } from '../../video-core/components/basics.tsx';
import { Avatar } from '../avatar/Avatar.tsx';
import { Icon } from '../../video-core/icons/Icon.tsx';
import { words } from '../../video-core/components/layout.tsx';
import { localize, type LangT } from '../storyboard/schema.ts';
import { Thumb, type ThumbT } from './schema.ts';
import { Mark } from '../templates/scenes.tsx';

type Loc = Omit<ThumbT, 'text' | 'accent' | 'kicker' | 'labels' | 'callouts'> & { text: string; accent?: string; kicker?: string; labels?: [string, string]; callouts: Array<{ kind: 'circle' | 'arrow' | 'badge'; x: number; y: number; r?: number; text?: string }> };

function useFontsReady() {
  const [h] = useState(() => delayRender('Bit Explorer fonts'));
  useEffect(() => { loadBitFonts().then(() => continueRender(h), (e) => { console.error(e); continueRender(h); }); }, [h]);
}

export function ThumbnailStill({ thumb, lang = 'en', variant = 'A', guides = false }: { thumb: unknown; lang?: LangT; variant?: 'A' | 'B'; guides?: boolean }) {
  useFontsReady();
  const th = localize(Thumb.parse(thumb), lang) as unknown as Loc;
  // Split is a before -> after story: mirroring would reverse it, so B only changes the ground there.
  const flip = variant === 'B' && th.layout !== 'split';
  return (
    <BitProvider mode={variant === 'B' ? 'dark' : 'light'} lang={lang}>
      <Ground drift={false} />
      <Layout th={th} flip={flip} />
      {th.callouts.map((c, i) => <CalloutView key={i} c={flipC(c, flip)} />)}
      <Brand flip={flip} />
      {guides && <Guides />}
    </BitProvider>
  );
}
const flipC = <T extends { x: number }>(c: T, flip: boolean) => (flip ? { ...c, x: 1920 - c.x } : c);
const X = (x: number, w: number, flip: boolean) => (flip ? 1920 - x - w : x);

/** Big type with accent word(s). Uses the Bit text scale but larger: thumbnails are read at 160-360 px wide. */
function Big({ text, accent, size = 190, maxW = 1000, align = 'left' }: { text: string; accent?: string; size?: number; maxW?: number; align?: 'left' | 'center' | 'right' }) {
  const t = useBit(); const st = t.text('h1');
  return (
    <div style={{ ...st, fontSize: t.px(size * (t.lang === 'en' ? 1 : 0.82)), lineHeight: t.lang === 'en' ? 0.98 : 1.3, letterSpacing: t.lang === 'en' ? '-0.04em' : 0, fontWeight: 700, color: t.c.ink, maxWidth: t.px(maxW), textAlign: align, display: 'flex', flexWrap: 'wrap', justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start', columnGap: '0.25em' }}>
      {words(text, accent).map((w, i) => <span key={i} style={{ color: w.accent ? t.c.accentText : undefined }}>{w.w}</span>)}
    </div>
  );
}
function Kicker({ text }: { text?: string }) {
  const t = useBit(); if (!text) return null;
  return <div style={{ ...t.text('label'), fontSize: t.px(52), color: t.c.ink2 }}>{text}</div>;
}
const box = (t: ReturnType<typeof useBit>, x: number, y: number, w: number, h: number): React.CSSProperties => ({ position: 'absolute', left: t.px(x), top: t.px(y), width: t.px(w), height: t.px(h) });

function Layout({ th, flip }: { th: Loc; flip: boolean }) {
  const t = useBit();
  const av = th.avatar && <Avatar pose={th.avatar.pose ?? 'point'} expression={th.avatar.expression} x={flip ? 380 : 1540} y={1120} height={900} facing={flip ? 'right' : 'left'} badge={false} />;
  switch (th.layout) {
    case 'number':
      return (
        <>
          <div style={{ ...box(t, X(110, 1150, flip), 120, 1150, 840), display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.space(4), alignItems: flip ? 'flex-end' : 'flex-start' }}>
            <Kicker text={th.kicker} />
            <div style={{ fontFamily: t.font.number, fontWeight: 700, fontSize: t.px(400), lineHeight: 0.9, letterSpacing: '-0.05em', color: t.c.accentText }}>{th.number}</div>
            <Big text={th.text} accent={th.accent} size={130} maxW={1150} align={flip ? 'right' : 'left'} />
          </div>
          {av ?? (th.icon && <Icon name={th.icon} x={flip ? 420 : 1500} y={520} size={640} draw={false} />)}
        </>
      );
    case 'question':
      return (
        <>
          <div style={{ ...box(t, X(110, 1100, flip), 120, 1100, 840), display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.space(4), alignItems: flip ? 'flex-end' : 'flex-start' }}>
            <Kicker text={th.kicker} />
            <Big text={th.text} accent={th.accent} size={200} maxW={1100} align={flip ? 'right' : 'left'} />
          </div>
          <div style={{ ...box(t, flip ? 560 : 960, 40, 400, 400), fontFamily: t.font.sans, fontWeight: 700, fontSize: t.px(360), lineHeight: 1, color: t.c.accentText, textAlign: 'center' }}>?</div>
          {th.avatar ? <Avatar pose={th.avatar.pose ?? 'wow'} expression={th.avatar.expression ?? 'surprised'} x={flip ? 420 : 1520} y={1140} height={880} facing={flip ? 'right' : 'left'} badge={false} />
            : th.icon && <Icon name={th.icon} x={flip ? 420 : 1500} y={620} size={560} draw={false} />}
        </>
      );
    case 'object':
      return (
        <>
          {th.icon && <Icon name={th.icon} x={flip ? 620 : 1300} y={540} size={900} draw={false} />}
          <div style={{ ...box(t, X(110, 760, flip), 120, 760, 840), display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: t.space(3), alignItems: flip ? 'flex-end' : 'flex-start' }}>
            <Kicker text={th.kicker} />
            <Big text={th.text} accent={th.accent} size={170} maxW={760} align={flip ? 'right' : 'left'} />
          </div>
        </>
      );
    case 'versus':
    case 'split': {
      const split = th.layout === 'split';
      const [a, b] = flip ? [th.icon2, th.icon] : [th.icon, th.icon2];
      const [la, lb] = th.labels ? (flip ? [th.labels[1], th.labels[0]] : th.labels) : [undefined, undefined];
      return (
        <>
          {split && <div style={{ ...box(t, 0, 0, 960, 1080), background: t.c.surface2 }} />}
          <div style={{ ...box(t, 0, 70, 1920, 260), display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Big text={th.text} accent={th.accent} size={150} maxW={1700} align="center" /></div>
          {a && <Icon name={a} x={500} y={640} size={500} draw={false} accent={split ? false : true} tone={split ? 'muted' : 'ink'} />}
          {b && <Icon name={b} x={1420} y={640} size={500} draw={false} />}
          {[la, lb].map((l, i) => l && <div key={i} style={{ ...box(t, i ? 1020 : 100, 900, 800, 120), textAlign: 'center', ...t.text('h2'), fontSize: t.px(76), color: i ? t.c.ink : t.c.ink2 }}>{l}</div>)}
          {split
            ? <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0 }}><path d={`M ${t.px(860)} ${t.px(640)} L ${t.px(1060)} ${t.px(640)} M ${t.px(1010)} ${t.px(590)} L ${t.px(1060)} ${t.px(640)} L ${t.px(1010)} ${t.px(690)}`} stroke={t.c.accent} strokeWidth={t.px(22)} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            : <div style={{ ...box(t, 860, 540, 200, 200), borderRadius: '50%', background: t.c.accent, color: t.c.onAccent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: t.font.sans, fontWeight: 700, fontSize: t.px(96), letterSpacing: '-0.03em' }}>VS</div>}
        </>
      );
    }
  }
}

/** Callouts: red ring around a detail, a fat arrow pointing at it, or a red badge with text. x, y = the target. */
function CalloutView({ c }: { c: Loc['callouts'][number] }) {
  const t = useBit(); const w = t.px(16);
  if (c.kind === 'badge') return (
    <div style={{ position: 'absolute', left: t.px(c.x), top: t.px(c.y), transform: 'translate(-50%, -50%) rotate(-4deg)', background: t.c.accent, color: t.c.onAccent, padding: `${t.space(2)}px ${t.space(5)}px`, borderRadius: t.px(tokens.radius.sm), fontFamily: t.font.sans, fontWeight: 700, fontSize: t.px(t.lang === 'en' ? 72 : 60), whiteSpace: 'nowrap', boxShadow: `0 ${t.px(8)}px 0 ${t.c.ink}` }}>{c.text}</div>
  );
  const x = t.px(c.x); const y = t.px(c.y);
  if (c.kind === 'circle') { const r = t.px(c.r ?? 120); return <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0 }}><ellipse cx={x} cy={y} rx={r * 1.08} ry={r} fill="none" stroke={t.c.accent} strokeWidth={w} transform={`rotate(-8 ${x} ${y})`} /></svg>; }
  // arrow: comes from up-left (or up-right on the right half), stops short of the target
  const dx = c.x > 960 ? 1 : -1; const L = t.px(260); const sx = x + dx * L * 0.75; const sy = y - L * 0.75; const ex = x + dx * t.px(40); const ey = y - t.px(40);
  const a = Math.atan2(ey - sy, ex - sx); const h = t.px(70);
  return (
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0 }}>
      <path d={`M ${sx} ${sy} Q ${sx + (ex - sx) * 0.2} ${ey} ${ex} ${ey}`} stroke={t.c.accent} strokeWidth={w * 1.3} fill="none" strokeLinecap="round" />
      <path d={`M ${ex - h * Math.cos(a - 0.5)} ${ey - h * Math.sin(a - 0.5)} L ${ex} ${ey} L ${ex - h * Math.cos(a + 0.5)} ${ey - h * Math.sin(a + 0.5)}`} stroke={t.c.accent} strokeWidth={w * 1.3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Small channel mark, top corner away from the main text. */
function Brand({ flip }: { flip: boolean }) {
  const t = useBit();
  return <div style={{ position: 'absolute', top: t.px(48), [flip ? 'left' : 'right']: t.px(56), opacity: 0.9 }}><Mark size={96} /></div>;
}
/** Preview only: duration badge zone (bottom-right) and the 16:9 phone-crop safe area. */
function Guides() {
  const t = useBit();
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', right: t.px(24), bottom: t.px(24), width: t.px(300), height: t.px(120), background: 'rgba(0,0,0,0.75)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: t.font.sans, fontWeight: 700, fontSize: t.px(64), borderRadius: t.px(12) }}>12:34</div>
    </AbsoluteFill>
  );
}
