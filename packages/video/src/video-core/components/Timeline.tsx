import React from 'react';
import { useCurrentFrame } from 'remotion';
import tokens from '../tokens.ts';
import { ticks as niceTicks } from '../geometry.ts';
import { useVideo, useProgress, useStart, type At } from '../context.tsx';
import { Head } from './Arrow.tsx';
import { useBox, type Box } from './layout.tsx';

const LABEL_REF_W = 440;

export type TimelineEvent = { at: number; year?: string; label: string; sub?: string; highlight?: boolean; cue?: string };

/**
 * Axis that draws left→right and ends in an arrow (time keeps going), ticks + year labels,
 * events with leader lines alternating above/below, one or more highlighted in red (ring pulse).
 * Events appear in order, or on their voice cue when `cue` is set.
 */
export function Timeline({ events, from, to, tickStep, title, at, box }: { events: TimelineEvent[]; from?: number; to?: number; tickStep?: number; title?: string; at?: At; box?: Box }) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at, 100);
  const b = useBox(box ?? { y: 260, h: 560 });
  const vals = events.map((e) => e.at);
  const span = Math.max(...vals) - Math.min(...vals) || 1;
  const lo = from ?? Math.floor(Math.min(...vals) - span * 0.06);
  const hi = to ?? Math.ceil(Math.max(...vals) + span * 0.06);
  const axisY = b.y + b.h / 2; const x0 = b.x; const x1 = b.x + b.w - t.px(40); // room for the end arrow
  const X = (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
  const drawMs = tokens.motion.duration.draw + 300;
  const axis = useProgress(start, drawMs, 'draw');
  const axisEnd = x0 + (b.x + b.w - x0) * axis;
  const w = t.px(tokens.stroke.base);
  const tk = tickStep ? { values: Array.from({ length: Math.floor((hi - lo) / tickStep) + 1 }, (_, i) => Math.ceil(lo / tickStep) * tickStep + i * tickStep).filter((v) => v <= hi) } : niceTicks(lo, hi, 6);
  const eventsStart = start + t.ms(drawMs * 0.6);
  const lab = t.text('labelS', { latin: true });
  // Cued events land on their word; the rest keep story order (never before the event to their left).
  const starts: number[] = [];
  events.forEach((e, i) => {
    const own = e.cue && t.cues[e.cue] != null ? t.cues[e.cue] : eventsStart + i * t.ms(tokens.motion.stagger * 4);
    starts.push(e.cue && t.cues[e.cue] != null ? own : Math.max(own, i ? starts[i - 1] + t.ms(tokens.motion.stagger * 4) : own));
  });
  // Labels alternate above/below; a label that would collide with the previous one on its side moves out a level.
  const LABEL_W = t.px(LABEL_REF_W); const levels: number[] = [];
  const lastOnSide: Array<{ x: number; level: number } | null> = [null, null];
  events.forEach((e, i) => {
    const side = i % 2; const x = X(e.at); const prev = lastOnSide[side];
    const level = prev && Math.abs(x - prev.x) < LABEL_W ? prev.level + 1 : 0;
    levels.push(level); lastOnSide[side] = { x, level };
  });
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {title && <div style={{ position: 'absolute', left: b.x, top: b.y - t.px(40), ...t.text('label'), color: t.c.ink2, opacity: axis }}>{title}</div>}
      <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <line x1={x0} y1={axisY} x2={axisEnd} y2={axisY} stroke={t.c.ink} strokeWidth={w} strokeLinecap="round" />
        {axis > 0.02 && <Head tip={{ x: axisEnd + w * 0.4, y: axisY }} dir={{ x: 1, y: 0 }} size={t.px(26)} color={t.c.ink} width={w} />}
        {tk.values.map((v, i) => {
          const x = X(v); const show = axisEnd >= x ? Math.min(1, (axisEnd - x) / t.px(24)) : 0;
          return <line key={i} x1={x} x2={x} y1={axisY - t.px(14) * show} y2={axisY + t.px(14) * show} stroke={t.c.ink2} strokeWidth={t.px(tokens.stroke.thin)} strokeLinecap="round" />;
        })}
      </svg>
      {tk.values.map((v, i) => {
        const x = X(v); const show = axisEnd >= x ? Math.min(1, (axisEnd - x) / t.px(24)) : 0;
        return <div key={i} style={{ position: 'absolute', left: x - t.px(80), width: t.px(160), top: axisY + t.px(28), textAlign: 'center', ...lab, color: t.c.ink3, opacity: show }}>{v}</div>;
      })}
      {events.map((e, i) => <TimelineMark key={i} e={e} i={i} level={levels[i]} x={X(e.at)} axisY={axisY} b={b} start={starts[i]} frame={frame} />)}
    </div>
  );
}

function TimelineMark({ e, i, level, x, axisY, b, start, frame }: { e: TimelineEvent; i: number; level: number; x: number; axisY: number; b: { h: number }; start: number; frame: number }) {
  const t = useVideo();
  const p = useProgress(start, tokens.motion.duration.slow, 'enter');
  const above = i % 2 === 0; const reach = b.h * (0.2 + level * 0.17); const lead = reach * p; const dotR = t.px(e.highlight ? 16 : 11);
  const col = e.highlight ? t.c.accent : t.c.ink;
  const pulse = e.highlight && frame >= start ? ((frame - start) % t.ms(1400)) / t.ms(1400) : 0;
  const labelY = above ? axisY - reach - t.px(14) : axisY + reach + t.px(14);
  const W = t.px(LABEL_REF_W); const left = Math.min(Math.max(x - W / 2, t.safe.x), t.safe.x + t.safe.w - W);
  return (
    <>
      <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <line x1={x} x2={x} y1={axisY} y2={above ? axisY - lead : axisY + lead} stroke={e.highlight ? t.c.accent : t.c.lineStrong} strokeWidth={t.px(tokens.stroke.thin)} strokeDasharray={e.highlight ? undefined : `${t.px(6)} ${t.px(8)}`} />
        {e.highlight && p > 0 && <circle cx={x} cy={axisY} r={dotR * (1 + pulse * 1.6)} fill="none" stroke={t.c.accent} strokeWidth={t.px(3)} opacity={(1 - pulse) * 0.8} />}
        <circle cx={x} cy={axisY} r={dotR * Math.min(1, p * 1.4)} fill={e.highlight ? t.c.accent : t.c.bg} stroke={col} strokeWidth={t.px(tokens.stroke.thin)} />
      </svg>
      <div style={{
        position: 'absolute', left, width: W, textAlign: 'center',
        top: above ? undefined : labelY, bottom: above ? t.height - labelY : undefined,
        opacity: p, transform: `translateY(${(1 - p) * (above ? 1 : -1) * t.px(20)}px)`,
        display: 'flex', flexDirection: above ? 'column-reverse' : 'column', alignItems: 'center', gap: t.space(1),
      }}>
        <div style={{ ...t.text('label', { latin: true }), color: e.highlight ? t.c.accentText : t.c.ink2 }}>{e.year ?? e.at}</div>
        <div style={{ ...t.text('h3'), fontSize: t.px(50 * (t.lang === 'en' ? 1 : 0.9)), color: t.c.ink }}>{e.label}</div>
        {e.sub && <div style={{ ...t.text('labelS'), color: t.c.ink2 }}>{e.sub}</div>}
      </div>
    </>
  );
}
