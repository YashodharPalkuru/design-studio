// Layouts: whole-scene compositions that put real media and words together, so scenes stop being "a card of text".
// Each one is a full scene in 1920x1080 reference px (safe area 128 px sides, 96 px top/bottom) and enters on `at`.
//   MediaSplit    image one side, words the other              (most scenes)
//   FullBleed     the image is the scene, words on a scrim       (cold opens, place, scale)
//   PortraitQuote cutout portrait + a pull quote                 (people, history)
//   Callouts      numbered pins on an image, labels at the side  (what you are looking at)
//   Compare       A vs B, two images and a verdict              (then/now, theirs/ours)
//   CardRow       2-4 media cards with depth                     (examples, kinds, steps)
//   PhotoTimeline dated thumbnails along an axis                 (history)
//   PinBoard      map or plan with photo pins                    (where things are)
import React from 'react';
import tokens from '../tokens.ts';
import { useVideo, useStart, useProgress, useSpring, OnCard, type At } from '../context.tsx';
import { Photo, Cutout, Broll, Gif } from '../media/components.tsx';
import type { Treatment } from '../media/treatments.ts';
import { words } from '../components/layout.tsx';

/** One piece of media. kind defaults from the file: .gif -> gif, video -> broll, else photo. */
export type MediaSpec = { src: string; kind?: 'photo' | 'cutout' | 'broll' | 'gif'; treatment?: Treatment; credit?: string; focus?: { x: number; y: number } };
type B = { x: number; y: number; w: number; h: number };

export function Media({ m, box, frame = 'card', at, rotate = 0, kenBurns = 'in' }: { m: MediaSpec; box?: B; frame?: 'card' | 'sticker' | 'bleed' | 'none'; at?: At; rotate?: number; kenBurns?: 'in' | 'out' | 'left' | 'right' | false }) {
  const kind = m.kind ?? (/\.gif$/i.test(m.src) ? 'gif' : /\.(mp4|mov|webm)$/i.test(m.src) ? 'broll' : 'photo');
  if (kind === 'cutout') return <Cutout src={m.src} treatment={m.treatment} at={at} box={box} rotate={rotate} />;
  if (kind === 'broll') return <Broll src={m.src} treatment={m.treatment} frame={frame} credit={m.credit} at={at} box={box} rotate={rotate} />;
  if (kind === 'gif') return <Gif src={m.src} treatment={m.treatment} frame={frame} credit={m.credit} at={at} box={box} rotate={rotate} />;
  return <Photo src={m.src} treatment={m.treatment} frame={frame} credit={m.credit} at={at} box={box} rotate={rotate} focus={m.focus} kenBurns={kenBurns} />;
}

/** Title with accent words (accent = the brand red, one idea per title). */
function Words({ text, accent, size = 'h2', color }: { text: string; accent?: string | string[]; size?: 'h1' | 'h2' | 'h3' | 'keyword'; color?: string }) {
  const t = useVideo();
  return <div style={{ ...t.text(size), color: color ?? t.c.ink }}>{words(text, accent).map((w, i) => <span key={i} style={{ color: w.accent ? t.c.accentText : undefined }}>{w.w} </span>)}</div>;
}

function Rise({ at, delay = 0, children, style }: { at?: At; delay?: number; children: React.ReactNode; style?: React.CSSProperties }) {
  const t = useVideo(); const s = useStart(at, 0) + t.ms(delay); const p = useProgress(s, tokens.motion.duration.slow, 'enter');
  return <div style={{ position: 'absolute', opacity: p, transform: `translateY(${(1 - p) * t.px(tokens.motion.rise)}px)`, ...style }}>{children}</div>;
}

const Kicker = ({ text }: { text: string }) => {
  const t = useVideo();
  return <div style={{ ...t.text('label'), color: t.c.ink2, textTransform: t.latin ? 'uppercase' : undefined, marginBottom: t.space(4) }}><span style={{ color: t.c.accentText }}>● </span>{text}</div>;
};

/** Image one side (about 55%), words the other. */
export function MediaSplit({ media, kicker, title, accent, body, side = 'left', frame = 'card', at }: { media: MediaSpec; kicker?: string; title: string; accent?: string | string[]; body?: string; side?: 'left' | 'right'; frame?: 'card' | 'sticker' | 'bleed'; at?: At }) {
  const t = useVideo();
  const img: B = frame === 'bleed' ? { x: side === 'left' ? 0 : 960, y: 0, w: 960, h: 1080 } : { x: side === 'left' ? 128 : 900, y: 150, w: 892, h: 780 };
  const tx = side === 'left' ? (frame === 'bleed' ? 1056 : 1110) : 128;
  return (
    <>
      <Media m={media} box={img} frame={frame} at={at} rotate={frame === 'sticker' ? (side === 'left' ? -2 : 2) : 0} />
      <Rise at={at} delay={250} style={{ left: t.px(tx), top: t.px(260), width: t.px(side === 'left' ? 1792 - tx : 700) }}>
        {kicker && <Kicker text={kicker} />}
        <Words text={title} accent={accent} />
        {body && <div style={{ ...t.text('body'), color: t.c.ink2, marginTop: t.space(6) }}>{body}</div>}
      </Rise>
    </>
  );
}

/** The image fills the frame; words sit bottom-left on a gradient scrim in the ground colour. */
export function FullBleed({ media, kicker, title, accent, at }: { media: MediaSpec; kicker?: string; title?: string; accent?: string | string[]; at?: At }) {
  const t = useVideo();
  return (
    <>
      <Media m={media} frame="bleed" at={at} />
      {title && <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(0deg, ${t.c.bg}F2 0%, ${t.c.bg}B3 32%, ${t.c.bg}00 60%)` }} />}
      {title && (
        <Rise at={at} delay={400} style={{ left: t.safe.x, bottom: t.px(110), width: t.px(1300) }}>
          {kicker && <Kicker text={kicker} />}
          <Words text={title} accent={accent} size="h1" />
        </Rise>
      )}
    </>
  );
}

/** Cutout portrait (sticker) on the left, the quote large, the name and role under it. */
export function PortraitQuote({ portrait, quote, accent, who, role, at }: { portrait: MediaSpec; quote: string; accent?: string | string[]; who: string; role?: string; at?: At }) {
  const t = useVideo();
  const m = { ...portrait, kind: portrait.kind ?? 'cutout' } as MediaSpec;
  return (
    <>
      <Media m={m} box={{ x: 128, y: 170, w: 640, h: 760 }} frame="sticker" at={at} rotate={-3} kenBurns={false} />
      <Rise at={at} delay={300} style={{ left: t.px(860), top: t.px(200), width: t.px(930) }}>
        <div style={{ ...t.text('h1'), color: t.c.accentText, lineHeight: 0.6, height: t.px(70) }}>“</div>
        <Words text={quote} accent={accent} size="h3" />
        <div style={{ marginTop: t.space(8), display: 'flex', flexDirection: 'column', gap: t.space(1), borderLeft: `${t.px(6)}px solid ${t.c.accent}`, paddingLeft: t.space(4) }}>
          <span style={{ ...t.text('caption'), color: t.c.ink }}>{who}</span>
          {role && <span style={{ ...t.text('label'), color: t.c.ink2 }}>{role}</span>}
        </div>
      </Rise>
    </>
  );
}

/** An image with numbered pins; each pin's label sits in a column at the side, joined by a leader line. */
export function Callouts({ media, points, title, at }: { media: MediaSpec; points: Array<{ x: number; y: number; label: string; cue?: string }>; title?: string; at?: At }) {
  const t = useVideo(); const start = useStart(at, 0);
  const img: B = { x: 128, y: title ? 230 : 150, w: 1060, h: title ? 720 : 780 };
  const colX = 1290; const rowH = Math.min(150, (img.h - 20) / Math.max(1, points.length));
  return (
    <>
      {title && <Rise at={at} style={{ left: t.safe.x, top: t.px(96) }}><Words text={title} size="h3" /></Rise>}
      <Media m={media} box={img} frame="card" at={at} kenBurns={false} />
      {[...points].sort((p, q) => p.y - q.y).map((p, i) => <Pin key={i} n={i + 1} px={img.x + 14 + (p.x / 100) * (img.w - 28)} py={img.y + 14 + (p.y / 100) * (img.h - 28)} lx={colX} ly={img.y + 30 + i * rowH} label={p.label} start={p.cue ? undefined : start + t.ms(600 + i * 500)} cue={p.cue} />)}
    </>
  );
}

function Pin({ n, px, py, lx, ly, label, start, cue }: { n: number; px: number; py: number; lx: number; ly: number; label: string; start?: number; cue?: string }) {
  const t = useVideo(); const s0 = useStart(cue, 0); const s = start ?? s0;
  const pop = useSpring(s, 'pop'); const line = useProgress(s + t.ms(150), tokens.motion.duration.base, 'standard'); const txt = useProgress(s + t.ms(300), tokens.motion.duration.base);
  const r = t.px(30); const X = t.px(px), Y = t.px(py), LX = t.px(lx), LY = t.px(ly) + r;
  return (
    <>
      <svg style={{ position: 'absolute', inset: 0, overflow: 'visible' }} width={t.width} height={t.height}>
        <path d={`M${X} ${Y} L${X + (LX - t.px(20) - X) * line} ${Y + (LY - Y) * line}`} stroke={t.c.accent} strokeWidth={t.px(4)} fill="none" />
      </svg>
      <div style={{ position: 'absolute', left: X - r, top: Y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: t.c.accent, color: t.c.onAccent, display: 'grid', placeItems: 'center', ...t.text('label', { latin: true }), boxShadow: `0 0 0 ${t.px(5)}px ${t.c.surface}`, transform: `scale(${pop})` }}>{n}</div>
      <div style={{ position: 'absolute', left: LX, top: t.px(ly), width: t.px(1792 - lx), opacity: txt, display: 'flex', gap: t.space(3), alignItems: 'baseline' }}>
        <span style={{ ...t.text('label', { latin: true }), color: t.c.accentText }}>{String(n).padStart(2, '0')}</span>
        <span style={{ ...t.text('caption'), color: t.c.ink }}>{label}</span>
      </div>
    </>
  );
}

/** Two images side by side, labelled, with an optional verdict line under them. */
export function Compare({ a, b, verdict, accent, at }: { a: { media: MediaSpec; label: string; note?: string }; b: { media: MediaSpec; label: string; note?: string }; verdict?: string; accent?: string | string[]; at?: At }) {
  const t = useVideo();
  const side = (s: typeof a, x: number, i: number) => (
    <React.Fragment key={i}>
      <Media m={s.media} box={{ x, y: 130, w: 790, h: 520 }} frame="card" at={at !== undefined && typeof at === 'number' ? at + i * 350 : at} kenBurns={false} />
      <Rise at={at} delay={300 + i * 350} style={{ left: t.px(x), top: t.px(680), width: t.px(790) }}>
        <div style={{ ...t.text('h3'), color: i ? t.c.accentText : t.c.ink }}>{s.label}</div>
        {s.note && <div style={{ ...t.text('body'), color: t.c.ink2, marginTop: t.space(2) }}>{s.note}</div>}
      </Rise>
    </React.Fragment>
  );
  return (
    <>
      {side(a, 128, 0)}{side(b, 1002, 1)}
      <Rise at={at} delay={200} style={{ left: t.px(918), top: t.px(340), width: t.px(84), height: t.px(84), borderRadius: '50%', background: t.c.ink, display: 'grid', placeItems: 'center' }}><div style={{ ...t.text('label', { latin: true }), color: t.c.bg }}>VS</div></Rise>
      {verdict && <Rise at={at} delay={1200} style={{ left: t.safe.x, top: t.px(880), width: t.safe.w, paddingTop: t.space(5), borderTop: `${t.px(3)}px solid ${t.c.lineStrong}` }}><Words text={verdict} accent={accent} size="h3" /></Rise>}
    </>
  );
}

/** 2-4 cards with depth: each a little lower and further back than the last, the highlighted one lifted forward. */
export function CardRow({ cards, title, at }: { cards: Array<{ media?: MediaSpec; title: string; body?: string; highlight?: boolean }>; title?: string; at?: At }) {
  const t = useVideo(); const n = Math.max(1, Math.min(4, cards.length)); const gap = 40; const w = (1664 - gap * (n - 1)) / n;
  const top = title ? 250 : 170;
  return (
    <>
      {title && <Rise at={at} style={{ left: t.safe.x, top: t.px(96) }}><Words text={title} size="h3" /></Rise>}
      {cards.slice(0, 4).map((c, i) => <DepthCard key={i} c={c} x={128 + i * (w + gap)} y={top + (c.highlight ? -20 : i % 2 ? 30 : 0)} w={w} h={1080 - 96 - top - 30} delay={i * 220} at={at} tilt={c.highlight ? 0 : i % 2 ? 1.2 : -1.2} />)}
    </>
  );
}

function DepthCard({ c, x, y, w, h, delay, at, tilt }: { c: { media?: MediaSpec; title: string; body?: string; highlight?: boolean }; x: number; y: number; w: number; h: number; delay: number; at?: At; tilt: number }) {
  const t = useVideo(); const s = useStart(at, 0) + t.ms(delay); const sp = useSpring(s, 'gentle');
  const lift = c.highlight ? '0 30px 70px rgba(0,0,0,0.28)' : t.shadow.float;
  return (
    <OnCard>
      <CardBody c={c} w={w} h={h} at={at} style={{ position: 'absolute', left: t.px(x), top: t.px(y), width: t.px(w), height: t.px(h), boxShadow: lift, opacity: Math.min(1, sp * 1.4), transform: `translateY(${(1 - sp) * t.px(80)}px) rotate(${tilt * sp}deg) scale(${c.highlight ? 1.03 : 1})`, outline: c.highlight ? `${t.px(5)}px solid ${t.c.accent}` : undefined }} />
    </OnCard>
  );
}

function CardBody({ c, w, h, at, style }: { c: { media?: MediaSpec; title: string; body?: string }; w: number; h: number; at?: At; style: React.CSSProperties }) {
  const t = useVideo();
  return (
    <div style={{ ...style, background: t.c.surface, borderRadius: t.px(tokens.radius.md), overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      {c.media && <div style={{ position: 'relative', height: '52%' }}><Media m={c.media} frame="none" kenBurns={false} at={at} box={{ x: 0, y: 0, w, h: h * 0.52 }} /></div>}
      <div style={{ padding: t.px(32), display: 'flex', flexDirection: 'column', gap: t.space(3) }}>
        <div style={{ ...t.text('h3'), color: t.c.ink, fontSize: t.px(52) }}>{c.title}</div>
        {c.body && <div style={{ ...t.text('body'), fontSize: t.px(40), color: t.c.ink2, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.body}</div>}
      </div>
    </div>
  );
}

/** Dated thumbnails along a horizontal axis; the axis draws, each event pops in on its turn (or its cue). */
export function PhotoTimeline({ events, title, at }: { events: Array<{ year: string; label: string; media?: MediaSpec; highlight?: boolean; cue?: string }>; title?: string; at?: At }) {
  const t = useVideo(); const start = useStart(at, 0); const axis = useProgress(start, tokens.motion.duration.draw, 'draw');
  const n = Math.max(1, Math.min(5, events.length)); const span = 1664; const step = n > 1 ? span / (n - 1) : 0; const axisY = 760; const thumb = Math.min(300, span / n - 40);
  return (
    <>
      {title && <Rise at={at} style={{ left: t.safe.x, top: t.px(96) }}><Words text={title} size="h3" /></Rise>}
      <div style={{ position: 'absolute', left: t.px(128), top: t.px(axisY), width: t.px(span) * axis, height: t.px(4), background: t.c.ink }} />
      {events.slice(0, 5).map((e, i) => {
        const cx = 128 + (n > 1 ? i * step : span / 2); const x = Math.min(Math.max(128, cx - thumb / 2), 1792 - thumb);
        const at2 = typeof at === 'number' ? at + 500 + i * 450 : e.cue ?? at;
        return (
          <React.Fragment key={i}>
            {e.media && <Media m={e.media} box={{ x, y: axisY - 60 - thumb * 0.8, w: thumb, h: thumb * 0.75 }} frame="sticker" at={at2} rotate={i % 2 ? 2 : -2} kenBurns={false} />}
            <Rise at={at2} style={{ left: t.px(cx) - t.px(12), top: t.px(axisY) - t.px(10), width: t.px(24), height: t.px(24), borderRadius: '50%', background: e.highlight ? t.c.accent : t.c.ink, boxShadow: `0 0 0 ${t.px(6)}px ${t.c.bg}` }}><span /></Rise>
            <Rise at={at2} delay={150} style={{ left: t.px(x), top: t.px(axisY + 40), width: t.px(thumb) }}>
              <div style={{ ...t.text('h3', { latin: true }), color: e.highlight ? t.c.accentText : t.c.ink }}>{e.year}</div>
              <div style={{ ...t.text('body'), fontSize: t.px(40), color: t.c.ink2 }}>{e.label}</div>
            </Rise>
          </React.Fragment>
        );
      })}
    </>
  );
}

/** A map or plan (full width, treated) with photo pins: each pin drops a small photo card with a label. */
export function PinBoard({ base, pins, at }: { base: MediaSpec; pins: Array<{ x: number; y: number; label: string; media?: MediaSpec; cue?: string }>; at?: At }) {
  const t = useVideo();
  const img: B = { x: 128, y: 120, w: 1664, h: 840 };
  return (
    <>
      <Media m={{ treatment: 'print', ...base }} box={img} frame="card" at={at} kenBurns={false} />
      {pins.map((p, i) => {
        const at2 = typeof at === 'number' ? at + 600 + i * 450 : p.cue ?? at;
        const X = img.x + (p.x / 100) * img.w, Y = img.y + (p.y / 100) * img.h; const cw = 260, chh = 190;
        const left = Math.min(Math.max(img.x + 10, X - cw / 2), img.x + img.w - cw - 10); const top = Y - chh - 50 < img.y ? Y + 40 : Y - chh - 50;
        return (
          <React.Fragment key={i}>
            <Rise at={at2} style={{ left: t.px(X) - t.px(16), top: t.px(Y) - t.px(16), width: t.px(32), height: t.px(32), borderRadius: '50%', background: t.c.accent, boxShadow: `0 0 0 ${t.px(6)}px #FFFFFF` }}><span /></Rise>
            {p.media && <Media m={p.media} box={{ x: left, y: top, w: cw, h: chh }} frame="sticker" at={at2} rotate={i % 2 ? 3 : -3} kenBurns={false} />}
            <Rise at={at2} delay={200} style={{ left: t.px(p.media ? left : X + 28), top: t.px(p.media ? top + chh + 14 : Y - 22), padding: `${t.px(6)}px ${t.px(14)}px`, background: t.c.ink, borderRadius: t.px(6) }}>
              <span style={{ ...t.text('label'), color: t.c.bg }}>{p.label}</span>
            </Rise>
          </React.Fragment>
        );
      })}
    </>
  );
}
