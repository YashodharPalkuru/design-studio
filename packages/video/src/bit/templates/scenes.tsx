// Scene templates: whole-scene layouts driven by storyboard props (en/hi/te).
// ColdOpen, Hook, Steps, MythFact, Compare, Recap, Outro. The timeline template is the existing Timeline component.
// Positions are 1080-reference px on a 1920 x 1080 frame.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tokens from '../../video-core/tokens.ts';
import { useBit, useEnter, useProgress, useSpring, useStart, type At } from '../../video-core/context.tsx';
import { words } from '../../video-core/components/layout.tsx';
import { DrawnArrow } from '../../video-core/components/Arrow.tsx';
import { Icon } from '../../video-core/icons/Icon.tsx';

import { WORDS } from './words.ts';
export { WORDS };
const useWord = (k: keyof typeof WORDS, override?: string) => { const t = useBit(); return override ?? WORDS[k][t.lang]; };
const at = (t: ReturnType<typeof useBit>, cue: string | undefined, fallback: number) => (cue && t.cues[cue] != null ? t.cues[cue] : fallback);

/** Headline whose words rise in one by one; accent word(s) red. Shared by the templates. */
function Words({ text, accent, start, size = 'h1', color, center = false, maxW = 1500 }: { text: string; accent?: string | string[]; start: number; size?: 'h1' | 'h2' | 'h3' | 'body'; color?: string; center?: boolean; maxW?: number }) {
  const t = useBit(); const frame = useCurrentFrame();
  return (
    <div style={{ ...t.text(size), color: color ?? t.c.ink, maxWidth: t.px(maxW), display: 'flex', flexWrap: 'wrap', justifyContent: center ? 'center' : 'flex-start', textAlign: center ? 'center' : 'left', columnGap: '0.28em' }}>
      {words(text, accent).map((w, i) => {
        const s = start + i * t.ms(tokens.motion.stagger);
        const p = t.ease.enter(Math.min(1, Math.max(0, (frame - s) / t.ms(tokens.motion.duration.slow))));
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: '0.14em', marginBottom: '-0.14em' }}>
            <span style={{ display: 'inline-block', transform: `translateY(${(1 - p) * 105}%)`, color: w.accent ? t.c.accentText : undefined }}>{w.w}</span>
          </span>
        );
      })}
    </div>
  );
}
const abs = (t: ReturnType<typeof useBit>, x: number, y: number, w: number, h?: number): React.CSSProperties => ({ position: 'absolute', left: t.px(x), top: t.px(y), width: t.px(w), ...(h != null ? { height: t.px(h) } : {}) });
const Label = ({ children, color, style }: { children: React.ReactNode; color?: string; style?: React.CSSProperties }) => { const t = useBit(); return <div style={{ ...t.text('label'), color: color ?? t.c.ink2, ...style }}>{children}</div>; };

/* ---------------------------------------------------------------- ColdOpen */
/**
 * Cold open: an ink panel wipes across, one striking line types in word by word, a red dot pulses.
 * Optional icon draws in on the right. inverse=false keeps the paper ground.
 */
export function ColdOpen({ text, accent, kicker, icon, inverse = true, at: a }: { text: string; accent?: string | string[]; kicker?: string; icon?: string; inverse?: boolean; at?: At }) {
  const t = useBit(); const frame = useCurrentFrame(); const start = useStart(a, 0);
  const wipe = useProgress(start, tokens.motion.duration.slow, 'standard');
  const fg = inverse ? t.c.bg : t.c.ink;
  const pulse = 1 + 0.15 * Math.sin(((frame - start) / t.fps) * Math.PI * 2 * 0.5);
  const dot = useSpring(start + t.ms(500), 'pop');
  const k = useEnter(start + t.ms(400));
  return (
    <AbsoluteFill>
      {inverse && <AbsoluteFill style={{ background: t.c.ink, clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }} />}
      <div style={{ ...abs(t, 160, 0, icon ? 1040 : 1500, 1080), display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.space(5) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: t.space(3), ...k }}>
          <div style={{ width: t.px(28), height: t.px(28), borderRadius: '50%', background: t.c.accent, transform: `scale(${dot * pulse})` }} />
          {kicker && <Label color={inverse ? t.c.ink3 : t.c.ink2}>{kicker}</Label>}
        </div>
        <Words text={text} accent={accent} start={start + t.ms(600)} color={fg} maxW={icon ? 1040 : 1500} />
      </div>
      {icon && <InverseIcon name={icon} inverse={inverse} start={start + t.ms(900)} />}
    </AbsoluteFill>
  );
}
function InverseIcon({ name, inverse, start }: { name: string; inverse: boolean; start: number }) {
  const t = useBit();
  return <Icon name={name} x={1500} y={540} size={460} tone={inverse ? 'inverse' : 'ink'} at={toMs(t, start)} />;
}
/** Icon takes `at` in ms; templates compute start frames. */
const toMs = (t: ReturnType<typeof useBit>, frames: number) => Math.round((frames * 1000) / t.fps);

/* ---------------------------------------------------------------- Hook */
/** Hook: the question on the left; up to three numbered promises tick in on the right ("In this video"). */
export function Hook({ question, accent, promises, label, icon, at: a }: { question: string; accent?: string | string[]; promises: Array<{ text: string; cue?: string } | string>; label?: string; icon?: string; at?: At }) {
  const t = useBit(); const start = useStart(a, 100);
  const head = useWord('learn', label);
  const rule = useProgress(start + t.ms(500), tokens.motion.duration.draw, 'draw');
  const items = promises.slice(0, 3).map((p) => (typeof p === 'string' ? { text: p } : p));
  return (
    <AbsoluteFill>
      <div style={{ ...abs(t, 128, 120, 900, 840), display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.space(6) }}>
        {icon && <div style={{ width: t.px(180), height: t.px(180), position: 'relative' }}><Icon name={icon} inline size={180} /></div>}
        <Words text={question} accent={accent} start={start} size="h1" maxW={900} />
      </div>
      <div style={{ ...abs(t, 1100, 0, 4, 1080), background: t.c.line, transform: `scaleY(${rule})`, transformOrigin: 'top' }} />
      <div style={{ ...abs(t, 1180, 200, 620, 680), display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.space(6) }}>
        <Label style={{ opacity: rule }}>{head}</Label>
        {items.map((p, i) => <Promise key={i} n={i + 1} text={p.text} start={at(t, p.cue, start + t.ms(900 + i * 450))} />)}
      </div>
    </AbsoluteFill>
  );
}
function Promise({ n, text, start }: { n: number; text: string; start: number }) {
  const t = useBit(); const e = useEnter(start); const s = useSpring(start, 'pop');
  return (
    <div style={{ display: 'flex', gap: t.space(4), alignItems: 'baseline', ...e }}>
      <div style={{ ...t.text('label', { latin: true }), color: t.c.accentText, transform: `scale(${s})`, minWidth: t.px(64) }}>{String(n).padStart(2, '0')}</div>
      <div style={{ ...t.text('h3'), color: t.c.ink }}>{text}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- Steps */
export type Step = { icon: string; label: string; sub?: string; cue?: string };
/** How it works in N (2-4, usually 3) steps: cards in a row, arrows draw between them; the newest step wears the accent. */
export function Steps({ title, steps, stepLabel, at: a }: { title?: string; steps: Step[]; stepLabel?: string; at?: At }) {
  const t = useBit(); const frame = useCurrentFrame(); const start = useStart(a, 100);
  const word = useWord('step', stepLabel);
  const n = Math.min(4, steps.length); const gap = 120; const w = (1664 - gap * (n - 1)) / n; const top = title ? 280 : 220; const h = 640;
  const starts = steps.slice(0, n).map((s, i) => at(t, s.cue, start + t.ms(400 + i * 1600)));
  const active = starts.reduce((acc, s, i) => (frame >= s ? i : acc), -1);
  const te = useEnter(start);
  return (
    <AbsoluteFill>
      {title && <div style={{ ...abs(t, 128, 120, 1664), ...t.text('h2'), color: t.c.ink, ...te }}>{title}</div>}
      <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {starts.slice(1).map((s, i) => {
          const x1 = 128 + (i + 1) * w + i * gap + 20; const y = top + h / 2;
          const p = t.ease.draw(Math.min(1, Math.max(0, (frame - (s - t.ms(500))) / t.ms(500))));
          return <DrawnArrow key={i} from={{ x: x1, y }} to={{ x: x1 + gap - 40, y }} progress={p} color={t.c.ink} width={t.px(tokens.stroke.base)} />;
        })}
      </svg>
      {steps.slice(0, n).map((s, i) => <StepCard key={i} s={s} i={i} word={word} x={128 + i * (w + gap)} y={top} w={w} h={h} start={starts[i]} active={i === active} />)}
    </AbsoluteFill>
  );
}
function StepCard({ s, i, word, x, y, w, h, start, active }: { s: Step; i: number; word: string; x: number; y: number; w: number; h: number; start: number; active: boolean }) {
  const t = useBit(); const e = useEnter(start); const ms = toMs(t, start);
  const border = active ? t.c.accent : t.c.ink;
  return (
    <div style={{ ...abs(t, x, y, w, h), ...e, boxSizing: 'border-box', border: `${t.px(active ? tokens.stroke.base : tokens.stroke.thin)}px solid ${border}`, borderRadius: t.px(tokens.radius.md), background: t.c.surface, padding: t.space(5), display: 'flex', flexDirection: 'column', gap: t.space(3) }}>
      <Label color={active ? t.c.accentText : t.c.ink2}>{word} {i + 1}</Label>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={s.icon} inline size={Math.min(170, w - 120)} at={ms} /></div>
      <div style={{ ...t.text('h3'), fontSize: t.px(t.lang === 'en' ? 54 : 48), color: t.c.ink }}>{s.label}</div>
      {s.sub && <div style={{ ...t.text('body'), fontSize: t.px(t.lang === 'en' ? 38 : 34), color: t.c.ink2, minHeight: '2.6em' }}>{s.sub}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- MythFact */
/** Myth vs fact: the myth card lands, gets struck through on `reveal`, and the fact card slides in beside it. */
export function MythFact({ myth, fact, icon, reveal, mythLabel, factLabel, at: a }: { myth: string; fact: string; icon?: string; reveal?: At; mythLabel?: string; factLabel?: string; at?: At }) {
  const t = useBit(); const start = useStart(a, 100); const rv = useStart(reveal, 2600);
  const ml = useWord('myth', mythLabel); const fl = useWord('fact', factLabel);
  const e1 = useEnter(start); const strike = useProgress(rv, tokens.motion.duration.slow, 'draw');
  const dim = 1 - 0.45 * strike; const f = useProgress(rv + t.ms(400), tokens.motion.duration.slow, 'enter');
  const card = (x: number, red: boolean): React.CSSProperties => ({ ...abs(t, x, 220, 780, 640), boxSizing: 'border-box', borderRadius: t.px(tokens.radius.md), padding: t.space(6), display: 'flex', flexDirection: 'column', gap: t.space(5), border: `${t.px(tokens.stroke.thin)}px solid ${red ? t.c.accent : t.c.lineStrong}`, background: red ? t.c.surface : 'transparent' });
  return (
    <AbsoluteFill>
      <div style={{ ...card(128, false), ...e1, opacity: e1.opacity * dim }}>
        <Tag text={ml} tone="muted" />
        <div style={{ ...t.text('h2'), color: t.c.ink2 }}>
          <span style={{ backgroundImage: `linear-gradient(${t.c.accent}, ${t.c.accent})`, backgroundRepeat: 'no-repeat', backgroundPosition: '0 58%', backgroundSize: `${strike * 100}% ${t.px(tokens.stroke.bold)}px`, WebkitBoxDecorationBreak: 'clone', boxDecorationBreak: 'clone' }}>{myth}</span>
        </div>
      </div>
      <div style={{ ...card(1012, true), paddingRight: icon ? t.px(200) : t.space(6), opacity: f, transform: `translateX(${(1 - f) * t.px(80)}px)` }}>
        <Tag text={fl} tone="accent" />
        <div style={{ ...t.text('h2'), color: t.c.ink }}>{fact}</div>
        {icon && <div style={{ position: 'absolute', right: t.space(5), bottom: t.space(5) }}><Icon name={icon} inline size={150} at={toMs(t, rv + t.ms(500))} /></div>}
      </div>
    </AbsoluteFill>
  );
}
function Tag({ text, tone }: { text: string; tone: 'accent' | 'muted' }) {
  const t = useBit();
  return <div style={{ alignSelf: 'flex-start', ...t.text('label'), padding: `${t.space(1)}px ${t.space(3)}px`, borderRadius: t.px(tokens.radius.pill), background: tone === 'accent' ? t.c.accent : t.c.surface2, color: tone === 'accent' ? t.c.onAccent : t.c.ink2 }}>{text}</div>;
}

/* ---------------------------------------------------------------- Compare */
export type CompareSide = { title: string; icon?: string };
export type CompareRow = { label: string; a: string; b: string; win?: 'a' | 'b'; cue?: string };
/** Comparison table: two headed columns (icon + title), rows reveal one by one; the winning cell turns red with a dot. */
export function Compare({ a: A, b: B, rows, vsLabel, at: a }: { a: CompareSide; b: CompareSide; rows: CompareRow[]; vsLabel?: string; at?: At }) {
  const t = useBit(); const start = useStart(a, 100); const vs = useWord('vs', vsLabel);
  const head = useEnter(start); const vsp = useSpring(start + t.ms(300), 'pop');
  const colX = [128, 760, 1300]; const colW = [600, 500, 500]; const top = 380; const rowH = Math.min(130, 560 / Math.max(1, rows.length));
  const ms = toMs(t, start);
  return (
    <AbsoluteFill>
      {[A, B].map((s, i) => (
        <div key={i} style={{ ...abs(t, colX[i + 1], 110, colW[i + 1], 240), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: t.space(2), ...head }}>
          {s.icon && <div style={{ width: t.px(140), height: t.px(140) }}><Icon name={s.icon} inline size={140} at={ms + i * 200} /></div>}
          <div style={{ ...t.text('h3'), color: t.c.ink, textAlign: 'center' }}>{s.title}</div>
        </div>
      ))}
      <div style={{ ...abs(t, 1210, 300, 80), textAlign: 'center', ...t.text('label'), color: t.c.accentText, transform: `scale(${vsp})` }}>{vs}</div>
      {rows.map((r, i) => <CompareRowView key={i} r={r} y={top + i * rowH} h={rowH} colX={colX} colW={colW} start={at(t, r.cue, start + t.ms(700 + i * 500))} />)}
    </AbsoluteFill>
  );
}
function CompareRowView({ r, y, h, colX, colW, start }: { r: CompareRow; y: number; h: number; colX: number[]; colW: number[]; start: number }) {
  const t = useBit(); const p = useProgress(start, tokens.motion.duration.slow, 'enter'); const line = useProgress(start, tokens.motion.duration.draw, 'draw');
  const cell = (txt: string, win: boolean, i: number) => (
    <div style={{ ...abs(t, colX[i], y, colW[i], h), display: 'flex', alignItems: 'center', justifyContent: i ? 'center' : 'flex-start', gap: t.space(2), opacity: p, ...t.text(i ? 'h3' : 'body'), fontSize: t.px(i ? 52 : 44), color: win ? t.c.accentText : i ? t.c.ink : t.c.ink2 }}>
      {win && <span style={{ width: t.px(16), height: t.px(16), borderRadius: '50%', background: t.c.accent, flex: 'none' }} />}{txt}
    </div>
  );
  return (
    <>
      <div style={{ ...abs(t, 128, y + h - 2, 1672, 2), background: t.c.line, transform: `scaleX(${line})`, transformOrigin: 'left' }} />
      {cell(r.label, false, 0)}{cell(r.a, r.win === 'a', 1)}{cell(r.b, r.win === 'b', 2)}
    </>
  );
}

/* ---------------------------------------------------------------- Recap */
/** Recap: checklist of key points; each tick draws, then its text rises. Optional icon per point. */
export function Recap({ title, points, at: a }: { title?: string; points: Array<{ text: string; icon?: string; cue?: string } | string>; at?: At }) {
  const t = useBit(); const start = useStart(a, 100); const ttl = useWord('recap', title);
  const e = useEnter(start);
  const list = points.slice(0, 5).map((p) => (typeof p === 'string' ? { text: p } : p));
  const rowH = Math.min(150, 700 / list.length);
  return (
    <AbsoluteFill>
      <div style={{ ...abs(t, 128, 110, 1600), display: 'flex', alignItems: 'center', gap: t.space(3), ...e }}>
        <div style={{ width: t.px(20), height: t.px(20), borderRadius: '50%', background: t.c.accent }} />
        <div style={{ ...t.text('h2'), color: t.c.ink }}>{ttl}</div>
      </div>
      {list.map((p, i) => <RecapRow key={i} text={p.text} icon={p.icon} y={290 + i * rowH} h={rowH} start={at(t, p.cue, start + t.ms(600 + i * 700))} />)}
    </AbsoluteFill>
  );
}
function RecapRow({ text, icon, y, h, start }: { text: string; icon?: string; y: number; h: number; start: number }) {
  const t = useBit(); const tick = useProgress(start, tokens.motion.duration.base, 'draw'); const e = useEnter(start + t.ms(200));
  const S = Math.min(72, h - 40);
  return (
    <div style={{ ...abs(t, 128, y, 1664, h), display: 'flex', alignItems: 'center', gap: t.space(5) }}>
      <svg width={t.px(S)} height={t.px(S)} viewBox="0 0 48 48" style={{ flex: 'none' }}>
        <circle cx={24} cy={24} r={21} fill="none" stroke={t.c.ink} strokeWidth={3} />
        <path d="M14 25 L21 32 L34 17" fill="none" stroke={t.c.accentText} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} />
      </svg>
      <div style={{ ...t.text('h3'), color: t.c.ink, flex: 1, ...e }}>{text}</div>
      {icon && <div style={{ width: t.px(110), height: t.px(110), opacity: e.opacity }}><Icon name={icon} inline size={110} draw={false} /></div>}
    </div>
  );
}

/* ---------------------------------------------------------------- Outro */
/**
 * Outro / end screen. Left: channel mark, closing line, subscribe pill. Right: empty slots kept clear for
 * YouTube end-screen elements (video + subscribe), shown as dashed outlines only when `guides` is true.
 * YouTube rules: last 5-20 s of a video of at least 25 s; max 4 elements.
 */
export function Outro({ text, accent, next, handle = '@BitExplorer', subscribeLabel, nextLabel, guides = false, at: a }: { text: string; accent?: string | string[]; next?: string; handle?: string; subscribeLabel?: string; nextLabel?: string; guides?: boolean; at?: At }) {
  const t = useBit(); const start = useStart(a, 100); const frame = useCurrentFrame();
  const sub = useWord('subscribe', subscribeLabel); const nl = useWord('next', nextLabel);
  const m = useSpring(start, 'gentle'); const e2 = useEnter(start + t.ms(1200)); const e3 = useEnter(start + t.ms(1500));
  const ring = 1 + 0.06 * Math.sin(((frame - start) / t.fps) * Math.PI * 2 * 0.6);
  return (
    <AbsoluteFill>
      <div style={{ ...abs(t, 128, 150, 860, 780), display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.space(6) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: t.space(3), transform: `scale(${m})`, transformOrigin: 'left center' }}>
          <Mark size={88} />
          <div style={{ ...t.text('label', { latin: true }), color: t.c.ink }}>{handle}</div>
        </div>
        <Words text={text} accent={accent} start={start + t.ms(400)} size="h2" maxW={860} />
        {next && <div style={{ ...e2 }}><Label>{nl}</Label><div style={{ ...t.text('h3'), color: t.c.ink, marginTop: t.space(1) }}>{next}</div></div>}
        <div style={{ ...e3, alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: t.space(2), padding: `${t.space(2)}px ${t.space(5)}px`, borderRadius: t.px(tokens.radius.pill), background: t.c.accent, color: t.c.onAccent, ...t.text('h3'), fontSize: t.px(44), transform: `${e3.transform} scale(${ring})` }}>{sub}</div>
      </div>
      {guides && <>
        <div style={{ ...abs(t, 1060, 300, 720, 405), border: `${t.px(3)}px dashed ${t.c.lineStrong}`, borderRadius: t.px(tokens.radius.sm), boxSizing: 'border-box' }} />
        <div style={{ ...abs(t, 1060, 760, 160, 160), border: `${t.px(3)}px dashed ${t.c.lineStrong}`, borderRadius: '50%', boxSizing: 'border-box' }} />
      </>}
    </AbsoluteFill>
  );
}

/** Channel mark: a bit (filled square) inside a lens ring, with a red dot. Simple enough to read at 48 px. */
export function Mark({ size = 120, inverse = false }: { size?: number; inverse?: boolean }) {
  const t = useBit(); const ink = inverse ? t.c.bg : t.c.ink;
  return (
    <svg width={t.px(size)} height={t.px(size)} viewBox="0 0 48 48">
      <circle cx={21} cy={21} r={15} fill="none" stroke={ink} strokeWidth={4} />
      <path d="M32 32 L42 42" stroke={ink} strokeWidth={5} strokeLinecap="round" />
      <rect x={15} y={15} width={12} height={12} rx={1.5} fill={ink} />
      <circle cx={39} cy={9} r={4} fill={t.c.accent} />
    </svg>
  );
}
